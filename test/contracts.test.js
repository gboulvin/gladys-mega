import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { currentPrice, priceIntervals } from '../src/contracts.js';

const variable = { template_key: 'mega-variable', inputs: { energy_price: 0.2, vat_percent: 0 } };
const dynamic = { template_key: 'mega-dynamic', inputs: { coefficient: 2, margin: 0.01 } };

const slots = (gladys) =>
  gladys.publishEnergyCalendar('spot-be', [
    { starts_at: '2026-12-01T10:00:00Z', price: 0.1 },
    { starts_at: '2026-12-01T10:15:00Z', price: 0.1 },
    { starts_at: '2026-12-01T10:30:00Z', price: 0.2 },
  ]);

const fakeWithCalendar = () => createFakeGladys({ energyCalendars: { 'spot-be': [] } });

test('variable contract: cost = kWh x entered price', async () => {
  const costs = await priceIntervals(createFakeGladys(), {
    contract: variable,
    intervals: [{ starts_at: '2026-12-01T10:00:00Z', kwh: 0.5, max_power_kw: 1 }],
  });
  assert.equal(costs[0].cost, 0.1);
  assert.equal(
    await currentPrice(createFakeGladys(), { contract: variable }).then((r) => r.price),
    0.2,
  );
});

test('dynamic contract prices a half hour from its two spot quarters', async () => {
  const gladys = fakeWithCalendar();
  await slots(gladys);
  const costs = await priceIntervals(gladys, {
    contract: dynamic,
    intervals: [{ starts_at: '2026-12-01T10:00:00Z', kwh: 1, max_power_kw: 1 }],
  });
  assert.ok(Math.abs(costs[0].cost - (2 * 0.1 + 0.01)) < 1e-12);
});

test('dynamic contract throws when a spot price is missing', async () => {
  const gladys = fakeWithCalendar();
  await slots(gladys);
  await assert.rejects(
    priceIntervals(gladys, {
      contract: dynamic,
      intervals: [{ starts_at: '2026-12-01T10:30:00Z', kwh: 1, max_power_kw: 1 }],
    }),
    /No spot price/,
  );
});

test('current dynamic price carries the next one and its start', async () => {
  const gladys = fakeWithCalendar();
  await slots(gladys);
  const now = Date.parse('2026-12-01T10:20:00Z');
  const current = await currentPrice(gladys, { contract: dynamic }, now);
  assert.ok(Math.abs(current.price - 0.21) < 1e-12);
  assert.ok(Math.abs(current.next_price - 0.41) < 1e-12);
  assert.equal(current.valid_until.toISOString(), '2026-12-01T10:30:00.000Z');
});

test('an unknown template is refused', async () => {
  await assert.rejects(
    priceIntervals(createFakeGladys(), {
      contract: { template_key: 'x', inputs: {} },
      intervals: [],
    }),
    /Unknown contract template/,
  );
});
