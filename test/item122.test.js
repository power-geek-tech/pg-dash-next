// Item 122: a room's activity, from its popup: what happened there, newest first, by day. A setting per display, on by default.
import test from 'node:test';
import assert from 'node:assert/strict';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {roomSheet} from '../src/ui/sheets.js';
import {roomActivitySheet} from '../src/ui/roomactivity.js';
import {activitySpan, activityItems, activityMessages, activityEvents, ACTIVITY_PAGE} from '../src/core/roomactivity.js';

const T0 = new Date(2026, 11, 21, 18, 0), H = 36e5, M = 6e4, s = t => t / 1000;
async function ctx(extra = {}) {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection), m = buildModel({states: ha.hass.states, ...reg});
  return {ha, m, p: normalizeProfile({...defaultProfile('d'), ...extra}), states: ha.hass.states, now: T0, use24: false, arrange: null, events: [], issues: [], timers: [],
    alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: 'wide', width: 1280, height: 800}, weather: null, kioskName: null, watchCleared: {}};
}
const head = html => html.slice(0, html.indexOf('<div class="room-panel"'));

test('the setting: on by default, on for a display from before, off only when turned off, and it exports', () => {
  assert.equal(defaultProfile('d').roomActivity, true);
  assert.equal(normalizeProfile({}).roomActivity, true);
  assert.equal(normalizeProfile({roomActivity: false}).roomActivity, false);
  const f = readSettings(exportSettings(normalizeProfile({roomActivity: false})));
  assert.equal(f.file.settings.roomActivity, false);
});

test('the room popup has a clock button while it is on, none when it is off', async () => {
  const on = await ctx(), off = await ctx({roomActivity: false});
  assert.match(head(roomSheet(on, 'living_room')), /data-act="room-activity" data-room="living_room"/);
  assert.doesNotMatch(head(roomSheet(off, 'living_room')), /room-activity/);
});

test('spans: today since midnight, yesterday midnight to midnight, seven days with today', () => {
  const now = +T0, mid = +new Date(2026, 11, 21);
  assert.deepEqual(activitySpan('today', now), {start: mid, end: now});
  assert.deepEqual(activitySpan('yesterday', now), {start: +new Date(2026, 11, 20), end: mid});
  assert.deepEqual(activitySpan('7d', now), {start: +new Date(2026, 11, 15), end: now});
});

test('what it watches: the room’s devices, players, locks, doors, thermostat, motion and readings; requests ask only for those', async () => {
  const {m} = await ctx(), R = m.rooms.living_room;
  const items = activityItems(m, 'living_room', [...R.lights, ...R.fans, ...R.covers], R.media);
  const kinds = new Set(items.map(x => x.kind));
  for (const k of ['light', 'fan', 'cover', 'climate', 'opening', 'motion', 'temperature', 'humidity']) assert.ok(kinds.has(k), k);
  assert.ok(items.some(x => x.id === 'binary_sensor.living_room_motion'));
  const msgs = activityMessages(items, 0, H);
  assert.equal(msgs.history.no_attributes, true);
  assert.deepEqual(msgs.climate.entity_ids, items.filter(x => x.kind === 'climate').map(x => x.id));
  assert.equal(msgs.climate.no_attributes, false);
  assert.ok(!msgs.logbook.entity_ids.some(id => items.find(x => x.id === id).kind === 'temperature'));
  assert.deepEqual(activityItems(m, 'no_such_room'), []);
});

test('rows: changes with who did them, motion bunched, small reading changes and short heating left out', () => {
  const start = 0, end = 10 * H;
  const items = [{id: 'light.a', kind: 'light', name: 'Lamp'}, {id: 'binary_sensor.m', kind: 'motion', name: 'Motion'},
    {id: 'sensor.t', kind: 'temperature', name: 'Temperature', from: 'F', to: 'F'}, {id: 'sensor.h', kind: 'humidity', name: 'Humidity'},
    {id: 'climate.c', kind: 'climate', name: 'Thermostat'}, {id: 'media_player.s', kind: 'media', name: 'Speaker'}, {id: 'cover.s', kind: 'cover', name: 'Shade'}];
  const res = {
    'light.a': [{s: 'off', lu: s(-H)}, {s: 'on', lu: s(H)}, {s: 'off', lu: s(2 * H)}, {s: 'unavailable', lu: s(3 * H)}],
    'binary_sensor.m': [{s: 'off', lu: 0}, {s: 'on', lu: s(H)}, {s: 'off', lu: s(H + 30e3)}, {s: 'on', lu: s(H + 3 * M)}, {s: 'off', lu: s(H + 4 * M)}, {s: 'on', lu: s(H + 7 * M)}, {s: 'off', lu: s(H + 8 * M)}, {s: 'on', lu: s(5 * H)}],
    'sensor.t': [{s: '70.0', lu: 0}, {s: '70.6', lu: s(H)}, {s: '71.2', lu: s(2 * H)}, {s: '69.9', lu: s(3 * H)}],
    'sensor.h': [{s: '40', lu: 0}, {s: '44', lu: s(H)}, {s: '46', lu: s(2 * H)}],
    'media_player.s': [{s: 'off', lu: 0}, {s: 'playing', lu: s(H)}, {s: 'paused', lu: s(2 * H)}, {s: 'playing', lu: s(2.5 * H)}, {s: 'off', lu: s(3 * H)}],
    'cover.s': [{s: 'closed', lu: 0}, {s: 'opening', lu: s(H)}, {s: 'open', lu: s(H + 20e3)}],
  };
  const clim = {'climate.c': [{s: 'heat', a: {hvac_action: 'idle'}, lu: 0}, {s: 'heat', a: {hvac_action: 'heating'}, lu: s(H)}, {s: 'heat', a: {hvac_action: 'idle'}, lu: s(H + 25 * M)},
    {s: 'heat', a: {hvac_action: 'heating'}, lu: s(2 * H)}, {s: 'heat', a: {hvac_action: 'idle'}, lu: s(2 * H + 4 * M)}, {s: 'off', a: {hvac_action: 'off'}, lu: s(4 * H)}]};
  const log = [{entity_id: 'light.a', state: 'on', when: s(H), context_user_id: 'u1'}, {entity_id: 'climate.c', state: 'off', when: s(4 * H), context_name: 'Away mode'}];
  const rows = activityEvents(items, {res, clim, log, people: {u1: 'Sam'}, start, end});
  const said = rows.map(r => `${r.name}: ${r.word}${r.by ? ` by ${r.by}` : ''}`);
  assert.ok(said.includes('Lamp: Turned on by Sam') && said.includes('Lamp: Turned off') && said.includes('Lamp: Offline'));
  assert.ok(said.includes('Motion: Detected 3 times') && said.includes('Motion: Detected'));
  assert.equal(rows.find(r => r.word === 'Detected 3 times').until, H + 7 * M);
  assert.deepEqual(said.filter(x => x.startsWith('Temperature')), ['Temperature: Cooled to 70°', 'Temperature: Warmed to 71°']);
  assert.deepEqual(said.filter(x => x.startsWith('Humidity')), ['Humidity: Rose to 46%']);
  assert.deepEqual(said.filter(x => x.startsWith('Thermostat')), ['Thermostat: Turned off by Away mode', 'Thermostat: Heating · 25 min']);
  assert.deepEqual(said.filter(x => x.startsWith('Speaker')), ['Speaker: Turned off', 'Speaker: Started playing']);
  assert.deepEqual(said.filter(x => x.startsWith('Shade')), ['Shade: Opened']);
  assert.ok(rows.every((r, i) => !i || rows[i - 1].t >= r.t), 'newest first');
});

