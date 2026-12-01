// -----------------------------------------------------------------------------
// Dashboard widget: state of the spot prices feeding the dynamic contracts.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { indexSpot, quarterStart, QUARTER_MS, SPOT_CALENDAR } from './pricing.js';
import { MissingTokenError, lastRefresh, refreshSpotPrices } from './spot.js';

const logger = createLogger({ name: 'widgets' });

export const SPOT_STATUS_WIDGET = 'spot_status';
const ACTIONS = { REFRESH: 'refresh' };

const fmt = (price) => `${(price * 100).toFixed(2)} c€/kWh`;

async function currentSpot(gladys, now = Date.now()) {
  const slot = quarterStart(now);
  try {
    const entries = await gladys.getEnergyCalendar(SPOT_CALENDAR, {
      from: new Date(slot),
      to: new Date(slot + QUARTER_MS),
    });
    return indexSpot(entries).get(slot) ?? null;
  } catch (err) {
    logger.warn(`Could not read the spot calendar: ${err.message}`);
    return null;
  }
}

export const WIDGETS = {
  [SPOT_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      const spot = await currentSpot(gladys);
      const items = [
        {
          label: {
            en: 'Spot price now',
            fr: 'Prix spot actuel',
            de: 'Aktueller Spotpreis',
            es: 'Precio spot actual',
          },
          icon: 'zap',
          value:
            spot === null
              ? { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' }
              : fmt(spot),
          color: spot === null ? WIDGET_COLORS.NEUTRAL : WIDGET_COLORS.INFO,
        },
        {
          label: {
            en: 'ENTSO-E token',
            fr: 'Jeton ENTSO-E',
            de: 'ENTSO-E-Token',
            es: 'Token ENTSO-E',
          },
          icon: 'key',
          value: config.entsoe_token
            ? { en: 'Set', fr: 'Renseigné', de: 'Gesetzt', es: 'Configurado' }
            : { en: 'Missing', fr: 'Absent', de: 'Fehlt', es: 'Falta' },
          color: config.entsoe_token ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.WARNING,
        },
      ];
      if (lastRefresh.at) {
        items.push({
          label: {
            en: 'Last refresh',
            fr: 'Dernière mise à jour',
            de: 'Letzte Aktualisierung',
            es: 'Última actualización',
          },
          icon: 'clock',
          value: lastRefresh.at.slice(0, 16).replace('T', ' ') + ' UTC',
          color: WIDGET_COLORS.NEUTRAL,
        });
      }
      return {
        ttl_seconds: 300,
        components: [
          { type: 'status', items },
          {
            type: 'button',
            label: {
              en: 'Refresh prices',
              fr: 'Actualiser les prix',
              de: 'Preise aktualisieren',
              es: 'Actualizar precios',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      try {
        const { count } = await refreshSpotPrices(gladys, config);
        return {
          en: `${count} price slots updated.`,
          fr: `${count} créneaux de prix mis à jour.`,
          de: `${count} Preisintervalle aktualisiert.`,
          es: `${count} intervalos de precio actualizados.`,
        };
      } catch (err) {
        if (err instanceof MissingTokenError) {
          throw new Error('Set the ENTSO-E token in the configuration first.', { cause: err });
        }
        throw err;
      }
    },
  },
};

export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
