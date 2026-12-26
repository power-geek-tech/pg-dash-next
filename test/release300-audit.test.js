// 3.0.0: the Codex audit's findings (vehicles, Home's All secure, All off and light groups, car freshness, Energy) and
// washers and dryers (GitHub issue 13), plus the hold menu's Don't include in All off.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {fromDisplayRegistry} from '../src/core/hass.js';
import {carsLockSummary, carTireAlert} from '../src/core/cars.js';
import {findIssues} from '../src/core/issues.js';
import {roomOffCalls, allOffSkipSet} from '../src/core/actions.js';
import {energyNow} from '../src/core/energy.js';
import {laundryPhase, laundryLabel, laundryEnd, durationMs, laundryText} from '../src/core/laundry.js';
import {renderVehicles} from '../src/ui/vehicles.js';
import {statusCard, roomTiles, roomDeviceIds} from '../src/ui/home.js';
import {houseRows} from '../src/ui/house.js';
import {menuSheet, lightSheet} from '../src/ui/sheets.js';
import {demoHouse} from '../demo/house.js';

const AT = new Date(2026, 4, 12, 9, 41);
const house = () => { const h = demoHouse(AT); return {states: h.states, areas: h.areas, floors: h.floors, devices: h.devices, entities: fromDisplayRegistry(h.display)}; };
const set = (ha, id, state, attrs) => { ha.states[id] = {...ha.states[id], state, ...(attrs ? {attributes: {...ha.states[id].attributes, ...attrs}} : {})}; };
const ctxOf = (ha, m, p = {}) => ({m, p: normalizeProfile({id: 'v', ...p}), states: ha.states, now: new Date(+AT + 4 * 6e4), issues: findIssues(m, {now: +AT}), use24: false});

test('1. the Vehicles header says All locked only when every lock says locked', () => {
  const st = {'lock.a': {state: 'locked'}, 'lock.b': {state: 'locked'}};
  const cars = [{lock: 'lock.a'}, {lock: 'lock.b'}, {lock: null}];
  assert.equal(carsLockSummary(cars, st), 'All locked');
  for (const [s, want] of [['unavailable', '1 not confirmed'], ['unknown', '1 not confirmed'], ['locking', '1 not confirmed'], ['jammed', '1 jammed'], ['unlocked', '1 unlocked']])
    assert.equal(carsLockSummary(cars, {...st, 'lock.b': {state: s}}), want, s);
  assert.equal(carsLockSummary(cars, {'lock.a': {state: 'unlocked'}, 'lock.b': {state: 'unavailable'}}), '1 unlocked · 1 not confirmed');
  assert.equal(carsLockSummary([{lock: null}], st), '', 'no locks, no claim');
  const ha = house();
  set(ha, 'lock.family_suv_doors', 'unavailable'); set(ha, 'lock.commuter_doors', 'unavailable');
  const html = renderVehicles(ctxOf(ha, buildModel(ha, {now: +AT})));
  assert.doesNotMatch(html, /All locked/);
  assert.match(html, /2 vehicles · 2 not confirmed/);
});

test('3. a car’s climate and tire warning that aren’t answering never look normal', () => {
  const ha = house();
  set(ha, 'climate.commuter_climate', 'unavailable');
  const html = renderVehicles(ctxOf(ha, buildModel(ha, {now: +AT})));
  assert.match(html, /Climate unknown/);
  assert.doesNotMatch(html, /Climate off/);
  const car = {tireWarn: 'binary_sensor.tpms', tireStatus: null};
  assert.equal(carTireAlert(car, {'binary_sensor.tpms': {state: 'off'}}), 'ok');
  assert.equal(carTireAlert(car, {'binary_sensor.tpms': {state: 'on'}}), 'warn');
  assert.equal(carTireAlert(car, {'binary_sensor.tpms': {state: 'unavailable'}}), 'unknown');
  assert.equal(carTireAlert(car, {}), 'unknown', 'missing from states');
  const both = {tireWarn: 'binary_sensor.tpms', tireStatus: 'sensor.tires'};
  assert.equal(carTireAlert(both, {'binary_sensor.tpms': {state: 'off'}, 'sensor.tires': {state: 'unknown'}}), 'unknown');
  assert.equal(carTireAlert(both, {'binary_sensor.tpms': {state: 'unavailable'}, 'sensor.tires': {state: 'low'}}), 'warn', 'one warning is enough');
  assert.equal(carTireAlert(both, {'binary_sensor.tpms': {state: 'off'}, 'sensor.tires': {state: 'Normal'}}), 'ok');
  assert.equal(carTireAlert({tireWarn: null, tireStatus: null}, {}), null);
});

