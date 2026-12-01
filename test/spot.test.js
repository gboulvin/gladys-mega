import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { ACTIONS } from '../src/actions.js';
import { normalizeConfig } from '../src/config.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { MissingTokenError, SPOT_PRICES_UPDATED_TRIGGER, refreshSpotPrices } from '../src/spot.js';
import { SPOT_STATUS_WIDGET, WIDGETS } from '../src/widgets.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ entsoe_token: 'token' });

const body = (
  price,
) => `<Period><timeInterval><start>2026-12-01T10:00Z</start><end>2026-12-01T11:00Z</end></timeInterval>
<resolution>PT60M</resolution><Point><position>1</position><price.amount>${price}</price.amount></Point></Period>`;
const fetchOf = (price) => async () => ({ ok: true, text: async () => body(price) });
const newGladys = () => createFakeGladys({ energyCalendars: { 'spot-be': [] } });

test('a refresh publishes the calendar and fires the trigger with declared keys only', async () => {
  const gladys = newGladys();
  const summary = await refreshSpotPrices(gladys, config, { fetchImpl: fetchOf(-20) });
  assert.equal(summary.count, 4);
  assert.equal(gladys.fake.energyCalendars['spot-be'].length, 4);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const { key, data } = gladys.fake.sceneEvents[0];
  assert.equal(key, SPOT_PRICES_UPDATED_TRIGGER);
  assert.equal(data.has_negative, 'yes');
  const trigger = manifest.scene_triggers.find((t) => t.key === key);
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const name of Object.keys(data)) {
    assert.ok(declared.includes(name), `data.${name} is not declared`);
  }
});

test('an unchanged refresh fires no second event', async () => {
  const gladys = newGladys();
  await refreshSpotPrices(gladys, config, { fetchImpl: fetchOf(50) });
  await refreshSpotPrices(gladys, config, { fetchImpl: fetchOf(50) });
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('without a token the refresh refuses', async () => {
  await assert.rejects(refreshSpotPrices(newGladys(), normalizeConfig()), MissingTokenError);
});

test('the scene action returns its declared outputs and fires no event', async () => {
  const gladys = newGladys();
  const realFetch = globalThis.fetch;
  globalThis.fetch = fetchOf(100);
  try {
    const outputs = await SCENE_ACTIONS.refresh_spot_prices(gladys, { fields: {}, config });
    const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
    assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
    assert.equal(outputs.slots, 4);
    assert.equal(gladys.fake.sceneEvents.length, 0, 'an action never fires a trigger');
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('the manifest action explains a missing token instead of failing', async () => {
  const message = await ACTIONS.refresh_spot_prices(newGladys(), { config: normalizeConfig() });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(message[lang]);
  }
});

test('the widget content is valid, with and without a token', async () => {
  const widget = WIDGETS[SPOT_STATUS_WIDGET];
  for (const cfg of [config, normalizeConfig()]) {
    const content = await widget.get(newGladys(), { settings: {}, config: cfg });
    assert.deepEqual(validateWidgetContent(content), []);
  }
});

test('the widget refresh button without a token reports it', async () => {
  await assert.rejects(
    WIDGETS[SPOT_STATUS_WIDGET].action(newGladys(), {
      actionKey: 'refresh',
      config: normalizeConfig(),
    }),
    /ENTSO-E token/,
  );
  await assert.rejects(
    WIDGETS[SPOT_STATUS_WIDGET].action(newGladys(), { actionKey: 'nope', config }),
    /Unknown widget action/,
  );
});
