// -----------------------------------------------------------------------------
// Delegated pricing of the Mega contracts (manifest `energy_contracts`).
// Gladys sends the half-hour intervals to price, the integration answers one
// cost per interval (the energy only). A throw makes Gladys retry later: an
// interval without a known price is never priced at zero.
// -----------------------------------------------------------------------------

import {
  HALF_HOUR_MS,
  QUARTER_MS,
  SPOT_CALENDAR,
  TEMPLATE_DYNAMIC,
  TEMPLATE_VARIABLE,
  averageSpot,
  dynamicUnitPrice,
  indexSpot,
  quarterStart,
  variableUnitPrice,
} from './pricing.js';

function assertKnownTemplate(contract) {
  if (contract.template_key !== TEMPLATE_VARIABLE && contract.template_key !== TEMPLATE_DYNAMIC) {
    throw new Error(`Unknown contract template: ${contract.template_key}`);
  }
}

/** onEnergyPrice: one cost per requested interval. */
export async function priceIntervals(gladys, { contract, intervals }) {
  assertKnownTemplate(contract);
  if (contract.template_key === TEMPLATE_VARIABLE) {
    const unit = variableUnitPrice(contract.inputs);
    return intervals.map(({ starts_at, kwh }) => ({
      starts_at,
      cost: kwh * unit,
      label: 'Variable',
    }));
  }
  if (intervals.length === 0) {
    return [];
  }
  const starts = intervals.map((interval) => Date.parse(interval.starts_at));
  const entries = await gladys.getEnergyCalendar(SPOT_CALENDAR, {
    from: new Date(Math.min(...starts)),
    to: new Date(Math.max(...starts) + HALF_HOUR_MS),
  });
  const spot = indexSpot(entries);
  return intervals.map(({ starts_at, kwh }, i) => {
    const average = averageSpot(spot, starts[i]);
    if (average === null) {
      throw new Error(`No spot price published for ${starts_at}: pricing postponed`);
    }
    return { starts_at, cost: kwh * dynamicUnitPrice(average, contract.inputs), label: 'Spot' };
  });
}

/** onEnergyCurrent: the price per kWh now, and the next one when known. */
export async function currentPrice(gladys, { contract }, now = Date.now()) {
  assertKnownTemplate(contract);
  if (contract.template_key === TEMPLATE_VARIABLE) {
    return { price: variableUnitPrice(contract.inputs), label: 'Variable' };
  }
  const slot = quarterStart(now);
  const entries = await gladys.getEnergyCalendar(SPOT_CALENDAR, {
    from: new Date(slot),
    to: new Date(slot + QUARTER_MS),
  });
  const spot = indexSpot(entries);
  const current = spot.get(slot);
  const next = spot.get(slot + QUARTER_MS);
  return {
    price: current === undefined ? null : dynamicUnitPrice(current, contract.inputs),
    valid_until: new Date(slot + QUARTER_MS),
    next_price: next === undefined ? null : dynamicUnitPrice(next, contract.inputs),
    label: 'Spot',
  };
}