test('2. an offline garage opener is never “closed”: Home doesn’t say All secure', () => {
  const ha = house();
  let m = buildModel(ha, {now: +AT});
  assert.ok(!findIssues(m, {now: +AT}).some(i => i.key.startsWith('garage')), 'closed: nothing to say');
  for (const s of ['unavailable', 'unknown']) {
    set(ha, 'cover.garage_door', s);
    m = buildModel(ha, {now: +AT});
    const issues = findIssues(m, {now: +AT}), it = issues.find(i => i.key === 'garage-offline:cover.garage_door');
    assert.ok(it, s);
    assert.equal(it.detail, "Can’t confirm it’s closed");
    const card = statusCard({...ctxOf(ha, m, {allSecure: 'row'}), issues});
    assert.doesNotMatch(card, /All secure/, s);
  }
  set(ha, 'cover.garage_door', 'stopped');   // a half-open door, as Security's row says
  assert.ok(findIssues(buildModel(ha, {now: +AT}), {now: +AT}).some(i => i.key === 'garage:cover.garage_door'));
  set(ha, 'cover.garage_door', 'closing');
  assert.ok(!findIssues(buildModel(ha, {now: +AT}), {now: +AT}).some(i => i.key.startsWith('garage')), 'on its way closed: no alert');
});

test('2. an offline opener whose own contact sensor says closed is fine', () => {
  const model = {entities: {
    'cover.big': {id: 'cover.big', kind: 'cover', deviceClass: 'garage', available: false, state: 'unavailable', fullName: 'Big Door', name: 'Big Door'},
    'binary_sensor.big': {id: 'binary_sensor.big', kind: 'opening', available: true, open: false, name: 'Big Door', where: 'outside'}}, rooms: {}};
  assert.equal(findIssues(model).length, 0);
  model.entities['binary_sensor.big'].available = false;
  assert.equal(findIssues(model)[0].key, 'garage-offline:cover.big');
});

const L = (id, on, extra = {}) => ({id, kind: 'light', available: true, on, brightness: 50, ...extra});
const roomModel = () => ({rooms: {den: {lights: ['light.group', 'light.a', 'light.b', 'light.lamp'], fans: ['fan.ceiling']}}, entities: {
  'light.group': L('light.group', true, {members: ['light.a', 'light.b']}), 'light.a': L('light.a', true), 'light.b': L('light.b', true), 'light.lamp': L('light.lamp', true),
  'fan.ceiling': {id: 'fan.ceiling', kind: 'fan', available: true, on: true}}});
const offIds = r => r.calls.flatMap(c => [].concat(c.data.entity_id)).sort();

test('4. All off: a group is left to its members only when they’re shown in the room', () => {
  const m = roomModel();
  assert.deepEqual(offIds(roomOffCalls(m, 'den')), ['fan.ceiling', 'light.a', 'light.b', 'light.lamp'], 'members shown: they switch, the group doesn’t');
  // Members not in the room (another room, or not in Home Assistant's areas): the group is the room's control, so it switches.
  m.rooms.den.lights = ['light.group', 'light.lamp'];
  assert.deepEqual(offIds(roomOffCalls(m, 'den')), ['fan.ceiling', 'light.group', 'light.lamp']);
  // Members hidden on this display: the visible group still switches off.
  m.rooms.den.lights = ['light.group', 'light.a', 'light.b', 'light.lamp'];
  assert.deepEqual(offIds(roomOffCalls(m, 'den', ['light.group', 'light.lamp'])), ['light.group', 'light.lamp']);
  const r = roomOffCalls(m, 'den', ['light.group', 'light.lamp']);
  assert.equal(r.count, 2);
  assert.ok(r.undo.some(c => c.data.entity_id === 'light.group'), 'and comes back on with Undo');
  assert.equal(roomOffCalls(m, 'den', ['light.group']).calls.length, 1, 'nothing switched twice');
});

