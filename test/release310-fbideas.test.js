// 3.1.0, from a user's ideas: Add a card finds IDs, Security's lists can be hidden whole, live camera tiles fill, Up next fits
// what it can and keeps the when on a small tile, far events get a date, a camera from the page helper, and Ask before running.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {tileAddList} from '../src/ui/tiles.js';
import {menuSheet} from '../src/ui/sheets.js';
import {securityBlocks, renderSecurity, liveCameraCard} from '../src/ui/security.js';
import {itemName} from '../src/ui/arrange.js';
import {hidePatch} from '../src/core/arrange.js';
import {whenText} from '../src/core/time.js';
import {isLockedAct} from '../src/core/lock.js';
import {TILE_CSS} from '../src/ui/tile-styles.js';

const T0 = new Date(2026, 11, 24, 10, 0);
const src = f => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
async function demo() {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection);
  return {states: ha.hass.states, m: buildModel({states: ha.hass.states, ...reg})};
}
const prof = x => normalizeProfile({...defaultProfile('d'), room: 'living_room', homeStyle: 'tiles', ...x});
const ctxOf = (h, p = prof({})) => ({m: h.m, p, states: h.states, now: T0, use24: false, arrange: null, events: [], issues: [], timers: [], alerts: {count: 0}, mic: {status: 'none'},
  hassUrl: u => u, layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, weather: null, kioskName: null, watchCleared: {}, camTick: 1});

