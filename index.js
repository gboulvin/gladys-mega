// -----------------------------------------------------------------------------
// Entry point of the Mega integration: SDK wiring only. The logic lives in
// src/ (pricing, ENTSO-E spot prices, contracts, scenes, widgets).
// Handlers are registered BEFORE connect().
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { ACTIONS } from './src/actions.js';
import { normalizeConfig } from './src/config.js';
import { currentPrice, priceIntervals } from './src/contracts.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { MissingTokenError, refreshSpotPrices } from './src/spot.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
let config = normalizeConfig();
let timer = null;

// Mega has no device of its own: contracts are priced, not paired.
gladys.onScanRequest(async () => {
  await gladys.publishDiscoveredDevices([]);
});

// Delegated pricing of the contract templates declared in the manifest.
gladys.onEnergyPrice((request) => priceIntervals(gladys, request));
gladys.onEnergyCurrent((request) => currentPrice(gladys, request));

for (const [key, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(key, () => handler(gladys, { config }));
}
for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(gladys, { fields, config }));
}
for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config }),
  );
}

async function periodicRefresh() {
  try {
    await refreshSpotPrices(gladys, config);
    refreshWidgets(gladys);
  } catch (err) {
    if (!(err instanceof MissingTokenError)) {
      // The error message never carries the token (see src/entsoe.js).
      logger.error(`Spot price refresh failed: ${err.message}`);
    }
  }
}

function restartTimer() {
  clearInterval(timer);
  timer = setInterval(periodicRefresh, config.refresh_minutes * 60_000);
}

gladys.onConfigUpdated(async (newConfig) => {
  config = normalizeConfig(newConfig);
  restartTimer();
  await periodicRefresh();
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    restartTimer();
    await periodicRefresh();
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, prüfen Sie die Logs der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.on('disconnected', () => clearInterval(timer));
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  clearInterval(timer);
});

logger.info('Starting the Mega integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
