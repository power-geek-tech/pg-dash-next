// 2.8: finding and adding devices, switches and shades, regional formats, Interface lock, the touch lesson, and fixes to
// events that end at midnight, setpoint limits and what a silent phone is said to be doing. The gestures are checked in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {eventTimes} from '../src/core/time.js';
import {eventDays} from '../src/ui/calendar.js';
import {convertTemp, convertMeasure, displayUnits, shows24, weatherIn, shownClimate} from '../src/core/units.js';
import {bumpSetpoint, setpointGap, tapCalls, roomOffCalls, coverPositionCalls} from '../src/core/actions.js';
import {defaultProfile, normalizeProfile, createProfileStore} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {findDevices, whereIs, contactList} from '../src/core/finder.js';
import {isLockedAct, isLockedHold} from '../src/core/lock.js';
import {personStatus} from '../src/core/people.js';
import {findIssues} from '../src/core/issues.js';
import {startLesson, lessonBack, renderLesson} from '../src/ui/lesson.js';
import {roomDeviceIds} from '../src/ui/home.js';
import {coverSheet, menuSheet, roomSheet} from '../src/ui/sheets.js';
import {foundSheet, roomSensorSheet} from '../src/ui/finder.js';
import {renderSettings} from '../src/ui/settings.js';

const s = (state, attributes = {}) => ({state, attributes, last_changed: '2026-12-01T00:00:00Z', last_updated: '2026-12-01T00:00:00Z'});
const T = (v, name, unit = '°F') => s(String(v), {friendly_name: name, device_class: 'temperature', unit_of_measurement: unit});
const house = {
  areas: [{area_id: 'den', name: 'Den'}, {area_id: 'kitchen', name: 'Kitchen'}], floors: [],
  devices: [{id: 'd-plug', name: 'Heater Plug', area_id: null}, {id: 'd-purifier', name: 'Den Purifier', area_id: 'den'}, {id: 'd-tablet', name: 'Wall Tablet', area_id: 'den'}, {id: 'd-weird', name: 'Édith’s "Lamp" <3', area_id: 'den'}],
  entities: [{entity_id: 'switch.heater', device_id: 'd-plug'}, {entity_id: 'sensor.heater_power', device_id: 'd-plug'}, {entity_id: 'switch.heater_led', device_id: 'd-plug', entity_category: 'config'},
    {entity_id: 'fan.purifier', device_id: 'd-purifier'}, {entity_id: 'switch.purifier_child_lock', device_id: 'd-purifier'}, {entity_id: 'switch.tablet_screen', device_id: 'd-tablet', platform: 'fully_kiosk'},
    {entity_id: 'light.odd', device_id: 'd-weird'},
    ...['light.den', 'switch.coffee', 'cover.shade', 'cover.oneway', 'cover.garage', 'sensor.den_temp', 'sensor.den_freezer', 'binary_sensor.side', 'binary_sensor.cabinet', 'climate.den', 'vacuum.robo', 'sensor.co2']
      .map(id => ({entity_id: id, area_id: id === 'switch.coffee' ? 'kitchen' : 'den'}))],
  states: {
    'light.den': s('on', {friendly_name: 'Den Light', supported_color_modes: ['brightness'], brightness: 128}), 'light.odd': s('off', {friendly_name: 'Édith’s "Lamp" <3', supported_color_modes: ['onoff']}),
    'switch.heater': s('off', {friendly_name: 'Heater'}), 'sensor.heater_power': s('12', {friendly_name: 'Heater Power', device_class: 'power', unit_of_measurement: 'W'}), 'switch.heater_led': s('on', {friendly_name: 'Heater LED'}),
    'fan.purifier': s('on', {friendly_name: 'Den Purifier'}), 'switch.purifier_child_lock': s('off', {friendly_name: 'Den Purifier Child Lock'}), 'switch.tablet_screen': s('on', {friendly_name: 'Wall Tablet Screen'}),
    'switch.coffee': s('on', {friendly_name: 'Coffee Maker'}), 'cover.shade': s('open', {friendly_name: 'Den Shade', device_class: 'shade', supported_features: 15, current_position: 40}),
    'cover.oneway': s('unknown', {friendly_name: 'Den Awning', device_class: 'awning', supported_features: 3}), 'cover.garage': s('closed', {friendly_name: 'Garage', device_class: 'garage', supported_features: 3}),
    'sensor.den_temp': T(70, 'Den Temperature'), 'sensor.den_freezer': T(0, 'Den Freezer Temperature'), 'sensor.co2': s('600', {friendly_name: 'Den CO2', device_class: 'carbon_dioxide', unit_of_measurement: 'ppm'}),
    'binary_sensor.side': s('on', {friendly_name: 'Pantry Door', device_class: 'door'}), 'binary_sensor.cabinet': s('off', {friendly_name: 'Cabinet Door', device_class: 'door'}),
    'climate.den': s('heat_cool', {friendly_name: 'Den', hvac_modes: ['off', 'heat', 'cool', 'heat_cool'], current_temperature: 70, target_temp_low: 68, target_temp_high: 74, target_temp_step: 1, min_temp: 45, max_temp: 90, supported_features: 2}),
    'vacuum.robo': s('docked', {friendly_name: 'Robo'}),
  },
};
const build = (p = {}, units) => buildModel(house, {placed: p.placed, roomSensors: p.roomSensors, contactKinds: p.contactKinds, keep: [p.inside], units: units || {ha: 'F', temp: 'F', chosen: null}});
const prof = (patch = {}) => normalizeProfile({...defaultProfile('d', 'den'), os: 'android', ...patch});
const find = (p = prof(), extra = {}) => ({m: build(p), p, states: house.states, registry: new Map(house.entities.map(e => [e.entity_id, e])), devices: house.devices, areas: house.areas, ...extra});