test('Add a card: the search matches entity IDs, a domain, and every word', async () => {
  const h = await demo(), ctx = ctxOf(h), list = q => tileAddList(ctx, {screen: 0, q});
  assert.match(list('script.good_night'), /data-id="script\.good_night"/);
  assert.match(list('good_ni'), /data-id="script\.good_night"/);
  const covers = list('cover.');
  assert.ok((covers.match(/data-id="cover\./g) || []).length > 0);
  assert.doesNotMatch(covers, /data-id="light\./, 'a domain lists only its own');
  assert.match(list('zzz_nothing'), /Nothing by that name or ID/);
});

test('Security: Locks & garage and the door lists can be hidden whole, so the cameras have the page', async () => {
  const h = await demo(), all = securityBlocks(ctxOf(h)).std.flat();
  assert.ok(all.includes('card.locks') && all.includes('card.doors-out'));
  let p = prof({});
  for (const id of ['card.summary', 'card.locks', 'card.shutters', 'card.doors_out', 'card.doors_in', 'card.safety']) p = prof(hidePatch(p, 'security', id, true));
  const left = securityBlocks(ctxOf(h, p));
  assert.deepEqual(left.std.flat(), ['card.cameras'], 'only the cameras, in one column');
  assert.doesNotMatch(renderSecurity(ctxOf(h, p)), /Locks &amp; garage/);
  for (const id of ['card.locks', 'card.doors-out', 'card.doors-in', 'card.safety']) assert.equal(securityBlocks(ctxOf(h)).items[id].sec, 'security', `${id} has a minus badge in Adjust`);
  assert.equal(itemName(h.m, 'card.locks'), 'Locks & garage');
  assert.equal(itemName(h.m, 'card.doors_out'), 'Outside doors & windows');
  assert.equal(securityBlocks(ctxOf(h)).items['card.doors-out'].hide, 'card.doors_out', 'Adjust hides it by an id Hidden Items keeps');
});

test('a live camera fills its tile, as its snapshot does; the popup shows all of it', () => {
  assert.equal(liveCameraCard('camera.yard', true).fit_mode, 'cover');
  assert.equal(liveCameraCard('camera.yard').fit_mode, undefined);
  assert.match(src('index.js'), /liveCameraCard\(id, !host\.closest\('#sheet-root'\)\)/);
});

test('Up next: as many events as fit, whole rows only; a small tile keeps the when', () => {
  assert.match(src('ui/tiles.js'), /slice\(0, 8\);   \/\/ as many/);
  assert.match(TILE_CSS, /\.tt-evs\{display:flex;flex-direction:column;flex-wrap:wrap;[^}]*overflow:hidden\}/);
  assert.doesNotMatch(TILE_CSS, /\.tt-s \.tt-ev em\{display:none\}/);
});

test('an event a week or more away has its date, written the US way', () => {
  const ev = (start, allDay = true) => ({start, end: new Date(+start + 864e5), allDay});
  assert.equal(whenText(ev(new Date(2026, 11, 27)), T0), 'Sun · All day');
  assert.equal(whenText(ev(new Date(2026, 11, 31), true), T0), 'Thu 12/31 · All day');
  assert.equal(whenText(ev(new Date(2026, 11, 31, 9), false), T0), 'Thu 12/31 9:00 AM');
});

test('the page helper and ?camera= open a camera’s live view', () => {
  const s = src('index.js');
  assert.match(s, /_namedCamera\(v\)/);
  assert.match(s, /get\('camera'\)/);
  assert.match(s, /if \(cam\) \{ this\._arrange = null; this\._sheet = \{type: 'camera', id: cam\}/);
});

test('Ask before running: per display, from the hold menu, kept by the interface lock', async () => {
  const h = await demo();
  assert.deepEqual(prof({askFirst: ['script.good_night', 'script.good_night', 'not an id', 4]}).askFirst, ['script.good_night']);
  assert.deepEqual(defaultProfile('x').askFirst, []);
  const menu = p => menuSheet(ctxOf(h, p), {id: 'script.good_night', section: 'shortcuts'});
  assert.match(menu(prof({})), /data-act="ask-first"[\s\S]*?Ask before running/);
  assert.ok(isLockedAct('ask-first'));
  assert.match(src('index.js'), /\(this\._profile\.askFirst \|\| \[\]\)\.includes\(e\.id\) && !\(this\._sheet\?\.id === e\.id && this\._sheet\.asked\)\) \{/);   // 176: free after a yes in its popup
});

test('Home redraws when a resize changes Tiles to Classic or the tile grid', () => {
  const s = src('index.js');
  assert.match(s, /_homeShape\(L\) !== this\._shape/);
  assert.match(s, /this\._shape = this\._homeShape\(this\._layoutInfo\)/);
});


test('GitHub #62: Security draws shutters with the shutter icon, not the blinds one', async () => {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection), states = {...ha.hass.states};
  const id = Object.keys(states).find(k => k.startsWith('cover.') && !/garage|gate/.test(k));
  states[id] = {...states[id], state: 'open', attributes: {...states[id].attributes, device_class: 'shutter'}};
  const h = {states, m: buildModel({states, ...reg})}, html = renderSecurity(ctxOf(h));
  const {icon} = await import('../src/ui/icons.js');
  assert.ok(html.includes(icon('shutter')), 'the shutter row uses the shutter icon');
  assert.notEqual(icon('shutter'), icon('blinds'));
});

test('GitHub #62: Close all under Shutters, while two or more shown are open; it closes only those', async () => {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection), states = {...ha.hass.states};
  const ids = Object.keys(states).filter(k => k.startsWith('cover.') && !/garage|gate/.test(k)).slice(0, 3);
  ids.forEach((id, i) => { states[id] = {...states[id], state: i === 2 ? 'closed' : 'open', attributes: {...states[id].attributes, device_class: 'shutter'}}; });
  const h = {states, m: buildModel({states, ...reg})}, ctx = ctxOf(h), {openShutters} = await import('../src/ui/security.js');
  const {securityLists} = await import('../src/core/quick.js');
  assert.deepEqual(openShutters(ctx, securityLists(h.m).shutters).map(e => e.id).sort(), ids.slice(0, 2).sort());
  assert.match(renderSecurity(ctx), /data-act="shutters-close-all">.*Close all 2/);
  states[ids[1]] = {...states[ids[1]], state: 'closed'};
  const one = {states, m: buildModel({states, ...reg})};
  assert.doesNotMatch(renderSecurity(ctxOf(one)), /shutters-close-all/, 'not for a single open one: its own Close is enough');
});
