// 2.14.1: room tiles (item 3), and the rest of 2.14.1's items as they land.
import test from 'node:test';
import assert from 'node:assert/strict';
import {roomTile} from '../src/ui/rooms.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {CSS} from '../src/ui/styles.js';

test('room tiles: large until chosen; photos keep large tiles only where a room has a picture', () => {
  assert.equal(normalizeProfile({id: 'a'}).roomTiles, 'large');
  assert.equal(normalizeProfile({id: 'a', roomTiles: 'giant'}).roomTiles, 'large');
  const pic = {picture: '/api/image/serve/abc/512x512'}, none = {picture: null};
  assert.equal(roomTile({roomTiles: 'large'}, pic), 'large');
  assert.equal(roomTile({roomTiles: 'short'}, pic), 'short');
  assert.equal(roomTile({roomTiles: 'photos'}, pic), 'photo');
  assert.equal(roomTile({roomTiles: 'photos'}, none), 'short');
});

test('a photo tile spans two short rows, so a floor stays a clean rectangle', () => {
  assert.match(CSS, /\.rooms:is\(\[data-tiles=short\],\[data-tiles=photos\]\)\{grid-auto-rows:minmax\(60px,auto\)\}/);
  assert.match(CSS, /\.rc\.photo\{grid-row:span 2/);
});

import {playerRow} from '../src/ui/player.js';
import {playerSheet} from '../src/ui/media.js';
import {MP} from '../src/core/actions.js';

const tv = (over = {}) => ({id: 'media_player.den_tv', name: 'Den TV', kind: 'media', room: 'den', available: true, state: 'playing', features: MP.off | MP.on | MP.play | MP.pause, title: 'A Show', group: [], ctl: {play: {features: MP.play | MP.pause}}, ...over});
const pctx = e => ({hassUrl: u => u, now: new Date(), m: {rooms: {den: {name: 'Den'}}, entities: {[e.id]: e}, players: [e.id], offlinePlayers: [], playerOf: {}}, p: {locked: false}});

test('item 33: a player that is on and can turn off has a power button; off, offline or unable, none', () => {
  const on = tv();
  assert.match(playerRow(on, pctx(on)), /data-act="mpower" data-id="media_player\.den_tv" data-v="off"/);
  for (const e of [tv({state: 'off'}), tv({available: false}), tv({features: MP.play | MP.pause})]) assert.doesNotMatch(playerRow(e, pctx(e)), /data-v="off"/);
});

test('item 33: the art and words open the full player for that one device; the buttons do not, nor when arranging', () => {
  const e = tv(), row = playerRow(e, pctx(e));
  assert.equal(row.match(/data-act="player-open" data-id="media_player\.den_tv"/g).length, 2);
  assert.doesNotMatch(row.match(/<div class="ctl">[\s\S]*$/)[0], /player-open/);
  assert.doesNotMatch(playerRow(e, pctx(e), {badge: '<i></i>'}), /player-open/);
  assert.match(playerSheet(e, pctx(e)), /<h2>Den TV<\/h2>[\s\S]*class="bigplayer sheet-player" data-key="sp-media_player\.den_tv"/);
});

import {stateKind, stateHistoryMessage, parseStateRows, stateTone, stateSummary, whoDid, lasted} from '../src/core/statehistory.js';
import {openingRow} from '../src/ui/security.js';

test('item 13: state history parses changes, not attribute updates, and pins the first to the span', () => {
  const res = {'lock.front': [{s: 'locked', lu: 100}, {s: 'locked', lu: 200}, {s: 'unlocked', lu: 300, a: {changed_by: 'Keypad'}}, {s: 'locked', lu: 400}]};
  assert.deepEqual(parseStateRows(res, 'lock.front', 150e3), [{t: 150e3, s: 'locked', by: ''}, {t: 300e3, s: 'unlocked', by: 'Keypad'}, {t: 400e3, s: 'locked', by: ''}]);
  assert.equal(stateHistoryMessage('lock.front', 24, 0, true).no_attributes, false);
  assert.equal(stateHistoryMessage('binary_sensor.d', 24, 0).no_attributes, true);
});

test('item 13: an offline lock or door is never shown as locked or closed', () => {
  for (const k of ['lock', 'garage', 'opening', 'safety']) assert.equal(stateTone(k, 'unavailable'), 'off');
  assert.equal(stateTone('lock', 'locked'), 'ok'); assert.equal(stateTone('lock', 'unlocked'), 'bad');
  assert.equal(stateTone('opening', 'on', true), 'warn'); assert.equal(stateTone('opening', 'on'), 'bad');
});

test('item 13: the summary counts openings in the span and the longest', () => {
  const m = 6e4, rows = [{t: 0, s: 'off'}, {t: 10 * m, s: 'on'}, {t: 13 * m, s: 'off'}, {t: 30 * m, s: 'on'}, {t: 44 * m, s: 'off'}];
  assert.equal(stateSummary('opening', rows, 0, 60 * m), 'Opened 2 times · longest 14 min');
  assert.equal(stateSummary('lock', [{t: 0, s: 'locked'}], 0, 60 * m), 'Locked the whole time');
  assert.equal(lasted(125 * m), '2 h 5 min');
});

test('item 13: who made a change: a person by their user, else the automation', () => {
  const rows = [{t: 0, s: 'locked', by: ''}, {t: 5000, s: 'unlocked', by: ''}, {t: 9000, s: 'locked', by: 'Keypad'}];
  const out = whoDid(rows, [{when: 5.5, state: 'unlocked', context_user_id: 'u1'}, {when: 9, state: 'locked', context_name: 'Evening lock-up'}], {u1: 'Sam'});
  assert.deepEqual(out.map(r => r.by), ['', 'Sam', 'Evening lock-up']);
});

test('item 13: a Security row opens its history; its Lock or Unlock button keeps its own action', () => {
  assert.equal(stateKind({kind: 'cover', access: true}), 'garage');
  assert.equal(stateKind({kind: 'light'}), null);
  const b = {cls: '', attrs: 'data-hold="binary_sensor.d"', badge: '', on: false, grip: ''};
  const door = {id: 'binary_sensor.d', name: 'Back Door', where: 'outside', available: true, open: false};
  assert.match(openingRow(door, new Date(), b), /class="lockrow[^"]*" data-act="state-history" data-id="binary_sensor\.d"/);
  assert.doesNotMatch(openingRow(door, new Date(), {...b, on: true}), /state-history/);
});

import {FLAT_CSS} from '../src/ui/flat-styles.js';

test('item 34: Flat color by kind is a choice, neutral until picked, and only in Flat', () => {
  assert.equal(normalizeProfile({id: 'a'}).flatColor, 'neutral');
  assert.equal(normalizeProfile({id: 'a', flatColor: 'kind'}).flatColor, 'kind');
  assert.match(FLAT_CSS, /\.pg\[data-skin=flat\]\[data-palette=kind\] \.navbtn\[data-v\]\[aria-current=page\] \.pill\{background:rgba\(var\(--k\),\.16\)/);
  assert.doesNotMatch(FLAT_CSS.replace(/\[data-palette=kind\][^{]*\{[^}]*\}/g, ''), /--k-media/);
});

import {timerList, timerLeft, leftText, durationSeconds, helperCalls, helperStart, idleHelpers} from '../src/core/timers.js';
import {homeTimers, timerSheet} from '../src/ui/timers.js';
import {normalizeClock, TIMER_ACTION} from '../src/core/clock.js';

const T0 = Date.parse('2026-12-18T12:00:00Z');
const tstates = {'timer.laundry': {state: 'active', attributes: {friendly_name: 'Laundry', duration: '0:45:00', finishes_at: new Date(T0 + 600e3).toISOString()}},
  'timer.oven': {state: 'paused', attributes: {friendly_name: 'Oven', duration: '0:20:00', remaining: '0:04:12'}}, 'timer.spare': {state: 'idle', attributes: {friendly_name: 'Spare'}}};

test('item 35: helpers and kiosk timers become one list; idle helpers are the ones to start', () => {
  const ks = {canStart: true, timers: [{id: 7, name: 'Pasta', remaining: 0, duration: 600, active: false, finished: true, endsAt: null, canEdit: true, origin: ''}]};
  const list = timerList(tstates, ks, T0);
  assert.deepEqual(list.map(t => [t.src, t.name, t.state]), [['ks', 'Pasta', 'ringing'], ['ha', 'Laundry', 'running'], ['ha', 'Oven', 'paused']]);
  assert.equal(timerLeft(list[1], T0), 600); assert.equal(timerLeft(list[2], T0), 252);
  assert.equal(leftText(252), '4:12'); assert.equal(leftText(3723), '1:02:03'); assert.equal(durationSeconds('1:00:05'), 3605);
  assert.deepEqual(idleHelpers(tstates).map(h => h.id), ['timer.spare']);
});

test('item 35: helper calls: pause, resume, +1 min and start', () => {
  const [run, paused] = timerList(tstates, null, T0);
  assert.deepEqual(helperCalls(run.id, 'pause', run), [{domain: 'timer', service: 'pause', data: {entity_id: 'timer.laundry'}}]);
  assert.deepEqual(helperCalls(run.id, 'add', run)[0], {domain: 'timer', service: 'change', data: {entity_id: 'timer.laundry', duration: '00:01:00'}});
  assert.equal(helperCalls(paused.id, 'add', paused)[0].data.duration, '00:05:12');
  assert.deepEqual(helperStart('timer.spare', 900)[0].data, {entity_id: 'timer.spare', duration: '00:15:00'});
});

test('item 35: Home shows running timers with a ticking countdown; nothing without timers or a way to start one', () => {
  const ctx = {now: new Date(T0), states: tstates, timers: timerList(tstates, null, T0), ksTimers: null};
  const html = homeTimers(ctx);
  assert.match(html, /class="tm-left num" data-end="\d+">10:00</);
  assert.match(html, /data-act="timer-open"/);
  assert.equal(homeTimers({now: new Date(T0), states: {}, timers: [], ksTimers: null}), '');
  assert.match(timerSheet({states: {}, timers: [], ksTimers: null}, {}), /No timer to start/);
  assert.match(timerSheet({states: tstates, timers: [], ksTimers: {canStart: true}}, {min: 10}), /data-timer-name[\s\S]*data-act="timer-start" data-v="600">Start/);
  assert.deepEqual(normalizeClock({actions: [TIMER_ACTION, 'bogus']}).actions, [TIMER_ACTION]);
});

// Item 40: first-run setup offer.
import {boardHasCard, boardPath, boardCreateMsg, boardConfig, sidebarFirst, boardOffer, BOARD_PATH} from '../src/core/firstrun.js';

test('setup offer: only an admin, only once, only where PG Dash is not in use yet', () => {
  assert.equal(boardOffer({admin: true}), true);
  assert.equal(boardOffer({admin: false}), false);
  assert.equal(boardOffer({admin: true, mark: {state: 'dismissed'}}), false);
  assert.equal(boardOffer({admin: true, cardSeen: true}), false);
  assert.equal(boardOffer({admin: true, displays: 2}), false);
  assert.equal(boardOffer({admin: true, inUse: true}), false);
});

test('setup offer: finds the card in any dashboard, old name included', () => {
  assert.equal(boardHasCard(boardConfig()), true);
  assert.equal(boardHasCard({views: [{cards: [{type: 'custom:pg-dash'}]}]}), true);
  assert.equal(boardHasCard({views: [{cards: [{type: 'entities'}]}]}), false);
  assert.equal(boardHasCard(null), false);
});

test('setup offer: a free URL path, the README view, and a storage dashboard in the sidebar', () => {
  assert.equal(boardPath([]), BOARD_PATH);
  assert.equal(boardPath([{url_path: 'pg-dash'}, {url_path: 'pg-dash-2'}]), 'pg-dash-3');
  assert.deepEqual(boardConfig().views[0], {title: 'Home', path: 'home', type: 'panel', cards: [{type: 'custom:pg-dash-next'}]});
  const m = boardCreateMsg('pg-dash');
  assert.equal(m.type, 'lovelace/dashboards/create');
  assert.equal(m.show_in_sidebar, true);
  assert.equal(m.require_admin, false);
  assert.match(m.url_path, /-/);   // Home Assistant requires a hyphen
});

test('setup offer: the sidebar puts PG Dash first and keeps everything else in place', () => {
  assert.deepEqual(sidebarFirst(null, 'pg-dash'), {panelOrder: ['pg-dash'], hiddenPanels: []});
  assert.deepEqual(sidebarFirst({panelOrder: ['energy', 'pg-dash', 'map'], hiddenPanels: ['pg-dash', 'logbook'], x: 1}, 'pg-dash'),
    {panelOrder: ['pg-dash', 'energy', 'map'], hiddenPanels: ['logbook'], x: 1});
});
