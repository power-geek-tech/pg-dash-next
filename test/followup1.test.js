// Follow-up 1: room sensor history. A room lists its temperature and humidity sensors (offline ones too), the
// panel opens on the sensor the room's reading comes from, Home Assistant's history becomes chart points, and
// the room panel's header puts the readings on the right, each opening its history.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {roomSensors, defaultSensor, historyMessage, parseHistory, downsample, summarize, niceTicks, pointAt} from '../src/core/history.js';
import {historySheet, chartPaths, reading, timeLabels} from '../src/ui/history.js';
import {roomSheet, menuSheet} from '../src/ui/sheets.js';
import {renderClimate} from '../src/ui/climate.js';
import {defaultProfile} from '../src/core/profiles.js';
import {menuAll} from './am-pages.js';

const s = (state, attributes = {}) => ({state, attributes});
const t = (v, name) => s(String(v), {device_class: 'temperature', unit_of_measurement: '°F', friendly_name: name});
const h = (v, name) => s(String(v), {device_class: 'humidity', unit_of_measurement: '%', friendly_name: name});
const states = {
  'sensor.den_a': t(70, 'Den Shelf Temperature'), 'sensor.den_b': t(68, 'Den Desk Temperature'), 'sensor.den_c': t(72, 'Den Door Temperature'),
  'sensor.den_hum': h(44, 'Den Humidity'), 'sensor.den_old': t('unavailable', 'Den Old Temperature'),
  'sensor.den_fridge_temp': t(34, 'Den Fridge Temperature'),
  'sensor.attic_hum': h(61, 'Attic Humidity'),
  'light.den_lamp': s('on', {friendly_name: 'Den Lamp', supported_color_modes: ['onoff']}),
};
const ha = {
  floors: [{floor_id: 'first', name: '1st Floor', level: 1}],
  areas: [{area_id: 'den', name: 'Den', floor_id: 'first'}, {area_id: 'attic', name: 'Attic', floor_id: 'first'}, {area_id: 'shed', name: 'Shed', floor_id: 'first'}],
  entities: Object.keys(states).map(id => ({entity_id: id, area_id: id.split('.')[1].split('_')[0]})),
  states,
};
const m = buildModel(ha);
const ctx = (extra = {}) => ({m, p: defaultProfile('test', 'den'), now: new Date(), use24: false, ...extra});

test("a room's sensors: temperature first, reporting before offline, appliances left out", () => {
  const list = roomSensors(m, 'den');
  assert.deepEqual(list.map(x => x.id), ['sensor.den_b', 'sensor.den_a', 'sensor.den_c', 'sensor.den_old', 'sensor.den_hum']);
  assert.equal(list.find(x => x.id === 'sensor.den_old').available, false);
  assert.equal(list.find(x => x.id === 'sensor.den_hum').unit, '%');
  assert.equal(m.sensors['sensor.den_fridge_temp'].left, 'name');   // known, with the reason, but not part of the room
  assert.deepEqual(roomSensors(m, 'shed'), []);
});

test('the panel opens on the sensor the reading comes from (the median), or the other kind', () => {
  assert.equal(defaultSensor(m, 'den', 'temperature'), 'sensor.den_a');   // 68, 70, 72 → 70
  assert.equal(defaultSensor(m, 'den', 'humidity'), 'sensor.den_hum');
  assert.equal(defaultSensor(m, 'attic', 'temperature'), 'sensor.attic_hum');   // no temperature: its humidity
  assert.equal(defaultSensor(m, 'shed'), null);
});

test('the history request asks for states only over the span', () => {
  const msg = historyMessage('sensor.den_a', 24, Date.UTC(2026, 0, 2));
  assert.equal(msg.type, 'history/history_during_period');
  assert.deepEqual(msg.entity_ids, ['sensor.den_a']);
  assert.equal(msg.start_time, '2026-01-01T00:00:00.000Z');
  assert.equal(msg.no_attributes, true);
  assert.equal(msg.minimal_response, true);
});

test("HA's compressed history becomes [ms, value] with gaps for unavailable", () => {
  const res = {'sensor.den_a': [{s: '70.1', lu: 100}, {s: 'unavailable', lu: 200}, {s: '71', lu: 300}]};
  assert.deepEqual(parseHistory(res, 'sensor.den_a'), [[100000, 70.1], [200000, null], [300000, 71]]);
  assert.deepEqual(parseHistory({}, 'sensor.den_a'), []);
  assert.deepEqual(parseHistory(null, 'x'), []);
});

