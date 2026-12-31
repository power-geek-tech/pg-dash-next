// 4.0.0: the doorbell popup (178, 179), Check this display (180), shared displays (181), managing displays (182), shutters (183).
import test from 'node:test';
import assert from 'node:assert/strict';
import {doorbells, bellCamera, rang, watchedBells, cleanDoorbell} from '../src/core/doorbell.js';
import {defaultProfile, normalizeProfile, newDisplayPatch} from '../src/core/profiles.js';

const ev = (state, type = 'ring', dc = 'doorbell') => ({state, attributes: {friendly_name: 'Front Doorbell', device_class: dc, event_type: type}});

test('178: doorbells are events and sensors with the doorbell class; a motion event never is one', () => {
  const states = {'event.front': ev('unknown'), 'binary_sensor.side_bell': {state: 'off', attributes: {device_class: 'doorbell', friendly_name: 'Side'}}, 'event.porch_motion': ev('unknown', 'motion', 'motion'), 'binary_sensor.door': {state: 'off', attributes: {device_class: 'door'}}};
  const reg = new Map([['event.front', {device_id: 'd1', area_id: null}]]);
  assert.deepEqual(doorbells(states, reg).map(b => [b.id, b.device]), [['binary_sensor.side_bell', null], ['event.front', 'd1']]);
});

test('178: pairing: chosen, else the same device, else the same room, else none', () => {
  const cams = [{id: 'camera.yard', device: 'dy', room: 'garden', available: true}, {id: 'camera.bell_hi', device: 'd1', room: 'porch', available: false}, {id: 'camera.bell_lo', device: 'd1', room: 'porch', available: true}];
  const bell = {id: 'event.front', device: 'd1', area: null};
  assert.equal(bellCamera(bell, cams), 'camera.bell_lo', 'a working camera of the same device');
  assert.equal(bellCamera(bell, cams, {chosen: 'camera.yard'}), 'camera.yard');
  assert.equal(bellCamera({id: 'x', device: 'd9', area: null}, cams, {areaOf: () => 'garden'}), 'camera.yard', 'its room');
  assert.equal(bellCamera({id: 'x', device: null, area: 'attic'}, cams), null);
});

test('178: a ring, a second ring, but not a restart, an old event, motion, or an unavailable one', () => {
  const now = Date.parse('2026-12-28T12:00:30Z'), t1 = '2026-12-28T12:00:00Z', t2 = '2026-12-28T12:00:20Z';
  const r = (a, b) => rang('event.front', {'event.front': a}, {'event.front': b}, now);
  assert.equal(r(ev('unknown'), ev(t2)), true, 'the first ring ever');
  assert.equal(r(ev(t1), ev(t2)), true, 'a second ring');
  assert.equal(r(ev('unavailable'), ev(t2)), false, 'back after a restart');
  assert.equal(r(ev(t1), ev('2026-12-28T11:00:00Z')), false, 'an old one');
  assert.equal(r(ev(t1), ev(t2, 'motion')), false);
  assert.equal(r(ev(t1), ev('unavailable')), false);
  assert.equal(r(ev(t1), ev(t1)), false);
  const b = (x, y) => rang('binary_sensor.s', {'binary_sensor.s': {state: x}}, {'binary_sensor.s': {state: y}});
  assert.deepEqual([b('off', 'on'), b('on', 'off'), b('unavailable', 'on')], [true, false, false]);
});

test('178: per display, off by default, on for a new tablet only; one doorbell or all of them; 15 s to 2 min', () => {
  assert.deepEqual(defaultProfile('x').doorbell, {on: false, id: null, cam: null, secs: 60, buttons: []});
  assert.deepEqual(normalizeProfile({id: 'old'}).doorbell, {on: false, id: null, cam: null, secs: 60, buttons: []}, 'an update never turns it on');
  assert.equal(newDisplayPatch({deviceType: 'tablet'}, defaultProfile('n')).doorbell.on, true);
  assert.equal(newDisplayPatch({deviceType: 'phone'}, defaultProfile('n')).doorbell, undefined);
  assert.deepEqual(cleanDoorbell({on: true, id: 'bad id', secs: 7}), {on: true, id: null, cam: null, secs: 60, buttons: []});
  const bells = [{id: 'event.a'}, {id: 'event.b'}];
  assert.equal(watchedBells({on: false}, bells).length, 0);
  assert.equal(watchedBells({on: true, id: null}, bells).length, 2);
  assert.deepEqual(watchedBells({on: true, id: 'event.b'}, bells).map(x => x.id), ['event.b']);
});

