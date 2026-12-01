// -----------------------------------------------------------------------------
// Pure price computations of the Mega contracts. No I/O here: the spot prices
// are handed in, so every function is deterministic (Gladys retries a delegated
// pricing request and expects the same answer).
// -----------------------------------------------------------------------------

export const SPOT_CALENDAR = 'spot-be';
export const TEMPLATE_VARIABLE = 'mega-variable';
export const TEMPLATE_DYNAMIC = 'mega-dynamic';

export const QUARTER_MS = 15 * 60 * 1000;
export const HALF_HOUR_MS = 2 * QUARTER_MS;

const finiteOr = (value, fallback) => {
  const number = Number(value);
  return value === null || value === undefined || value === '' || !Number.isFinite(number)
    ? fallback
    : number;
};

/**
 * Read the numeric inputs of a contract template (they may arrive as strings).
 */
export function readInputs(inputs = {}) {
  return {
    energyPrice: finiteOr(inputs.energy_price, 0),
    coefficient: finiteOr(inputs.coefficient, 1),
    margin: finiteOr(inputs.margin, 0),
    vat: finiteOr(inputs.vat_percent, 0),
  };
}

const withVat = (price, vat) => price * (1 + vat / 100);

/** Price per kWh of a variable contract: the rate the user entered, VAT added. */
export function variableUnitPrice(inputs) {
  const { energyPrice, vat } = readInputs(inputs);
  return Math.max(0, withVat(energyPrice, vat));
}

/**
 * Price per kWh of a dynamic contract for a spot price per kWh:
 * (coefficient x spot + margin), VAT added. Never below zero: Gladys refuses a
 * negative cost, so a negative spot price is priced at zero, not as a credit.
 */
export function dynamicUnitPrice(spotPerKwh, inputs) {
  const { coefficient, margin, vat } = readInputs(inputs);
  return Math.max(0, withVat(coefficient * spotPerKwh + margin, vat));
}

/**
 * Index the quarter-hour entries of the spot calendar by start (ms).
 * @param {{ starts_at: string, value: string | number }[]} entries
 */
export function indexSpot(entries) {
  const byStart = new Map();
  for (const entry of entries) {
    const price = Number(entry.value);
    const start = Date.parse(entry.starts_at);
    if (Number.isFinite(price) && Number.isFinite(start)) {
      byStart.set(start, price);
    }
  }
  return byStart;
}

/**
 * Average spot price over [startMs, startMs + durationMs), or null when a
 * quarter-hour of the window is missing (never guess a price).
 */
export function averageSpot(spot, startMs, durationMs = HALF_HOUR_MS) {
  const slots = Math.round(durationMs / QUARTER_MS);
  let sum = 0;
  for (let i = 0; i < slots; i += 1) {
    const price = spot.get(startMs + i * QUARTER_MS);
    if (price === undefined) {
      return null;
    }
    sum += price;
  }
  return sum / slots;
}

/** Start (ms) of the quarter-hour containing `ms`. */
export const quarterStart = (ms) => Math.floor(ms / QUARTER_MS) * QUARTER_MS;
