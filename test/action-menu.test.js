// 4.1.0: the Action Menu. Press and hold (or right-click) anything for its grouped menu: the Favorites star in its header, Controls,
// Device options, Organization (with its own pages), Behavior and More; a light's Color & effects page; scopes for Rename and Hide.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ha} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile, createProfileStore} from '../src/core/profiles.js';
import {menuSheet, lightSheet} from '../src/ui/sheets.js';
import {favStar, amChevrons, amSwitch, amRow} from '../src/ui/actionmenu.js';
import {favApply, favUndo, favFullText, favEligible, FAV_MAX} from '../src/core/favorites.js';
import {isLockedAct, isLockedHold} from '../src/core/lock.js';
import {CSS} from '../src/ui/styles.js';
import {menuAll} from './am-pages.js';

const m = buildModel(ha);
const prof = (x = {}) => normalizeProfile({...defaultProfile('d', 'den'), ...x});
const ctx = (x = {}, extra = {}) => ({m, p: prof(x), states: ha.states || {}, issues: [], now: new Date(), arrange: null, hassUrl: u => u, layout: {name: 'wide'}, ...extra});
const L = Object.values(m.entities).find(e => e.kind === 'light' && e.room);
const menu = (c, s = {}) => menuSheet(c, {type: 'item', id: L.id, section: `room:${L.room}`, haName: L.name, ...s});
const src = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');

test('favorites: add and remove keep the order, refuse past the limit, and undo puts it back where it was', () => {
  assert.equal(FAV_MAX, 24);
  assert.deepEqual(favApply(['a', 'b'], 'c', true), {list: ['a', 'b', 'c'], changed: true, full: false});
  assert.deepEqual(favApply(['a', 'b'], 'a', true).changed, false, 'already there: nothing changes');
  assert.deepEqual(favApply(['a', 'b', 'c'], 'b', false).list, ['a', 'c']);
  const full = Array.from({length: 24}, (_, i) => `s${i}`);
  assert.deepEqual(favApply(full, 'x', true), {list: full, changed: false, full: true});
  assert.equal(favFullText(24), 'There’s room for 24 favorites. Remove one first.');
  assert.deepEqual(favUndo(['a', 'b', 'c'], 'b', false), {id: 'b', on: true, at: 1});
  assert.deepEqual(favApply(['a', 'c'], 'b', true, {at: 1}).list, ['a', 'b', 'c'], 'undo returns it to its place');
  assert.ok(favEligible(m, L.id, []), 'a light can be a favorite');
});

test('the star: outline until it is a favorite, then gold; labels and tooltip say exactly what a tap does', () => {
  const off = favStar('light.x', false, 'Desk Lamp'), on = favStar('light.x', true, 'Desk Lamp');
  assert.match(off, /class="am-star" data-act="fav" data-stay data-id="light\.x" data-scope="home" data-on="0" aria-pressed="false" aria-label="Add Desk Lamp to Favorites" data-tip="Add to Favorites"/);
  assert.match(on, /class="am-star on"[^>]*aria-pressed="true" aria-label="Remove Desk Lamp from Favorites" data-tip="Remove from Favorites"/);
  assert.match(CSS, /\.am-star\.on/);
  assert.match(CSS, /#fbc56b/); assert.match(CSS, /#9a6204/, 'its gold in the light theme');
});

test('the menu: header with name, room and state and the star; groups in order; no empty group', () => {
  const html = menu(ctx());
  assert.match(html, /<div class="sheet-h am-head">/);
  assert.match(html, /data-act="fav"/);
  const order = ['Controls', 'Organization', 'Behavior', 'More'].map(g => html.indexOf(`>${g}</div>`));
  assert.ok(order.every(i => i > 0), 'each group is there');
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'in the approved order');
  assert.doesNotMatch(html, />Device options<\/div>/, 'a light has none here: no empty group');
  assert.match(html, /<div class="am-foot"><b>Action Menu<\/b><button class="menu-id"/);
});

