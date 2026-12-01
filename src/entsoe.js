// -----------------------------------------------------------------------------
// Day-ahead spot prices of the Belgian bidding zone, from the ENTSO-E
// Transparency Platform (document A44). The result feeds the `spot-be` energy
// calendar the dynamic contracts read.
// -----------------------------------------------------------------------------

import { QUARTER_MS } from './pricing.js';

const ENTSOE_URL = 'https://web-api.tp.entsoe.eu/api';
const BELGIUM_DOMAIN = '10YBE----------2';
const RESOLUTIONS = { PT15M: QUARTER_MS, PT30M: 2 * QUARTER_MS, PT60M: 4 * QUARTER_MS };

const pad = (n) => String(n).padStart(2, '0');
const stamp = (date) =>
  `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
  `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}`;
const tag = (xml, name) => xml.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1];

/**
 * Turn an ENTSO-E A44 document into quarter-hour entries, price per kWh.
 * Hourly periods are spread over their four quarters, and the points ENTSO-E
 * omits when the price does not change (curve type A03) are carried forward.
 * When two series overlap, the finest resolution wins.
 * @returns {{ starts_at: string, price: number }[]}
 */
export function parseDayAhead(xml) {
  const slots = new Map(); // ms -> { price (EUR/MWh), resolution }
  for (const period of xml.match(/<Period>[\s\S]*?<\/Period>/g) ?? []) {
    const start = Date.parse(tag(period, 'start') ?? '');
    const end = Date.parse(tag(period, 'end') ?? '');
    const resolution = RESOLUTIONS[tag(period, 'resolution')];
    if (!Number.isFinite(start) || !Number.isFinite(end) || !resolution) {
      continue;
    }
    const points = new Map();
    for (const point of period.match(/<Point>[\s\S]*?<\/Point>/g) ?? []) {
      points.set(Number(tag(point, 'position')), Number(tag(point, 'price.amount')));
    }
    let last;
    const steps = Math.round((end - start) / resolution);
    for (let step = 0; step < steps; step += 1) {
      last = points.get(step + 1) ?? last;
      if (last === undefined || !Number.isFinite(last)) {
        continue;
      }
      for (
        let ms = start + step * resolution;
        ms < start + (step + 1) * resolution;
        ms += QUARTER_MS
      ) {
        const known = slots.get(ms);
        if (!known || resolution <= known.resolution) {
          slots.set(ms, { price: last, resolution });
        }
      }
    }
  }
  return [...slots.entries()]
    .sort(([a], [b]) => a - b)
    .map(([ms, { price }]) => ({
      starts_at: new Date(ms).toISOString(),
      price: price / 1000, // EUR/MWh -> EUR/kWh
    }));
}

/**
 * Fetch the day-ahead prices from yesterday to the end of tomorrow (UTC).
 * @param {string} token ENTSO-E security token (never logged)
 * @param {typeof fetch} fetchImpl injectable for the tests
 */
export async function fetchDayAhead(token, now = new Date(), fetchImpl = fetch) {
  const day = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const params = new URLSearchParams({
    securityToken: token,
    documentType: 'A44',
    in_Domain: BELGIUM_DOMAIN,
    out_Domain: BELGIUM_DOMAIN,
    periodStart: stamp(new Date(day - 24 * 3600 * 1000)),
    periodEnd: stamp(new Date(day + 3 * 24 * 3600 * 1000)),
  });
  const response = await fetchImpl(`${ENTSOE_URL}?${params}`, {
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    // The URL carries the token: report the status only.
    throw new Error(`ENTSO-E answered HTTP ${response.status}`);
  }
  return parseDayAhead(await response.text());
}