test('Don’t include in All off: held-out lights, fans and a group’s held-out member stay on', () => {
  const m = roomModel();
  let r = roomOffCalls(m, 'den', null, m.rooms.den, ['light.lamp', 'fan.ceiling']);
  assert.deepEqual(offIds(r), ['light.a', 'light.b']);
  assert.equal(r.kept, 2);
  // The group alone in the room, one member held out: the other members switch, never the group (it'd take the held one along).
  m.rooms.den.lights = ['light.group'];
  r = roomOffCalls(m, 'den', null, m.rooms.den, ['light.a', 'fan.ceiling']);
  assert.deepEqual(offIds(r), ['light.b']);
  assert.deepEqual(r.undo, [{domain: 'light', service: 'turn_on', data: {entity_id: ['light.b']}}]);
  // A held-out group keeps its members on too.
  m.rooms.den.lights = ['light.group', 'light.a', 'light.b', 'light.lamp'];
  assert.deepEqual([...allOffSkipSet(m, ['light.group'])].sort(), ['light.a', 'light.b', 'light.group']);
  assert.deepEqual(offIds(roomOffCalls(m, 'den', null, m.rooms.den, ['light.group'])), ['fan.ceiling', 'light.lamp']);
  // Everything on is held out: nothing to do, and the count says why.
  r = roomOffCalls(m, 'den', ['light.lamp'], m.rooms.den, ['light.lamp']);
  assert.equal(r.count, 0); assert.equal(r.kept, 1); assert.equal(r.calls.length, 0);
});

test('Don’t include in All off: the hold menu and the light panel, and the saved setting', () => {
  const ha = house(), m = buildModel(ha, {now: +AT}), id = 'light.living_room_floor_lamp';
  const ctx = p => ({...ctxOf(ha, m, p)});
  assert.match(menuSheet(ctx(), {id, section: 'room:living_room', haName: 'x'}), /data-act="alloff-toggle"[^>]*>.*Exclude from All off/s);
  assert.match(menuSheet(ctx({allOffSkip: [id]}), {id, section: 'room:living_room', haName: 'x'}), /Include in All off/);
  assert.doesNotMatch(menuSheet(ctx({allOffSkip: [id]}), {id, section: 'room:living_room', haName: 'x'}), /Exclude from/);
  assert.match(lightSheet(m.entities[id], m, 'room:living_room', {skip: []}), /Exclude from All off/);
  assert.match(lightSheet(m.entities[id], m, 'room:living_room', {skip: [id]}), /Include in All off/);
  assert.doesNotMatch(lightSheet(m.entities[id], m, 'room:living_room', {skip: [id], locked: true}), /All off/, 'not with Interface lock on');
  const sw = Object.values(m.entities).find(e => e.kind === 'switch');
  assert.match(menuSheet(ctx(), {id: sw.id, section: null, haName: 'x'}), /alloff-toggle/, '3.7.1: a room’s All off turns switches off, so they have the row');
  assert.deepEqual(normalizeProfile({id: 'x', allOffSkip: [id, id, 'switch.kettle', 'nonsense', 'cover.den']}).allOffSkip, [id, 'switch.kettle', 'cover.den'], '3.7.1: switches too');
});

test('5. a car’s Updated time: its own report, else its readings, never a button press', () => {
  const ha = house(), btn = 'button.family_suv_remote_start';
  ha.states[btn] = {...ha.states[btn], state: new Date(+AT).toISOString(), last_updated: new Date(+AT).toISOString()};
  const suv = buildModel(ha, {now: +AT}).cars.find(c => c.name === 'Family SUV');
  assert.equal(suv.reported, false);
  assert.ok(suv.updated < +AT - 30e3, 'pressing Remote start doesn’t make the car fresh');
  const html = renderVehicles(ctxOf(ha, buildModel(ha, {now: +AT})));
  assert.match(html, /Last change/, 'and the card says what it is');
  assert.equal(buildModel(ha, {now: +AT}).cars.find(c => c.name === 'Commuter').reported, true);
});

test('6. Energy: no house total while a part isn’t reporting', () => {
  const parts = [{id: 'sensor.grid', sign: 1, kind: 'grid'}, {id: 'sensor.sun', sign: 1, kind: 'solar'}];
  const s = v => ({state: v, attributes: {unit_of_measurement: 'W'}});
  assert.deepEqual(energyNow(parts, {'sensor.grid': s('unavailable'), 'sensor.sun': s('900')}), {use: null, by: {solar: 900}, missing: ['grid']});
  assert.equal(energyNow(parts, {'sensor.grid': s('300'), 'sensor.sun': s('900')}).use, 1200);
  const pair = [{id: 'sensor.in', sign: 1, kind: 'grid'}, {id: 'sensor.out', sign: -1, kind: 'grid'}];
  assert.deepEqual(energyNow(pair, {'sensor.in': s('500'), 'sensor.out': s('unknown')}), {use: null, by: {}, missing: ['grid']}, 'half a grid pair is no grid reading');
});

