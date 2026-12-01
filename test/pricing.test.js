import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HALF_HOUR_MS,
  QUARTER_MS,
  averageSpot,
  dynamicUnitPrice,
  indexSpot,
  variableUnitPrice,
} from '../src/pricing.js';

test('a variable contract adds the VAT to the entered price', () => {
  assert.equal(variableUnitPrice({ energy_price: 0.1, vat_percent: 6 }), 0.1 * 1.06);
  assert.equal(variableUnitPrice({ energy_price: '0.2' }), 0.2);
});

test('a dynamic contract applies coefficient, margin and VAT', () => {
  const price = dynamicUnitPrice(0.1, { coefficient: 1.1, margin: 0.02, vat_percent: 21 });
  assert.ok(Math.abs(price - (1.1 * 0.1 + 0.02) * 1.21) < 1e-12);
});

test('a negative spot price is priced at zero, never below', () => {
  assert.equal(dynamicUnitPrice(-0.05, { coefficient: 1, margin: 0 }), 0);
});

test('averageSpot averages the quarters and refuses a gap', () => {
  const t0 = Date.parse('2026-12-01T10:00:00Z');
  const spot = indexSpot([
    { starts_at: '2026-12-01T10:00:00Z', value: 0.1 },
    { starts_at: '2026-12-01T10:15:00Z', value: 0.2 },
  ]);
  assert.ok(Math.abs(averageSpot(spot, t0) - 0.15) < 1e-12);
  assert.equal(averageSpot(spot, t0 + QUARTER_MS), null);
  assert.equal(averageSpot(spot, t0 + HALF_HOUR_MS), null);
});
