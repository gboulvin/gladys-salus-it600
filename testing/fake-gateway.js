// Fake Salus gateway: a fetch implementation that speaks the encrypted
// protocol, so the tests exercise the real client without the network.

import { IT600Encryptor } from '../src/salus/crypto.js';

export const EUID = '001E5E0D32906128';

const name = (deviceName) => ({ DeviceName: JSON.stringify({ deviceName }) });

export function sampleRawDevices() {
  return [
    { sGateway: { NetworkLANMAC: '00:1e:5e:00:00:01' }, data: { UniID: 'gw' } },
    {
      data: { UniID: 'th1', Endpoint: 9 },
      sZDO: name('Living room'),
      sZDOInfo: { OnlineStatus_i: 1 },
      DeviceL: { ModelIdentifier_i: 'SQ610' },
      sIT600TH: {
        LocalTemperature_x100: 2150,
        HeatingSetpoint_x100: 2000,
        MinHeatSetpoint_x100: 500,
        MaxHeatSetpoint_x100: 3500,
        HoldType: 0,
        RunningState: 0,
      },
    },
    {
      data: { UniID: 'plug1', Endpoint: 9 },
      sZDO: name('Kettle'),
      DeviceL: { ModelIdentifier_i: 'SP600' },
      sOnOffS: { OnOff: 1 },
    },
    {
      data: { UniID: 'rs1', Endpoint: 9 },
      sZDO: name('Bedroom shutter'),
      // A combined shutter/relay endpoint also carries sOnOffS: not a plug.
      sOnOffS: { OnOff: 0 },
      sLevelS: { CurrentLevel: 40, MoveToLevel_f: '28FFFF' },
    },
    // Disabled endpoint.
    { data: { UniID: 'rs2', Endpoint: 9 }, sButtonS: { Mode: 0 }, sLevelS: { CurrentLevel: 0 } },
  ];
}

/**
 * @param {object[]} devices raw devices, mutated by the "write" calls
 */
export function createFakeGateway(devices = sampleRawDevices(), { euid = EUID } = {}) {
  const encryptor = new IT600Encryptor(euid);
  const calls = [];
  const fetchImpl = async (url, init) => {
    const command = new URL(url).pathname.split('/').pop();
    let body;
    try {
      body = JSON.parse(encryptor.decrypt(init.body));
    } catch {
      return new Response(Buffer.from('garbage'), { status: 200 });
    }
    calls.push({ command, body });
    let answer = { status: 'success' };
    if (command === 'read' && body.requestAttr === 'readall') {
      answer = { id: devices, status: 'success' };
    } else if (command === 'read') {
      const wanted = body.id.map((entry) => entry.data.UniID + ':' + entry.data.Endpoint);
      answer = {
        id: devices.filter((d) => wanted.includes(d.data.UniID + ':' + d.data.Endpoint)),
        status: 'success',
      };
    } else if (command === 'write') {
      for (const { data, ...clusters } of body.id) {
        const target = devices.find(
          (d) => d.data.UniID === data.UniID && d.data.Endpoint === data.Endpoint,
        );
        const [[cluster, values]] = Object.entries(clusters);
        for (const [key, value] of Object.entries(values)) {
          if (key === 'SetOnOff') target.sOnOffS.OnOff = value;
          if (key === 'SetHeatingSetpoint_x100') target.sIT600TH.HeatingSetpoint_x100 = value;
          if (key === 'SetHoldType') target.sIT600TH.HoldType = value;
          if (key === 'SetMoveToLevel')
            target.sLevelS.CurrentLevel = parseInt(value.slice(0, 2), 16);
        }
        void cluster;
      }
    }
    return new Response(encryptor.encrypt(JSON.stringify(answer)), { status: 200 });
  };
  return { devices, calls, fetchImpl };
}