// ── calendar ──
const days = (start, end) => eventDays(eventTimes({start, end})).length;
test('an event that ends at midnight belongs to the day it was on', () => {
  const tz = process.env.TZ;
  try {
    for (const zone of ['America/New_York', 'Asia/Kolkata', 'Pacific/Auckland', 'UTC']) {
      process.env.TZ = zone;
      const at = (d, h, m = 0) => ({dateTime: new Date(2026, 5, d, h, m).toISOString()});
      assert.equal(days(at(10, 22), at(11, 0)), 1, zone);
      assert.equal(days(at(10, 22), at(11, 0, 1)), 2, 'a minute past midnight is the next day too');
      assert.equal(days(at(10, 0), at(11, 0)), 1, 'midnight to midnight');
      assert.equal(days(at(10, 22), at(13, 0)), 3);
      assert.equal(days({date: '2026-06-10'}, {date: '2026-06-11'}), 1, 'all day: Home Assistant’s end is the day after');
      assert.equal(days({date: '2026-06-10'}, {date: '2026-06-13'}), 3);
    }
    process.env.TZ = 'America/New_York';   // the clocks change on March 8 and November 1, 2026
    assert.equal(days({date: '2026-03-08'}, {date: '2026-03-09'}), 1);
    assert.equal(days({date: '2026-10-31'}, {date: '2026-11-03'}), 3);
    assert.equal(days({dateTime: '2026-11-01T23:00:00-05:00'}, {dateTime: '2026-11-02T00:00:00-05:00'}), 1);
    assert.equal(days({dateTime: '2026-06-11T02:00:00Z'}, {dateTime: '2026-06-11T04:00:00Z'}), 1, '10 PM to midnight here, whatever zone it was written in');
  } finally { if (tz === undefined) delete process.env.TZ; else process.env.TZ = tz; }
});
test('incomplete events: no start is no event, no end is a moment or a day', () => {
  for (const e of [null, {}, {start: {}}, {start: {dateTime: 'soon'}}]) assert.equal(eventTimes(e), null);
  assert.equal(days({dateTime: '2026-06-10T12:00:00Z'}), 1);
  assert.equal(days({date: '2026-06-10'}), 1);
  assert.equal(days({dateTime: '2026-06-10T12:00:00Z'}, {dateTime: '2026-06-09T12:00:00Z'}), 1, 'an end before the start');
});

