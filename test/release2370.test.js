// 2.37.0: shortcuts on the Climate page: a light, switch, fan or shade, chosen in Settings → Climate & Weather.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile, CLIMATE_SC_MAX} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {isLockedAct} from '../src/core/lock.js';
import {renderClimate, climateBlocks, climatePicker} from '../src/ui/climate.js';
import {pickerSheet, menuSheet} from '../src/ui/sheets.js';
import {menuAll} from './am-pages.js';

const s = (state, attributes = {}) => ({state, attributes});
const states = {
  'climate.den': s('heat', {friendly_name: 'Den', current_temperature: 68, temperature: 70, hvac_modes: ['off', 'heat']}),
  'fan.den_fan': s('on', {friendly_name: 'Den Fan', supported_features: 1}),
  'cover.den_shade': s('closed', {friendly_name: 'Den Shade', device_class: 'shade', supported_features: 3}),
  'cover.garage': s('closed', {friendly_name: 'Garage Door', device_class: 'garage', supported_features: 3}),
  'light.den_lamp': s('off', {friendly_name: 'Den Lamp'}),
  'switch.den_heater': s('off', {friendly_name: 'Den Heater'}),
  'script.bedtime': s('off', {friendly_name: 'Bedtime'}),
};
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(states).map(entity_id => ({entity_id, area_id: 'den'})), states});
const prof = (x = {}) => normalizeProfile({...defaultProfile('d'), room: 'den', ...x});
const ctx = (x = {}, name = 'wide', more = {}) => ({m, p: prof(x), layout: {name}, arrange: null, states, units: {}, climateUi: {}, ...more});
const card = html => html.split('data-key="csc"')[1]?.split('</section>')[0] || '';

test('none by default: the Climate page looks as it did', () => {
  assert.deepEqual(prof().climateShortcuts, []);
  assert.equal(card(renderClimate(ctx())), '');
  assert.ok(!climateBlocks(ctx()).std.flat().includes('card.csc'));
});

test('a shortcut is a small button that taps on and off, with its room under its name', () => {
  const html = card(renderClimate(ctx({climateShortcuts: ['fan.den_fan', 'cover.den_shade', 'light.gone']})));
  assert.match(html, /class="sc on" data-act="run" data-hold="fan.den_fan" data-sec="climate-sc"/);
  assert.match(html, /<b>Shade<\/b><small>Den<\/small>|<b>Den Shade<\/b><small>Den<\/small>/);
  assert.doesNotMatch(html, /light\.gone/, 'one Home Assistant no longer has is left out');
  assert.equal(climateBlocks(ctx({climateShortcuts: ['fan.den_fan']})).std.flat().at(-1), 'card.csc', 'last, under the rooms');
});

test('the picker offers only lights, switches, fans and shades, never a garage door or a script', () => {
  const html = pickerSheet(m, [], null, 'den', climatePicker(ctx()), false) + pickerSheet(m, [], null, 'g', climatePicker(ctx()), false) + pickerSheet(m, [], null, 'bed', climatePicker(ctx()), false);
  for (const id of ['fan.den_fan', 'cover.den_shade', 'light.den_lamp', 'switch.den_heater']) assert.match(html, new RegExp(`data-id="${id}"`), id);
  for (const id of ['cover.garage', 'script.bedtime', 'climate.den']) assert.doesNotMatch(html, new RegExp(`data-id="${id}"`), id);
  assert.match(pickerSheet(m, [], 'Fans', '', climatePicker(ctx({climateShortcuts: ['fan.den_fan']})), false), /Climate favorites[\s\S]*<b>1<\/b> of up to 8[\s\S]*data-g="Lights"/);
});

test('saved per display, cleaned, exported, and locked by the interface lock', () => {
  const ids = Array.from({length: 12}, (_, i) => `light.l${i}`);
  assert.deepEqual(prof({climateShortcuts: [...ids, 'script.x', 'cover.a', 'cover.a', 7]}).climateShortcuts.length, CLIMATE_SC_MAX);
  assert.deepEqual(prof({climateShortcuts: ['script.x', 'cover.a', 'cover.a']}).climateShortcuts, ['cover.a']);
  const p = prof({climateShortcuts: ['fan.den_fan']});
  const next = planImport(readSettings(exportSettings(p)).file, prof(), {entity: () => true, area: () => true, device: () => true}).profile;
  assert.deepEqual(next.climateShortcuts, ['fan.den_fan']);
  assert.ok(isLockedAct('climate-sc-add') && isLockedAct('climate-sc-arrange'));
});

test('held, one can be removed from Climate or moved', () => {
  const html = menuAll(ctx({climateShortcuts: ['fan.den_fan']}), {type: 'item', id: 'fan.den_fan', section: 'climate-sc', haName: 'Den Fan'});
  assert.match(html, /In Climate favorites/);
  assert.match(html, /Remove from Climate/);
});
