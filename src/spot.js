// -----------------------------------------------------------------------------
// Refresh of the `spot-be` calendar from ENTSO-E, shared by the manifest
// action, the scene action, the widget button and the periodic refresh.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { fetchDayAhead } from './entsoe.js';
import { SPOT_CALENDAR } from './pricing.js';

const logger = createLogger({ name: 'spot' });

export const SPOT_PRICES_UPDATED_TRIGGER = 'spot_prices_updated';

// What the last successful refresh saw, for the dashboard widget.
export const lastRefresh = { at: null, count: 0 };

export class MissingTokenError extends Error {
  constructor() {
    super('No ENTSO-E token configured');
    this.name = 'MissingTokenError';
  }
}

/**
 * Fetch the day-ahead prices and publish them in the calendar.
 * @param {{ notify?: boolean, now?: Date, fetchImpl?: typeof fetch }} options
 *   `notify` fires the scene trigger when the prices changed. A scene action
 *   passes false: firing an event from an action could loop through a scene.
 * @returns {{ count: number, changed: boolean, min: number|null, max: number|null }}
 */
export async function refreshSpotPrices(gladys, config, { notify = true, now, fetchImpl } = {}) {
  if (!config.entsoe_token) {
    throw new MissingTokenError();
  }
  const entries = await fetchDayAhead(config.entsoe_token, now, fetchImpl);
  if (entries.length === 0) {
    throw new Error('ENTSO-E returned no price');
  }
  // 2,000 entries per call at most (the SDK limit).
  let changed = false;
  for (let i = 0; i < entries.length; i += 2000) {
    const result = await gladys.publishEnergyCalendar(SPOT_CALENDAR, entries.slice(i, i + 2000));
    changed ||= result.changed_from !== null;
  }
  const prices = entries.map((entry) => entry.price);
  const summary = {
    count: entries.length,
    changed,
    min: Math.min(...prices),
    max: Math.max(...prices),
  };
  lastRefresh.at = new Date().toISOString();
  lastRefresh.count = entries.length;
  logger.info(`Spot calendar refreshed: ${summary.count} slots, changed=${changed}`);
  if (notify && changed) {
    await gladys.publishSceneEvent(SPOT_PRICES_UPDATED_TRIGGER, {
      slots: summary.count,
      lowest_price: Math.round(summary.min * 1e5) / 1e5,
      highest_price: Math.round(summary.max * 1e5) / 1e5,
      has_negative: summary.min < 0 ? 'yes' : 'no',
    });
  }
  return summary;
}
