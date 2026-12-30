// 4.1.0: the Action Menu's administration: one setting of one item copied to every display of the login (and only that setting),
// Favorites added to or removed from every display, icons and device names in Home Assistant, the older menus grouped as approved,
// and sliders in kelvin and degrees. Fictional data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ha} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {menuSheet, lightSheet, iconSheet, favScopeSheet} from '../src/ui/sheets.js';
import {amLegacy, amUnitSlider} from '../src/ui/actionmenu.js';
import {SYNC_PROPS, syncPatch, syncUndo} from '../src/core/propsync.js';
import {sourceSheet} from '../src/ui/home.js';

const m = buildModel(ha);
const prof = (x = {}) => normalizeProfile({...defaultProfile('d', 'den'), ...x});
const ctx = (x = {}, extra = {}) => ({m, p: prof(x), states: ha.states || {}, issues: [], now: new Date(), arrange: null, hassUrl: u => u, layout: {name: 'wide'}, ...extra});
const admin = (x = {}) => ctx(x, {admin: true, displayCount: 3, userName: 'Sam'});
const L = Object.values(m.entities).find(e => e.kind === 'light' && e.room);
const menu = (c, s = {}) => menuSheet(c, {type: 'item', id: L.id, section: `room:${L.room}`, haName: L.name, ...s});
const src = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const run = (fn, list) => list.map(p => { const patch = fn(p); return patch ? {...p, ...patch} : p; });

test('every display: each property patches only its own list or map, only for that item, and leaves a matching display alone', () => {
  const a = prof({id: 'a', askFirst: ['x.other'], icons: {'x.other': 'fan'}, lightsIgnored: [], shortcuts: ['s1']});
  const b = prof({id: 'b', askFirst: [], icons: {}, lightsIgnored: [L.id], shortcuts: []});
  const c = prof({id: 'c', askFirst: [L.id], icons: {}, shortcuts: []});
  for (const [prop, value, field] of [['ask', true, 'askFirst'], ['icon', 'bulb', 'icons'], ['monitor', false, 'lightsIgnored'], ['fav', true, 'shortcuts'], ['name', 'Reading', 'aliases'], ['place', 'den', 'placed']]) {
    const tally = {changed: 0, same: 0, full: 0}, before = {};
    const out = run(syncPatch(prop, L.id, value, L, tally, before), [a, b, c]);
    for (const p of out) {
      assert.deepEqual(SYNC_PROPS[prop].get(p, L.id, L), value, `${prop} on ${p.id}`);
      for (const k of Object.keys(p)) if (k !== field) assert.deepEqual(p[k], [a, b, c].find(x => x.id === p.id)[k], `${prop} leaves ${k} alone on ${p.id}`);
    }
    assert.equal(tally.changed + tally.same, 3);
    if (prop === 'ask') { assert.equal(tally.same, 1, 'c already asked'); assert.deepEqual(out[0].askFirst, ['x.other', L.id], 'the others stay'); }
    if (prop === 'icon') assert.equal(out[0].icons['x.other'], 'fan', 'another item’s icon stays');
    // Undo: back where nobody has changed it since; a display changed since keeps its change
    const later = out.map(p => (p.id === 'b' ? {...p, ...SYNC_PROPS[prop].patch(p, L.id, prop === 'icon' ? 'fan' : prop === 'name' ? 'Mine' : prop === 'place' ? '' : !value, L)} : p));
    const undone = run(syncUndo(prop, L.id, value, L, before), later);
    for (const p of undone) if (p.id in before && p.id !== 'b') assert.deepEqual(SYNC_PROPS[prop].get(p, L.id, L), before[p.id], `${prop} undone on ${p.id}`);
    assert.deepEqual(SYNC_PROPS[prop].get(undone[1], L.id, L), SYNC_PROPS[prop].get(later[1], L.id, L), `${prop}: b’s own later change stays`);
  }
});