// ── regional formats ──
test('units: conversions, and nothing changes while everything follows Home Assistant', () => {
  assert.equal(convertTemp(32, 'F', 'C'), 0); assert.equal(convertTemp(100, 'C', 'F'), 212); assert.equal(convertTemp(-40, 'F', 'C'), -40);
  assert.equal(convertTemp(null, 'F', 'C'), null); assert.equal(convertTemp(5, null, 'C'), 5);
  assert.equal(Math.round(convertMeasure(10, 'mph', 'wind', 'metric').value), 16);
  assert.deepEqual(convertMeasure(4, 'm/s', 'wind', 'metric'), {value: 4, unit: 'm/s'}, 'already metric');
  assert.deepEqual(convertMeasure(4, 'furlongs', 'distance', 'metric'), {value: 4, unit: 'furlongs'});
  const ha = {unit_system: {temperature: '°F'}}, w = {temperature: 50, temperature_unit: '°F', wind_speed: 10, wind_speed_unit: 'mph'};
  assert.equal(weatherIn(w, displayUnits(prof(), ha)), w);
  assert.deepEqual([shows24(prof(), true), shows24(prof(), false), shows24(prof({timeFormat: '12'}), true), shows24(prof({timeFormat: '24'}), false)], [true, false, false, true]);
  const out = weatherIn(w, displayUnits(prof({unitTemp: 'C', unitMeasure: 'metric'}), ha));
  assert.equal(out.temperature, 10); assert.equal(out.temperature_unit, '°C'); assert.equal(out.wind_speed_unit, 'km/h');
  assert.equal(weatherIn({temperature: 50, templow: 41}, displayUnits(prof({unitTemp: 'C'}), ha), w).templow, 5, 'a forecast uses its entity’s unit');
});
test('rooms are converted once, and a mixed house agrees', () => {
  const m = build({}, {ha: 'F', temp: 'C', chosen: 'C'});
  assert.ok(Math.abs(m.rooms.den.temperature - 21.1) < 0.1);
  const mixed = buildModel({...house, states: {...house.states, 'sensor.den_temp': T(21, 'Den Temperature', '°C')}}, {units: {ha: 'F', temp: 'F', chosen: null}});
  assert.ok(Math.abs(mixed.rooms.den.temperature - 69.8) < 0.1);
});
test('setpoints: shown in this display’s unit, sent in Home Assistant’s', () => {
  const own = build({}, {ha: 'F', temp: 'C', chosen: 'C'}).entities['climate.den'], shown = shownClimate(own);
  assert.deepEqual([shown.low, shown.high, shown.unit], [20, 23.5, 'C']);
  assert.equal(own.low, 68, 'the thermostat keeps its own values');
  const up = bumpSetpoint(own, 'low', 1);
  assert.equal(up.low, 69);
  const c = {unit: 'C', show: 'F', step: 0.5, min: 7, max: 35, low: 20, high: 24, current: 21, available: true};
  assert.ok(bumpSetpoint(c, 'low', 1).low > 20 && bumpSetpoint(c, 'low', 1).low <= 21 && bumpSetpoint(c, 'low', 1).low % 0.5 === 0, 'a step the thermostat takes');
});
test('heat and cool stay a step apart, in either unit, and at the limits', () => {
  const f = {unit: 'F', step: 1, min: 45, max: 90, low: 70, high: 71}, c = {unit: 'C', step: 0.5, min: 7, max: 32, low: 20, high: 20.5};
  assert.equal(setpointGap(f), 1); assert.equal(setpointGap(c), 0.5);
  assert.equal(bumpSetpoint(f, 'low', 1).low, 70); assert.equal(bumpSetpoint(f, 'high', -1).high, 71);
  assert.equal(bumpSetpoint(c, 'low', 1).low, 20); assert.equal(bumpSetpoint({...c, low: 19}, 'low', 1).low, 19.5);
  assert.equal(bumpSetpoint({...f, high: 90}, 'high', 1).high, 90); assert.equal(bumpSetpoint({...f, low: 45}, 'low', -1).low, 45);
  const odd = {...f, low: 72, high: 71};   // already crossed, as some thermostats report
  assert.equal(bumpSetpoint(odd, 'low', 1).low, 72, 'never jumps the other way'); assert.equal(bumpSetpoint(odd, 'low', -1).low, 71);
});

