// 217 (GitHub #73, PR #74 by alextuncu): Around the house agrees with the Alerts, Security and Media pages, on every Home.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {findIssues} from '../src/core/issues.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {PORTABLE_KEYS} from '../src/core/transfer.js';
import {CARD_REG} from '../src/core/cardreg.js';
import {renderHome} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {renderSecurity} from '../src/ui/security.js';
import {houseAlerts, houseSheet, playingSheet} from '../src/ui/house.js';
import {TILE_VIEWS} from '../src/ui/tiles.js';

const s = (state, attributes) => ({state, attributes});
const states = {
  'binary_sensor.sink_leak': s('unavailable', {friendly_name: 'Sink Leak', device_class: 'moisture'}),
  'binary_sensor.hall_smoke': s('off', {friendly_name: 'Hall Smoke', device_class: 'smoke'}),
  'lock.front': s('locked', {friendly_name: 'Front Door'}),
  'light.lamp': s('off', {friendly_name: 'Lamp'}),
  'media_player.den': s('playing', {friendly_name: 'Den Speaker', media_title: 'Song A'}),
  'media_player.kitchen': s('playing', {friendly_name: 'Kitchen Speaker', media_title: 'Song B'}),
};
const dev = {'binary_sensor.sink_leak': 'dev_leak', 'binary_sensor.hall_smoke': 'dev_smoke'};
const model = st => buildModel({areas: [{area_id: 'den', name: 'Den'}], states: st,
  entities: Object.keys(st).map(entity_id => ({entity_id, area_id: 'den', device_id: dev[entity_id] || null}))});
const NOW = new Date(2026, 11, 13, 9, 0);
// Alerts-page items: the smoke alarm's battery (a safety sensor), a lamp's battery (not), the leak sensor offline (Home already lists it).
const active = [
  {key: 'battery:dev_smoke', type: 'battery', name: 'Hall Smoke', detail: 'Battery low', severity: 'warn', device: 'dev_smoke', entity: null},
  {key: 'battery:dev_lamp', type: 'battery', name: 'Remote', detail: 'Battery low', severity: 'warn', device: 'dev_lamp', entity: null},
  {key: 'offline:dev_leak', type: 'offline', name: 'Sink Leak', detail: 'Not responding', severity: 'bad', device: 'dev_leak', entity: null, since: null},
];
function ctx(p = {}, {name = 'wide', st = states, alerts = active} = {}) {
  const m = model(st), issues = findIssues(m, {now: +NOW});
  const safety = issues.filter(i => i.key.startsWith('safety:'));
  return {m, p: normalizeProfile({...defaultProfile('d'), ...p}), now: NOW, use24: false, arrange: null, events: [], states: st, issues,
    alerts: {all: alerts, active: alerts, safety, count: safety.length + alerts.length}, mic: {status: 'none'}, hassUrl: u => u, layout: {name}, weather: null, kioskName: null};
}

test('a smoke, CO or leak sensor that isn’t answering is a security problem, so nothing says All secure while it’s out', () => {
  const c = ctx();
  const off = c.issues.find(i => i.key === 'safety-offline:binary_sensor.sink_leak');
  assert.ok(off, 'reported');
  assert.equal(off.severity, 'bad');
  assert.match(off.title, /Sink Leak offline/);
  assert.match(off.detail, /Can’t report a leak/);
  assert.ok(!off.key.startsWith('safety:'), 'not an alarm going off (the news feed and the bell read safety: as one)');
  // Hidden from Security on this display: not reported offline. An alarm always is.
  const m = model(states);
  assert.equal(findIssues(m, {now: +NOW, hidden: () => true}).filter(i => i.key.startsWith('safety-offline')).length, 0);
  const wet = model({...states, 'binary_sensor.sink_leak': s('on', {friendly_name: 'Sink Leak', device_class: 'moisture'})});
  assert.ok(findIssues(wet, {now: +NOW, hidden: () => true}).some(i => i.key === 'safety:binary_sensor.sink_leak'));
  // Home, in every layout, and the Security page agree.
  for (const name of ['wide', 'compact', 'mini', 'portrait']) {
    const h = renderHome(ctx({}, {name}));
    assert.doesNotMatch(h, /data-key="st-ok"/, name);
    assert.match(h, /Sink Leak offline/, name);
  }
  assert.match(renderPhoneHome(ctx({}, {name: 'phone'})), /Sink Leak offline/);
  const sec = renderSecurity(ctx());
  assert.doesNotMatch(sec, /<h2>All secure/);
  assert.match(sec, /1 needs attention/);
});

