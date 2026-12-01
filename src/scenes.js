// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`). The trigger `spot_prices_updated`
// is fired by src/spot.js; an action never fires it (it could loop).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshSpotPrices } from './spot.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_spot_prices(gladys, { config }) {
    logger.info('Scene action refresh_spot_prices');
    const { count, min, max } = await refreshSpotPrices(gladys, config, { notify: false });
    return { slots: count, lowest_price: min, highest_price: max };
  },
};
