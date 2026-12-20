// 2.30.0: the Vehicles cards look as they did before 2.28.0 (no boxes), keep their taps, and each car chooses what its card shows:
// hold a part for Move to Details, or switch a Details row onto the card.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {fromDisplayRegistry} from '../src/core/hass.js';
import {carCardPatch, carPartShown, carCardAdded, carPartOf, onCarCard, carSections} from '../src/core/cars.js';
import {renderVehicles, carPartMenuSheet, carRowMenuSheet} from '../src/ui/vehicles.js';
import {demoHouse} from '../demo/house.js';

const house = () => { const h = demoHouse(new Date(2026, 4, 12, 9, 41)); return {states: h.states, areas: h.areas, floors: h.floors, devices: h.devices, entities: fromDisplayRegistry(h.display)}; };
const setup = (p = {}) => { const ha = house(), m = buildModel(ha); return {ha, m, suv: m.cars.find(c => c.id === 'dev_car_suv'), ev: m.cars.find(c => c.id === 'dev_car_ev'), ctx: {m, p: normalizeProfile({id: 'v', ...p}), states: ha.states, now: new Date(2026, 4, 12, 9, 45)}}; };

test('the card is drawn without boxes, its parts still tap and hold, and nothing moves', () => {
  const css = readFileSync(new URL('../src/ui/vehicles.js', import.meta.url), 'utf8');
  assert.match(css, /\.car \.car-energy\{[^}]*padding-bottom:10px;border-bottom:1px solid var\(--stroke\)\}/, 'a line under fuel, not a box');
  assert.match(css, /\.car \.car-stat\{display:flex;align-items:center;gap:10px;min-width:0\}/);
  assert.doesNotMatch(css, /\.car-stat:active|\.car-energy:active/);
  const {ctx} = setup(), html = renderVehicles(ctx);
  assert.match(html, /data-act="car-hist" data-id="sensor.family_suv_odometer" data-hold="odometer" data-sec="car-card:dev_car_suv"/);
  assert.match(html, /data-act="car-hist" data-id="sensor.family_suv_fuel_level" data-hold="energy" data-sec="car-card:dev_car_suv"/);
});

test('Move to Details takes a part off one car’s card; a reading switched on joins it; Settings still decide for every car', () => {
  const {ctx, suv, ev, m, ha} = setup();
  let p = {...ctx.p, ...carCardPatch(suv, ctx.p, 'odometer', false)};
  p = {...p, ...carCardPatch(suv, p, 'binary_sensor.family_suv_tailgate', true)};
  assert.deepEqual(p.carCard, {dev_car_suv: {off: ['odometer'], on: ['binary_sensor.family_suv_tailgate']}});
  assert.deepEqual(normalizeProfile({id: 'v', carCard: {...p.carCard, 'bad id!': {on: ['x']}}}).carCard, p.carCard, 'kept through storage');
  assert.equal(carPartShown(suv, p)('odometer'), false);
  assert.equal(carPartShown(ev, p)('odometer'), true, 'the other car keeps it');
  assert.deepEqual(carCardAdded(suv, p), ['binary_sensor.family_suv_tailgate']);
  const html = renderVehicles({...ctx, p});
  assert.doesNotMatch(html, /data-hold="odometer" data-sec="car-card:dev_car_suv"/);
  assert.match(html, /data-hold="binary_sensor.family_suv_tailgate" data-sec="car-card:dev_car_suv"><span class="car-ic">[\s\S]*?<b>Tailgate<\/b><span class="num">Closed<\/span>/);
  // Off for every car in Settings, on for this one.
  const all = {...ctx.p, carHide: ['odometer']}, one = {...all, ...carCardPatch(suv, all, 'odometer', true)};
  assert.ok(onCarCard(suv, one, 'odometer') && !onCarCard(ev, one, 'odometer'));
  assert.deepEqual({...ctx.p, ...carCardPatch(suv, p, 'odometer', true), ...{}}.carCard.dev_car_suv, {on: ['binary_sensor.family_suv_tailgate']}, 'back to standard leaves no entry for it');
  assert.equal(carPartOf(suv, 'sensor.family_suv_range'), 'energy');
  assert.equal(carPartOf(suv, suv.tires[1]), 'tires');
  void m; void ha;
});

test('the menus: a card part offers Move to Details; a Details row has an On the car’s card switch', () => {
  const {ctx, suv} = setup();
  assert.match(carPartMenuSheet(ctx, {id: 'odometer', car: suv.id}), /Show history[\s\S]*data-act="car-card" data-id="odometer" data-v="dev_car_suv" data-show="0"[\s\S]*The car’s menu/);
  assert.match(carPartMenuSheet(ctx, {id: 'tires', car: suv.id}), /Show the tires/);
  assert.doesNotMatch(carPartMenuSheet({...ctx, p: {...ctx.p, locked: true}}, {id: 'odometer', car: suv.id}), /Move to Details/);
  const sec = carSections(suv);
  assert.match(carRowMenuSheet(ctx, {id: 'binary_sensor.family_suv_tailgate', car: suv.id, sec: sec.read}), /data-act="car-card"[^>]*aria-checked="false"[\s\S]*On the car’s card/);
  assert.match(carRowMenuSheet(ctx, {id: 'sensor.family_suv_odometer', car: suv.id, sec: sec.read}), /data-act="car-card"[^>]*aria-checked="true"/);
});
