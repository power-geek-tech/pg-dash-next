// 2.29.0: Vehicles Details on phones: no entity ids in the rows, names that wrap, rows that don't move on a tap, and a
// press-and-hold menu on every reading and control (Rename, Move, Hide, behind Show more or More controls).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {fromDisplayRegistry} from '../src/core/hass.js';
import {carDetailRows, carSections, CAR_KEY_SHOWN} from '../src/core/cars.js';
import {carDetailsSheet, carRowMenuSheet} from '../src/ui/vehicles.js';
import {sectionLabel, itemName} from '../src/ui/arrange.js';
import {demoHouse} from '../demo/house.js';

const house = () => { const h = demoHouse(new Date(2026, 4, 12, 9, 41)); return {states: h.states, areas: h.areas, floors: h.floors, devices: h.devices, entities: fromDisplayRegistry(h.display)}; };
const setup = (p = {}) => { const ha = house(), m = buildModel(ha), suv = m.cars.find(c => c.id === 'dev_car_suv'); return {ha, m, suv, ctx: {m, p: normalizeProfile({id: 'v', ...p}), states: ha.states, now: new Date(2026, 4, 12, 9, 45)}}; };

test('Details rows show no entity id, even with ids on, and every row holds for its menu', () => {
  const {suv, ctx} = setup();
  assert.equal(ctx.p.showIds, true);
  const d = carDetailsSheet(ctx, {id: suv.id, all: true, extra: true}), sec = carSections(suv);
  assert.doesNotMatch(d, /class="eid"/);
  assert.match(d, new RegExp(`data-act="car-hist" data-id="sensor.family_suv_fuel_level" data-hold="sensor.family_suv_fuel_level" data-sec="${sec.read}"`));
  assert.match(d, new RegExp(`data-hold="lock.family_suv_doors" data-sec="${sec.ctl}"`));
  assert.match(d, new RegExp(`data-act="car-tires"[^>]*data-hold="${suv.tires[0]}"`), 'Tire pressure holds as its first tire');
});

test('rows wrap instead of running off a phone, and a tap moves nothing', () => {
  const css = readFileSync(new URL('../src/ui/vehicles.js', import.meta.url), 'utf8');
  assert.match(css, /\.car-details\{display:grid;grid-template-columns:minmax\(0,1fr\)/, 'the list can’t grow wider than the popup');
  assert.match(css, /\.car-row \.nm\{flex:1;min-width:0;overflow-wrap:anywhere/);
  assert.doesNotMatch(css, /\.car-row:active/);
  assert.match(readFileSync(new URL('../src/index.js', import.meta.url), 'utf8'), /!h\.matches\('\.car-row,\.car-stat,\.car-energy'\)\) this\._sink/, 'and holding doesn’t sink it either');
});

test('a row can go behind Show more or come out from behind it, be hidden, and keep its place', () => {
  const {ha, suv} = setup(), st = ha.states, plain = carDetailRows(suv, st, normalizeProfile({id: 'v'}));
  assert.equal(plain.main.length, CAR_KEY_SHOWN);
  const fuel = 'sensor.family_suv_fuel_level', late = plain.rest[0], sec = carSections(suv);
  const p = normalizeProfile({id: 'v', carFold: {[fuel]: 'more', [late]: 'main', bad: 'x'}, hidden: {[sec.read]: ['sensor.family_suv_range']}, order: {[sec.read]: [late]}});
  assert.deepEqual(Object.keys(p.carFold).sort(), [fuel, late].sort(), 'storage is cleaned');
  const r = carDetailRows(suv, st, p);
  assert.ok(r.rest.includes(fuel) && !r.main.includes(fuel));
  assert.equal(r.main[0], late, 'pulled out and moved first');
  assert.ok(![...r.main, ...r.rest].includes('sensor.family_suv_range'), 'hidden');
  const c = carDetailRows(suv, st, normalizeProfile({id: 'v', carFold: {'button.family_suv_refresh': 'main', 'lock.family_suv_doors': 'more'}}));
  assert.ok(c.controls.includes('button.family_suv_refresh') && c.extra.includes('lock.family_suv_doors'));
});

test('the row menu: open, Rename, behind Show more, Move, Hide; names follow this display', () => {
  const {m, ha, suv, ctx} = setup({aliases: {'sensor.family_suv_odometer': 'Miles'}}), sec = carSections(suv);
  const menu = carRowMenuSheet(ctx, {id: 'sensor.family_suv_odometer', car: suv.id, sec: sec.read});
  assert.match(menu, /Show history[\s\S]*Rename[\s\S]*Behind Show more[\s\S]*data-act="move" data-sec="car-read:dev_car_suv"[\s\S]*data-act="hide-item"/);
  assert.match(menu, /Home Assistant name/);
  assert.match(carDetailsSheet(ctx, {id: suv.id}), />Miles</);
  assert.match(carRowMenuSheet(ctx, {id: 'button.family_suv_refresh', car: suv.id, sec: sec.ctl}), /aria-checked="true"[\s\S]*Behind More controls/);
  assert.doesNotMatch(carRowMenuSheet(ctx, {id: suv.tires[0], car: suv.id, sec: sec.read}), /Rename/, 'Tire pressure is several tires');
  assert.equal(carRowMenuSheet({...ctx, p: {...ctx.p, locked: true}}, {id: 'sensor.family_suv_odometer', car: suv.id, sec: sec.read}).includes('data-act="hide-item"'), false);
  assert.equal(sectionLabel(m, sec.ctl), 'Family SUV controls');
  assert.equal(itemName(m, 'sensor.family_suv_odometer', ha.states), ha.states['sensor.family_suv_odometer'].attributes.friendly_name);
});

test('while a list is arranged, all of it shows, rows drag by their grip and nothing in them acts', () => {
  const {suv, ctx} = setup(), sec = carSections(suv);
  const d = carDetailsSheet({...ctx, arrange: sec.ctl}, {id: suv.id});
  assert.match(d, /data-move="button.family_suv_refresh"/);
  assert.doesNotMatch(d, /data-act="car-(press|unlock|lock|start)"/);
  assert.doesNotMatch(d, /data-act="car-extra"/);
  assert.match(d, /class="grip"/);
});
