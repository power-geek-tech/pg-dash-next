// 3.0.0, item 55: hold a light's effect, preset or color swatch to add it to Home's Shortcuts, named after the light.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {fxId, resolveFx, isFxId} from '../src/core/lightfx.js';
import {lightSheet, menuSheet} from '../src/ui/sheets.js';
import {shortcutsCard} from '../src/ui/home.js';
import {itemName} from '../src/ui/arrange.js';

const s = (state, attributes = {}) => ({state, attributes});
const states = {
  'light.mias_desk_lamp': s('on', {friendly_name: 'Mias Room Desk Lamp', supported_color_modes: ['hs'], color_mode: 'hs', hs_color: [10, 90], effect_list: ['Solid', 'Rainbow', 'Fire 2012'], effect: 'Rainbow'}),
  'select.mias_desk_lamp_preset': s('Party', {friendly_name: 'Mias Room Desk Lamp Preset', options: ['Party', 'Calm']}),
  'light.den_lamp': s('on', {friendly_name: 'Den Lamp', supported_color_modes: ['onoff']}),
};
const ha = {
  floors: [], areas: [{area_id: 'mia', name: 'Mias Room'}, {area_id: 'den', name: 'Den'}],
  devices: [{id: 'd1', area_id: 'mia', name: 'Desk Lamp'}],
  entities: [{entity_id: 'light.mias_desk_lamp', device_id: 'd1', area_id: 'mia'}, {entity_id: 'select.mias_desk_lamp_preset', device_id: 'd1', area_id: 'mia'}, {entity_id: 'light.den_lamp', area_id: 'den'}],
  states,
};
const m = buildModel(ha);
const L = 'light.mias_desk_lamp';
const ctx = p => ({m, p: {...defaultProfile('test', 'mia'), ...p}, now: new Date(), use24: false, layout: {name: 'wide'}});

test('ids per light and setting, kept by the profile', () => {
  assert.equal(fxId(L, 'effect', 'Rainbow'), 'lfx.mias_desk_lamp__rainbow');
  assert.equal(fxId(L, 'preset', 'Party'), 'lps.mias_desk_lamp__party');
  assert.equal(fxId(L, 'color', 'Red'), 'lhs.mias_desk_lamp__red');
  assert.ok(isFxId('lfx.mias_desk_lamp__fire_2012'));
  const ids = ['lfx.mias_desk_lamp__rainbow', 'lps.mias_desk_lamp__party', 'lhs.mias_desk_lamp__red'];
  assert.deepEqual(normalizeProfile({...defaultProfile('t', 'mia'), shortcuts: ids}).shortcuts, ids);
});

test('resolved against what the light offers now, named light then setting', () => {
  const fx = m.fxItem('lfx.mias_desk_lamp__rainbow');
  assert.equal(fx.name, 'Mias Room Desk Lamp Rainbow');
  assert.equal(fx.value, 'Rainbow');
  assert.equal(fx.on, true);   // it's the effect running
  assert.equal(m.fxItem('lfx.mias_desk_lamp__fire_2012').value, 'Fire 2012');
  assert.equal(m.fxItem('lps.mias_desk_lamp__calm').sel, 'select.mias_desk_lamp_preset');
  assert.deepEqual([m.fxItem('lhs.mias_desk_lamp__blue').h, m.fxItem('lhs.mias_desk_lamp__blue').s], [222, 100]);
  // Not offered: an effect the light hasn't got, a color on a light without color, a light that's gone.
  assert.equal(m.fxItem('lfx.mias_desk_lamp__aurora'), null);
  assert.equal(m.fxItem('lhs.den_lamp__red'), null);
  assert.equal(m.fxItem('lfx.gone__rainbow'), null);
  assert.equal(itemName(m, 'lps.mias_desk_lamp__party'), 'Mias Room Desk Lamp Party');
  assert.equal(resolveFx(m.entities, 'lfx.mias_desk_lamp__rainbow', {'lfx.mias_desk_lamp__rainbow': 'Zach party'}).name, 'Zach party');
});

test('the light panel’s swatches, presets and effects hold; a tap still applies', () => {
  const fx = lightSheet(m.entities[L], ctx(), {tab: 'effects'});   // 4.1.0: Presets & effects, a page of the light's Action Menu
  assert.match(fx, /data-act="effect"[^>]*data-hold="lfx\.mias_desk_lamp__rainbow"/);
  assert.match(fx, /data-act="lpreset"[^>]*data-hold="lps\.mias_desk_lamp__calm"/);
  assert.match(lightSheet(m.entities[L], ctx(), {tab: 'color'}), /data-act="hs"[^>]*data-hold="lhs\.mias_desk_lamp__red"/);
});

test('held: Apply now, and the star for Home’s Favorites, lit once it’s there (4.1.0)', () => {
  const id = 'lfx.mias_desk_lamp__rainbow';
  const off = menuSheet(ctx(), {type: 'item', id, section: null, haName: 'Mias Room Desk Lamp Rainbow'});
  assert.match(off, /Mias Room Desk Lamp Rainbow/);
  assert.match(off, /data-act="fx-run"/);
  assert.match(off, /class="am-star" data-act="fav" data-stay data-id="lfx\.mias_desk_lamp__rainbow"[^>]*aria-pressed="false"[^>]*data-tip="Add to Favorites"/);
  assert.doesNotMatch(off, /Add to Home Favorites/, 'no row as well as the star');
  assert.doesNotMatch(off, /lfx\.mias_desk_lamp__rainbow<\/code>/);   // no made-up entity ID line
  const on = menuSheet(ctx({shortcuts: [id]}), {type: 'item', id, section: null, haName: 'x'});
  assert.match(on, /class="am-star on"[^>]*aria-pressed="true"[^>]*data-tip="Remove from Favorites"/);
  // On Home, its star takes it off.
  const home = menuSheet(ctx({shortcuts: [id]}), {type: 'item', id, section: 'shortcuts', haName: 'x'});
  assert.doesNotMatch(home, /Add to Home Favorites/);
  assert.match(home, /data-act="fav"[^>]*aria-pressed="true"/);
});

test('on Home: a shortcut that applies it, lit while running; gone settings don’t show', () => {
  const html = shortcutsCard(ctx({shortcuts: ['lfx.mias_desk_lamp__rainbow', 'lps.mias_desk_lamp__calm', 'lfx.mias_desk_lamp__aurora']}));
  assert.match(html, /class="sc on lit" data-act="fx-run"[^>]*data-id="lfx\.mias_desk_lamp__rainbow"/);
  assert.match(html, /aria-label="Mias Room Desk Lamp Rainbow"/);
  assert.match(html, /<b class="fx-n">Mias Room Desk Lamp<\/b><small class="fx-v">Rainbow<\/small>/);   // the light's name, the setting under it
  assert.match(html, /<small class="fx-v">Calm<\/small>/);
  // Renamed: just the new name.
  const named = buildModel(ha, {names: {'lfx.mias_desk_lamp__rainbow': 'Zach party'}});
  assert.match(shortcutsCard({...ctx({shortcuts: ['lfx.mias_desk_lamp__rainbow']}), m: named}), /<span class="fx-l">Zach party<\/span>/);
  assert.doesNotMatch(html, /aurora/);
});
