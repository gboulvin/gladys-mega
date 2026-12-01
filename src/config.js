// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults mirror the manifest ones.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // ENTSO-E security token (free account). Without it, the dynamic contracts
  // cannot be priced from the integration's own spot prices.
  entsoe_token: '',
  // Minutes between two refreshes of the spot prices.
  refresh_minutes: 60,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const minutes = Number(raw.refresh_minutes ?? DEFAULT_CONFIG.refresh_minutes);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    entsoe_token: String(raw.entsoe_token ?? '').trim(),
    // Day-ahead prices change once a day: never poll faster than every 15 min.
    refresh_minutes: Number.isFinite(minutes) ? Math.max(15, minutes) : 60,
  };
}