test('178: the popup closes by itself unless pinned, Clock Mode gives way, the kiosk wakes, and the settings lock', async () => {
  const fs = await import('node:fs');
  const idx = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /if \(this\._clock\) this\._closeClock\(false\);/);
  assert.match(idx, /pauseScreensaver\?\.\(true\)/);
  assert.match(idx, /if \(s\?\.bell\?\.pinned\) return;/);
  assert.match(idx, /this\._checkBell\(before, hass\.states\)/);
  const lock = fs.readFileSync(new URL('../src/core/lock.js', import.meta.url), 'utf8');
  assert.match(lock, /'bell-on', 'bell-secs'/);
});

test('179: up to 4 doorbell buttons, per display, run with the camera favorites’ safety rules', async () => {
  assert.deepEqual(cleanDoorbell({buttons: ['lock.a', 'lock.a', 'cover.g', 'light.p', 'script.x', 'scene.y', 'bad']}).buttons, ['lock.a', 'cover.g', 'light.p', 'script.x']);
  const fs = await import('node:fs');
  const sheets = fs.readFileSync(new URL('../src/ui/sheets.js', import.meta.url), 'utf8');
  assert.match(sheets, /export function bellButtonsPart[\s\S]{0,400}camShortcut\(ctx, 'bell-sc'/, 'the same buttons as a camera’s favorites: cam-sc-run, so a lock asks and a garage opens its panel');
  const idx = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /target === 'bell'\)[\s\S]{0,300}BELL_MAX/);
});

import {checkDisplay, missingPatch} from '../src/core/checkup.js';
import {planImport, exportSettings, PORTABLE_KEYS} from '../src/core/transfer.js';

test('180: Check this display finds every setting that names what Home Assistant no longer has, and Remove missing changes only those', () => {
  const has = new Set(['light.ok', 'lock.front', 'camera.porch', 'event.bell']), cur = normalizeProfile({id: 'd', name: 'Kitchen',
    shortcuts: ['light.ok', 'light.gone'], aliases: {'light.ok': 'Lamp', 'switch.gone': 'X'}, askFirst: ['light.gone'], icons: {'fan.gone': 'fan'},
    lightsIgnored: ['light.gone2'], alarm: 'sensor.gone', doorbell: {on: true, id: 'event.gone', cam: 'camera.porch', buttons: ['lock.front', 'lock.gone']}, theme: 'dark'});
  const plan = planImport(JSON.parse(exportSettings(cur)), cur, {entity: id => has.has(id), area: () => true, device: () => true}, {keepName: true});
  assert.deepEqual(plan.gone, ['event.gone', 'fan.gone', 'light.gone', 'light.gone2', 'lock.gone', 'sensor.gone', 'switch.gone']);
  const patch = missingPatch(cur, plan.profile, PORTABLE_KEYS.filter(k => k !== 'name'));
  assert.deepEqual(Object.keys(patch).sort(), ['alarm', 'aliases', 'askFirst', 'doorbell', 'icons', 'lightsIgnored', 'shortcuts']);
  assert.deepEqual(patch.doorbell, {on: true, id: null, cam: 'camera.porch', secs: 60, buttons: ['lock.front']});
  assert.deepEqual(patch.aliases, {'light.ok': 'Lamp'});
});

test('180: its lines: fixes, then notes; nothing when all is well; never offline devices or batteries', () => {
  assert.deepEqual(checkDisplay({}), []);
  const lines = checkDisplay({gone: ['light.x'], cards: [{name: 'A', tag: 'x-card'}], theme: 'Winter', synced: false, leftovers: [{name: 'Old'}], unasked: [{name: 'Front Door'}]});
  assert.deepEqual(lines.map(l => [l.id, l.kind, l.section]), [['gone', 'fix', null], ['cards', 'fix', 'home'], ['theme', 'fix', 'look'], ['sync', 'fix', 'device'], ['leftovers', 'warn', 'device'], ['unasked', 'warn', 'security']]);
  assert.equal(lines[0].title, '1 item Home Assistant no longer has');
});

