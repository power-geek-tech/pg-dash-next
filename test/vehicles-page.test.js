import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile, normalizeHousehold} from '../src/core/profiles.js';
import {fromDisplayRegistry} from '../src/core/hass.js';
import {carLockState} from '../src/core/cars.js';
import {renderVehicles, carDetailsSheet} from '../src/ui/vehicles.js';
import {demoHouse} from '../demo/house.js';

const house = () => { const h = demoHouse(new Date(2026, 4, 12, 9, 41)); return {states: h.states, areas: h.areas, floors: h.floors, devices: h.devices, entities: fromDisplayRegistry(h.display)}; };
const ctxOf = (ha, m) => ({m, p: normalizeProfile({id: 'v'}), states: ha.states, now: new Date(2026, 4, 12, 9, 45)});

test('each car reads its fuel or battery, range, odometer, lock, start, climate, tires and place', () => {
  const ha = house(), m = buildModel(ha);
  assert.deepEqual(m.cars.map(c => c.name), ['Commuter', 'Family SUV']);
  const [ev, suv] = m.cars;
  assert.equal(suv.fuel, 'sensor.family_suv_fuel_level');
  assert.equal(suv.range, 'sensor.family_suv_range');
  assert.equal(suv.odometer, 'sensor.family_suv_odometer');
  assert.equal(suv.start, 'button.family_suv_remote_start');
  assert.equal(suv.tires.length, 4);
  assert.equal(suv.battery, null, 'oil life is no battery');
  assert.equal(ev.battery, 'sensor.commuter_battery');
  assert.equal(ev.range, 'sensor.commuter_ev_range', 'an EV’s range is its battery’s');
  assert.equal(ev.charging, 'binary_sensor.commuter_charging');
  assert.equal(ev.climate, 'climate.commuter_climate');
  assert.ok(!m.climates.includes('climate.commuter_climate'), 'and it stays off the Climate page');
});

test('an unanswering lock is never shown as locked, and Lock is offered', () => {
  const ha = house();
  ha.states['lock.family_suv_doors'] = {...ha.states['lock.family_suv_doors'], state: 'unavailable'};
  const m = buildModel(ha), html = renderVehicles(ctxOf(ha, m));
  assert.equal(carLockState(ha.states, 'lock.family_suv_doors'), 'unknown');
  assert.match(html, /Lock unknown/);
  assert.match(html, /data-act="car-lock" data-id="lock.family_suv_doors"/);
});

test('an open door or trunk shows before the lock', () => {
  const ha = house();
  ha.states['binary_sensor.family_suv_tailgate'] = {...ha.states['binary_sensor.family_suv_tailgate'], state: 'on'};
  assert.match(renderVehicles(ctxOf(ha, buildModel(ha))), /<b>Open<\/b><span class="num">Tailgate<\/span>/);
});

test('only what the car provides is shown, and Details lists the rest', () => {
  const ha = house(), m = buildModel(ha), ctx = ctxOf(ha, m), html = renderVehicles(ctx);
  assert.match(html, /2 vehicles · All locked/);
  assert.equal((html.match(/data-act="car-start"/g) || []).length, 1, 'only the SUV has remote start');
  assert.equal((html.match(/data-act="car-climate"/g) || []).length, 1, 'only the EV has climate');
  const d = carDetailsSheet(ctx, 'dev_car_suv');
  assert.match(d, /Oil life/);
  assert.match(d, /data-act="car-info" data-id="sensor.family_suv_oil_life"/);
});

test('no cars: the page says so, and the navigation leaves it out', () => {
  const ha = house();
  ha.entities = ha.entities.filter(e => !/^dev_car/.test(e.device_id || ''));
  const m = buildModel(ha);
  assert.deepEqual(m.cars, []);
  assert.match(renderVehicles(ctxOf(ha, m)), /No cars found/);
});

test('Vehicles is switched on once for displays saved before it, where Security is on', () => {
  assert.ok(normalizeProfile({id: 'a', services: ['rooms', 'security'], navV: 2}).services.includes('vehicles'));
  assert.ok(!normalizeProfile({id: 'b', services: ['media'], navV: 2}).services.includes('vehicles'));
  assert.ok(!normalizeProfile({id: 'c', services: ['security'], navV: 3}).services.includes('vehicles'), 'turned off since: stays off');
});

