import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_OFFLINE_TRIGGER,
  HEATING_CHANGED_TRIGGER,
  createGateway,
} from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { EUID, createFakeGateway } from '../testing/fake-gateway.js';

function setup(overrides = {}) {
  const gladys = createFakeGladys();
  const fake = createFakeGateway();
  const gateway = createGateway(gladys, { fetchImpl: fake.fetchImpl });
  gateway.configure(
    normalizeConfig({ gateway_host: '192.168.1.50', gateway_euid: EUID, ...overrides }),
  );
  return { gladys, fake, gateway };
}

test('normalizeConfig cleans the EUID and enforces the minimum interval', () => {
  const config = normalizeConfig({ gateway_euid: '001E-5E0D 3290:6128', poll_frequency: '10' });
  assert.equal(config.gateway_euid, EUID);
  assert.equal(config.poll_frequency, 60);
});

test('an unconfigured gateway refuses to be read', async () => {
  const gateway = createGateway(createFakeGladys());
  gateway.configure(normalizeConfig());
  assert.equal(gateway.configured, false);
  await assert.rejects(gateway.refresh(), /not configured/);
});

test('Gladys accepts the discovery payload, with the columns it needs', async () => {
  const { gladys, gateway } = setup();
  const devices = await gateway.discover();
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 3);
  for (const device of devices) {
    assert.ok(device.should_poll);
    assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean');
      assert.equal(typeof feature.has_feedback, 'boolean');
    }
  }
});

test('refresh publishes the states of every device', async () => {
  const { gladys, gateway } = setup();
  await gateway.refresh();
  const states = Object.fromEntries(
    gladys.fake.states.map((s) => [
      s.device_feature_external_id.split(':').slice(-2).join(':'),
      s.state,
    ]),
  );
  assert.equal(states['th1:temperature'], 21.5);
  assert.equal(states['th1:target-temperature'], 20);
  assert.equal(states['th1:enabled'], 1);
  assert.equal(states['plug1_9:on-off'], 1);
  assert.equal(states['rs1:position'], 40);
});

test('commands are written to the gateway and read back', async () => {
  const { gladys, fake, gateway } = setup();
  const [thermostat, plug, shutter] = await gateway.discover();
  const feature = (device, key) => device.features.find((f) => f.external_id.endsWith(`:${key}`));

  await gateway.setValue(thermostat, feature(thermostat, 'target-temperature'), 22.3);
  assert.equal(fake.devices[1].sIT600TH.HeatingSetpoint_x100, 2250, 'rounded to the half degree');

  await gateway.setValue(thermostat, feature(thermostat, 'target-temperature'), 99);
  assert.equal(fake.devices[1].sIT600TH.HeatingSetpoint_x100, 3500, 'clamped to the range');

  await gateway.setValue(thermostat, feature(thermostat, 'enabled'), 0);
  assert.equal(fake.devices[1].sIT600TH.HoldType, 7);
  await gateway.setValue(thermostat, feature(thermostat, 'enabled'), 1);
  assert.equal(fake.devices[1].sIT600TH.HoldType, 0);

  await gateway.setValue(plug, feature(plug, 'on-off'), 0);
  assert.equal(fake.devices[2].sOnOffS.OnOff, 0);

  await gateway.setValue(shutter, feature(shutter, 'position'), 75);
  assert.equal(fake.devices[3].sLevelS.CurrentLevel, 75);
  assert.equal(gladys.fake.states.at(-1).state, 75, 'the read-back state is published');
});

test('a command on a read-only feature is refused', async () => {
  const { gateway } = setup();
  const [thermostat] = await gateway.discover();
  const heating = thermostat.features.find((f) => f.external_id.endsWith(':heating'));
  await assert.rejects(gateway.setValue(thermostat, heating, 1), /No command/);
});

test('poll reuses a recent read, and reads again once the interval is due', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const { fake, gateway } = setup();
  assert.equal(await gateway.poll(), true);
  const reads = fake.calls.length;
  assert.equal(await gateway.poll(), false, 'a sibling polled in the same tick');
  assert.equal(fake.calls.length, reads);
  t.mock.timers.tick(61_000);
  assert.equal(await gateway.poll(), true);
});

test('heating_changed and device_offline are fired on changes, not on the first read', async () => {
  const { gladys, fake, gateway } = setup();
  await gateway.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read: nothing to compare');

  fake.devices[1].sIT600TH.RunningState = 1;
  await gateway.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, HEATING_CHANGED_TRIGGER);
  assert.equal(event.data.heating, true);
  assert.equal(event.data.temperature, 21.5);

  await gateway.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 1, 'no change, no event');

  fake.devices[2].sZDOInfo = { OnlineStatus_i: 0 };
  await gateway.refresh();
  assert.equal(gladys.fake.sceneEvents.at(-1).key, DEVICE_OFFLINE_TRIGGER);
  assert.equal(gladys.fake.sceneEvents.at(-1).data.name, 'Kettle');
});

test('reachable follows the last read', async () => {
  const gladys = createFakeGladys();
  let up = true;
  const fake = createFakeGateway();
  const gateway = createGateway(gladys, {
    fetchImpl: (url, init) => (up ? fake.fetchImpl(url, init) : Promise.reject(new Error('down'))),
  });
  gateway.configure(normalizeConfig({ gateway_host: 'h', gateway_euid: EUID }));
  assert.equal(gateway.reachable, null);
  await gateway.refresh();
  assert.equal(gateway.reachable, true);
  up = false;
  await assert.rejects(gateway.refresh());
  assert.equal(gateway.reachable, false);
});
