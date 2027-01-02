// 257: a safety sensor left out of Home's alerts on one display (a leak sensor repurposed to watch a pond's water level, normally wet).
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {findIssues, homeIssues, splitSafety} from '../src/core/issues.js';
import {renderAlerts} from '../src/ui/alerts.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {PORTABLE_KEYS, exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {SYNC_PROPS} from '../src/core/propsync.js';
import {isLockedAct} from '../src/core/lock.js';
import {feedItems, feedDefault, cleanFeed, removedName} from '../src/core/newsfeed.js';
import {feedItemSheet} from '../src/ui/newsfeed.js';
import {renderHome} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {renderSecurity} from '../src/ui/security.js';
import {houseSheet, houseAlerts} from '../src/ui/house.js';
import {TILE_VIEWS} from '../src/ui/tiles.js';
import {pickerSheet} from '../src/ui/sheets.js';

const s = (state, attributes) => ({state, attributes});
const POND = 'binary_sensor.pond_water_level', SINK = 'binary_sensor.sink_leak', SMOKE = 'binary_sensor.hall_smoke', GAS = 'binary_sensor.kitchen_gas', CO = 'binary_sensor.hall_co';
const base = {
  [POND]: s('on', {friendly_name: 'Pond Water Level', device_class: 'moisture'}),   // normally wet
  [SINK]: s('off', {friendly_name: 'Sink Leak', device_class: 'moisture'}),
  [SMOKE]: s('off', {friendly_name: 'Hall Smoke', device_class: 'smoke'}),
  [GAS]: s('off', {friendly_name: 'Kitchen Gas', device_class: 'gas'}),
  [CO]: s('off', {friendly_name: 'Hall CO', device_class: 'carbon_monoxide'}),
  'lock.front': s('locked', {friendly_name: 'Front Door'}),
};
const model = st => buildModel({areas: [{area_id: 'yard', name: 'Yard'}], states: st, entities: Object.keys(st).map(entity_id => ({entity_id, area_id: 'yard', device_id: null}))});
const NOW = new Date(2027, 0, 2, 9, 0);
function ctx(p = {}, {name = 'wide', st = base} = {}) {
  const m = model(st), issues = findIssues(m, {now: +NOW}), safety = issues.filter(i => i.key.startsWith('safety:'));
  return {m, p: normalizeProfile({...defaultProfile('d'), ...p}), now: NOW, use24: false, arrange: null, events: [], states: st, issues,
    alerts: {all: [], active: [], safety, count: safety.length}, mic: {status: 'none'}, hassUrl: u => u, layout: {name}, weather: null, kioskName: null};
}
const OUT = {safetyIgnored: [POND]};
const LAYOUTS = ['wide', 'compact', 'mini', 'portrait'];

test('the pond sensor is a leak alarm until it is left out: then Home drops its red alert, and never says All secure over it', () => {
  const c = ctx();
  assert.ok(c.issues.some(i => i.key === `safety:${POND}` && i.severity === 'bad'), 'a normal wet state reads as a water leak');
  for (const name of LAYOUTS) assert.match(renderHome(ctx({}, {name})), /Water leak detected/, name);
  assert.match(renderPhoneHome(ctx({}, {name: 'phone'})), /Water leak detected/);
  for (const name of LAYOUTS) {
    const h = renderHome(ctx(OUT, {name}));
    assert.doesNotMatch(h, /Water leak detected/, name);
    assert.doesNotMatch(h, />All secure</, `${name}: never All secure while it’s going off`);
    assert.match(h, /Locks &amp; doors secure|Locks & doors secure/, name);
  }
  const ph = renderPhoneHome(ctx(OUT, {name: 'phone'}));
  assert.doesNotMatch(ph, /Water leak detected/);
  assert.doesNotMatch(ph, />All secure</);
  // With the Security row shown as a row, its line names the sensor quietly
  assert.match(renderHome(ctx({...OUT, allSecure: 'row'})), /Pond Water Level · alarm not counted on Home/);
  // Tiles: Around the house and the Smoke & leaks tile
  const t = TILE_VIEWS.status(ctx(OUT), 'status', 'l');
  assert.doesNotMatch(t.label, /All secure|All clear|Water leak/);
  assert.equal(t.cls, '');
  const sf = TILE_VIEWS.safety(ctx(OUT), 'safety', 's');
  assert.equal(sf.cls, '', 'not red');
  assert.match(sf.body, /Pond Water Level[^]*Not counted on Home/);
  assert.match(TILE_VIEWS.safety(ctx(), 'safety', 's').cls, /tt-bad/);
  const sheet = houseSheet(ctx(OUT));
  assert.doesNotMatch(sheet, /Water leak|>All secure</);
  assert.match(sheet, /Locks &amp; doors secure|Locks & doors secure/);
  // Dry, it's All secure again as usual
  const dry = {...base, [POND]: s('off', {friendly_name: 'Pond Water Level', device_class: 'moisture'})};
  assert.match(renderHome(ctx(OUT, {st: dry})), /data-key="st-ok"[^]*All secure/);
});