test('alerts sit beside All secure: Off, Safety sensors only (the default) or All alerts, never counted twice', () => {
  const fine = {...states, 'binary_sensor.sink_leak': s('off', {friendly_name: 'Sink Leak', device_class: 'moisture'})};
  assert.equal(normalizeProfile({}).houseAlerts, 'safety', 'older displays get the default');
  assert.equal(normalizeProfile({houseAlerts: 'nonsense'}).houseAlerts, 'safety');
  for (const v of ['off', 'all']) assert.equal(normalizeProfile({houseAlerts: v}).houseAlerts, v);
  assert.ok(PORTABLE_KEYS.includes('houseAlerts'), 'exported with the display’s settings');
  const titles = (p, o) => houseAlerts(ctx(p, o)).map(i => i.title);
  assert.deepEqual(titles({}), ['Hall Smoke'], 'safety sensors only; the offline leak sensor is already a security problem');
  assert.deepEqual(titles({houseAlerts: 'all'}), ['Hall Smoke', 'Remote']);
  assert.deepEqual(titles({houseAlerts: 'off'}), []);
  assert.deepEqual(titles({}, {st: fine}), ['Hall Smoke', 'Sink Leak'], 'not a Home problem: the Alerts page’s offline item shows');
  // Nothing wrong but a low battery: All secure stays, the alerts line is beside it and opens Alerts.
  const h = renderHome(ctx({}, {st: fine, alerts: active.slice(0, 1)}));
  assert.match(h, /data-key="st-ok"/);
  assert.match(h, /data-act="nav" data-v="alerts" data-key="ph-row-alerts"[^]*1 alert<[^]*Hall Smoke/);
  assert.doesNotMatch(renderHome(ctx({houseAlerts: 'off'}, {st: fine, alerts: active.slice(0, 1)})), /ph-row-alerts/);
  // Without the Security page, a smoke alarm going off still shows on Home.
  const fire = {...fine, 'binary_sensor.hall_smoke': s('on', {friendly_name: 'Hall Smoke', device_class: 'smoke'})};
  const noSec = ctx({services: defaultProfile('d').services.filter(k => k !== 'security')}, {st: fire, alerts: []});
  assert.match(renderHome(noSec), /ph-row-alerts[^]*Smoke detected/);
});

test('several players playing: one line on Home that opens Playing now, where each opens its player; Tiles gives each its own line', () => {
  for (const name of ['wide', 'compact', 'portrait', 'phone']) {
    const c = ctx({}, {name}), h = (name === 'phone' ? renderPhoneHome : renderHome)(c);
    assert.match(h, /data-act="house-playing" data-key="ph-row-media"[^]*2 players playing<\/b><small>Kitchen Speaker, Den Speaker</, name);
    assert.doesNotMatch(h, /\+1 more/, name);
  }
  const sheet = playingSheet(ctx());
  for (const [id, song] of [['den', 'Song A'], ['kitchen', 'Song B']]) assert.match(sheet, new RegExp(`data-act="player-open" data-id="media_player\\.${id}"[^]*?${song}`));
  const one = {...states, 'media_player.kitchen': s('idle', {friendly_name: 'Kitchen Speaker'})};
  assert.match(renderHome(ctx({}, {st: one})), /data-act="nav" data-v="media" data-key="ph-row-media"[^]*Song A/, 'one player: its line opens Media, as before');
});

test('Tiles: the Around the house tile counts as the pages do, and opens a popup with Classic’s lines', () => {
  assert.equal(CARD_REG.find(c => c.id === 'status').open, 'house-sheet');
  const c = ctx(), tile = TILE_VIEWS.status(c, 'status', 'l');
  assert.equal(tile.cls, 'tt-attn');
  assert.match(tile.body, /Sink Leak offline[^]*1 alert[^]*2 players playing/);
  assert.doesNotMatch(tile.body, /All secure/);
  const sheet = houseSheet(c);
  assert.match(sheet, /data-act="alerts" data-key="ph-row-attention"[^]*Sink Leak offline/);
  assert.match(sheet, /data-key="ph-row-alerts"/);
  for (const id of ['den', 'kitchen']) assert.match(sheet, new RegExp(`data-act="player-open" data-id="media_player\\.${id}"`));
  const calm = ctx({houseAlerts: 'off'}, {st: {...states, 'binary_sensor.sink_leak': s('off', {friendly_name: 'Sink Leak', device_class: 'moisture'})}});
  const t2 = TILE_VIEWS.status(calm, 'status', 'l');
  assert.equal(t2.cls, '');
  assert.match(t2.body, /All secure/);
  assert.match(houseSheet(calm), /ph-ok[^]*All secure/);
});

test('the popups Around the house opens go back to it', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  for (const act of ['alerts', 'house-playing', 'lights-on', 'secure-on']) assert.match(src, new RegExp(`case '${act}': this\\._sheet = \\{[^}]*back: this\\._sheet\\?\\.type === 'house'`), act);
  assert.match(src, /case 'player-open':[^\n]*this\._sheet\?\.type\?\.startsWith\('house'\)/);
});
