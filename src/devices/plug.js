// Device type: smart plug / relay (SP600, SPE600, SR600, double relays...).

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { KINDS } from '../salus/parse.js';

export const FEATURE = { ON_OFF: 'on-off' };

export const plug = {
  kind: KINDS.PLUG,

  buildDevice(gladys, device) {
    const ids = gladys.externalIds(KINDS.PLUG, device.platformId);
    return {
      name: device.name,
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'On/Off',
          external_id: ids.feature(FEATURE.ON_OFF),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
      ],
    };
  },

  states(gladys, device) {
    const ids = gladys.externalIds(KINDS.PLUG, device.platformId);
    return [{ device_feature_external_id: ids.feature(FEATURE.ON_OFF), state: device.on ? 1 : 0 }];
  },

  command(device, featureKey, value) {
    if (featureKey === FEATURE.ON_OFF) {
      return { payload: { sOnOffS: { SetOnOff: value === 1 ? 1 : 0 } } };
    }
    return null;
  },
};
