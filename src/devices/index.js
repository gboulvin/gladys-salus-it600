// -----------------------------------------------------------------------------
// Gateway session + device registry.
//
// Unlike a template with fixed devices, the devices of this integration are the
// ones the Salus gateway reports: `createGateway` reads them, keeps the last
// snapshot, turns it into Gladys payloads and states, and fires the scene
// triggers when the snapshot changes. Each device type lives in its own file
// (thermostat.js, plug.js, shutter.js) with the same shape:
//   - kind                       : the parsed device `kind` it handles
//   - buildDevice(gladys, device): discovery payload
//   - states(gladys, device)     : the states to publish
//   - command(device, key, value): `{ payload }` to write for a feature key
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES, createLogger } from '@gladysassistant/integration-sdk';
import { SalusClient } from '../salus/client.js';
import { parseDevices } from '../salus/parse.js';
import { thermostat } from './thermostat.js';
import { plug } from './plug.js';
import { shutter } from './shutter.js';

const logger = createLogger({ name: 'gateway' });

export const BLUEPRINTS = [thermostat, plug, shutter];

// Scene triggers fired by the gateway session (declared in the manifest).
export const HEATING_CHANGED_TRIGGER = 'heating_changed';
export const DEVICE_OFFLINE_TRIGGER = 'device_offline';
export const SCENE_TRIGGER_KEYS = [HEATING_CHANGED_TRIGGER, DEVICE_OFFLINE_TRIGGER];

const blueprintOf = (device) => BLUEPRINTS.find((bp) => bp.kind === device.kind);

// Gladys' poll ticks drift a little: a refresh due within the next half-minute
// runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;
// A device polled right after its siblings reuses their refresh.
const STATE_HEARTBEAT_MS = 30 * 60 * 1000;

export function createGateway(gladys, { fetchImpl } = {}) {
  let config = null;
  let client = null;
  // external_id -> parsed device
  let snapshot = new Map();
  let lastRefresh = 0;
  // true / false after the first read, null before.
  let reachable = null;

  const externalIdOf = (device) =>
    gladys.externalIds(blueprintOf(device).kind, device.platformId).device;

  function requireClient() {
    if (!client) {
      throw new Error('Gateway not configured: fill in its IP address and EUID.');
    }
    return client;
  }

  async function fireEvents(previous, next) {
    // First read after a (re)start: nothing to compare with, no event.
    if (previous.size === 0) {
      return;
    }
    for (const [externalId, device] of next) {
      const before = previous.get(externalId);
      if (!before) {
        continue;
      }
      try {
        if (device.kind === 'thermostat' && before.heating !== device.heating) {
          await gladys.publishSceneEvent(HEATING_CHANGED_TRIGGER, {
            device: externalId,
            heating: device.heating,
            temperature: device.temperature,
          });
        }
        if (before.online && !device.online) {
          await gladys.publishSceneEvent(DEVICE_OFFLINE_TRIGGER, {
            device: externalId,
            name: device.name,
          });
        }
      } catch (err) {
        logger.error('Scene event publication failed', err);
      }
    }
  }

  async function publishStates() {
    const states = [...snapshot.values()]
      .filter((device) => device.online)
      .flatMap((device) => blueprintOf(device).states(gladys, device));
    if (states.length > 0) {
      await gladys.publishChangedStates(states, { heartbeat: STATE_HEARTBEAT_MS });
    }
  }

  const api = {
    configure(newConfig) {
      config = newConfig;
      const { gateway_host: host, gateway_euid: euid } = newConfig;
      client = host && euid ? new SalusClient({ host, euid, fetchImpl }) : null;
      snapshot = new Map();
      lastRefresh = 0;
      reachable = null;
    },

    get configured() {
      return client !== null;
    },

    /** Did the last read of the gateway succeed? null before any read. */
    get reachable() {
      return reachable;
    },

    devices() {
      return [...snapshot.entries()].map(([externalId, device]) => ({ externalId, ...device }));
    },

    /** Read the gateway; publish the states and fire the triggers. */
    async refresh() {
      const gw = requireClient();
      let fresh;
      try {
        const raw = await gw.readAll();
        // The "readall" answer can be stale: read the supported devices again.
        const supported = raw.filter((item) => item.sIT600TH || item.sLevelS || item.sOnOffS);
        fresh = await gw.readDevices(supported);
      } catch (err) {
        reachable = false;
        throw err;
      }
      reachable = true;
      const next = new Map();
      for (const device of parseDevices(fresh)) {
        next.set(externalIdOf(device), device);
      }
      const previous = snapshot;
      snapshot = next;
      lastRefresh = Date.now();
      await publishStates();
      await fireEvents(previous, next);
      return api.devices();
    },

    async discover() {
      await api.refresh();
      return [...snapshot.values()].map((device) =>
        blueprintOf(device).buildDevice(gladys, device),
      );
    },

    /** onPoll: refresh unless a recent read is enough. Resolves true if read. */
    async poll() {
      const interval = (config?.poll_frequency ?? 60) * 1000;
      if (Date.now() - lastRefresh < interval - POLL_TOLERANCE_MS) {
        return false;
      }
      await api.refresh();
      return true;
    },

    async setValue(device, feature, value) {
      const gw = requireClient();
      if (!snapshot.has(device.external_id)) {
        await api.refresh();
      }
      const parsed = snapshot.get(device.external_id);
      if (!parsed) {
        throw new Error(`Unknown device ${device.external_id}`);
      }
      // The feature key is the last segment of its external_id.
      const featureKey = feature.external_id.split(':').pop();
      const command = blueprintOf(parsed).command(parsed, featureKey, value);
      if (!command) {
        throw new Error(`No command for ${feature.external_id}`);
      }
      await gw.write(parsed.data, command.payload);
      // Read back what the gateway actually did.
      await api.refresh();
    },

    /** Change the setpoint of a thermostat by its external_id (scene action). */
    async setTargetTemperature(externalId, temperature) {
      const parsed = snapshot.get(externalId) ?? (await api.refresh(), snapshot.get(externalId));
      if (!parsed || parsed.kind !== 'thermostat') {
        throw new Error(`${externalId} is not a thermostat of the gateway`);
      }
      const command = thermostat.command(parsed, 'target-temperature', temperature);
      await requireClient().write(parsed.data, command.payload);
      await api.refresh();
      return snapshot.get(externalId).target;
    },
  };
  return api;
}
