// 2.5: any page's layout can be adjusted, like Home's.
import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePageLayouts, arrangeBlocks, pageLayoutPatch, ownColumns, dealBlocks} from '../src/core/pagelayout.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {buildModel} from '../src/core/model.js';
import {pageGrid} from '../src/ui/pagegrid.js';
import {pageBlocks, canAdjust, arrangePage, pageMenuSheet, pageLayoutRow} from '../src/ui/pages.js';
import {renderClimate} from '../src/ui/climate.js';
import {renderSecurity} from '../src/ui/security.js';
import {renderCalendar} from '../src/ui/calendar.js';
import {renderAlerts} from '../src/ui/alerts.js';
import {SETTINGS_PAGES} from '../src/ui/settings.js';

const s = (state, attributes = {}) => ({state, attributes, last_changed: '2026-12-13T08:00:00Z'});
const therm = n => s('heat', {friendly_name: `${n} Thermostat`, hvac_modes: ['heat', 'off'], temperature: 70, current_temperature: 69, supported_features: 1});
const states = {'climate.up': therm('Up'), 'climate.down': therm('Down'), 'sensor.den_temp': s('70', {device_class: 'temperature', unit_of_measurement: '°F', friendly_name: 'Den Temperature'}),
  'lock.front': s('locked', {friendly_name: 'Front Door'}), 'binary_sensor.back': s('off', {friendly_name: 'Back Door', device_class: 'door'}), 'binary_sensor.smoke': s('off', {friendly_name: 'Smoke', device_class: 'smoke'}),
  'todo.a': s('2', {friendly_name: 'A'}), 'todo.b': s('1', {friendly_name: 'B'})};
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(states).map(id => ({entity_id: id, area_id: 'den'})), states});
const ctx = (p = {}, name = 'wide', x = {}) => ({m, p: normalizeProfile({...defaultProfile('d'), ...p}), now: new Date(2026, 11, 13, 9, 0), use24: false, arrange: null, states, issues: [], layout: {name}, weather: null, hassUrl: u => u, todo: {},
  alerts: {count: 0, active: [], safety: [], all: []}, cal: {month: new Date(2026, 11, 1), day: null, events: []}, ...x});
const own = (page, cols, name = 'wide') => ({pageLayouts: {[page]: {[name]: cols}}});
const order = (html, ...keys) => keys.map(k => html.indexOf(k)).every((at, i, all) => at >= 0 && (!i || at > all[i - 1]));

test('layouts are cleaned; blocks that come and go keep the rest in place', () => {
  for (const bad of [null, [], 'x', {climate: 1}, {climate: {wide: 'x'}}, {climate: {wide: [[1, '<b>']]}}, {nope: {wide: [['card.a']]}}]) assert.deepEqual(normalizePageLayouts(bad), {});
  assert.deepEqual(normalizePageLayouts({climate: {wide: [['climate.up', 'climate.up'], 'x', ['climate.up', 'card.rooms']], huge: [['card.rooms']]}}), {climate: {wide: [['climate.up'], [], ['card.rooms']]}});
  const std = [['climate.up'], ['climate.down'], ['card.rooms']];
  assert.deepEqual(arrangeBlocks([['climate.up', 'climate.gone'], ['card.rooms']], std), [['climate.up'], ['card.rooms', 'climate.down'], []]);
  assert.deepEqual(arrangeBlocks([['a.a'], ['a.b'], ['a.c'], ['a.d']], [['a.a', 'a.b', 'a.c', 'a.d'], []]), [['a.a'], ['a.b', 'a.c', 'a.d']], 'fewer columns than it was saved with');
  const p = {pageLayouts: {climate: {wide: [['climate.gone', 'climate.up'], ['climate.down'], ['card.rooms']], phone: [['card.rooms']]}}};
  assert.deepEqual(pageLayoutPatch(p, 'climate', 'wide', [['climate.up'], ['card.rooms'], ['climate.down']], std).pageLayouts.climate.wide, [['climate.gone', 'climate.up'], ['card.rooms'], ['climate.down']]);
  assert.deepEqual(pageLayoutPatch(p, 'climate', 'wide', null).pageLayouts, {climate: {phone: [['card.rooms']]}}, 'only this layout goes back');
  assert.deepEqual(pageLayoutPatch({}, 'climate', 'wide', std, std), {pageLayouts: {}}, 'the standard one isn’t saved');
  assert.equal(ownColumns({pageLayouts: {climate: {wide: std}}}, 'climate', 'wide', std), null);
  assert.deepEqual(dealBlocks(['a', 'b', 'c', 'd'], 3), [['a', 'd'], ['b'], ['c']]);
});