test('the popup: loading, a failed request, an empty span, and rows by day with Show more', async () => {
  const c = await ctx(), sh = {type: 'room-activity', room: 'living_room', span: 'today', more: 0};
  assert.match(roomActivitySheet(c, sh, {status: 'loading'}), /Loading activity/);
  const err = roomActivitySheet(c, sh, {status: 'error'});
  assert.match(err, /Activity isn’t available/); assert.match(err, /data-act="ra-retry"/);
  assert.match(roomActivitySheet(c, sh, {status: 'ok', rows: []}), /Nothing happened in this room today/);
  assert.match(roomActivitySheet(c, {...sh, span: '7d'}, {status: 'ok', rows: []}), /in the last 7 days/);
  const at = +T0 - H, rows = Array.from({length: ACTIVITY_PAGE + 5}, (_, i) => ({t: at - i * 60 * M, id: 'light.a', kind: 'light', name: 'Lamp', word: 'Turned on', by: i ? '' : 'Sam'}));
  const html = roomActivitySheet(c, sh, {status: 'ok', rows});
  assert.match(html, /ra-day">Today</); assert.match(html, /ra-day">Yesterday</);
  assert.match(html, /Turned on · by Sam/);
  assert.equal((html.match(/class="ra-row"/g) || []).length, ACTIVITY_PAGE);
  assert.match(html, /Show more \(5\)/);
  assert.doesNotMatch(roomActivitySheet(c, {...sh, more: 1}, {status: 'ok', rows}), /Show more/);
  assert.equal(roomActivitySheet(c, {...sh, room: 'gone'}, {status: 'ok', rows}), '');
});

test('the demo answers a whole room’s week', async () => {
  const {m, ha} = await ctx(), R = m.rooms.living_room, items = activityItems(m, 'living_room', R.lights, R.media);
  const {start, end} = activitySpan('7d', +T0), msgs = activityMessages(items, start, end), ask = x => (x ? ha.hass.connection.sendMessagePromise(x) : null);
  const [res, clim, log] = await Promise.all([ask(msgs.history), ask(msgs.climate), ask(msgs.logbook)]);
  const rows = activityEvents(items, {res, clim, log, people: {}, start, end});
  assert.ok(rows.some(r => r.kind === 'motion' && /^Detected \d+ times$/.test(r.word)));
  assert.ok(rows.some(r => r.kind === 'climate' && /^Heating · /.test(r.word)));
  assert.ok(rows.some(r => r.kind === 'light'));
});

test('changes from before the span only set where it starts, and are never rows', () => {
  const items = [{id: 'light.b', kind: 'light', name: 'Lamp'}, {id: 'sensor.t', kind: 'temperature', name: 'Temperature', from: 'F', to: 'F'}];
  const res = {'light.b': [{s: 'off', lu: s(-2 * H)}, {s: 'on', lu: s(-H)}, {s: 'on', lu: s(H)}], 'sensor.t': [{s: '60', lu: s(-H)}, {s: '70', lu: s(-1)}, {s: '70.4', lu: s(H)}]};
  assert.deepEqual(activityEvents(items, {res, start: 0, end: 2 * H}), []);
});

test('on a phone the button is at the end of the panel, so the room’s name keeps its room', async () => {
  const c = await ctx(); c.layout = {name: 'phone', width: 390, height: 844};
  const html = roomSheet(c, 'living_room');
  assert.doesNotMatch(head(html), /room-activity/);
  assert.match(html.slice(html.indexOf('<div class="room-panel"')), /rs-act-row" data-act="room-activity"[^>]*>.*Room activity/);
});