test('downsampling keeps peaks and dips and stays near the limit', () => {
  const pts = Array.from({length: 5000}, (_, i) => [i * 1000, i === 2500 ? 99 : i === 1000 ? 1 : 50]);
  const out = downsample(pts, 200);
  assert.ok(out.length <= 202, `${out.length} points`);
  assert.ok(out.some(p => p[1] === 99) && out.some(p => p[1] === 1));
  assert.ok(out.every((p, i) => !i || p[0] >= out[i - 1][0]), 'time order');
  const gap = downsample([...pts.slice(0, 3000), [3000000, null], ...pts.slice(3001)], 200);
  assert.equal(gap.filter(p => p[1] == null).length, 1);
});

test('summary: low, high, time-weighted average and latest', () => {
  const st = summarize([[0, 60], [1000, null], [2000, 70]], 4000);
  assert.deepEqual([st.low, st.high, st.last], [60, 70, 70]);
  assert.equal(Math.round(st.avg * 100) / 100, 66.67);   // 60 for 1 s, 70 for 2 s; the gap doesn't count
  assert.equal(summarize([[0, null]]), null);
  assert.deepEqual(niceTicks(67.3, 71.8), [66, 68, 70, 72]);
  assert.deepEqual(niceTicks(70, 70), [69, 69.5, 70, 70.5, 71]);
  assert.deepEqual(pointAt([[0, 1], [10, null], [20, 3]], 12), [20, 3]);
});

test('the graph: one line broken at gaps, held flat to now', () => {
  const g = chartPaths([[0, 60], [500, 70], [600, null], [800, 65]], 0, 1000);
  assert.equal((g.line.match(/M/g) || []).length, 2);
  assert.ok(g.line.endsWith('L1000.0 ' + ((g.hi - 65) / (g.hi - g.lo) * 300).toFixed(1)));
  assert.equal(chartPaths([[0, null]], 0, 1), null);
  // 70 holds from 500 until the sensor drops out at 600, not just to its own point.
  assert.match(g.line, /^M0\.0 [\d.]+L500\.0 ([\d.]+)L600\.0 \1M800\.0/);
  assert.equal(reading(70.25, 'temperature'), '70.3°');
  assert.equal(reading(44.6, 'humidity'), '45%');
  const start = new Date(2026, 0, 1, 1, 0).getTime();
  assert.deepEqual(timeLabels(start, start + 24 * 36e5, 24).map(x => x[1]), ['6 AM', '12 PM', '6 PM', '12 AM']);
});

test('history panel: sensor choice, spans, loading, failure, nothing recorded, a room with no sensors', () => {
  const c = ctx(), sh = {room: 'den', id: 'sensor.den_a', range: '24h'};
  const loading = historySheet(c, sh, {status: 'loading'});
  assert.match(loading, /Loading history/);
  assert.equal((loading.match(/data-act="hist-sensor"/g) || []).length, 5);
  assert.match(loading, /data-id="sensor.den_a" data-hold="sensor.den_a" data-sec="sensors:den" aria-pressed="true"/);
  assert.match(loading, /data-v="7d" aria-pressed="false">7 days/);
  assert.match(historySheet(c, sh, {status: 'error'}), /History isn’t available[\s\S]*hist-retry/);
  assert.match(historySheet(c, sh, {status: 'ok', points: [], start: 0, end: 1}), /No readings in the last 24 hours/);
  const ok = historySheet(c, sh, {status: 'ok', points: [[0, 69], [500, 71]], start: 0, end: 1000});
  assert.match(ok, /class="hchart temperature"/);
  assert.match(ok, /Low<\/span><b class="num">69.0°/);
  assert.match(historySheet(c, {...sh, id: 'sensor.den_old'}, {status: 'loading'}), /isn’t reporting right now/);
  assert.match(historySheet(c, {room: 'shed', id: null, range: '24h'}), /No sensors to show/);
});