// Shaped like a real Kia and Ford: a 12-volt battery, heaters, hazard lights and the tires as a status.
function realish() {
  const states = {}, entities = [];
  const add = (id, state, attributes, device) => { states[id] = {entity_id: id, state, attributes: {friendly_name: id, ...attributes}, last_updated: '2026-05-12T13:00:00Z'}; entities.push({entity_id: id, device_id: device, platform: device === 'kia' ? 'kia_uvo' : 'fordpass'}); };
  add('sensor.kia_car_battery_level', '64', {friendly_name: "Jo's Car Car Battery Level", device_class: 'battery', unit_of_measurement: '%'}, 'kia');
  add('sensor.kia_fuel_driving_range', '16', {friendly_name: "Jo's Car Fuel driving range", device_class: 'distance', unit_of_measurement: 'mi'}, 'kia');
  add('binary_sensor.kia_fuel_low_level', 'on', {friendly_name: "Jo's Car Fuel Low Level"}, 'kia');
  add('binary_sensor.kia_back_window_heater', 'on', {friendly_name: "Jo's Car Back Window Heater"}, 'kia');
  add('binary_sensor.kia_tire_pressure_all', 'on', {friendly_name: "Jo's Car Tire Pressure All", device_class: 'problem'}, 'kia');
  add('button.kia_start_hazard_lights', 'unknown', {friendly_name: "Jo's Car Start Hazard Lights"}, 'kia');
  add('lock.kia_door_lock', 'locked', {friendly_name: "Jo's Car Door Lock"}, 'kia');
  add('sensor.ford_battery', '91', {friendly_name: 'Battery (12V)', device_class: 'battery', unit_of_measurement: '%'}, 'ford');
  add('sensor.ford_fuel', '55', {friendly_name: 'Fuel Level', unit_of_measurement: '%'}, 'ford');
  add('sensor.ford_doorstatus', 'Closed', {friendly_name: 'Doors'}, 'ford');
  add('sensor.ford_tirepressure', 'NORMAL_OPERATION', {friendly_name: 'Tire Pressure Monitoring System', frontLeft: '2.38 bar', frontLeft_placard: '2.41 bar', rearRight: '2.07 bar'}, 'ford');
  add('switch.ford_ignition', 'off', {friendly_name: 'RC: Start [RemoteControl]'}, 'ford');
  const devices = [{id: 'kia', name: "Jo's Car", manufacturer: 'Kia USA', model: 'TELLURIDE'}, {id: 'ford', name: "Sam's Car", manufacturer: 'Ford Motor Company', model: '2021 F-150'}];
  return {states, entities, devices, areas: [], floors: []};
}

test('a 12-volt battery, a window heater and hazard lights aren’t taken for what drives, opens or starts the car', () => {
  const ha = realish(), [kia, ford] = buildModel(ha).cars.sort((a, b) => a.id.localeCompare(b.id)).reverse();
  assert.equal(kia.battery, null);
  assert.equal(ford.battery, null);
  assert.deepEqual([...kia.open, ...ford.open], []);
  assert.equal(kia.start, null);
  assert.equal(ford.start, 'switch.ford_ignition');
  assert.equal(kia.fuelLow, 'binary_sensor.kia_fuel_low_level');
  assert.deepEqual([kia.make, kia.model, ford.make, ford.model], ['Kia', 'Telluride', 'Ford', '2021 F-150']);
  const html = renderVehicles(ctxOf(ha, buildModel(ha)));
  assert.match(html, /Low · fill up soon/);
  assert.match(html, /Tire low/);
  assert.match(html, /2\.1–2\.4 bar/, 'pressures read from the status, without the placard');
  ha.states['sensor.ford_doorstatus'].state = 'Open';
  assert.deepEqual(buildModel(ha).cars.find(c => c.id === 'ford').open, ['sensor.ford_doorstatus']);
});

test('a car with no picture offers an upload, and an uploaded photo wins on every display', () => {
  const ha = realish();
  assert.match(renderVehicles(ctxOf(ha, buildModel(ha))), /data-car-photo="kia"/);
  const m = buildModel(ha, {carPhotos: {kia: '/api/image/serve/abc123/512x512'}}), kia = m.cars.find(c => c.id === 'kia');
  assert.equal(kia.picture, '/api/image/serve/abc123/512x512');
  assert.ok(kia.ownPhoto);
  assert.match(carDetailsSheet(ctxOf(ha, m), 'kia'), /data-act="car-photo-reset"/);
  assert.deepEqual(normalizeHousehold({carPhotos: {kia: '/api/image/serve/abc/512x512', x: 'javascript:alert(1)', 'bad id': '/api/image/serve/a/512x512'}}).carPhotos, {kia: '/api/image/serve/abc/512x512'});
});