test('180: the display in use is never an old display nobody uses (GitHub #78); a real leftover still is', async () => {
  const stubs = {HTMLElement: class {}, customElements: {define: (name, c) => { stubs.card ??= c; }, get: () => undefined, whenDefined: () => new Promise(() => {})},
    window: globalThis, __pgDashBoardOffer: true, navigator: {userAgent: 'Phone/1'}, screen: {width: 400, height: 800}, devicePixelRatio: 2, PG_DASH_VERSION: 'test'};
  for (const [k, v] of Object.entries(stubs)) Object.defineProperty(globalThis, k, {value: v, configurable: true, writable: true});
  await import('../src/index.js');
  const {deviceMark} = await import('../src/core/device.js');
  const phone = {os: 'android', deviceType: 'phone', deviceSize: 'medium', seen: deviceMark()};
  const own = normalizeProfile({id: 'own', name: 'Family', ...phone, theme: 'dark', devices: {b1: {seen: deviceMark()}}});
  const old = normalizeProfile({id: 'old', name: 'Old phone', ...phone});
  const card = Object.assign(Object.create(stubs.card.prototype), {_profile: own, _store: {all: () => ({own, old})}, _model: {entities: {}},
    _synced: true, _skinNow: () => ({skin: 'flat'}), _checkPlan: () => ({gone: []})});
  assert.deepEqual(card._checkLines().find(l => l.id === 'leftovers')?.items, ['Old phone']);
});

import {displayRows, canDelete, setupLink} from '../src/ui/displays.js';
import {linkedSetup} from '../src/core/device.js';

test('182: Manage displays: this one first, never deletable; only a display no device uses can go', () => {
  const dev = {os: 'android', deviceType: 'tablet', deviceSize: 'android-10'};
  const all = {me: {id: 'me', name: 'Kitchen', ...dev, devices: {b1: {usedAt: 5}}}, fam: {id: 'fam', name: 'Family', ...dev, devices: {b2: {usedAt: 9}}},
    old: {id: 'old', name: 'Old hall', ...dev, devices: {b3: {gone: true}}}, gone: {id: 'gone', name: 'Deleted display', devices: {}}};
  const rows = displayRows(all, 'me');
  assert.deepEqual(rows.map(r => [r.id, r.own, r.live, canDelete(r)]), [['me', true, 1, false], ['fam', false, 1, false], ['old', false, 0, true]]);
  assert.equal(setupLink({origin: 'http://ha.local:8123', pathname: '/dashboard-pg/0'}, 'display-ab c'), 'http://ha.local:8123/dashboard-pg/0?display=display-ab%20c');
});

test('182: a setup link chooses its display in Sync with another; one that’s gone is ignored with a note', () => {
  const s = {step: 'start', others: [{id: 'fam', name: 'Family'}], start: null, syncWith: null};
  assert.deepEqual(linkedSetup(s, 'fam'), {...s, start: 'sync', syncWith: 'fam', linked: 'Family'});
  assert.equal(linkedSetup(s, 'nope').linkGone, true);
  assert.equal(linkedSetup(s, 'nope').syncWith, null);
  assert.equal(linkedSetup(s, null), s);
  assert.equal(linkedSetup({...s, edit: true}, 'fam').syncWith, null, 'never while editing');
});

import {protectTargets, protectChosen, protectPlan, sentText, planLine} from '../src/core/protect.js';
import {securityLists} from '../src/core/quick.js';

test('183: shutters on Security and in Protect This House: only ever closed, off until ticked, offline ones named; a garage never a shutter', () => {
  const cv = (id, dc, extra = {}) => ({id, kind: 'cover', fullName: id, name: id, deviceClass: dc, access: ['garage', 'gate', 'door'].includes(dc), available: true, features: 15, ...extra});
  const m = {entities: {'cover.patio': cv('cover.patio', 'shutter'), 'cover.bed': cv('cover.bed', 'shutter'), 'cover.garage': cv('cover.garage', 'garage'), 'cover.blind': cv('cover.blind', 'blind'), 'lock.front': {id: 'lock.front', kind: 'lock', fullName: 'Front', name: 'Front'}},
    openings: [], safety: [], alarmPanels: [], cars: []};
  assert.deepEqual(securityLists(m).shutters, ['cover.bed', 'cover.patio']);
  assert.deepEqual(protectTargets(m, {}).shutters.map(x => x.id), ['cover.bed', 'cover.patio']);
  assert.ok(!protectChosen(m, {}).some(x => x.kind === 'shutter'), 'off by default');
  const p = {protect: {ids: ['lock.front', 'cover.garage', 'cover.patio', 'cover.bed']}};
  const plan = protectPlan(m, p, {'lock.front': {state: 'locked'}, 'cover.garage': {state: 'closed'}, 'cover.patio': {state: 'open'}, 'cover.bed': {state: 'unavailable'}});
  assert.deepEqual(plan.go.map(x => [x.id, x.call.service]), [['cover.patio', 'close_cover']]);
  assert.deepEqual(plan.skip.find(x => x.id === 'cover.bed').why, 'offline');
  assert.equal(sentText(plan.go), '1 shutter closing');
  assert.equal(planLine(plan.go[0]), 'Close cover.patio');
});