test('every other smoke, CO, gas and leak alarm still shows on Home, and left out ones stay on Security and Alerts', () => {
  const all = {...base, [SINK]: s('on', base[SINK].attributes), [SMOKE]: s('on', base[SMOKE].attributes), [GAS]: s('on', base[GAS].attributes), [CO]: s('on', base[CO].attributes)};
  const c = ctx(OUT, {st: all}), h = renderHome(c);
  for (const t of ['Water leak detected', 'Smoke detected', 'Gas detected', 'Carbon monoxide detected']) assert.match(h, new RegExp(t));
  assert.doesNotMatch(h, /Pond Water Level/);
  const keys = homeIssues(c.issues, c.p.safetyIgnored).map(i => i.key);
  assert.deepEqual(keys.filter(k => k.startsWith('safety:')).sort(), [`safety:${CO}`, `safety:${SMOKE}`, `safety:${SINK}`, `safety:${GAS}`].sort());
  const sp = splitSafety(c.issues, c.p.safetyIgnored);
  assert.deepEqual(sp.quiet.map(i => i.key), [`safety:${POND}`], 'listed quietly on Alerts');
  assert.equal(sp.safety.length, 4, 'the bell counts only the others');
  assert.match(renderSecurity(ctx(OUT)), /Pond Water Level/, 'still on Security');
  assert.match(renderSecurity(ctx(OUT)), /1 needs attention|Water leak/, 'Security still reports it');
  // Offline: an excluded sensor's Can’t report a leak goes with it; another's stays
  const off = {...base, [POND]: s('unavailable', base[POND].attributes), [SINK]: s('unavailable', base[SINK].attributes)};
  const o = ctx(OUT, {st: off});
  assert.deepEqual(homeIssues(o.issues, o.p.safetyIgnored).filter(i => i.key.startsWith('safety-offline')).map(i => i.entities[0]), [SINK]);
  // Without the Security page, Home's alerts line carries alarms: not the left-out one
  assert.deepEqual(houseAlerts(ctx({...OUT, services: ['rooms', 'alerts']})).map(i => i.detail), []);
  assert.deepEqual(houseAlerts(ctx({services: ['rooms', 'alerts']})).map(i => i.detail), ['Pond Water Level']);
});

test('restoring brings the alert back at once; the list is per display, kept, exported and imported, and old displays are unchanged', () => {
  assert.deepEqual(normalizeProfile({}).safetyIgnored, [], 'older displays: nothing left out');
  assert.deepEqual(normalizeProfile({safetyIgnored: [POND, POND, 'light.x', 7, 'binary_sensor.a b']}).safetyIgnored, [POND]);
  assert.match(renderHome(ctx({safetyIgnored: []})), /Water leak detected/, 'restored: the red alert is back');
  assert.ok(PORTABLE_KEYS.includes('safetyIgnored'));
  const cur = normalizeProfile({...defaultProfile('d'), ...OUT});
  const file = readSettings(exportSettings(cur)).file;
  assert.deepEqual(file.settings.safetyIgnored, [POND]);
  const plan = planImport(file, normalizeProfile(defaultProfile('e')), {entity: id => id === POND, area: () => true, device: () => true}, {keepName: true});
  assert.deepEqual(plan.profile.safetyIgnored, [POND]);
  const gone = planImport(file, normalizeProfile(defaultProfile('e')), {entity: () => false, area: () => true, device: () => true}, {keepName: true});
  assert.deepEqual(gone.profile.safetyIgnored, [], 'a sensor this house doesn’t have is dropped');
  // Every display (Action Menu): copied like Home monitor
  const p = normalizeProfile(defaultProfile('x'));
  assert.equal(SYNC_PROPS.safety.get(p, POND), false);
  assert.deepEqual(SYNC_PROPS.safety.patch(p, POND, true), {safetyIgnored: [POND]});
  for (const a of ['safe-exclude', 'safe-include', 'safe-add']) assert.ok(isLockedAct(a), `${a} waits for the interface lock`);
});

