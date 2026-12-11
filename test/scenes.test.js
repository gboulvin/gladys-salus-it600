import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createGateway, SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { OVERVIEW_WIDGET, buildWidgets, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { EUID, createFakeGateway } from '../testing/fake-gateway.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

function setup() {
  const gladys = createFakeGladys();
  const fake = createFakeGateway();
  const gateway = createGateway(gladys, { fetchImpl: fake.fetchImpl });
  gateway.configure(normalizeConfig({ gateway_host: 'h', gateway_euid: EUID }));
  return { gladys, fake, gateway };
}

test('set_target_temperature changes the setpoint and returns the declared outputs', async () => {
  const { gladys, fake, gateway } = setup();
  const [thermostat] = await gateway.discover();
  const outputs = await SCENE_ACTIONS.set_target_temperature(gateway, {
    fields: { device: thermostat.external_id, temperature: 23.2 },
  });
  assert.deepEqual(outputs, { target_temperature: 23 });
  assert.equal(fake.devices[1].sIT600TH.HeatingSetpoint_x100, 2300);
  const declared = keysOf(
    manifest.scene_actions.find((a) => a.key === 'set_target_temperature').outputs,
  );
  assert.deepEqual(Object.keys(outputs), declared);
  void gladys;
});

test('set_target_temperature fails on a non-thermostat or a bad value', async () => {
  const { gateway } = setup();
  const [, plug] = await gateway.discover();
  await assert.rejects(
    SCENE_ACTIONS.set_target_temperature(gateway, {
      fields: { device: plug.external_id, temperature: 20 },
    }),
    /not a thermostat/,
  );
  await assert.rejects(
    SCENE_ACTIONS.set_target_temperature(gateway, { fields: { device: 'x', temperature: 'abc' } }),
    /number/,
  );
});

test('refresh_gateway returns the number of devices read', async () => {
  const { gateway } = setup();
  assert.deepEqual(await SCENE_ACTIONS.refresh_gateway(gateway), { device_count: 3 });
});

test('trigger data only carries declared keys', async () => {
  const { gladys, fake, gateway } = setup();
  await gateway.refresh();
  fake.devices[1].sIT600TH.RunningState = 1;
  fake.devices[2].sZDOInfo = { OnlineStatus_i: 0 };
  await gateway.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 2);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} is not declared`);
      assert.ok(value === null || typeof value !== 'object');
    }
  }
  assert.deepEqual(keysOf(manifest.scene_triggers).sort(), [...SCENE_TRIGGER_KEYS].sort());
});

test('the overview widget is valid, live tiles reference published features', async () => {
  const { gladys, fake, gateway } = setup();
  const widget = buildWidgets(gladys, gateway)[OVERVIEW_WIDGET];

  let content = await widget.get();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].items[0].color, 'neutral', 'not read yet');

  const discovered = await gateway.discover();
  content = await widget.get();
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(discovered.flatMap((d) => d.features.map((f) => f.external_id)));
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 1);
  assert.ok(featureIds.has(tiles[0].device_feature));
  assert.equal(content.components[0].items[0].color, 'success');

  fake.devices[1].sIT600TH.RunningState = 1;
  assert.equal(await widget.action('refresh').then((m) => typeof m), 'object');
  content = await widget.get();
  assert.equal(content.components[0].items[2].color, 'warning', 'heating shown');
  assert.deepEqual(validateWidgetContent(content), []);
});

test('the widget handles an unconfigured gateway and refuses unknown actions', async () => {
  const gladys = createFakeGladys();
  const gateway = createGateway(gladys);
  gateway.configure(normalizeConfig());
  const widget = buildWidgets(gladys, gateway)[OVERVIEW_WIDGET];
  const content = await widget.get();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].items[0].color, 'warning');
  await assert.rejects(widget.action('nope'), /Unknown widget action/);
  refreshWidgets(gladys);
});
