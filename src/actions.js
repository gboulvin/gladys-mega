// Manifest actions (buttons of the Configuration screen), keyed by `key`.

import { MissingTokenError, refreshSpotPrices } from './spot.js';

export const ACTIONS = {
  async refresh_spot_prices(gladys, { config }) {
    try {
      const { count, min, max } = await refreshSpotPrices(gladys, config);
      return {
        en: `${count} slots published (${(min * 100).toFixed(2)} to ${(max * 100).toFixed(2)} c€/kWh).`,
        fr: `${count} créneaux publiés (de ${(min * 100).toFixed(2)} à ${(max * 100).toFixed(2)} c€/kWh).`,
        de: `${count} Intervalle veröffentlicht (${(min * 100).toFixed(2)} bis ${(max * 100).toFixed(2)} c€/kWh).`,
        es: `${count} intervalos publicados (de ${(min * 100).toFixed(2)} a ${(max * 100).toFixed(2)} c€/kWh).`,
      };
    } catch (err) {
      if (err instanceof MissingTokenError) {
        return {
          en: 'Enter your ENTSO-E token above, save, then try again.',
          fr: 'Saisissez votre jeton ENTSO-E ci-dessus, enregistrez, puis réessayez.',
          de: 'Geben Sie oben Ihren ENTSO-E-Token ein, speichern Sie und versuchen Sie es erneut.',
          es: 'Introduzca arriba su token ENTSO-E, guarde y vuelva a intentarlo.',
        };
      }
      throw err;
    }
  },
};
