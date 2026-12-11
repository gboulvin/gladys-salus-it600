// -----------------------------------------------------------------------------
// Dashboard widget: overview of the gateway (connection, devices, heating) with
// live temperature tiles and a refresh button. Contents are declarative: the
// core renders them (see `validateWidgetContent` in the tests).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE } from './devices/thermostat.js';
import { KINDS } from './salus/parse.js';

const logger = createLogger({ name: 'widgets' });

export const OVERVIEW_WIDGET = 'salus_overview';
const REFRESH_ACTION = 'refresh';
// A widget has a content budget: show the first thermostats only.
const MAX_TEMPERATURE_TILES = 4;

const T = {
  connection: {
    en: 'Gateway',
    fr: 'Passerelle',
    de: 'Gateway',
    es: 'Pasarela',
  },
  connected: { en: 'Connected', fr: 'Connectée', de: 'Verbunden', es: 'Conectada' },
  unreachable: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Inaccesible' },
  notConfigured: {
    en: 'Not configured',
    fr: 'Non configurée',
    de: 'Nicht konfiguriert',
    es: 'Sin configurar',
  },
  unknown: { en: 'Unknown', fr: 'Inconnue', de: 'Unbekannt', es: 'Desconocida' },
  devices: { en: 'Devices', fr: 'Appareils', de: 'Geräte', es: 'Dispositivos' },
  heating: { en: 'Heating', fr: 'Chauffage', de: 'Heizung', es: 'Calefacción' },
  heatingOn: {
    en: 'Heating',
    fr: 'En chauffe',
    de: 'Heizt',
    es: 'Calentando',
  },
  heatingOff: { en: 'Idle', fr: 'Au repos', de: 'Ruhe', es: 'En reposo' },
  refresh: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
  refreshed: {
    en: 'Gateway read.',
    fr: 'Passerelle lue.',
    de: 'Gateway gelesen.',
    es: 'Pasarela leída.',
  },
};

function connectionStatus(gateway) {
  if (!gateway.configured) {
    return { value: T.notConfigured, color: WIDGET_COLORS.WARNING };
  }
  if (gateway.reachable === true) {
    return { value: T.connected, color: WIDGET_COLORS.SUCCESS };
  }
  if (gateway.reachable === false) {
    return { value: T.unreachable, color: WIDGET_COLORS.DANGER };
  }
  return { value: T.unknown, color: WIDGET_COLORS.NEUTRAL };
}

export function buildWidgets(gladys, gateway) {
  return {
    [OVERVIEW_WIDGET]: {
      async get() {
        logger.debug(`onWidgetGet <- ${OVERVIEW_WIDGET}`);
        const devices = gateway.devices();
        const thermostats = devices.filter((device) => device.kind === KINDS.THERMOSTAT);
        const heatingCount = thermostats.filter((device) => device.heating).length;
        const items = [
          { label: T.connection, icon: 'wifi', ...connectionStatus(gateway) },
          {
            label: T.devices,
            icon: 'layers',
            value: String(devices.length),
            color: WIDGET_COLORS.NEUTRAL,
          },
        ];
        if (thermostats.length > 0) {
          items.push({
            label: T.heating,
            icon: 'flame',
            value: heatingCount > 0 ? T.heatingOn : T.heatingOff,
            color: heatingCount > 0 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
          });
        }
        return {
          ttl_seconds: 120,
          components: [
            { type: 'status', items },
            // Live tiles follow the published states in real time.
            ...thermostats.slice(0, MAX_TEMPERATURE_TILES).map((device) => ({
              type: 'value',
              label: device.name,
              icon: 'thermometer',
              device_feature: gladys
                .externalIds(KINDS.THERMOSTAT, device.platformId)
                .feature(FEATURE.TEMPERATURE),
            })),
            {
              type: 'button',
              label: T.refresh,
              icon: 'refresh-cw',
              style: 'secondary',
              action: { key: REFRESH_ACTION },
            },
          ],
        };
      },

      async action(actionKey) {
        logger.info(`onWidgetAction <- ${OVERVIEW_WIDGET}.${actionKey}`);
        if (actionKey === REFRESH_ACTION) {
          await gateway.refresh();
          return T.refreshed;
        }
        throw new Error(`Unknown widget action: ${actionKey}`);
      },
    },
  };
}

/** Ask the core to re-pull the widgets now (config change, reconnection). */
export function refreshWidgets(gladys) {
  gladys.requestWidgetRefresh(OVERVIEW_WIDGET);
}
