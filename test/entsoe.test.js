import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchDayAhead, parseDayAhead } from '../src/entsoe.js';

const xml = (resolution, end, points) => `<Publication_MarketDocument><TimeSeries><Period>
<timeInterval><start>2026-12-01T23:00Z</start><end>${end}</end></timeInterval>
<resolution>${resolution}</resolution>
${points.map(([p, v]) => `<Point><position>${p}</position><price.amount>${v}</price.amount></Point>`).join('')}
</Period></TimeSeries></Publication_MarketDocument>`;

test('hourly points are spread over four quarters, in EUR/kWh', () => {
  const entries = parseDayAhead(
    xml('PT60M', '2026-12-02T01:00Z', [
      [1, 100],
      [2, 50],
    ]),
  );
  assert.equal(entries.length, 8);
  assert.deepEqual(entries[0], { starts_at: '2026-12-01T23:00:00.000Z', price: 0.1 });
  assert.equal(entries[4].price, 0.05);
});

test('omitted points repeat the previous price', () => {
  const entries = parseDayAhead(xml('PT15M', '2026-12-02T00:00Z', [[1, 80]]));
  assert.equal(entries.length, 4);
  assert.ok(entries.every((entry) => entry.price === 0.08));
});

test('the finest resolution wins when series overlap', () => {
  const both =
    xml('PT60M', '2026-12-02T00:00Z', [[1, 100]]) +
    xml('PT15M', '2026-12-02T00:00Z', [
      [1, 10],
      [2, 20],
      [3, 30],
      [4, 40],
    ]);
  const entries = parseDayAhead(both);
  assert.deepEqual(
    entries.map((entry) => entry.price),
    [0.01, 0.02, 0.03, 0.04],
  );
});

test('fetchDayAhead queries the Belgian zone and never leaks the token in errors', async () => {
  let url;
  const ok = async (u) => {
    url = u;
    return { ok: true, text: async () => xml('PT60M', '2026-12-02T00:00Z', [[1, 10]]) };
  };
  const entries = await fetchDayAhead('secret', new Date('2026-12-01T12:00:00Z'), ok);
  assert.equal(entries.length, 4);
  assert.match(url, /in_Domain=10YBE/);
  const ko = async () => ({ ok: false, status: 401 });
  await assert.rejects(fetchDayAhead('secret', new Date(), ko), (err) => {
    assert.ok(!err.message.includes('secret'));
    return true;
  });
});
