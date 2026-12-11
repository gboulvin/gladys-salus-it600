// -----------------------------------------------------------------------------
// Turn the raw objects of the gateway into plain, typed devices.
//
// One raw object per endpoint. The cluster names (sIT600TH, sOnOffS, sLevelS...)
// are those of the gateway protocol. Temperatures are always in Celsius.
// -----------------------------------------------------------------------------

export const KINDS = { THERMOSTAT: 'thermostat', PLUG: 'plug', SHUTTER: 'shutter' };

// `HoldType` of the thermostat: 0 follows the schedule, 2 holds the setpoint,
// 7 is off.
export const HOLD = { SCHEDULE: 0, PERMANENT: 2, OFF: 7 };

function deviceName(raw, fallback) {
  try {
    const name = JSON.parse(raw.sZDO?.DeviceName ?? '{}').deviceName;
    return typeof name === 'string' && name.length > 0 ? name : fallback;
  } catch {
    return fallback;
  }
}

function common(raw, platformId, fallbackName) {
  return {
    platformId,
    data: raw.data,
    name: deviceName(raw, fallbackName),
    model: raw.DeviceL?.ModelIdentifier_i ?? null,
    online: (raw.sZDOInfo?.OnlineStatus_i ?? 1) === 1,
  };
}

function parseThermostat(raw) {
  const th = raw.sIT600TH;
  if (!Number.isFinite(th.LocalTemperature_x100) || !Number.isFinite(th.HeatingSetpoint_x100)) {
    return null;
  }
  return {
    ...common(raw, raw.data.UniID, `Thermostat ${raw.data.UniID}`),
    kind: KINDS.THERMOSTAT,
    temperature: th.LocalTemperature_x100 / 100,
    target: th.HeatingSetpoint_x100 / 100,
    min: (th.MinHeatSetpoint_x100 ?? 500) / 100,
    max: (th.MaxHeatSetpoint_x100 ?? 3500) / 100,
    enabled: th.HoldType !== HOLD.OFF,
    // RunningState is odd while the boiler is called for heat (1 or 129).
    heating: th.HoldType !== HOLD.OFF && (th.RunningState ?? 0) % 2 === 1,
  };
}

function parsePlug(raw) {
  const onOff = raw.sOnOffS?.OnOff;
  // The shutter half of a combined shutter/relay device has no plug.
  if (onOff === undefined || raw.sLevelS !== undefined) {
    return null;
  }
  // Double plugs share the device id and differ by endpoint.
  const platformId = `${raw.data.UniID}_${raw.data.Endpoint}`;
  return { ...common(raw, platformId, platformId), kind: KINDS.PLUG, on: onOff === 1 };
}

function parseShutter(raw) {
  // Mode 0: the endpoint is disabled on the receiver.
  if (raw.sButtonS?.Mode === 0 || !Number.isFinite(raw.sLevelS?.CurrentLevel)) {
    return null;
  }
  return {
    ...common(raw, raw.data.UniID, `Shutter ${raw.data.UniID}`),
    kind: KINDS.SHUTTER,
    position: raw.sLevelS.CurrentLevel,
  };
}

/**
 * @param {object[]} rawDevices objects of the gateway
 * @returns {object[]} supported devices
 */
export function parseDevices(rawDevices) {
  const devices = [];
  for (const raw of rawDevices) {
    if (!raw?.data?.UniID) {
      continue;
    }
    let device = null;
    if (raw.sIT600TH) {
      device = parseThermostat(raw);
    } else if (raw.sLevelS) {
      device = parseShutter(raw);
    } else if (raw.sOnOffS) {
      device = parsePlug(raw);
    }
    if (device) {
      devices.push(device);
    }
  }
  return devices;
}

/** Round to the half degree, the thermostats' resolution. */
export function roundToHalf(value) {
  return Math.round(value * 2) / 2;
}