test('every display: All Off keeps an appliance’s and anything else’s lists as the switch does; a full display skips a favorite', () => {
  const p = prof({allOffSkip: [], allOffKeep: []});
  const held = SYNC_PROPS.alloff.patch(p, L.id, true, L);
  assert.deepEqual(held, {allOffSkip: [L.id], allOffKeep: []});
  assert.equal(SYNC_PROPS.alloff.patch({...p, ...held}, L.id, true, L), null);
  const full = prof({id: 'f', shortcuts: Array.from({length: 24}, (_, i) => `script.s${i}`)});
  const tally = {changed: 0, same: 0, full: 0};
  assert.equal(syncPatch('fav', L.id, true, L, tally)(full), null);
  assert.equal(tally.full, 1, 'counted as full, nothing written');
  assert.deepEqual(syncPatch('fav', L.id, false, L)({...full, shortcuts: [...full.shortcuts.slice(0, 23), L.id]}).shortcuts.length, 23, 'removing works on a full one');
});

test('the menu’s Every display page: administrators with more than one display; favorite add and remove, then the item’s own settings', () => {
  assert.doesNotMatch(menu(ctx()), /data-v="sync"/, 'not for everyone');
  assert.doesNotMatch(menu(ctx({}, {admin: true, displayCount: 1})), /data-v="sync"/, 'not with one display');
  assert.doesNotMatch(menu(admin({locked: true})), /data-v="sync"/, 'not with Interface lock on');
  assert.match(menu(admin()), /data-act="am-sub" data-v="sync"[\s\S]*?Every display/);
  const page = menu(admin(), {sub: 'sync'});
  assert.match(page, /Choose one setting to copy from this display to every display signed in as Sam/);
  assert.match(page, /data-act="prop-all"[^>]*data-prop="fav" data-on="1"[\s\S]*?Favorite on every display/);
  assert.match(page, /data-act="prop-all"[^>]*data-prop="fav" data-on="0"[\s\S]*?Remove from every display/);
  for (const prop of ['name', 'icon', 'alloff', 'monitor']) assert.match(page, new RegExp(`data-prop="${prop}"`), prop);
  assert.doesNotMatch(page, /data-prop="(reorder|move)"/, 'reordering stays each display’s own');
  assert.match(page, /Reordering stays each display’s own/);
  assert.match(src, /case 'prop-all': return this\._propAll\(el\.dataset\.prop, el\.dataset\.fid \|\| id, el\.dataset\.on != null \? el\.dataset\.on === '1' : undefined\)/);
  assert.match(src, /async _propAll\(prop, id, given\) \{\s*if \(!this\._hass\.user\?\.is_admin \|\| this\._profile\.locked\) return/);
});

test('Favorites on every display: from the Favorites card, each favorite opens its Every display page', () => {
  const s = L;   // the fixture has no scripts: a light is a favorite too
  const html = favScopeSheet(admin({shortcuts: [s.id]}));
  assert.match(html, new RegExp(`data-act="fav-scope-item" data-id="${s.id.replace('.', '\\.')}"`));
  assert.match(html, /Other settings stay as they are/);
  assert.match(src, /case 'fav-scope-item': \{[\s\S]*?sub: 'sync'/);
});

test('Change icon: where it goes first, for administrators; Home Assistant takes mdi: icons only and asks before it writes', () => {
  assert.doesNotMatch(iconSheet(ctx(), {id: L.id}), /am-scope/);
  const html = iconSheet(admin(), {id: L.id, haRenamable: true});
  assert.match(html, /value="local" checked[\s\S]*value="all"[\s\S]*value="ha"/);
  assert.doesNotMatch(iconSheet(admin(), {id: L.id, haRenamable: false}), /value="ha"/);
  assert.match(src, /if \(v && !v\.startsWith\('mdi:'\)\) return this\._toast\('Home Assistant takes its own icons only/);
  assert.match(src, /haIcon: \{id, v\}/);
  assert.match(src, /type: 'config\/entity_registry\/update', entity_id: id, icon: v \|\| null/);
  assert.doesNotMatch(src, /new_entity_id/, 'entity IDs are never changed');
});

test('Rename in Home Assistant: its device can take the name too; the device keeps its ID; a refusal is reported', () => {
  const html = menu(admin(), {renaming: true, haRenamable: true, haDevice: {id: 'dev1', name: 'Hue bulb'}});
  assert.match(html, /data-am-device value="dev1"[\s\S]*Also rename its device/);
  assert.doesNotMatch(menu(admin(), {renaming: true, haRenamable: false, haDevice: {id: 'dev1', name: 'x'}}), /data-am-device/);
  assert.match(src, /type: 'config\/device_registry\/update', device_id: device, name_by_user: name/);
  assert.match(src, /its device kept its old name \(Home Assistant refused it\)/);
});

test('the older menus grouped as approved: rows sorted by what they do, descriptions under the label, the Action Menu’s foot', () => {
  const legacy = '<div class="sheet-h"><h2>Card</h2></div><div class="actions-list"><button class="gn" data-act="add-sc"><span class="st">i</span>Add favorites<span>Scripts, scenes, lights &amp; more</span></button><button class="gn" data-act="home-arrange"><span class="st">i</span>Move<span>On Home</span></button><button class="gn" data-act="set-open" data-v="home"><span class="st">i</span>Home Page settings<span></span></button></div>';
  const out = amLegacy(legacy, 'Administrator');
  assert.match(out, /Controls<\/div><div class="actions-list am-grp"><button class="gn" data-act="add-sc"><span class="st">i<\/span><span class="am-l">Add favorites<small>Scripts/);
  assert.match(out, /Organization<\/div>[\s\S]*?<span class="am-l">Move<\/span><span class="am-v">On Home<\/span>/);
  assert.match(out, /More<\/div>[\s\S]*?Home Page settings/);
  assert.match(out, /<div class="am-foot"><b>Action Menu<\/b>Administrator<\/div>$/);
  const odd = '<div class="actions-list"><div class="x">not a row</div></div>';
  assert.ok(amLegacy(odd).startsWith(odd), 'a list with anything but rows is left as it was');
});

test('sliders in real units: white temperature in kelvin, a thermostat’s setpoint in degrees; sent once let go, keyboard too', () => {
  const html = amUnitSlider('light.x', 'White temperature', {unit: 'kelvin', value: 4000, min: 2000, max: 6000, step: 50, text: '4000 K'});
  assert.match(html, /data-unit="kelvin" data-min="2000" data-max="6000" data-step="50"[^>]*role="slider" tabindex="0" aria-label="White temperature" aria-valuemin="2000" aria-valuemax="6000" aria-valuenow="4000" aria-valuetext="4000 K" style="--v:0\.5000/);
  const W = Object.values(m.entities).find(e => e.kind === 'light' && e.kelvinRange);
  if (W) assert.match(lightSheet(W, ctx(), {}), /data-unit="kelvin"[\s\S]*?am-whites/, 'the usual whites stay as quick picks');
  assert.match(src, /if \(g\.vs && g\.unit\) \{\s*this\._drag = false;\s*if \(g\.val != null\) this\._amUnitSet/);
  assert.match(src, /if \(el\.dataset\.unit\) \{/);
  assert.match(src, /_amSnap\(g, raw\) \{/);
});

test('Outside’s Action Menu: its source as a page, Forecast, settings, Move and Hide where Home can move it', () => {
  const html = sourceSheet(ctx(), 'out');
  assert.match(html, /am-head[\s\S]*Controls[\s\S]*data-v="pick"[\s\S]*Device options[\s\S]*Climate &amp; Weather settings|am-head[\s\S]*Controls[\s\S]*data-v="pick"[\s\S]*Device options[\s\S]*Climate & Weather settings/);
  assert.doesNotMatch(sourceSheet(ctx(), 'out', {page: true}), /home-arrange|hide-item/, 'the Weather page’s own hero stays put');
  assert.match(sourceSheet(ctx(), 'out', {sub: 'pick'}), /data-act="source" data-k="weather" data-v=""[^>]*aria-pressed/);
});