// ── switches, shades and sensors ──
test('ordinary switches show in their room; options and a display’s own screen don’t', () => {
  const m = build();
  assert.deepEqual(m.rooms.kitchen.switches, ['switch.coffee']);
  assert.ok(!m.rooms.den.switches.includes('switch.purifier_child_lock'));
  assert.ok(!m.entities['switch.tablet_screen']);
  assert.ok(!build({placed: {'switch.tablet_screen': 'den'}}).entities['switch.tablet_screen'], 'not even when added by hand');
  assert.deepEqual(tapCalls(m.entities['switch.coffee']).map(c => `${c.domain}.${c.service}`), ['switch.toggle']);
  assert.ok(!JSON.stringify(roomOffCalls(m, 'kitchen')).includes('switch.coffee'), 'All off is for lights and fans');
});
test('a tap does only what a cover can do, and never moves a way into the house', () => {
  const e = build().entities, svc = x => tapCalls(x).map(c => c.service);
  assert.deepEqual(svc(e['cover.shade']), ['close_cover']);
  assert.deepEqual(svc({...e['cover.shade'], state: 'closing'}), ['stop_cover']);
  assert.deepEqual(svc({...e['cover.shade'], state: 'closing', features: 3}), [], 'no stop, no tap');
  assert.deepEqual(svc(e['cover.garage']), []); assert.deepEqual(svc(e['cover.oneway']), [], 'it never says where it is, so its panel has the buttons');
  assert.equal(e['cover.oneway'].available, true);
  assert.equal(coverPositionCalls(e['cover.shade'], 140)[0].data.position, 100);
  const m = build();
  assert.match(coverSheet(e['cover.shade'], m, 'room:den'), /data-vs="cover.shade"/);
  assert.doesNotMatch(coverSheet(e['cover.oneway'], m, 'room:den'), /data-vs=|data-v="stop"|cover-tilt/);
  assert.match(coverSheet(e['cover.garage'], m, null), /ask-garage-open/); assert.doesNotMatch(coverSheet(e['cover.garage'], m, null), /data-act="cover" data-id="cover.garage" data-v="open"/);
});
test('Home keeps the devices it had; what was added by hand joins them, and the room’s panel has the rest', () => {
  const p = prof(), q = prof({placed: {'switch.heater': 'den', 'sensor.co2': 'den'}});
  assert.ok(!roomDeviceIds({m: build(p), p}, 'den').some(id => /^(switch|cover)\./.test(id)));
  assert.ok(roomDeviceIds({m: build(p), p}, 'den', true).includes('cover.shade'));
  assert.ok(roomDeviceIds({m: build(q), p: q}, 'den').includes('switch.heater'));
  assert.deepEqual(build(q).rooms.den.readings, ['sensor.co2']);
  assert.match(roomSheet({m: build(q), p: q, layout: {name: 'wide'}, states: house.states}, 'den'), /Den CO2|CO2/);
});