test('7. washers and dryers: the cycle, not the Power switch', () => {
  for (const [v, phase] of [['rinsing', 'running'], ['spinning', 'running'], ['detecting', 'running'], ['power_off', 'off'], ['end', 'finished'], ['pause', 'paused'],
    ['initial', 'idle'], ['reserved', 'idle'], ['error', 'error'], ['BSH.Common.EnumType.OperationState.Run', 'running'], ['BSH.Common.EnumType.OperationState.Finished', 'finished'],
    ['BSH.Common.EnumType.OperationState.Inactive', 'off'], ['finish', 'finished'], ['none', 'idle'], ['unavailable', null]]) assert.equal(laundryPhase(v), phase, v);
  assert.equal(laundryLabel('rinse', 'running'), 'Rinsing');
  assert.equal(laundryLabel('wrinkle_care', 'running'), 'Wrinkle care');
  assert.equal(durationMs({state: '1:05'}), 65 * 6e4);
  assert.equal(durationMs({state: '38', attributes: {unit_of_measurement: 'min'}}), 38 * 6e4);
  assert.equal(durationMs({state: '2', attributes: {unit_of_measurement: 'h'}}), 72e5);
  assert.equal(durationMs({state: 'soon'}), null);
  assert.equal(laundryEnd({state: '2026-05-12T10:30:00Z', attributes: {device_class: 'timestamp'}}), Date.parse('2026-05-12T10:30:00Z'));
  assert.equal(laundryEnd({state: '30', attributes: {unit_of_measurement: 'min'}, last_updated: '2026-05-12T10:00:00Z'}), Date.parse('2026-05-12T10:30:00Z'));

  const ha = house(), m = buildModel(ha, {now: +AT});
  const dryer = m.laundry.find(a => a.id === 'dev_dryer'), washer = m.laundry.find(a => a.id === 'dev_washer');   // by id: the demo also has a Whirlpool-style one (GitHub #16)
  assert.equal(washer.name, 'Washer'); assert.equal(washer.kind, 'washer'); assert.equal(washer.room, 'garage'); assert.equal(washer.power, 'switch.washer_power');
  assert.equal(washer.phase, 'running'); assert.equal(washer.label, 'Rinsing'); assert.equal(washer.endsAt, +AT + 38 * 6e4);
  assert.equal(dryer.kind, 'dryer'); assert.equal(dryer.phase, 'finished'); assert.equal(dryer.endsAt, null);
  assert.equal(m.entities['switch.washer_power'].laundry, 'dev_washer');
  const ctx = ctxOf(ha, m);
  const ids = roomDeviceIds(ctx, 'garage');
  assert.ok(ids.includes('switch.washer_power'), 'its tile comes into its room by itself, as lights do');
  const tiles = roomTiles(ctx, 'garage').join('');
  assert.match(tiles, /<b>Washer<\/b><small>Rinsing · done 10:19 AM<\/small>/);
  assert.match(tiles, /<b>Dryer<\/b><small>Finished 8:49 AM<\/small>/);
  assert.doesNotMatch(tiles, /Washer Power/, 'named for the appliance, not its switch');
  const rows = houseRows(ctx);
  assert.match(rows, /Washer · Rinsing<\/b><small>Done 10:19 AM · Garage/);
  assert.match(rows, /Dryer · Finished<\/b><small>At 8:49 AM · Garage/);
  // Switched off: no row on Home, and the tile says Off.
  set(ha, 'sensor.washer_current_status', 'power_off');
  const m2 = buildModel(ha, {now: +AT});
  assert.doesNotMatch(houseRows(ctxOf(ha, m2)), /Washer ·/);
  assert.match(roomTiles(ctxOf(ha, m2), 'garage').join(''), /<b>Washer<\/b><small>Off<\/small>/);
  assert.equal(laundryText({phase: 'running', label: 'Drying', endsAt: null}, String), 'Drying', 'no time sensor: no time made up');
});

test('7. a dishwasher, or a car’s washer fluid, is no laundry', () => {
  const states = {'sensor.dw_status': {state: 'running', attributes: {friendly_name: 'Dishwasher Current status'}}, 'switch.dw_power': {state: 'on', attributes: {friendly_name: 'Dishwasher Power'}}};
  const ha = {states, areas: [], floors: [], devices: [{id: 'dw', name: 'Dishwasher', model: 'DW1'}], entities: [{entity_id: 'sensor.dw_status', device_id: 'dw'}, {entity_id: 'switch.dw_power', device_id: 'dw'}]};
  assert.deepEqual(buildModel(ha).laundry, []);
});