test('room panel header: name on the left, temperature and humidity on the right, each opening history', () => {
  const html = roomSheet(ctx(), 'den');
  const head = html.slice(0, html.indexOf('room-panel'));
  assert.match(head, /<h2>Den<\/h2><span>1 light on<\/span>/);   // the status line stays under the name
  assert.match(head, /rs-read"><button class="rs-t num" data-act="sensor-history" data-room="den" data-kind="temperature"[^>]*>70°<\/button><button class="rs-h" data-act="sensor-history" data-room="den" data-kind="humidity"[^>]*>44% humidity<\/button>/);
  assert.ok(head.indexOf('rs-read') < head.indexOf('close-sheet'));
  // A room with only humidity shows just that; a room with neither shows no readings.
  assert.doesNotMatch(roomSheet(ctx(), 'attic'), /rs-t num/);
  assert.match(roomSheet(ctx(), 'attic'), /aria-label="Humidity 61%: show history"/);
  assert.doesNotMatch(roomSheet(ctx(), 'shed'), /rs-read/);
});

test('Climate: a room row taps to its history, and its hold menu offers View sensor history', () => {
  const html = renderClimate({...ctx(), weather: null});
  assert.match(html, /class="rt[^"]*" data-hold="area.den" data-sec="climate:first" data-act="sensor-history" data-room="den"/);
  const menu = menuSheet(ctx(), {id: 'area.den', section: 'climate:first', haName: 'Den'});
  assert.match(menu, /data-act="sensor-history"[^>]*data-room="den"[\s\S]*View sensor history/);
  assert.doesNotMatch(menuSheet(ctx(), {id: 'area.den', section: 'rooms:first', haName: 'Den'}), /View sensor history/);
});

test('history panel sensors: hold for the shared menu, hide and restore, rename, arrange', () => {
  const base = defaultProfile('test', 'den');
  const sh = {room: 'den', id: 'sensor.den_a', range: '24h'};
  // Each sensor button holds for the menu, in the "sensors:<room>" section.
  const html = historySheet(ctx(), sh, {status: 'loading'});
  assert.match(html, /data-section="sensors:den"/);
  assert.equal((html.match(/data-hold="sensor\.den_[a-z]+" data-sec="sensors:den"/g) || []).length, 5);
  // The menu for a sensor: Rename, Move, Hide (from Den sensors), and Home Assistant's history and details.
  const menu = menuAll(ctx(), {id: 'sensor.den_hum', section: 'sensors:den', haName: 'Den Humidity'});   // 4.1.0: Move and Hide are pages of the Action Menu
  assert.match(menu, /<h2>Humidity<\/h2>/);
  assert.match(menu, /data-act="rename"/);
  assert.match(menu, /data-act="move" data-sec="sensors:den"/);
  assert.match(menu, /data-act="hide-item" data-sec="sensors:den" data-id="sensor.den_hum"[\s\S]*And leave it out of the room’s reading/);
  assert.match(menu, /History &amp; details/);
  // Hidden on this display: gone from the panel, counted in a Hidden button, skipped when choosing the default.
  const p = {...base, hidden: {'sensors:den': ['sensor.den_a', 'sensor.den_old']}};
  assert.deepEqual(roomSensors(m, 'den', p).map(x => x.id), ['sensor.den_b', 'sensor.den_c', 'sensor.den_hum']);
  assert.equal(defaultSensor(m, 'den', 'temperature', p), 'sensor.den_b');
  const hid = historySheet(ctx({p}), {...sh, id: 'sensor.den_b'}, {status: 'loading'});
  assert.doesNotMatch(hid, /data-id="sensor.den_a"/);
  assert.match(hid, /data-act="show-hidden" data-sec="sensors:den">[\s\S]*Hidden \(2\)/);
  const none = {...base, hidden: {'sensors:den': roomSensors(m, 'den').map(x => x.id)}};
  assert.match(historySheet(ctx({p: none}), sh, {status: 'loading'}), /Every sensor here is hidden[\s\S]*Hidden \(5\)/);
  // A display's own order, and arranging (wiggle, drag, − badge, no tap action).
  const ordered = {...base, order: {'sensors:den': ['sensor.den_hum', 'sensor.den_c']}};
  assert.deepEqual(roomSensors(m, 'den', ordered).map(x => x.id).slice(0, 2), ['sensor.den_hum', 'sensor.den_c']);
  const arr = historySheet(ctx({arrange: 'sensors:den'}), sh, {status: 'loading'});
  assert.match(arr, /hs-pick [^"]*wiggle" +data-move="sensor.den_a"/);
  assert.doesNotMatch(arr, /data-act="hist-sensor"/);
  // A rename on this display is the sensor's name in the panel.
  const renamed = buildModel(ha, {names: {'sensor.den_hum': 'Bookshelf'}});
  assert.match(historySheet({...ctx(), m: renamed}, sh, {status: 'loading'}), /<span class="nm">Bookshelf<\/span>/);
});