test('a chevron only where a page opens: Rename, Appearance, Move, Hide; never on a switch, slider or action', () => {
  const html = menu(ctx());
  for (const v of ['appearance', 'move', 'hide']) assert.match(html, new RegExp(`data-act="am-sub" data-v="${v}"[^]*?am-chev`), v);
  assert.match(html, /data-act="rename"[^]*?am-chev/);
  for (const sw of html.match(/<button class="gn gsw"[^]*?<\/button>/g) || []) assert.doesNotMatch(sw, /am-chev/);
  assert.doesNotMatch(amRow('toggle', 'power', 'Turn on'), /am-chev/);
  assert.doesNotMatch(amSwitch('ask-first', 'shield', 'Ask first', false), /am-chev/);
  // A legacy menu's drill rows get one; its actions don't.
  const legacy = amChevrons('<button class="gn" data-act="rename" data-id="x">Rename</button><button class="gn" data-act="toggle" data-id="x">On</button>');
  assert.match(legacy, /data-act="rename"[^]*?am-chev[^]*data-act="toggle"/);
  assert.equal((legacy.match(/am-chev/g) || []).length, 1);
});

test('Organization’s pages hold what they did before; Back returns to the menu', () => {
  const all = menuAll(ctx(), {type: 'item', id: L.id, section: `room:${L.room}`, haName: L.name});
  for (const act of ['icon-open', 'place-open', 'move', 'hide-item']) assert.match(all, new RegExp(`data-act="${act}"`), act);
  assert.match(menu(ctx(), {sub: 'hide'}), /am-subhead/);
  assert.match(src, /case 'sheet-back':\s*if \(\(this\._sheet\?\.type === 'item' \|\| this\._sheet\?\.type === 'source'\) && \(this\._sheet\.sub \|\| this\._sheet\.renaming\)\)/);
});

test('Interface lock: no star, no Organization or Behavior, only what the thing does and More', () => {
  const html = menu(ctx({locked: true}));
  assert.doesNotMatch(html, /data-act="fav"/);
  assert.doesNotMatch(html, />Organization<|>Behavior</);
  assert.match(html, /Interface lock is on/);
  for (const a of ['fav', 'hide-all', 'alias-save', 'alloff-toggle', 'lon-exclude', 'son-exclude']) assert.ok(isLockedAct(a), a);
  assert.ok(!isLockedAct('am-sub') && !isLockedAct('copy-id'), 'looking changes nothing');
  assert.ok(isLockedHold('tile.wx') && isLockedHold('tile.in'));
});