test('the News Feed has its own Remove, independent of Home’s list, and older removals never hide an alarm', () => {
  const issues = ctx().issues, items = f => feedItems(f, {now: NOW, issues});
  const has = f => items(f).some(x => x.kind === 'safety' && x.key === `alert:safety:${POND}`);
  assert.ok(has(feedDefault()), 'on by default');
  assert.ok(has(cleanFeed({...feedDefault(), removed: [`ent:${POND}`]})), 'a device removal from before 257 doesn’t hide its alarm');
  assert.ok(has(cleanFeed({...feedDefault(), cats: {...feedDefault().cats, alerts: false}})), 'hiding Alerts never hides an alarm');
  const f = cleanFeed({...feedDefault(), removed: [`safe:${POND}`]});
  assert.deepEqual(f.removed, [`safe:${POND}`], 'kept by the profile');
  assert.ok(!has(f), 'removed from the feed');
  assert.ok(has(feedDefault()), 'Home’s exclusion isn’t read by the feed');
  const wet = {...base, [SINK]: s('on', base[SINK].attributes)}, both = feedItems(f, {now: NOW, issues: ctx({}, {st: wet}).issues});
  assert.ok(both.some(x => x.key === `alert:safety:${SINK}`), 'every other alarm stays');
  const list = items(feedDefault()), sheet = feedItemSheet({feedItems: list}, `alert:safety:${POND}`);
  assert.match(sheet, new RegExp(`data-act="feed-remove" data-v="safe:${POND.replace('.', '\\.')}"`));
  assert.match(sheet, /this display only · Home, Security and Alerts still show them/);
  assert.doesNotMatch(sheet, /feed-cat-off/);
  assert.deepEqual(removedName(`safe:${POND}`, {entityName: () => 'Pond Water Level'}), {name: 'Pond Water Level', what: 'Smoke, CO, gas or leak alarms'});
});

test('Settings → Home Page → Around the house → Excluded safety sensors, its picker, and the Action Menu switch', async () => {
  const {renderDeep} = await import('./settings-pages.js');
  const {resolveLayout} = await import('../src/core/layout.js');
  const c = ctx(OUT), layout = resolveLayout({width: 1280, height: 800});
  const st = {m: c.m, p: c.p, layout, household: {hidden: []}, states: base, synced: true, version: '9.9.9'};
  const all = renderDeep({...st, section: 'home'});
  assert.match(all, /data-act="set-sub" data-v="safety" aria-label="Excluded safety sensors, 1"/);
  assert.match(all, /Not alerting on this display[^]*data-act="safe-add"[^]*Pond Water Level[^]*going off now[^]*data-act="safe-include" data-id="binary_sensor\.pond_water_level">Restore/);
  assert.match(all, /Security page and the Alerts page still list them/, 'its ⓘ says the scope');
  const none = renderDeep({...st, p: normalizeProfile(defaultProfile('d')), m: model({'lock.front': base['lock.front']}), section: 'home'});
  assert.doesNotMatch(none, /data-v="safety" aria-label="Excluded safety sensors/, 'not offered in a house with no safety sensors');
  const pk = pickerSheet(c.m, [POND], 'Safety sensors', '', {title: 'Not alerting on this display', note: '', source: 'safetymon'});
  for (const id of [POND, SINK, SMOKE, GAS, CO]) assert.match(pk, new RegExp(`data-act="pick" data-id="${id.replace('.', '\\.')}"`));
  assert.doesNotMatch(pk, /lock\.front/);
  const {menuSheet} = await import('../src/ui/sheets.js');
  const menu = on => menuSheet({...ctx(on ? {} : OUT), tabs: [], displayCount: 1}, {type: 'item', id: POND, section: 'safety', haName: 'Pond Water Level'});
  assert.match(menu(true), /data-act="safe-exclude" data-id="binary_sensor\.pond_water_level"[^>]*aria-checked="true"[^]*Alert on this display/);
  assert.match(menu(false), /data-act="safe-exclude"[^>]*aria-checked="false"[^]*Security and Alerts still list it/);
});

test('5.1.3: the bell never counts a sensor this display doesn’t alert on; Alerts lists it quietly, even when nothing else needs attention', () => {
  const c = ctx(OUT), {safety, quiet} = splitSafety(c.issues, c.p.safetyIgnored);
  assert.equal(safety.length, 0);
  assert.equal(quiet.length, 1);
  const html = renderAlerts({...c, alerts: {all: [], active: [], safety, quiet, count: safety.length}, now: Date.now()});
  assert.match(html, /All clear/);
  assert.match(html, /<div class="alert" data-key="hs-safety:binary_sensor\.pond_water_level"[^]*Not alerting on this display/);
  assert.match(html, /Nothing needs attention/);
  assert.deepEqual(splitSafety(c.issues, []).quiet, [], 'with none left out, every alarm counts');
});