// ── finding what's missing ──
test('every status says what it is and what puts it right', () => {
  const at = (id, p, extra) => whereIs(find(p, extra), id), is = (id, state, fix, p, extra) => { const w = at(id, p, extra); assert.deepEqual([w.state, w.fix], [state, fix], `${id}: ${JSON.stringify(w)}`); return w; };
  is('switch.coffee', 'on', null); is('light.den', 'on', null);
  is('light.den', 'off', 'unhide', prof({hidden: {'room:den': ['light.den']}}));
  is('switch.heater', 'add', 'place'); is('switch.heater', 'on', null, prof({placed: {'switch.heater': 'den'}}));
  is('switch.heater_led', 'add', 'place'); is('switch.purifier_child_lock', 'add', 'place');
  assert.match(is('switch.tablet_screen', 'no', null).why, /never controls a wall display/);
  assert.match(is('vacuum.robo', 'no', null).why, /no controls/);
  assert.match(is('light.den', 'no', null, prof(), {exclude: ['light.den']}).why, /exclude/);
  assert.match(is('sensor.den_freezer', 'add', 'reading').why, /appliance/);
  is('sensor.co2', 'add', 'place'); is('binary_sensor.cabinet', 'add', 'contact');
  assert.match(whereIs({...find(), states: {...house.states, 'switch.coffee': s('unavailable', {friendly_name: 'Coffee Maker'})}}, 'switch.coffee').text, /offline/);
  assert.equal(whereIs(find(), 'light.never_was').state, 'no');
});
test('a device search brings its controls first; with nothing typed, the controls that are missing', () => {
  const ids = (q, p) => findDevices(find(p), q).groups.flatMap(g => g.items.map(i => i.id));
  assert.deepEqual(ids('heater plug'), ['switch.heater', 'sensor.heater_power', 'switch.heater_led']);
  assert.deepEqual(ids('SWITCH.coffee'), ['switch.coffee']); assert.deepEqual(ids('kitchen coffee'), ['switch.coffee']);
  assert.deepEqual(ids('édith’s "lamp" <3'), ['light.odd']); assert.deepEqual(ids('zzz'), []);
  assert.ok(ids('').includes('switch.heater')); assert.ok(!ids('').includes('switch.heater_led')); assert.ok(!ids('', prof({placed: {'switch.heater': 'den'}})).includes('switch.heater'));
  const few = findDevices(find(), 'den', {limit: 2}); assert.equal(few.rows, 2); assert.ok(few.total > 2);
});
test('an unsupported device offers Home Assistant’s page and never a control; odd names are escaped', () => {
  const ctx = p => { const f = find(p); return {m: f.m, p: f.p, find: f, units: {ha: 'F', temp: 'F'}}; };
  const v = foundSheet(ctx(), 'vacuum.robo');
  assert.match(v, /data-act="more"/); assert.doesNotMatch(v, /place-open|shortcut-toggle/);
  assert.doesNotMatch(foundSheet(ctx(), 'light.odd'), /<3/);
  assert.match(foundSheet(ctx(), 'switch.heater'), /Add to a room/); assert.equal(foundSheet(ctx(), 'light.never_was'), '');
});

// ── choices that correct what PG Dash worked out ──
test('a room can use any sensor, Automatic comes back, and a lost one falls back', () => {
  const key = 'den|temperature';
  assert.equal(build().rooms.den.temperature, 70);
  assert.equal(build({roomSensors: {[key]: 'sensor.den_freezer'}}).rooms.den.temperature, 0);
  assert.equal(build({roomSensors: {[key]: 'sensor.gone'}}).rooms.den.temperature, 70);
  assert.match(roomSensorSheet({m: build(), p: prof(), units: {ha: 'F'}}, {room: 'den'}), /left out: its name suggests an appliance/);
});
test('a door’s kind can be set, and decides whether it alerts', () => {
  const openLong = p => findIssues(build(p), {now: Date.parse('2026-12-01T02:00:00Z')}).some(i => JSON.stringify(i).includes('binary_sensor.side'));
  const where = p => build(p).entities['binary_sensor.side']?.where;
  for (const [k, alerts] of [['outside', true], ['window', true], ['inside', false], ['none', false]]) {
    const p = {contactKinds: {'binary_sensor.side': k}};
    assert.equal(where(p), k === 'none' ? undefined : k); assert.equal(openLong(p), alerts, k);
  }
  assert.ok(contactList(build()).some(c => c.id === 'binary_sensor.cabinet'), 'one left out by its name can still be put right');
});

