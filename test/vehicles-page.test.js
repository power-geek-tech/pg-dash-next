import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile} from '../src/core/profiles.js';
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
