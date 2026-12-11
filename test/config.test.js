import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the host and coerces numeric strings from a form', () => {
  const config = normalizeConfig({ gateway_host: ' 192.168.1.50 ', poll_frequency: '120' });
  assert.equal(config.gateway_host, '192.168.1.50');
  assert.equal(config.poll_frequency, 120);
});

test('normalizeConfig falls back to the default for a non-numeric interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 60);
});
