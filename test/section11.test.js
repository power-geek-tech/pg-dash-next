// Section 11: the phone layout. A Phone choice in Settings → Layout (saved per display), a five-button bar with
// More, the phone's back button stepping back through PG Dash, and a Home page regrouped for one-handed use.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile, defaultProfile} from '../src/core/profiles.js';
import {resolveLayout} from '../src/core/layout.js';
import {phoneNav, backDepth, backStep, PHONE_BAR_SLOTS} from '../src/core/phone.js';
import {allSettings} from './settings-pages.js';
import {renderPhoneHome, moreSheet} from '../src/ui/phone.js';
import {buildModel} from '../src/core/model.js';
import {motionState} from '../src/core/motion.js';
import {CSS} from '../src/ui/styles.js';
import {PHONE_CSS} from '../src/ui/phone-styles.js';

// A fictional house: one room with a light, a shortcut script and a person.
const house = {
  areas: [{area_id: 'den', name: 'Den'}],
  entities: [{entity_id: 'light.den_lamp', area_id: 'den'}, {entity_id: 'script.movie_time'}],
  devices: [],
  states: {
    'light.den_lamp': {entity_id: 'light.den_lamp', state: 'on', attributes: {friendly_name: 'Den Lamp', brightness: 128, supported_color_modes: ['brightness']}},
    'script.movie_time': {entity_id: 'script.movie_time', state: 'off', attributes: {friendly_name: 'Movie Time'}},
  },
};

const settingsHtml = (p, name = 'wide') => allSettings({m: buildModel(house), p, layout: {name, width: 412, height: 800}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null, motion: motionState(p)});

test('Phone is a layout choice, saved per display; other displays keep their own', () => {
  const phone = normalizeProfile({...defaultProfile('phone-1'), layout: 'phone'});
  assert.equal(phone.layout, 'phone');
  assert.equal(normalizeProfile(JSON.parse(JSON.stringify(phone))).layout, 'phone');   // what HA and localStorage hold
  assert.equal(normalizeProfile({...defaultProfile('tablet'), layout: 'pocket'}).layout, 'auto');
  // The chosen layout applies whatever the screen's shape; Auto still picks phone on a narrow upright screen.
  assert.equal(resolveLayout({width: 1280, height: 800, layout: 'phone'}).name, 'phone');
  assert.equal(resolveLayout({width: 412, height: 860, layout: 'auto'}).name, 'phone');
  assert.equal(resolveLayout({width: 1280, height: 800, layout: 'auto'}).name, 'wide');
});

test('Settings → Layout offers Phone and marks it; the navigation can go to any side, each kind of layout with a setting of its own', () => {
  const html = settingsHtml(normalizeProfile({...defaultProfile('d'), layout: 'phone'}), 'phone');
  assert.match(html, /data-k="layout" data-v="phone" aria-pressed="true">Phone</);
  assert.match(html, /on this device only/);
  const tablet = settingsHtml(defaultProfile('d'));
  assert.match(tablet, /data-k="layout" data-v="phone" aria-pressed="false"/);
  const sides = (h, k) => [...h.matchAll(new RegExp(`data-k="${k}" data-v="(\\w+)" aria-pressed="(\\w+)"`, 'g'))].map(x => (x[2] === 'true' ? x[1].toUpperCase() : x[1]));
  assert.deepEqual(sides(html, 'dockPhone'), ['top', 'BOTTOM', 'left', 'right']);
  for (const name of ['wide', 'compact', 'mini']) assert.deepEqual(sides(settingsHtml(defaultProfile('d'), name), 'dockWide'), ['top', 'bottom', 'LEFT', 'right'], name);
  assert.deepEqual(sides(settingsHtml(normalizeProfile({...defaultProfile('d'), dock: 'right'}), 'portrait'), 'dock'), ['top', 'bottom', 'left', 'RIGHT']);
});

test('the phone bar holds five: everything when it fits, otherwise four and More', () => {
  const pages = ['home', 'rooms', 'climate', 'media', 'security', 'calendar', 'tasks', 'alerts', 'settings'].map(k => [k, k, k]);
  const {bar, more} = phoneNav(pages);
  assert.equal(PHONE_BAR_SLOTS, 5);
  assert.deepEqual(bar.map(x => x[0]), ['home', 'rooms', 'climate', 'media']);
  assert.deepEqual(more.map(x => x[0]), ['security', 'calendar', 'tasks', 'alerts', 'settings']);
  // A kid's phone with few pages needs no More.
  const few = phoneNav([['home'], ['climate'], ['calendar'], ['settings']]);
  assert.equal(few.bar.length, 4);
  assert.equal(few.more.length, 0);
  assert.equal(phoneNav(pages.slice(0, 5)).more.length, 0);
});

