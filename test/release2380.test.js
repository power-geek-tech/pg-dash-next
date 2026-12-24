// 2.38.0: Home's Energy card: the power in use now and a small graph, from the Energy dashboard's power sensors or one picked by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {energyRates, energyParts, energyNow, energySeries, powerText, sparkPath, watts, ENERGY_STEP} from '../src/core/energy.js';
import {loadRegistries} from '../src/core/hass.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {homeArrangement, normalizeHomeLayout} from '../src/core/homelayout.js';
import {renderHome, hasCard, energyCard, homeCardSheet} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';

const s = (state, unit = 'W') => ({state, attributes: {device_class: 'power', unit_of_measurement: unit, friendly_name: 'P'}});
const states = {'sensor.grid': s('1200'), 'sensor.sun': s('0.5', 'kW'), 'sensor.batt': s('-100'), 'sensor.plug': s('40')};
const PREFS = {energy_sources: [
  {type: 'grid', flow_from: [{stat_energy_from: 'sensor.e'}], power: [{stat_rate: 'sensor.grid'}]},
  {type: 'solar', stat_energy_from: 'sensor.s', stat_rate: 'sensor.sun'},
  {type: 'battery', power_config: {stat_rate: 'sensor.batt', stat_rate_negate: false}},
  {type: 'gas', stat_rate: 'sensor.gas'},
], device_consumption: [{stat_consumption: 'sensor.tv_energy'}]};
const rates = energyRates(PREFS);
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(states).map(entity_id => ({entity_id})), states});
const ctx = (p = {}, name = 'wide', x = {}) => ({m, p: normalizeProfile({...defaultProfile('d'), room: 'den', ...p}), layout: {name}, states, energy: {rates, hist: null}, now: new Date(2026, 11, 20, 9), use24: false, arrange: null, events: [], issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, timers: [], ...x});

test('the Energy dashboard’s power sensors are found in each shape Home Assistant has used', () => {
  assert.deepEqual(rates, {grid: [{id: 'sensor.grid', sign: 1}], solar: [{id: 'sensor.sun', sign: 1}], battery: [{id: 'sensor.batt', sign: 1}]});
  assert.deepEqual(energyRates({energy_sources: [{type: 'grid', power_config: {stat_rate: 'sensor.g', stat_rate_negate: true}}, {type: 'battery', power_config: {stat_rate_from: 'sensor.out', stat_rate_to: 'sensor.in'}}]}),
    {grid: [{id: 'sensor.g', sign: -1}], solar: [], battery: [{id: 'sensor.out', sign: 1}, {id: 'sensor.in', sign: -1}]});
  for (const bad of [null, {}, {energy_sources: 'x'}, {energy_sources: [{type: 'grid', stat_rate: 'light.x'}]}]) assert.deepEqual(energyRates(bad), {grid: [], solar: [], battery: []});
});

test('what the house uses now is grid plus solar plus battery, in watts whatever the unit', () => {
  const parts = energyParts({energy: 'auto'}, rates, states);
  assert.deepEqual(energyNow(parts, states), {use: 1600, by: {grid: 1200, solar: 500, battery: -100}, missing: []});
  assert.deepEqual(energyNow(energyParts({energy: 'sensor.plug'}, rates, states), states), {use: 40, by: {use: 40}, missing: []});
  assert.equal(energyNow(parts, {...states, 'sensor.grid': s('unavailable'), 'sensor.sun': s('unknown'), 'sensor.batt': s('')}).use, null);
  assert.equal(energyParts({energy: null}, rates, states), null);
  assert.equal(energyParts({energy: 'auto'}, {grid: [], solar: [], battery: []}, states), null, 'automatic with nothing set up: no card');
  assert.equal(energyParts({energy: 'sensor.gone'}, rates, states), null);
  assert.deepEqual([watts(s('2', 'kW')), watts(s('5', 'mW')), powerText(640.4), powerText(1240), powerText(12500), powerText(-300), powerText(null)], [2000, 0.005, '640 W', '1.24 kW', '12.5 kW', '−300 W', '–']);
});

test('the graph sums each sensor’s last reading every five minutes; until every one has a reading, it’s a gap (3.0.0)', () => {
  const parts = [{id: 'sensor.grid', sign: 1, kind: 'grid'}, {id: 'sensor.sun', sign: 1, kind: 'solar'}];
  const t0 = 1e12, hist = {'sensor.grid': [[t0 + ENERGY_STEP, 1000], [t0 + 2 * ENERGY_STEP, 800]], 'sensor.sun': [[t0 + 2 * ENERGY_STEP, 0.25]]};
  assert.deepEqual(energySeries(parts, hist, states, t0, t0 + 3 * ENERGY_STEP).map(p => p[1]), [null, null, 1050, 1050]);
  const g = sparkPath([[0, null], [1, 0], [2, 100], [3, null], [4, 50], [5, 60]], 300, 56);
  assert.equal(g.hi, 100);
  assert.equal((g.line.match(/M/g) || []).length, 2, 'the line breaks at the gap');
  assert.equal(sparkPath([[0, 5]], 300, 56).line, '', 'one point is no graph');
});

