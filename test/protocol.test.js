import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IT600Encryptor } from '../src/salus/crypto.js';
import { SalusClient, SalusGatewayError } from '../src/salus/client.js';
import { parseDevices, roundToHalf } from '../src/salus/parse.js';
import { EUID, createFakeGateway, sampleRawDevices } from '../testing/fake-gateway.js';

test('the encryptor round-trips, and the EUID case does not matter', () => {
  const a = new IT600Encryptor(EUID);
  const b = new IT600Encryptor(EUID.toLowerCase());
  const cipher = a.encrypt('{"requestAttr":"readall"}');
  assert.equal(cipher.length % 16, 0);
  assert.equal(b.decrypt(cipher), '{"requestAttr":"readall"}');
});

test('the key derivation matches the gateway protocol (MD5 of Salus-<euid>, zero padded)', () => {
  const { key } = new IT600Encryptor('ABC');
  assert.equal(key.length, 32);
  assert.equal(key.subarray(16).toString('hex'), '00'.repeat(16));
});

test('parseDevices extracts thermostats, plugs and shutters, and skips the rest', () => {
  const devices = parseDevices(sampleRawDevices());
  assert.deepEqual(
    devices.map((d) => [d.kind, d.platformId, d.name]),
    [
      ['thermostat', 'th1', 'Living room'],
      ['plug', 'plug1_9', 'Kettle'],
      ['shutter', 'rs1', 'Bedroom shutter'],
    ],
  );
  const [thermostat, plug, shutter] = devices;
  assert.equal(thermostat.temperature, 21.5);
  assert.equal(thermostat.target, 20);
  assert.equal(thermostat.enabled, true);
  assert.equal(thermostat.heating, false);
  assert.equal(plug.on, true);
  assert.equal(shutter.position, 40);
});

test('a thermostat held off is disabled and never heating', () => {
  const raw = sampleRawDevices();
  raw[1].sIT600TH.HoldType = 7;
  raw[1].sIT600TH.RunningState = 1;
  const [thermostat] = parseDevices(raw);
  assert.equal(thermostat.enabled, false);
  assert.equal(thermostat.heating, false);
});

test('roundToHalf', () => {
  assert.equal(roundToHalf(20.3), 20.5);
  assert.equal(roundToHalf(20.2), 20);
});

test('the client reads and writes through the encrypted API', async () => {
  const gw = createFakeGateway();
  const client = new SalusClient({ host: '192.168.1.50', euid: EUID, fetchImpl: gw.fetchImpl });
  const all = await client.readAll();
  assert.equal(all.length, gw.devices.length);
  await client.write(gw.devices[2].data, { sOnOffS: { SetOnOff: 0 } });
  assert.equal(gw.devices[2].sOnOffS.OnOff, 0);
  assert.deepEqual(await client.readDevices([]), []);
});

test('a wrong EUID and an unreachable gateway raise a SalusGatewayError', async () => {
  const gw = createFakeGateway();
  const wrong = new SalusClient({ host: 'x', euid: 'FFFF', fetchImpl: gw.fetchImpl });
  await assert.rejects(wrong.readAll(), SalusGatewayError);
  const down = new SalusClient({
    host: 'x',
    euid: EUID,
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });
  await assert.rejects(down.readAll(), /unreachable/);
});