test('back steps out one level at a time: browse folder, panel (to the panel it came from), arranging, page, then leaves', () => {
  const room = {type: 'room'}, light = {type: 'light', back: room};
  assert.equal(backDepth({view: 'home'}), 0);
  assert.equal(backStep({view: 'home'}), null);
  assert.equal(backDepth({view: 'rooms', sheet: light}), 3);
  assert.equal(backStep({view: 'rooms', sheet: light}), 'close-sheet');
  assert.equal(backStep({view: 'media', sheet: {type: 'browse', stack: [{}]}}), 'browse-up');
  assert.equal(backStep({view: 'media', sheet: {type: 'browse', stack: []}}), 'close-sheet');
  assert.equal(backStep({view: 'home', arrange: 'shortcuts'}), 'end-arrange');
  assert.equal(backDepth({view: 'home', arrange: 'shortcuts'}), 1);
  assert.equal(backStep({view: 'climate'}), 'base');
});

function phoneCtx(extra = {}) {
  const m = buildModel(house);
  const p = normalizeProfile({...defaultProfile('d'), room: 'den', layout: 'phone', shortcuts: ['script.movie_time'], services: ['rooms', 'climate', 'media', 'security', 'calendar', 'tasks', 'alerts']});
  return {m, p, now: new Date(2026, 11, 11, 9, 0), use24: false, arrange: null, events: [], states: house.states, issues: [], alerts: {count: 0}, mic: {status: 'none'},
    hassUrl: u => u, layout: {name: 'phone'}, weather: null, kioskName: null, ...extra};
}

test('phone Home: greeting, Around the house, shortcuts, agenda; no room devices, players or clock', () => {
  const html = renderPhoneHome(phoneCtx());
  const at = s => html.indexOf(s);
  assert.match(html, /class="home phone-home view"/);
  assert.match(html, /Good Morning/i);
  assert.ok(at('ph-head') < at('st-ok'), 'greeting above the status line');
  assert.ok(at('st-ok') < at('sc-card'), 'all-secure line above shortcuts');
  assert.ok(at('st-ok') < at('ph-row-lights') && at('ph-row-media') < at('sc-card'), 'the house lines are in the same card');
  assert.ok(!html.includes('a-agenda') && !html.includes('a-people'), 'no calendar and no people here: neither card');
  assert.match(html, /Movie Time/);
  assert.match(html, /1 light on[\s\S]*Den/);
  assert.match(html, /data-act="lights-on" data-key="ph-row-lights"/, "the lights line opens Lights on (3.0.6)");
  assert.match(html, /Nothing playing/);
  for (const gone of ['roomcard', 'data-tile=', 'home-media', 'np-add', 'class="clock']) assert.ok(!html.includes(gone), gone);
});

test('a phone needs no Home room: no room picker, and Settings offers None', () => {
  const ctx = phoneCtx();
  ctx.p = {...ctx.p, room: null};
  const html = renderPhoneHome(ctx);
  assert.match(html, /phone-home/);
  assert.doesNotMatch(html, /Which room is this display in/);
  assert.equal(normalizeProfile({...defaultProfile('d'), room: null}).room, null);
  const set = settingsHtml(normalizeProfile({...defaultProfile('d'), layout: 'phone'}), 'phone');
  assert.match(set, /<option value="" selected>Custom \(no single room\)<\/option>/);
  assert.match(set, /Optional on a phone/);
  // Since Follow-up 5 None is an explicit choice on every display.
  assert.match(settingsHtml(normalizeProfile({...defaultProfile('d'), room: 'den'})), /<option value="" >Custom \(no single room\)<\/option>/);
});

test('around the house leaves out pages this phone doesn’t show', () => {
  const ctx = phoneCtx();
  ctx.p = {...ctx.p, services: ['climate', 'calendar']};
  assert.doesNotMatch(renderPhoneHome(ctx), /ph-house/);
});

