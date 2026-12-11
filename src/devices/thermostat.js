// Device type: thermostat (iT600 TH, RT, TRV, Quantum). Setpoint and on/off
// are commands, temperature and "heating" are measurements.

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { HOLD, KINDS, roundToHalf } from '../salus/parse.js';

export const FEATURE = {
  TEMPERATURE: 'temperature',
  TARGET: 'target-temperature',
  ENABLED: 'enabled',
  HEATING: 'heating',
};

export const thermostat = {
  kind: KINDS.THERMOSTAT,

  buildDevice(gladys, device) {
    const ids = gladys.externalIds(KINDS.THERMOSTAT, device.platformId);
    return {
      name: device.name,
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Temperature',
          external_id: ids.feature(FEATURE.TEMPERATURE),
          category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: -20,
          max: 60,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Target temperature',
          external_id: ids.feature(FEATURE.TARGET),
          category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
          type: DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: device.min,
          max: device.max,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        {
          name: 'Heating enabled',
          external_id: ids.feature(FEATURE.ENABLED),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        {
          name: 'Heating',
          external_id: ids.feature(FEATURE.HEATING),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  states(gladys, device) {
    const ids = gladys.externalIds(KINDS.THERMOSTAT, device.platformId);
    return [
      { device_feature_external_id: ids.feature(FEATURE.TEMPERATURE), state: device.temperature },
      { device_feature_external_id: ids.feature(FEATURE.TARGET), state: device.target },
      { device_feature_external_id: ids.feature(FEATURE.ENABLED), state: device.enabled ? 1 : 0 },
      { device_feature_external_id: ids.feature(FEATURE.HEATING), state: device.heating ? 1 : 0 },
    ];
  },

  // Cluster payload for a command on the feature `featureKey`, or null.
  command(device, featureKey, value) {
    if (featureKey === FEATURE.TARGET) {
      const target = Math.min(device.max, Math.max(device.min, roundToHalf(Number(value))));
      return { payload: { sIT600TH: { SetHeatingSetpoint_x100: Math.round(target * 100) } } };
    }
    if (featureKey === FEATURE.ENABLED) {
      return {
        payload: { sIT600TH: { SetHoldType: value === 1 ? HOLD.SCHEDULE : HOLD.OFF } },
      };
    }
    return null;
  },
};
