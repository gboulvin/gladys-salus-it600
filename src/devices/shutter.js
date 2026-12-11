// Device type: roller shutter (RS600). Position: 0 closed, 100 fully open.

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { KINDS } from '../salus/parse.js';

export const FEATURE = { POSITION: 'position' };

export const shutter = {
  kind: KINDS.SHUTTER,

  buildDevice(gladys, device) {
    const ids = gladys.externalIds(KINDS.SHUTTER, device.platformId);
    return {
      name: device.name,
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Position',
          external_id: ids.feature(FEATURE.POSITION),
          category: DEVICE_FEATURE_CATEGORIES.SHUTTER,
          type: DEVICE_FEATURE_TYPES.SHUTTER.POSITION,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
      ],
    };
  },

  states(gladys, device) {
    const ids = gladys.externalIds(KINDS.SHUTTER, device.platformId);
    return [{ device_feature_external_id: ids.feature(FEATURE.POSITION), state: device.position }];
  },

  command(device, featureKey, value) {
    if (featureKey === FEATURE.POSITION) {
      const position = Math.min(100, Math.max(0, Math.round(Number(value))));
      // The level is sent as two hex digits followed by FFFF (no tilt).
      return {
        payload: { sLevelS: { SetMoveToLevel: `${position.toString(16).padStart(2, '0')}FFFF` } },
      };
    }
    return null;
  },
};