test('phone Home: past three, issues fold into one line that opens Needs attention, alarms always keep their row, no alerts bell (it’s under More)', () => {
  const issue = n => ({key: `open:${n}`, severity: 'warn', title: `Door ${n} open`, detail: 'For 5 minutes', action: 'view'});
  const html = renderPhoneHome(phoneCtx({issues: [1, 2, 3, 4, 5].map(issue), alerts: {count: 2}}));
  assert.equal((html.match(/class="alert /g) || []).length, 2);
  assert.match(html, /data-act="alerts"[^]*3 more need attention[^]*Door 3 open, Door 4 open \+1/);
  assert.doesNotMatch(html, /ph-bell|data-v="alerts"/);
  assert.equal((renderPhoneHome(phoneCtx({issues: [1, 2, 3].map(issue)})).match(/class="alert /g) || []).length, 3, 'three fit');
  const alarm = n => ({key: `safety:s${n}`, severity: 'bad', title: 'Water leak detected', detail: `Sensor ${n}`, entities: [`s${n}`]});
  const loud = renderPhoneHome(phoneCtx({issues: [1, 2, 3, 4].map(alarm).concat([issue(1)])}));
  assert.equal((loud.match(/class="alert bad/g) || []).length, 4, 'every alarm keeps its row');
  assert.match(loud, /1 more needs attention/);
});

test('More lists the overflow pages with what needs attention, and marks the current one', () => {
  const html = moreSheet({alerts: {count: 3}, issues: []}, [['security', 'Security', 'shield'], ['alerts', 'Alerts', 'bell'], ['settings', 'Settings', 'settings']], 'settings');
  assert.match(html, /data-v="alerts"[^>]*>[\s\S]*?3 need attention/);
  assert.match(html, /class="page-row warn" data-act="nav" data-v="alerts"/);
  assert.match(html, /data-v="settings" aria-current="page"/);
  assert.ok(html.indexOf('data-v="alerts"') < html.indexOf('data-act="clock"') && html.indexOf('data-act="clock"') < html.indexOf('data-v="settings"'), 'Clock Mode, then Settings, come last');
});

test('phone styles: safe areas, a bottom-sheet panel and no wider-than-screen grid', () => {
  for (const s of ['safe-area-inset-bottom', 'safe-area-inset-top', 'overscroll-behavior:contain', '@keyframes sheetup', '.app{grid-template-columns:minmax(0,1fr)}'])
    assert.ok(CSS.includes(s), s);
  assert.doesNotMatch(PHONE_CSS, /:has\(/, 'no :has() in the phone styles');
});

test('Alarm clock → Off is saved per display and takes the next-alarm row off Home', async () => {
  const {alarmFor, alarmPill: nextAlarmRow} = await import('../src/ui/home.js');   // 3.1.0: the row is a pill
  assert.equal(normalizeProfile({...defaultProfile('d'), alarm: 'off'}).alarm, 'off');
  assert.equal(normalizeProfile({...defaultProfile('d'), alarm: 'nope'}).alarm, null);
  const at = new Date(2026, 11, 12, 6, 30).toISOString();
  const states = {...house.states, 'sensor.phone_next_alarm': {entity_id: 'sensor.phone_next_alarm', state: at, attributes: {device_class: 'timestamp', friendly_name: 'Phone Next alarm'}}};
  const ctx = {...phoneCtx(), states};
  ctx.p = {...ctx.p, alarm: 'sensor.phone_next_alarm'};
  assert.match(nextAlarmRow(ctx), /al-pill[^>]*aria-label="Next alarm/);
  ctx.p = {...ctx.p, alarm: 'off'};
  assert.equal(alarmFor(ctx), null);
  assert.equal(nextAlarmRow(ctx), '');
  assert.doesNotMatch(renderPhoneHome(ctx), /class="alarm"/);
  const set = allSettings({m: buildModel({...house, states}), p: ctx.p, layout: {name: 'wide', width: 1280, height: 800}, household: {hidden: []}, states, synced: true, version: 't', browser: null, motion: motionState()});
  assert.match(set, /data-k="alarm" data-v="" role="switch" aria-checked="false"/, 'since 2.15.11 a switch, which turns it back to Automatic');
  assert.doesNotMatch(set, /data-set="alarm"/, 'switched off: no choice of whose alarm');
});

test('Up next scrolls on its own only on a wide Home, where the page doesn’t move, and the family photos spread evenly', () => {
  assert.ok(CSS.includes('.a-agenda .agenda{flex:1;min-height:0;overflow:hidden;flex-wrap:wrap'));
  assert.deepEqual([...CSS.matchAll(/([^\n{}]*)\.a-agenda \.agenda\{[^}]*overflow-y:auto/g)].map(x => x[1].trim()), ['.pg[data-layout=wide]']);
  assert.match(CSS, /\.people\{[^}]*justify-content:space-evenly/);
});
