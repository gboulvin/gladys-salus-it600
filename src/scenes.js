// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`). Each handler receives the RESOLVED
// fields and returns the declared scalar `outputs`. Throwing fails this action
// only. Scene TRIGGERS are fired by the gateway session (src/devices/index.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_target_temperature(gateway, { fields }) {
    logger.info(`Scene action set_target_temperature <- ${fields.device}`);
    const temperature = Number(fields.temperature);
    if (!Number.isFinite(temperature)) {
      throw new Error('The temperature must be a number.');
    }
    // The gateway clamps to the thermostat range and the half degree.
    return { target_temperature: await gateway.setTargetTemperature(fields.device, temperature) };
  },

  async refresh_gateway(gateway) {
    logger.info('Scene action refresh_gateway');
    const devices = await gateway.refresh();
    return { device_count: devices.length };
  },
};