import {cleanTiles, TILE_EDITS} from '../src/core/tileset.js';

test('201: Weather on the clock is a per-tile choice, kept and switched; a screen draws each tile with its own settings (212’s too)', async () => {
  const t = cleanTiles({sets: {m: [{name: 'Home', items: [{card: 'clock', size: 'w', wx: true}, {card: 'area.den', noRead: true}]}]}});
  assert.deepEqual(t.sets.m[0].items.map(x => [x.card, !!x.wx, !!x.noRead]), [['clock', true, false], ['area.den', false, true]]);
  const off = TILE_EDITS.wx(t.sets.m, {screen: 0, i: 0, on: false});
  assert.equal(off[0].items[0].wx, false, 'off stays off, even where the display shows it by default');
  assert.equal(TILE_EDITS.wx(off, {screen: 0, i: 0, on: true})[0].items[0].wx, true);
  const fs = await import('node:fs');
  const tiles = fs.readFileSync(new URL('../src/ui/tiles.js', import.meta.url), 'utf8');
  assert.match(tiles, /tileHtml\(\{\.\.\.fxCtx, screenName: s\.name\}, \{\.\.\.\(s\.items\[idx\.get\(x\.id\)\] \|\| \{\}\)/, 'the screen keeps each tile’s own settings when it places them');
  assert.match(tiles, /menuSwitch\('tile-wx'/);
});

test('202: a Classic Home room’s device tile size, per display, exported; a room HA no longer has is dropped on import', () => {
  assert.deepEqual(normalizeProfile({id: 'x', roomTileSize: {kitchen: 'compact', 'pg~1': 'standard', den: 'huge', 'bad key!': 'compact'}}).roomTileSize, {kitchen: 'compact', 'pg~1': 'standard'});
  assert.deepEqual(defaultProfile('x').roomTileSize, {});
  const cur = normalizeProfile({id: 'd', roomTileSize: {kitchen: 'compact', attic: 'standard', 'pg~1': 'compact'}});
  const plan = planImport(JSON.parse(exportSettings(cur)), cur, {entity: () => true, area: id => id === 'kitchen', device: () => true});
  assert.deepEqual(plan.profile.roomTileSize, {kitchen: 'compact', 'pg~1': 'compact'});
});

test('203: Rename in Home Assistant: admins only, unlocked, asks first, writes the entity or area registry, then drops the display’s own name', async () => {
  const fs = await import('node:fs');
  const idx = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /_haRenamable\(id\) \{\s*if \(!this\._hass\?\.user\?\.is_admin \|\| this\._profile\.locked/);
  assert.match(idx, /type: 'confirm', ic: 'pencil', title: `Rename in Home Assistant\?`[\s\S]{0,300}haRename: \{id, name, device: dev \? dev\.id : null\}/);
  assert.match(idx, /\{type: 'config\/area_registry\/update', area_id: id\.slice\(5\), name\} : \{type: 'config\/entity_registry\/update', entity_id: id, name\}/);
  const sheets = fs.readFileSync(new URL('../src/ui/sheets.js', import.meta.url), 'utf8');
  assert.match(sheets, /if \(s\.haRenamable\) scopes\.push\(\['ha', 'Home Assistant & every display'/);   // 4.1.0: Rename's Apply change to
  assert.match(idx, /if \(scope === 'ha'\) return this\._act\(\{dataset: \{act: 'ha-rename', id\}\}\);/);
});

import {clockWx} from '../src/core/tileset.js';

test('201: Weather on the clock is on for new displays, off for those already set up; a tile’s own choice wins', () => {
  assert.equal(cleanTiles({}).clockWx, false);
  assert.equal(newDisplayPatch({deviceType: 'phone'}, defaultProfile('n')).tiles.clockWx, true);
  assert.equal(clockWx({clockWx: true}, {card: 'clock'}), true);
  assert.equal(clockWx({clockWx: true}, {card: 'clock', wx: false}), false);
  assert.equal(clockWx({clockWx: false}, {card: 'clock', wx: true}), true);
});

test('#70: the Aarlo custom integration’s ding (no device class) is a doorbell; its motion and sound sensors never are', () => {
  const at = 'Data provided by my.arlo.com';
  const states = {
    'binary_sensor.aarlo_front_ding': {state: 'off', attributes: {attribution: at, chimes_silenced: false, calls_silenced: false, friendly_name: 'Front Ding'}},
    'binary_sensor.aarlo_front_motion': {state: 'off', attributes: {attribution: at, device_class: 'motion'}},
    'binary_sensor.aarlo_front_sound': {state: 'off', attributes: {attribution: at, device_class: 'sound'}},
    'binary_sensor.renamed': {state: 'off', attributes: {chimes_silenced: true}},
    'binary_sensor.other': {state: 'off', attributes: {chimes_silenced: true}},
  };
  const reg = new Map([['binary_sensor.renamed', {platform: 'aarlo', device_id: 'd2'}]]);
  assert.deepEqual(doorbells(states, reg).map(b => b.id), ['binary_sensor.aarlo_front_ding', 'binary_sensor.renamed']);
  const off = {'binary_sensor.aarlo_front_ding': states['binary_sensor.aarlo_front_ding']};
  const on = {'binary_sensor.aarlo_front_ding': {...off['binary_sensor.aarlo_front_ding'], state: 'on'}};
  assert.equal(rang('binary_sensor.aarlo_front_ding', off, on), true);
});

test('226: Classic Home’s room card folds like the other cards, per display; folded, its tiles and scenes go and the name stays', async () => {
  const {demoHouse} = await import('../demo/house.js'), {mockHomeAssistant} = await import('../demo/mock-ha.js');
  const {buildModel} = await import('../src/core/model.js'), {loadRegistries} = await import('../src/core/hass.js');
  const {roomSection, homeCardSheet} = await import('../src/ui/home.js');
  const T = new Date(2026, 11, 24, 10, 0), ha = mockHomeAssistant(demoHouse(T), {clock: () => +T, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection), m = buildModel({states: ha.hass.states, ...reg});
  const prof = x => normalizeProfile({...defaultProfile('d'), room: 'living_room', ...x});
  const ctx = p => ({m, p, states: ha.hass.states, now: T, use24: false, arrange: null, events: [], issues: [], timers: [], alerts: {count: 0}, layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, hassUrl: u => u});
  assert.equal(defaultProfile('d').roomOpen, true, 'open by default, and for every existing display');
  assert.equal(normalizeProfile({...defaultProfile('d'), roomOpen: undefined}).roomOpen, true);
  const open = roomSection(ctx(prof({}))), shut = roomSection(ctx(prof({roomOpen: false})));
  assert.match(open, /data-k="roomOpen" data-v="false" data-key="fold-roomOpen" aria-expanded="true"/);
  assert.match(open, /class="tiles/);
  assert.match(shut, /folded/);
  assert.match(shut, /aria-expanded="false"/);
  assert.doesNotMatch(shut, /class="tiles/);
  assert.match(shut, /<h2>Living Room<\/h2>/);
  assert.match(homeCardSheet(ctx(prof({})), 'room'), /roomOpen/, 'its card menu collapses it too');
});

test('226: in Compact and Mini the room card is the whole column, so it never folds there, even if folded on a wider screen', async () => {
  const {demoHouse} = await import('../demo/house.js'), {mockHomeAssistant} = await import('../demo/mock-ha.js');
  const {buildModel} = await import('../src/core/model.js'), {loadRegistries} = await import('../src/core/hass.js');
  const {roomSection, homeCardSheet} = await import('../src/ui/home.js');
  const T = new Date(2026, 11, 24, 10, 0), ha = mockHomeAssistant(demoHouse(T), {clock: () => +T, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection), m = buildModel({states: ha.hass.states, ...reg});
  const p = normalizeProfile({...defaultProfile('d'), room: 'living_room', roomOpen: false});
  for (const name of ['compact', 'mini']) {
    const ctx = {m, p, states: ha.hass.states, now: T, use24: false, arrange: null, events: [], issues: [], timers: [], alerts: {count: 0}, layout: {name, width: 1024, height: 768, zoom: 1}, hassUrl: u => u};
    const html = roomSection(ctx);
    assert.doesNotMatch(html, /fold-roomOpen|folded/, name);
    assert.match(html, /class="tiles/, name);
    assert.doesNotMatch(homeCardSheet(ctx, 'room'), /roomOpen/, name);
  }
});