// ── profiles ──
test('an upgraded display keeps everything, has learned, and isn’t locked; a new one is taught', () => {
  const old = normalizeProfile({id: 'a', name: 'Kitchen', room: 'kitchen', os: 'android', shortcuts: ['light.den'], pin: '1234', updatedAt: 5});
  assert.deepEqual([old.learned, old.locked, old.unitTemp, old.timeFormat, old.unitMeasure], [true, false, 'auto', 'auto', 'auto']);
  assert.deepEqual(old.shortcuts, ['light.den']); assert.equal('pin' in old, false);
  assert.equal(defaultProfile('n').learned, false);
  assert.equal(normalizeProfile({...defaultProfile('n'), os: 'ios', learned: false, updatedAt: 9}).learned, false, 'set up but not taught yet, after a reload');
  const bad = normalizeProfile({...prof(), placed: 'x', roomSensors: [1], contactKinds: {'binary_sensor.side': 'portal'}, unitTemp: 'K', timeFormat: 7, unitMeasure: null});
  assert.deepEqual([bad.placed, bad.roomSensors, bad.contactKinds, bad.unitTemp, bad.timeFormat, bad.unitMeasure], [{}, {}, {}, 'auto', 'auto', 'auto']);
});
test('export and import carry the choices, not the lock or the lesson, and drop what isn’t here', () => {
  const from = prof({placed: {'switch.heater': 'den', 'switch.gone': 'den'}, roomSensors: {'den|temperature': 'sensor.den_freezer', 'attic|temperature': 'sensor.den_temp'}, contactKinds: {'binary_sensor.side': 'inside'}, unitTemp: 'C', timeFormat: '24', unitMeasure: 'metric', locked: true, learned: true});
  const {file, error} = readSettings(exportSettings(from)); assert.equal(error, undefined);
  const has = {entity: id => !!house.states[id], area: id => house.areas.some(a => a.area_id === id), device: () => true};
  const {profile: p, missing} = planImport(file, {...defaultProfile('new'), os: 'ios'}, has);
  assert.deepEqual([p.placed, p.roomSensors, p.contactKinds], [{'switch.heater': 'den'}, {'den|temperature': 'sensor.den_freezer'}, {'binary_sensor.side': 'inside'}]);
  assert.deepEqual([p.unitTemp, p.timeFormat, p.unitMeasure, p.locked, p.learned], ['C', '24', 'metric', false, false]); assert.equal(missing, 2);
});

// ── the phone's status ──
test('a phone is said to be off only when something says so; an old battery reading is a guess', () => {
  const now = Date.parse('2026-12-01T12:00:00Z'), ago = h => new Date(now - h * 3600e3).toISOString(), at = (state, h, attributes = {}) => ({state, attributes, last_changed: ago(h), last_updated: ago(h)});
  const who = o => personStatus('person.kit', {'person.kit': at('home', 30, {friendly_name: 'Kit', device_trackers: ['device_tracker.kit'], source: 'device_tracker.kit'}),
    'device_tracker.kit': at(o.tracker || 'home', o.quiet ?? 0.1, {source_type: 'gps'}), 'sensor.kit_battery_level': at(String(o.battery ?? 60), o.quiet ?? 0.1, {device_class: 'battery', unit_of_measurement: '%'}),
    ...(o.charging ? {'binary_sensor.kit_is_charging': at('on', o.quiet ?? 0.1)} : {}), ...(o.trigger ? {'sensor.kit_last_update_trigger': at(o.trigger, o.quiet ?? 0.1)} : {})}, new Map(), now);
  assert.equal(who({}).phone.status, 'online'); assert.equal(who({quiet: 6}).phone.status, 'online', 'a few quiet hours are normal');
  const silent = who({quiet: 30}); assert.equal(silent.phone.status, 'unknown'); assert.doesNotMatch(silent.phone.reason, /off|shut|battery/i);
  assert.equal(who({quiet: 30, charging: true}).phone.status, 'online');
  const gone = who({tracker: 'unavailable'}); assert.equal(gone.phone.status, 'offline'); assert.match(gone.phone.reason, /unavailable in Home Assistant/);
  const off = who({trigger: 'android.intent.action.ACTION_SHUTDOWN', quiet: 2}); assert.match(off.phone.reason, /last update said it was shutting down/); assert.match(off.label, /phone offline/);
  assert.equal(who({trigger: 'android.intent.action.BOOT_COMPLETED'}).phone.status, 'online', 'back after a restart');
  const flat = who({battery: 2, quiet: 3}); assert.match(flat.phone.reason, /may have run out/); assert.match(flat.label, /may be off/);
  assert.equal(who({battery: 2, quiet: 0.2}).phone.status, 'online'); assert.equal(who({battery: 2, quiet: 3, charging: true}).phone.status, 'online');
});

