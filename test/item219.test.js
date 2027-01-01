// 219 (GitHub #77): a Room tile's status line, in the temperature's place: what in the room needs attention, most urgent first.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile, newDisplayPatch} from '../src/core/profiles.js';
import {cleanTiles, roomTop, TILE_EDITS} from '../src/core/tileset.js';
import {roomStatus, openFor} from '../src/ui/rooms.js';
import {TILE_VIEWS} from '../src/ui/tiles.js';
import {isLockedAct} from '../src/core/lock.js';

const NOW = Date.UTC(2027, 0, 1, 20, 0), ago = m => new Date(NOW - m * 6e4).toISOString();
const s = (state, attributes, min = 5) => ({state, attributes, last_changed: ago(min)});
const base = {
  'light.lamp': s('on', {friendly_name: 'Lamp'}),
  'binary_sensor.den_window': s('on', {friendly_name: 'Den Window', device_class: 'window'}, 12),
  'binary_sensor.den_window_2': s('on', {friendly_name: 'Den Side Window', device_class: 'window'}, 40),
  'binary_sensor.den_leak': s('off', {friendly_name: 'Den Leak', device_class: 'moisture'}),
  'cover.den_shade': s('open', {friendly_name: 'Den Shade', current_position: 92}),
  'climate.den': s('heat', {friendly_name: 'Den', hvac_action: 'heating', temperature: 22, current_temperature: 20}),
  'media_player.den': s('playing', {friendly_name: 'Sonos', media_title: 'Song'}),
  'sensor.den_temp': s('21.4', {friendly_name: 'Den Temperature', device_class: 'temperature', unit_of_measurement: '°C'}),
};
const model = st => buildModel({areas: [{area_id: 'den', name: 'Den'}], states: st, config: {unit_system: {temperature: '°C'}},
  entities: Object.keys(st).map(entity_id => ({entity_id, area_id: 'den'}))});
const ctx = (st = base, p = {}, item = null) => ({m: model(st), p: normalizeProfile({...defaultProfile('d'), ...p}), now: NOW, states: st, hassUrl: u => u, layout: {name: 'wide'}, tileItem: item, events: []});
const texts = c => roomStatus(c, c.m.rooms.den).map(x => x.text);

test('219: the parts come most urgent first, with how long what’s open has been open', () => {
  assert.deepEqual(texts(ctx()), ['2 windows open · 40 min', 'Heating to 22°', 'Sonos · playing']);
  const leak = ctx({...base, 'binary_sensor.den_leak': s('on', {friendly_name: 'Den Leak', device_class: 'moisture'})});
  assert.deepEqual(roomStatus(leak, leak.m.rooms.den)[0], {tone: 'bad', ic: 'droplet', text: 'Leak detected', short: 'Leak', to: 'safety'});
  const dark = ctx({...base, 'binary_sensor.den_leak': s('unavailable', {friendly_name: 'Den Leak', device_class: 'moisture'})});
  assert.equal(texts(dark)[1], 'Leak sensor offline');   // 217's rule: a sensor that isn't answering is a problem, after what's open
  const one = ctx({...base, 'binary_sensor.den_window_2': s('off', {friendly_name: 'Den Side Window', device_class: 'window'})});
  assert.equal(roomStatus(one, one.m.rooms.den)[0].short, 'Window · 12m');
});

test('219: shades only under Open items; All closed only in a room with door or window sensors', () => {
  const c = ctx();
  assert.ok(!texts(c).some(t => t.startsWith('Shade')));
  assert.ok(roomStatus(c, c.m.rooms.den, {shades: true}).some(x => x.text === 'Shade 92% open'));
  const calm = {...base, 'binary_sensor.den_window': s('off', {device_class: 'window'}), 'binary_sensor.den_window_2': s('off', {device_class: 'window'}), 'climate.den': s('off', {}), 'media_player.den': s('off', {})};
  const q = ctx(calm);
  assert.deepEqual(texts(q), []);
  assert.equal(roomStatus(q, q.m.rooms.den).closed, true);
  const bare = ctx({'light.lamp': base['light.lamp']});
  assert.equal(roomStatus(bare, bare.m.rooms.den).closed, false);
  assert.deepEqual(openFor(NOW, NOW - 3 * 36e5), ['3 h', '3h']);
  assert.deepEqual(openFor(NOW, null), ['', '']);
});

test('219: Top line per tile; existing tiles unchanged, new displays and newly added Room tiles on Automatic', () => {
  assert.equal(roomTop(cleanTiles({}), {card: 'area.den'}), 'temp');
  assert.equal(roomTop(cleanTiles({}), {card: 'area.den', noRead: true}), 'off');
  assert.equal(roomTop(cleanTiles({roomStatus: true}), {card: 'area.den'}), 'auto');
  assert.equal(cleanTiles(newDisplayPatch({deviceType: 'tablet'}, defaultProfile('d')).tiles).roomStatus, true);
  const sc = [{id: 'a', name: 'Main', items: []}];
  assert.equal(TILE_EDITS.add(sc, {screen: 0, card: 'area.den', size: 'w'})[0].items[0].line, 'auto');
  assert.equal(TILE_EDITS.add(sc, {screen: 0, card: 'light.lamp', size: 's'})[0].items[0].line, undefined);
  const set = TILE_EDITS.line([{id: 'a', name: 'Main', items: [{card: 'area.den', size: 'w', noRead: true}]}], {screen: 0, i: 0, line: 'status'});
  assert.deepEqual(set[0].items[0], {card: 'area.den', size: 'w', line: 'status'});
  assert.equal(cleanTiles({sets: {m: set}}).sets.m[0].items[0].line, 'status');
  assert.equal(cleanTiles({sets: {m: [{id: 'a', name: 'M', items: [{card: 'area.den', size: 'w', line: 'nope'}]}]}}).sets.m[0].items[0].line, undefined);
});

test('219: the tile shows the line in the temperature’s place, short on Small, two parts on Large', () => {
  const view = (z, line) => TILE_VIEWS.room(ctx(base, {}, {card: 'area.den', size: z, line}), 'area.den', z).body;
  assert.doesNotMatch(view('w', 'temp'), /tt-stl/);
  assert.match(view('w', 'temp'), /tt-v num">21°/);
  const w = view('w', 'auto');
  assert.match(w, /class="tt-stl" data-act="tiles-open" data-id="doors"/);
  assert.match(w, /2 windows open · 40 min<\/b><i class="tt-stm">\+2<\/i><\/span>/);
  assert.doesNotMatch(w, /tt-v num/);
  assert.match(view('s', 'auto'), /<b>2 windows · 40m<\/b>/);
  assert.equal((view('l', 'auto').match(/tt-sti/g) || []).length, 2);
  assert.doesNotMatch(view('w', 'off'), /tt-stl|tt-v num/);
  const calm = {...base, 'binary_sensor.den_window': s('off', {device_class: 'window'}), 'binary_sensor.den_window_2': s('off', {device_class: 'window'}), 'climate.den': s('off', {}), 'media_player.den': s('off', {})};
  calm['cover.den_shade'] = s('closed', {friendly_name: 'Den Shade', current_position: 0});
  const quiet = z => TILE_VIEWS.room(ctx(calm, {}, {card: 'area.den', size: 'w', line: z}), 'area.den', 'w').body;
  assert.match(quiet('auto'), /tt-v num">21°/);   // Automatic: the temperature while nothing needs attention
  assert.match(quiet('status'), /All closed/);
});

test('239: Interface lock holds back the Top line, like every other tile edit', () => {
  assert.ok(isLockedAct('tile-line'));
});
