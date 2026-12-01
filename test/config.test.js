import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the token and coerces the interval', () => {
  const config = normalizeConfig({ entsoe_token: '  abc  ', refresh_minutes: '120' });
  assert.equal(config.entsoe_token, 'abc');
  assert.equal(config.refresh_minutes, 120);
});

test('normalizeConfig never refreshes faster than every 15 minutes', () => {
  assert.equal(normalizeConfig({ refresh_minutes: 1 }).refresh_minutes, 15);
  assert.equal(normalizeConfig({ refresh_minutes: 'x' }).refresh_minutes, 60);
});