// ── Interface lock ──
test('the lock holds back every way of changing the dashboard, and no control', () => {
  for (const a of ['rename', 'move', 'hide-item', 'page-arrange', 'home-arrange', 'add-sc', 'shortcut-toggle', 'home-add', 'toggle-page', 'place', 'contact-set', 'reading-set', 'import-do', 'reset-do', 'source']) assert.ok(isLockedAct(a), a);
  for (const a of ['toggle', 'bump', 'cover', 'ask-unlock', 'nav', 'close-sheet', 'room-off', 'more', 'media', 'lesson-open-again', 'refresh-page']) assert.ok(!isLockedAct(a), a);
  assert.ok(!isLockedAct('set', 'locked'), 'it can always be turned off'); assert.ok(isLockedAct('set', 'layout')); assert.ok(!isLockedAct('set', 'agendaOpen'));
  assert.ok(isLockedHold('page.home')); assert.ok(isLockedHold('card.room')); assert.ok(!isLockedHold('light.den'));
});
test('a locked menu has the device’s actions only; locked Settings leads with the way out', () => {
  const p = prof({locked: true}), m = build(p), html = menuSheet({m, p, layout: {name: 'wide'}, states: house.states}, {type: 'item', id: 'switch.coffee', section: 'room:kitchen'});
  assert.match(html, /data-act="toggle"/); assert.doesNotMatch(html, /data-act="(rename|move|hide-item|shortcut-toggle)"/);
  const set = renderSettings({m, p, layout: {name: 'phone', width: 412, height: 900, zoom: 1}, household: {hidden: []}, states: house.states, synced: true, version: 't', browser: null, find: find(p), section: 'show'});
  assert.match(set, /data-k="locked" data-v="false"/); assert.doesNotMatch(set, /set-open|toggle-page/); assert.match(set, /isn’t security/);
});
test('two displays saved to the same Home Assistant account keep their own lock, units and choices', async () => {
  let saved = null;
  const connection = {sendMessagePromise: async msg => (msg.type === 'frontend/get_user_data' ? {value: structuredClone(saved)} : (saved = structuredClone(msg.value), null))};
  const display = async (id, patch) => {
    const m = new Map(), local = {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k)};
    const store = createProfileStore({connection, local, now: () => Date.now()});
    await store.load();
    await store.save({...store.current(() => id), os: 'android', ...patch});
    return async () => { await store.load(); return store.current(() => id); };
  };
  const a = await display('wall', {locked: true, unitTemp: 'C', placed: {'switch.heater': 'den'}, contactKinds: {'binary_sensor.side': 'inside'}}), b = await display('phone', {timeFormat: '24'});
  const [x, y] = [await a(), await b()];
  assert.deepEqual([x.locked, x.unitTemp, x.timeFormat, x.placed], [true, 'C', 'auto', {'switch.heater': 'den'}]);
  assert.deepEqual([y.locked, y.unitTemp, y.timeFormat, y.placed, y.contactKinds], [false, 'auto', '24', {}, {}]);
});

// ── the lesson ──
test('the lesson can’t be skipped the first time, always has a way without holding, and names no real device', () => {
  const first = renderLesson(startLesson());
  assert.doesNotMatch(first, /lesson-(next|done|close)/); assert.match(first, /data-act="lesson-open"/); assert.doesNotMatch(first, /data-tile|data-id/);
  assert.match(renderLesson(startLesson(true)), /lesson-close/);
  assert.match(renderLesson({...startLesson(), step: 'menu', picked: 3}), /Hidden Items/); assert.match(renderLesson({...startLesson(), step: 'page'}), /Adjust layout/);
  assert.equal(lessonBack(startLesson()), null); assert.equal(lessonBack({...startLesson(), step: 'page'}).step, 'hold');
});