test('Rename: This display for everyone; administrators also every display of the login, and Home Assistant when it is registered', () => {
  const user = menu(ctx(), {renaming: true});
  assert.match(user, /data-alias-input/);
  assert.doesNotMatch(user, /name="am-scope"/, 'one choice: nothing to pick');
  const admin = menu(ctx({}, {admin: true, userName: 'Kiosk'}), {renaming: true, haRenamable: true});
  assert.match(admin, /value="local" checked/);
  assert.match(admin, /value="all"[^]*Every display signed in as Kiosk/);
  assert.match(admin, /value="ha"[^]*Home Assistant &amp; every display/);
  assert.match(admin, /data-act="alias-save"/);
  assert.match(src, /if \(scope === 'all'\) return this\._aliasAll\(/);
  assert.match(src, /_aliasAll\(id, name\) \{\s*if \(!this\._hass\.user\?\.is_admin \|\| this\._profile\.locked\)/);
});

test('Hide on every display of the login: administrators only, and only with more than one display', () => {
  const one = menu(ctx({}, {admin: true, displayCount: 1}), {sub: 'hide'}), two = menu(ctx({}, {admin: true, displayCount: 3, userName: 'Kiosk'}), {sub: 'hide'});
  assert.doesNotMatch(one, /hide-all/);
  assert.match(two, /data-act="hide-all"[^]*Hide on every display signed in as Kiosk[^]*on 3 displays/);
  assert.doesNotMatch(menu(ctx({}, {displayCount: 3}), {sub: 'hide'}), /hide-all/, 'not for others');
});

test('a light’s controls in the menu: Power switch, Brightness slider, and its Color & effects page', () => {
  const html = menu(ctx());
  assert.match(html, /<button class="gn gsw" data-act="toggle"[^>]*role="switch"/);
  const hued = Object.values(m.entities).find(e => e.kind === 'light' && e.hue && e.available !== false);
  if (hued) assert.equal((menuSheet(ctx(), {type: 'item', id: hued.id, section: `room:${hued.room}`, haName: hued.name}).match(/data-act="color"/g) || []).length, 1, 'one Color & effects row');
  if (L.dimmable) assert.match(html, /class="gn am-ctl am-range" data-vs="[^"]+"[^>]*role="slider"[^>]*aria-valuenow=/);
});

const lamp = {id: 'light.desk', kind: 'light', name: 'Desk', room: 'den', available: true, on: true, dimmable: true, brightness: 60, hue: true, colorMode: 'hs', hs: [30, 60],
  kelvinRange: [2200, 6500], kelvin: 3000, effects: ['Solid', 'Rainbow', 'Candle'], effect: 'Rainbow'};
const lm = {...m, entities: {...m.entities, [lamp.id]: lamp}, rooms: {...m.rooms, den: {id: 'den', name: 'Den'}}};
const lc = (x = {}) => ({m: lm, p: prof(x)});

test('Color & effects: wheel, then swatches each with a star, then Brightness, Hue, Saturation; whites only in the light’s range', () => {
  const html = lightSheet(lamp, lc());
  assert.match(html, /class="am-wheel"/);
  const swatches = html.match(/class="am-swatch"/g) || [], stars = html.match(/am-star am-swstar/g) || [];
  assert.ok(swatches.length >= 6); assert.equal(stars.length, swatches.length, 'one star per swatch');
  const b = html.indexOf('>Brightness<'), h = html.indexOf('>Hue<'), s = html.indexOf('>Saturation<');
  assert.ok(b > 0 && b < h && h < s, 'Brightness, then Hue, then Saturation');
  const ks = [...html.matchAll(/data-act="kelvin"[^>]*data-k="(\d+)"/g)].map(x => +x[1]);
  assert.ok(ks.length && ks.every(k => k >= 2200 && k <= 6500), 'within its own range');
  assert.ok(ks.includes(2200) && ks.includes(6500), 'its ends too');
  assert.match(html, /data-act="ltab"[^]*Presets &amp; effects/);
});

test('Presets & effects: one row each, the name applies and the star only stars; no Add to Favorites rows; Active marked', () => {
  const html = lightSheet(lamp, lc({shortcuts: ['lfx.desk__candle']}), {tab: 'effects'});
  const rows = html.match(/<div class="am-fx">/g) || [];
  assert.equal(rows.length, 3);
  assert.match(html, /class="am-fxapply on" data-act="effect" data-id="light\.desk" data-v="Rainbow"[^]*?Active/);
  assert.match(html, /data-act="fav" data-stay data-id="lfx\.desk__candle"[^>]*aria-pressed="true"/);
  assert.doesNotMatch(html, /Add to (Home )?Favorites</);
  assert.doesNotMatch(html, /am-fxapply[^>]*>[^]*?am-chev/, 'applying is not a page');
  assert.doesNotMatch(lightSheet(lamp, lc({locked: true}), {tab: 'effects'}), /data-act="fav"/, 'no star while locked');
});

test('a thermostat’s menu: its setpoint as a slider in degrees, its modes, Fan & presets, history and settings', () => {
  const t = Object.values(m.entities).find(e => e.kind === 'climate' && e.available !== false);
  const html = menuSheet(ctx(), {type: 'item', id: t.id, section: 'thermostats', haName: t.name});
  assert.match(html, new RegExp(`class="gn am-ctl am-range" data-vs="${t.id.replace('.', '\\.')}" data-unit="temp" data-min="${t.min}" data-max="${t.max}" data-step="${t.step}"[^>]*role="slider"`));
  assert.match(html, /aria-label="(Set temperature|Heat to|Cool to)"/);
  assert.match(html, /data-act="hvac"/);
  assert.match(html, /Climate &amp; Weather settings|Climate & Weather settings/);
  if (t.fanModes.length > 1 || t.presetModes.length) {
    assert.match(html, /data-act="am-sub" data-v="climfan"/);
    const fan = menuSheet(ctx(), {type: 'item', id: t.id, section: 'thermostats', haName: t.name, sub: 'climfan'});
    assert.match(fan, t.fanModes.length > 1 ? /data-act="fanmode"/ : /data-act="climpreset"/);
  }
  const src = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /_amUnitSet\(e, unit, w, val\) \{[\s\S]*?this\._setpointLater\(e\.id, \{\[w \|\| 'target'\]: v\}\)/, 'a setpoint waits and sends like − and +');
  assert.match(src, /if \(unit === 'kelvin'\) return this\._act\(\{dataset: \{act: 'kelvin'/, 'white goes through Kelvin and its Ask first');
});

test('every display of the login: patchAll changes only what it’s asked, on each display, and says when Home Assistant missed it', async () => {
  const memory = (o = {}) => { const mm = new Map(Object.entries(o)); return {getItem: k => mm.get(k) ?? null, setItem: (k, v) => mm.set(k, v)}; };
  const a = normalizeProfile({...defaultProfile('a'), name: 'Hall', updatedAt: 5}), b = normalizeProfile({...defaultProfile('b'), name: 'Den', aliases: {'light.x': 'Old'}, updatedAt: 5});
  const gone = normalizeProfile({...defaultProfile('c'), name: 'Deleted display', updatedAt: 5});
  const server = {value: {v: 1, displays: {a, b, c: gone}, household: null}, down: false, async sendMessagePromise(msg) {
    if (this.down) throw new Error('offline');
    if (msg.type.endsWith('get_user_data')) return {value: structuredClone(this.value)};
    this.value = structuredClone(msg.value); return null;
  }};
  const store = createProfileStore({connection: server, local: memory({'pg-dash:display-id': 'a'}), now: () => 100});
  await store.load();
  const r = await store.patchAll(p => (p.aliases?.['light.x'] === 'New' ? null : {aliases: {...p.aliases, 'light.x': 'New'}}));
  assert.deepEqual([r.changed, r.synced, r.fresh], [2, true, true]);
  assert.equal(server.value.displays.a.aliases['light.x'], 'New');
  assert.equal(server.value.displays.b.aliases['light.x'], 'New');
  assert.equal(server.value.displays.b.name, 'Den', 'nothing else changes');
  assert.equal(server.value.displays.c.aliases['light.x'], undefined, 'a deleted display is left alone');
  server.down = true;
  const off = await store.patchAll(p => ({hidden: {lights: ['light.x']}}));
  assert.deepEqual([off.synced, off.fresh], [false, false], 'saved here only: the card says so');
});

test('favorites are saved before anything says so; the toast names where; Undo is the opposite change', () => {
  const f = src.slice(src.indexOf('  async _fav('), src.indexOf('  _sameUserDisplays()'));
  assert.ok(f.length > 100, 'the star’s handler');
  assert.ok(f.indexOf('await') < f.indexOf('added to'), 'saved, then the notice');
  assert.match(f, /favFullText\(/);
  assert.match(f, /sync pending/);
  assert.match(f, /Shared camera favorites/);
  assert.match(f, /favUndo\(/);
  assert.match(f, /_favBusy/, 'a second tap while saving does nothing');
});

test('right-click and the keyboard’s menu key open the Action Menu; tooltips wait, and never come from a finger', () => {
  const cm = src.slice(src.indexOf("root.addEventListener('contextmenu'"), src.indexOf("root.addEventListener('pointerdown'"));
  assert.match(cm, /this\._openMenu\(held\.dataset\.tile \|\| held\.dataset\.hold, held\.dataset\.sec\)/);
  assert.match(src, /ev\.key === 'ContextMenu' \|\| \(ev\.key === 'F10' && ev\.shiftKey\)/);
  assert.match(src, /ev\.pointerType !== 'touch'\) show\(el\)/);
  assert.match(src, /\}, 250\);/);
  assert.match(src, /<div class="am-tip" id="am-tip" role="tooltip" hidden><\/div>/);
  assert.match(src, /<div id="toasts" role="status" aria-live="polite">/);
});

test('motion: the menu grows in only with Animation on, and not at all with reduced motion', () => {
  assert.match(CSS, /@keyframes am-in/);
  assert.match(CSS, /prefers-reduced-motion:reduce[^{]*\{[^}]*am-sheet/);
});

test('no demo pieces: no Tools page, no outside scripts or icon library', () => {
  const am = fs.readFileSync(new URL('../src/ui/actionmenu.js', import.meta.url), 'utf8') + fs.readFileSync(new URL('../src/ui/actionmenu-styles.js', import.meta.url), 'utf8');
  assert.doesNotMatch(am, /lucide|cdn\.|https?:\/\//i);
  assert.doesNotMatch(src, /PG Action Menu/);
  assert.doesNotMatch(am, /PG Action Menu|data-page="tools"/);
});