test('Climate: the rooms between the thermostats', () => {
  const std = renderClimate(ctx());
  assert.doesNotMatch(std, /pgrid/);
  const html = renderClimate(ctx(own('climate', [['climate.up'], ['card.rooms'], ['climate.down']])));
  assert.match(html, /grid-template-columns:minmax\(0,1fr\) 320px minmax\(0,1fr\)/);
  assert.ok(order(html, 'ts-climate.up', 'roomtemps', 'ts-climate.down'));
  assert.doesNotMatch(renderClimate(ctx(own('climate', [['climate.up'], ['card.rooms'], ['climate.down']]), 'portrait')), /pgrid/, 'each layout has its own');
  const up = renderClimate(ctx(own('climate', [['card.rooms', 'climate.up', 'climate.down']], 'portrait'), 'portrait'));
  assert.equal(up.split('class="pcol full"').length, 2, 'rooms across, the two thermostats side by side');
  assert.equal(up.split('class="pcol"').length, 3);
  assert.equal(renderClimate(ctx(own('climate', [['card.rooms', 'climate.up', 'climate.down']], 'phone'), 'phone')).split('class="pcol"').length, 1, 'one column on a phone');
});

test('Security: lists that are neighbors share a card', () => {
  const ids = pageBlocks(ctx(), 'security').std;
  assert.deepEqual(ids, [['card.summary', 'card.locks', 'card.doors-out', 'card.safety'], [], []]);
  const html = renderSecurity(ctx(own('security', [['card.locks'], ['card.summary', 'card.safety'], ['card.doors-out']])));
  assert.equal(html.split('<section class="card scroll"').length, 4);
  assert.ok(order(html, 'Front Door', 'All secure', 'Smoke, CO', 'Back Door'));
});

test('Calendar swaps; Alerts leaves out what has no issues and keeps smoke on top', () => {
  assert.ok(order(renderCalendar(ctx(own('calendar', [['card.events'], ['card.month'], []]))), 'data-key="cal-list"', 'data-key="cal-month"'));
  const issue = (key, x) => ({key, type: 'offline', name: key, ...x}), a = [issue('lamp', {room: 'Den'}), issue('hub', {})];
  const html = renderAlerts(ctx(own('alerts', [['card.other'], ['card.system'], ['card.rooms']]), 'wide', {alerts: {count: 3, active: a, safety: [{key: 'smoke', title: 'Smoke!', detail: ''}], all: a}}));
  assert.ok(order(html, 'Smoke!', 'pgrid', 'hub', 'lamp', 'hs-hint'));
  assert.equal(html.split('class="pcol"').length, 3, 'nothing from Home Assistant: no column for it');
  assert.match(renderAlerts(ctx(own('alerts', [['card.other'], ['card.system'], ['card.rooms']]))), /Nothing needs attention/);
});

test('the board, the menu and Settings for every page', () => {
  for (const page of ['climate', 'media', 'security', 'calendar', 'tasks', 'alerts']) for (const name of ['wide', 'compact', 'mini', 'portrait', 'phone']) {
    const c = ctx({}, name), {std, items} = pageBlocks(c, page), html = arrangePage(c, page);
    assert.ok(canAdjust(c, page), page);
    assert.deepEqual([...html.matchAll(/data-move="([^"]+)"/g)].map(x => x[1]), std.flat(), `${page} ${name}`);
    for (const id of std.flat()) assert.ok(items[id].name && items[id].icon, id);
    assert.equal(std.length, name === 'portrait' || name === 'phone' ? 1 : std.length);
    assert.match(pageMenuSheet(c, page), new RegExp(`data-act="page-arrange" data-v="${page}"`));
    assert.match(SETTINGS_PAGES[page][2]({...c, household: {hidden: []}}), new RegExp(`data-act="page-arrange" data-v="${page}"`));
    assert.doesNotMatch(html, /data-act="page-reset"/);
  }
  assert.equal(canAdjust(ctx({}), 'rooms'), false, 'one floor: nothing to move');
  assert.match(pageLayoutRow(ctx({}), 'rooms'), /nothing to move/);
  assert.equal(canAdjust(ctx({services: ['rooms']}), 'climate'), false, 'a page that’s off');
  assert.equal(canAdjust(ctx({}, 'mini'), 'home'), false);
  assert.match(arrangePage(ctx(own('climate', [[], ['card.rooms'], ['climate.down', 'climate.up']])), 'climate'), /data-act="page-reset"/);
  assert.match(arrangePage(ctx(), 'tasks'), /data-sec="todos" data-id="todo.a"/);
});

test('an arrangement travels in an export', () => {
  const p = normalizeProfile({...defaultProfile('a'), ...own('climate', [['climate.up'], ['card.rooms'], ['climate.down']])});
  const next = planImport(readSettings(exportSettings(p)).file, normalizeProfile(defaultProfile('b')), {entity: () => true, area: () => true, device: () => true}).profile;
  assert.deepEqual(next.pageLayouts, p.pageLayouts);
  assert.equal(pageGrid({p: {}, layout: {name: 'wide'}}, 'climate', {std: [['a.a']], items: {}}, '', () => ''), '');
});