test('a new display starts on Automatic; one saved before has no card until it’s switched on', () => {
  assert.equal(normalizeProfile(defaultProfile('n')).energy, 'auto');
  assert.equal(normalizeProfile({id: 'old', name: 'Hall'}).energy, null);
  assert.equal(hasCard(ctx({energy: null}), 'energy'), false);
  assert.equal(normalizeProfile({energy: 'light.x'}).energy, null);
  assert.equal(normalizeProfile({energy: 'sensor.plug'}).energy, 'sensor.plug');
});

test('the card: the number, what each part gives, and the graph once it has loaded', () => {
  const html = energyCard(ctx());
  assert.match(html, /<h3>Energy<\/h3><span class="fold-n num" hidden><\/span><span class="sub">House using now/);
  assert.match(html, /data-act="more" data-id="sensor.grid"[\s\S]*<b class="num">1.60<\/b><span>kW<\/span>/);
  assert.match(html, /Grid <b class="num">1.20 kW[\s\S]*Solar <b class="num">500 W[\s\S]*Battery <b class="num">−100 W/);
  assert.doesNotMatch(html, /en-graph/, 'no graph until the history comes');
  const hist = {key: 'sensor.grid,sensor.sun,sensor.batt', points: [[0, 100], [1, 300], [2, 200]]};
  assert.match(energyCard(ctx({}, 'wide', {energy: {rates, hist}})), /class="en-graph"[\s\S]*Peak 300 W/);
  assert.doesNotMatch(energyCard(ctx({}, 'wide', {energy: {rates, hist: {...hist, key: 'other'}}})), /en-graph/, 'a graph for other sensors isn’t shown');
  assert.doesNotMatch(energyCard(ctx({energy: 'sensor.plug'})), /en-by/, 'one sensor: just its number');
});

test('placed above Shortcuts on wide screens and above Family elsewhere; never on Compact or Mini', () => {
  assert.deepEqual(homeArrangement(ctx().p, 'wide')[2], ['status', 'camera', 'shades', 'energy', 'sports', 'sc', 'hacards']);
  const portrait = homeArrangement(ctx().p, 'portrait');
  assert.equal(portrait[portrait.indexOf('people') - 2], 'energy');
  const w = renderHome(ctx()), ph = renderPhoneHome(ctx({}, 'phone'));
  assert.ok(w.indexOf('a-energy') < w.indexOf('a-sc'));
  assert.match(ph, /a-energy/);
  const phone = homeArrangement(ctx().p, 'phone');
  assert.equal(phone[phone.indexOf('people') - 2], 'energy');
  for (const name of ['compact', 'mini']) assert.doesNotMatch(renderHome(ctx({}, name)), /a-energy/, name);
  assert.deepEqual(normalizeHomeLayout({phone: ['people', 'agenda']}).phone.filter(x => !['chores', 'todo'].includes(x)).slice(0, 4), ['energy', 'sports', 'people', 'agenda'], 'an old arrangement gets it above Family');
});

test('loaded with the registries, exported, and a sensor this house lacks falls back to Automatic', async () => {
  const sent = [], connection = {sendMessagePromise: async msg => { sent.push(msg.type); if (msg.type === 'energy/get_prefs') return PREFS; throw new Error('no'); }};
  assert.deepEqual((await loadRegistries(connection)).energy, rates);
  assert.ok(sent.includes('energy/get_prefs'));
  const refused = await loadRegistries({sendMessagePromise: async () => { throw new Error('unauthorized'); }});
  assert.deepEqual(refused.energy, {grid: [], solar: [], battery: []});
  const file = readSettings(exportSettings(normalizeProfile({...defaultProfile('a'), energy: 'sensor.plug'}))).file;
  assert.equal(planImport(file, normalizeProfile(defaultProfile('b')), {entity: () => true, area: () => true, device: () => true}).profile.energy, 'sensor.plug');
  assert.equal(planImport(file, normalizeProfile(defaultProfile('b')), {entity: () => false, area: () => true, device: () => true}).profile.energy, 'auto');
});

test('kept light: one plain line, nothing that moves or blends', () => {
  const css = readFileSync(new URL('../src/ui/styles.js', import.meta.url), 'utf8'), rules = css.split('\n').filter(l => /\.en-|a-energy/.test(l)).join('\n');
  assert.doesNotMatch(rules, /animation|transition|mix-blend|filter/);
});

test('2.38.1: Energy collapses to its title and the power in use now, and travels in an export', () => {
  const shut = energyCard(ctx({energyOpen: false}));
  assert.match(shut, /a-energy folded[\s\S]*<span class="sub">1.60 kW now[\s\S]*Expand Energy/);
  assert.doesNotMatch(shut, /en-body/);
  assert.match(homeCardSheet(ctx(), 'energy'), /data-k="energyOpen" data-v="false"/);
  const p = normalizeProfile({...defaultProfile('a'), energyOpen: false});
  assert.equal(planImport(readSettings(exportSettings(p)).file, normalizeProfile(defaultProfile('b')), {entity: () => true, area: () => true, device: () => true}).profile.energyOpen, false);
});
