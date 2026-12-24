// 3.1.2: GitHub #21 (Security's camera columns, at 16:9) and #23 (the setpoint while off, a typed name kept as written, air-quality
// sensors in rooms, Home Assistant cards moved on Classic Home, Copy from a dashboard).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {roomSensors} from '../src/core/history.js';
import {offSetpoint, airText, roomGroups} from '../src/ui/climate.js';
import {autoCamCols, camGrid} from '../src/ui/security.js';
import {roomSheet} from '../src/ui/sheets.js';

const s = (state, attributes = {}) => ({state, attributes, last_changed: '2026-12-01T00:00:00Z', last_updated: '2026-12-01T00:00:00Z'});
const house = {
  areas: [{area_id: 'living', name: 'Living Room'}], floors: [], devices: [{id: 'd-car', name: 'Car', area_id: 'living'}],
  entities: ['sensor.living_co2', 'sensor.living_pm25', 'sensor.living_temp', 'sensor.hidden_voc', 'climate.living'].map(id => ({entity_id: id, area_id: 'living', ...(id === 'sensor.hidden_voc' ? {hidden: true} : {})})),
  states: {
    'sensor.living_co2': s('623', {friendly_name: 'Living Room CO2', device_class: 'carbon_dioxide', unit_of_measurement: 'ppm'}),
    'sensor.living_pm25': s('8.4', {friendly_name: 'Living Room PM2.5', device_class: 'pm25', unit_of_measurement: 'µg/m³'}),
    'sensor.living_temp': s('21.5', {friendly_name: 'Living Room Temperature', device_class: 'temperature', unit_of_measurement: '°C'}),
    'sensor.hidden_voc': s('120', {friendly_name: 'VOC', device_class: 'volatile_organic_compounds', unit_of_measurement: 'µg/m³'}),
    'climate.living': s('off', {friendly_name: 'Daikin Living Room', temperature: 21, hvac_modes: ['off', 'heat'], current_temperature: 21.5}),
  },
};

test('off, the dial still says what the thermostat is set to, when it keeps a setpoint', () => {
  assert.equal(offSetpoint({target: 21}), 'Set to 21°');
  assert.equal(offSetpoint({low: 19, high: 24}), 'Set to 19–24°');
  assert.equal(offSetpoint({target: null}), 'System off', 'many thermostats report none while off');
});

test('a room’s own air-quality sensors are lines in its panel, graphs in its history and words on Climate', () => {
  const m = buildModel(house), R = m.rooms.living, p = normalizeProfile(defaultProfile('d'));
  assert.deepEqual(R.air, ['sensor.living_co2', 'sensor.living_pm25'], 'a hidden one stays out');
  assert.deepEqual(R.readings, ['sensor.living_co2', 'sensor.living_pm25']);
  assert.deepEqual(roomSensors(m, 'living').map(x => x.id), ['sensor.living_temp', 'sensor.living_co2', 'sensor.living_pm25']);
  assert.equal(m.sensors['sensor.living_co2'].kind, 'u:ppm');
  assert.equal(airText(m, R), 'CO₂ 623 ppm · PM2.5 8.4 µg/m³');
  assert.match(roomSheet({m, p, layout: {name: 'wide'}, states: house.states}, 'living'), /623 ppm/);
  assert.ok(roomGroups(m, p).some(g => g.rooms.some(r => r.id === 'living')));
  assert.equal(R.temperature, 21.5, 'the temperature is untouched');
});

test('Security: a chosen number of columns, or Automatic once the cameras have the page (GitHub #21)', () => {
  assert.deepEqual([1, 2, 4, 6, 9, 12].map(n => autoCamCols(n)), [1, 2, 2, 3, 3, 4]);
  assert.equal(autoCamCols(9, true), 2, 'portrait: two across');
  const ctx = (camCols, name = 'wide') => ({p: {camCols}, layout: {name}});
  assert.deepEqual(camGrid(ctx('auto'), 9, true), {cols: 3, rows: 3});
  assert.equal(camGrid(ctx('auto'), 9, false), null, 'Automatic beside the lists keeps the standard grid');
  assert.deepEqual(camGrid(ctx('4'), 9, false), {cols: 4, rows: 3});
  assert.deepEqual(camGrid(ctx('4'), 2, false), {cols: 2, rows: 1}, 'never more columns than cameras');
  assert.equal(camGrid(ctx('3', 'mini'), 9, true), null, 'Mini and phones keep their own');
  assert.equal(camGrid(ctx('3', 'phone'), 9, true), null);
  assert.equal(normalizeProfile({...defaultProfile('d'), camCols: 3}).camCols, '3');
  assert.equal(normalizeProfile({...defaultProfile('d'), camCols: 7}).camCols, 'auto');
  const css = readFileSync(new URL('../src/ui/styles.js', import.meta.url), 'utf8');
  assert.match(css, /\.cams\[data-cols\] \.cam\{[^}]*aspect-ratio:16\/9/, 'tiles keep 16:9');
});

test('a typed name is kept as written, and the Copy from a dashboard rows keep their sheet open (GitHub #23)', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /_setAlias\(id, name\) \{\n\s+const aliases = \{\.\.\.this\._profile\.aliases\};\n.*\n\s+if \(!name\) delete aliases\[id\]; else aliases\[id\] = name;/);
  assert.match(src, /'hacard-copy-dash', 'hacard-copy-pick'\]\.includes\(el\.dataset\.act\)/);
});
