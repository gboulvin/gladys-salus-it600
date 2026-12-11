// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The logic
// lives in src/ (gateway session and devices, scene actions, widgets).
// Handlers are registered BEFORE connect().
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createGateway } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { buildWidgets, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const gateway = createGateway(gladys);
const widgets = buildWidgets(gladys, gateway);

gateway.configure(normalizeConfig());

async function publishDevices() {
  if (!gateway.configured) {
    logger.warn('Gateway IP address or EUID missing: nothing to discover.');
    return;
  }
  await gladys.publishDiscoveredDevices(await gateway.discover());
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the gateway');
  await publishDevices();
});

// --- Command: the user acts on a controllable feature ------------------------
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  // Throwing sends a success:false acknowledgement to Gladys.
  await gateway.setValue(device, feature, value);
});

// --- Polling: Gladys polls every device once a minute ------------------------
// One read of the gateway refreshes every device: siblings polled in the same
// tick reuse it (see gateway.poll).
gladys.onPoll(async (device) => {
  try {
    if (!(await gateway.poll())) {
      logger.debug(`onPoll skipped (recent read) for ${device.external_id}`);
    }
  } catch (err) {
    logger.error(`onPoll failed for ${device.external_id}: ${err.message}`);
    throw err;
  } finally {
    await gladys
      .setConnectionStatus(gateway.reachable !== false, {
        en: 'Gateway unreachable: check its IP address and EUID.',
        fr: 'Passerelle injoignable : vérifiez son adresse IP et son EUID.',
        de: 'Gateway nicht erreichbar: IP-Adresse und EUID prüfen.',
        es: 'Pasarela inaccesible: compruebe su dirección IP y su EUID.',
      })
      .catch(() => {});
  }
});

// --- Manifest action: "Test the connection" button ---------------------------
gladys.onAction('test_connection', async () => {
  if (!gateway.configured) {
    return {
      en: 'Fill in the gateway IP address and EUID first.',
      fr: "Renseignez d'abord l'adresse IP et l'EUID de la passerelle.",
      de: 'Geben Sie zuerst IP-Adresse und EUID des Gateways ein.',
      es: 'Indique primero la dirección IP y el EUID de la pasarela.',
    };
  }
  try {
    const devices = await gateway.refresh();
    return {
      en: `Gateway reached: ${devices.length} device(s) found.`,
      fr: `Passerelle jointe : ${devices.length} appareil(s) trouvé(s).`,
      de: `Gateway erreicht: ${devices.length} Gerät(e) gefunden.`,
      es: `Pasarela alcanzada: ${devices.length} dispositivo(s) encontrado(s).`,
    };
  } catch (err) {
    logger.error(`test_connection failed: ${err.message}`);
    return {
      en: 'Gateway unreachable: check its IP address and EUID.',
      fr: 'Passerelle injoignable : vérifiez son adresse IP et son EUID.',
      de: 'Gateway nicht erreichbar: IP-Adresse und EUID prüfen.',
      es: 'Pasarela inaccesible: compruebe su dirección IP y su EUID.',
    };
  }
});

// --- Scene actions -----------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gateway, { fields }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(widgets)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(request));
  gladys.onWidgetAction(widgetKey, (actionKey) => widget.action(actionKey));
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  gateway.configure(normalizeConfig(newConfig));
  try {
    await publishDevices();
  } catch (err) {
    logger.error(`Discovery after a config change failed: ${err.message}`);
  }
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    gateway.configure(normalizeConfig(await gladys.getConfig()));
    await publishDevices();
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error(`Post-connection initialization failed: ${err.message}`);
    await gladys
      .setConnectionStatus(false, {
        en: 'Gateway unreachable: check its IP address and EUID.',
        fr: 'Passerelle injoignable : vérifiez son adresse IP et son EUID.',
        de: 'Gateway nicht erreichbar: IP-Adresse und EUID prüfen.',
        es: 'Pasarela inaccesible: compruebe su dirección IP y su EUID.',
      })
      .catch(() => {});
  }
  refreshWidgets(gladys);
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Salus iT600 integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
