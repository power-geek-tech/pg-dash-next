// Section 8: Alerts and house status. Offline devices and low batteries, one issue per device and type; startup,
// sleep, phones and TVs don't raise false alerts; a display ignores an issue by type and can bring it back.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findHealth, splitIgnored, issueKey, describeKey, OFFLINE_GRACE} from '../src/core/health.js';
import {normalizeProfile, createProfileStore} from '../src/core/profiles.js';
import {renderAlerts, issueMenuSheet, ignoredSheet, haPageSheet} from '../src/ui/alerts.js';

const NOW = Date.parse('2026-03-02T15:00:00Z');
const ago = mins => new Date(NOW - mins * 60000).toISOString();
const st = (state, attributes = {}, mins = 60) => ({state, attributes, last_updated: ago(mins), last_changed: ago(mins)});
const pct = (v, mins) => st(String(v), {device_class: 'battery', unit_of_measurement: '%'}, mins);

// A fictional house. Each device's entities: [entity_id, platform, category, state].
function house(over = {}) {
  const spec = {
    porch: ['Porch Sensor', 'zha', [['binary_sensor.porch_door', null, st('off', {device_class: 'door'})], ['sensor.porch_battery', 'diagnostic', pct(12)]]],
    hall: ['Hall Motion', 'zwave_js', [['binary_sensor.hall_motion', null, st('off')], ['sensor.hall_battery', 'diagnostic', pct(80)], ['sensor.hall_node_status', 'diagnostic', st('asleep')]]],
    lamp: ['Desk Lamp', 'hue', [['light.desk_lamp', null, st('unavailable', {}, 90)]]],
    plug: ['Fan Plug', 'esphome', [['switch.fan_plug', null, st('unavailable', {}, 3)], ['sensor.fan_plug_power', null, st('unavailable', {}, 3)]]],   // HA just restarted
    lock: ['Back Lock', 'zwave_js', [['lock.back', null, st('unavailable')], ['sensor.back_lock_node_status', 'diagnostic', st('dead', {}, 30)],
      ['sensor.back_lock_battery', 'diagnostic', pct(4)]]],
    door: ['Front Lock', 'zwave_js', [['lock.front', null, st('locked')], ['sensor.front_lock_battery', 'diagnostic', pct(50)],
      ['binary_sensor.front_lock_replace_battery_soon', 'diagnostic', st('on', {device_class: 'battery'})]]],
    phone: ["Robin's Phone", 'mobile_app', [['sensor.robin_phone_battery_level', 'diagnostic', pct(3)], ['device_tracker.robin_phone', null, st('unavailable')]]],
    tv: ['Den TV', 'cast', [['media_player.den_tv', null, st('unavailable')]]],
    tv2: ['Den Roku', 'other_tv', [['media_player.den_roku', null, st('unavailable')], ['remote.den_roku', null, st('unavailable')]]],
    tablet: ['Wall Tablet', 'esphome', [['sensor.wall_tablet_battery', 'diagnostic', pct(9)], ['binary_sensor.wall_tablet_charging', 'diagnostic', st('on', {device_class: 'battery_charging'})],
      ['light.wall_tablet_screen', null, st('on')]]],
    sprinkler: ['Sprinkler', 'rachio', [['switch.zone_1', null, st('off')], ['binary_sensor.sprinkler_connectivity', null, st('off', {device_class: 'connectivity'}, 120)]]],
    beacon: ['ESP Sensor', 'esphome', [['sensor.esp_temp', null, st('unavailable', {}, 120)], ['sensor.esp_battery', 'diagnostic', st('unavailable', {device_class: 'battery', unit_of_measurement: '%'}, 120)]]],
    printer: ['Printer', 'elegoo_printer', [['sensor.printer_status', null, st('unavailable')]]],
    ...over,
  };
  const states = {}, entities = [], devices = [];
  for (const [id, [name, platform, ents]] of Object.entries(spec)) {
    devices.push({id, name, area_id: id === 'porch' ? 'porch' : null});
    for (const [eid, cat, s] of ents) { states[eid] = s; entities.push({entity_id: eid, device_id: id, platform, entity_category: cat}); }
  }
  return {states, entities, devices, areas: [{area_id: 'porch', name: 'Porch'}]};
}

test('finds offline devices and low batteries, one issue per device and type', () => {
  const got = findHealth(house(), {now: NOW});
  const by = Object.fromEntries(got.map(i => [i.key, i]));
  assert.deepEqual(got.map(i => i.key).sort(), ['battery|door', 'battery|porch', 'offline|lamp', 'offline|lock', 'offline|sprinkler'].sort());
  assert.equal(by['battery|porch'].reading, '12%');
  assert.equal(by['battery|porch'].room, 'Porch');
  assert.equal(by['battery|porch'].entity, 'sensor.porch_battery');
  assert.equal(by['battery|door'].detail, 'Replace the battery soon');   // its level is fine, but the lock says replace
  assert.equal(by['offline|lock'].detail, 'Z-Wave reports it as dead');
  assert.equal(by['offline|lock'].entity, 'lock.back');
  assert.equal(by['offline|sprinkler'].detail, 'Lost its connection');
  assert.ok(!by['battery|lock'], 'a dead device has no fresh battery reading, so only offline shows');
  assert.equal(got[0].type, 'offline');   // offline first
  // Within a type, by room (no room last), then name.
  const rooms = house({lamp: ['Desk Lamp', 'hue', [['light.desk_lamp', null, st('unavailable', {}, 90)]]]});
  rooms.devices.find(d => d.id === 'lamp').area_id = 'attic'; rooms.areas.push({area_id: 'attic', name: 'Attic'});
  rooms.devices.find(d => d.id === 'sprinkler').area_id = 'porch';
  assert.deepEqual(findHealth(rooms, {now: NOW}).filter(i => i.type === 'offline').map(i => i.name), ['Desk Lamp', 'Sprinkler', 'Back Lock']);
});

test('no false alerts: restarts, sleep, phones, TVs, chargers and printers', () => {
  const keys = findHealth(house(), {now: NOW}).map(i => i.key);
  assert.ok(!keys.includes('offline|plug'), 'unavailable for 3 minutes after a restart is within the grace period');
  assert.ok(!keys.includes('offline|hall'), 'a sleeping Z-Wave sensor is normal');
  assert.ok(!keys.some(k => k.endsWith('|phone')), 'phones are covered by the people strip');
  assert.ok(!keys.some(k => k.endsWith('|tv') || k.endsWith('|tv2')), 'switched-off TVs drop off by design');
  assert.ok(!keys.includes('battery|tablet'), 'a charging tablet is not low');
  assert.ok(!keys.includes('offline|beacon'), 'a battery ESPHome device may be asleep: long grace');
  assert.ok(!keys.includes('offline|printer'));
  // Past the grace period the plug does count; and a sleepy device that stays silent for hours does too.
  const later = findHealth(house(), {now: NOW + OFFLINE_GRACE}).map(i => i.key);
  assert.ok(later.includes('offline|plug'));
  assert.ok(findHealth(house(), {now: NOW + 5 * 3600000}).some(i => i.key === 'offline|beacon'));
  // `unknown` (never reported since a restart) is not offline.
  const unk = house({lamp: ['Desk Lamp', 'hue', [['light.desk_lamp', null, st('unknown', {}, 90)]]]});
  assert.ok(!findHealth(unk, {now: NOW}).some(i => i.key === 'offline|lamp'));
  // Excluded entities are ignored everywhere.
  assert.ok(!findHealth(house(), {now: NOW, exclude: ['light.desk_lamp']}).some(i => i.key === 'offline|lamp'));
});

test('ignoring is per type: an ignored low battery still lets the same sensor alert offline', () => {
  const ignored = [issueKey('battery', 'porch')];
  let {active, ignored: ign} = splitIgnored(findHealth(house(), {now: NOW}), ignored);
  assert.ok(!active.some(i => i.key === 'battery|porch'));
  assert.deepEqual(ign.map(i => i.key), ['battery|porch']);
  // The porch sensor drops off the network: offline still alerts.
  const gone = house({porch: ['Porch Sensor', 'zha', [['binary_sensor.porch_door', null, st('unavailable', {}, 30)], ['sensor.porch_battery', 'diagnostic', st('unavailable', {}, 30)]]]});
  ({active} = splitIgnored(findHealth(gone, {now: NOW}), ignored));
  assert.ok(active.some(i => i.key === 'offline|porch'));
});

test('the ignored list is saved per display and survives a reload', async () => {
  assert.deepEqual(normalizeProfile({ignored: ['battery|abc123', 'offline|x.y', 'nonsense', 'battery|abc123', 5]}).ignored, ['battery|abc123', 'offline|x.y']);
  assert.deepEqual(normalizeProfile({}).ignored, []);
  const mem = new Map(), local = {getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v))};
  const a = createProfileStore({connection: null, local, now: () => 10});
  await a.load();
  const p = a.current(() => 'display-a');
  await a.save({...p, ignored: ['battery|porch']});
  const b = createProfileStore({connection: null, local, now: () => 20});   // a reload
  await b.load();
  assert.deepEqual(b.current().ignored, ['battery|porch']);
});

function ctxFor(ignored = [], over) {
  const ha = house(over), all = findHealth(ha, {now: NOW}), {active} = splitIgnored(all, ignored);
  return {now: new Date(NOW), p: normalizeProfile({ignored}), devices: ha.devices, alerts: {all, active, safety: [], count: active.length}};
}

test('the Alerts page lists issues with readings, holds open the issue menu, and shows Ignored issues', () => {
  const html = renderAlerts(ctxFor(['battery|porch']));
  assert.match(html, /<h1>Alerts<\/h1>/);
  assert.match(html, /Ignored issues \(1\)/);
  assert.match(html, /data-hold="issue:offline\|lamp"/);
  assert.match(html, /Front Lock[\s\S]*50%/);
  assert.doesNotMatch(html, /data-key="hs-battery\|porch"/, 'ignored issues leave the page');
  assert.match(html, /4 need attention/);
  // Grouped under a heading per room (A–Z, no room last); the row says what's wrong.
  const heads = [...html.matchAll(/<div class="hs-room"><h3>([^<]+)<\/h3><span class="sect-t">([^<]+)</g)].map(x => `${x[1]}: ${x[2]}`);
  assert.deepEqual(heads, ['No room: 4 issues']);
  const roomy = ctxFor([], {lamp: ['Desk Lamp', 'hue', [['light.desk_lamp', null, st('unavailable', {}, 90)]]]});
  roomy.alerts.active.find(i => i.key === 'offline|lamp').room = 'Attic';
  const h2 = renderAlerts(roomy);
  assert.deepEqual([...h2.matchAll(/<div class="hs-room"><h3>([^<]+)<\/h3><span class="sect-t">([^<]+)</g)].map(x => `${x[1]}: ${x[2]}`), ['Attic: 1 issue', 'Porch: 1 issue', 'No room: 3 issues']);
  assert.match(h2, /Desk Lamp<\/b><span>Offline · not responding for 1 h 30 min/);
  assert.match(h2, /Porch Sensor<\/b><span>Low battery · battery low/);
  const clear = renderAlerts({...ctxFor(), alerts: {all: [], active: [], safety: [], count: 0}});
  assert.match(clear, /Nothing needs attention/);
  assert.match(clear, /data-act="show-ignored"/, 'the Ignored issues button is always visible');

  const menu = issueMenuSheet(ctxFor(), 'battery|porch');
  assert.match(menu, /data-act="ignore-issue" data-issue="battery\|porch"/);
  assert.match(menu, /Ignore this issue/);
  assert.match(menu, /offline still alerts/);
  assert.equal(issueMenuSheet(ctxFor(), 'battery|nope'), '');
});

test('Ignored issues lists each one, says whether it is happening now, and offers Alert again', () => {
  const html = ignoredSheet(ctxFor(['battery|porch', 'offline|hall', 'offline|gone']));
  assert.match(html, /Porch Sensor[\s\S]*12% · happening now/);
  assert.match(html, /Hall Motion[\s\S]*not happening now/);
  assert.match(html, /A removed device/);
  assert.equal((html.match(/data-act="restore-issue"/g) || []).length, 3);
  assert.ok(html.indexOf('Porch Sensor') < html.indexOf('Hall Motion'), 'happening now sorts first');
  assert.match(ignoredSheet(ctxFor()), /Nothing is ignored/);
  assert.deepEqual(describeKey('offline|hall', [{id: 'hall', name: 'Hall Motion'}]), {type: 'offline', label: 'Offline', name: 'Hall Motion', device: 'hall'});
});

test('updates, a warm freezer, backups and repairs; taps open Home Assistant, never act on their own', () => {
  const day = 864e5;
  const ha = house({
    piper: ['Piper', 'hassio', [['update.piper_update', 'config', st('on', {title: 'Piper', installed_version: '2.5.5', latest_version: '2.5.6', in_progress: false})]]],
    tab: ['Hall Display', 'esphome', [['update.hall_display_update', null, st('on', {title: 'Kiosk Satellite', installed_version: '1', latest_version: '2'})]]],
    old: ['Old Lamp', 'esphome', [['update.old_lamp', 'config', st('off', {skipped_version: '3'})]]],
    fridge: ['Icebox', 'smartthings', [['sensor.icebox_freezer_temperature', null, st('22', {device_class: 'temperature', unit_of_measurement: '°F', friendly_name: 'Icebox Freezer temperature'})],
      ['sensor.icebox_fridge_temperature', null, st('36', {device_class: 'temperature', unit_of_measurement: '°F', friendly_name: 'Icebox Fridge temperature'})]]],
    bk: ['Backup', 'backup', [['sensor.backup_last_successful_automatic_backup', null, st(new Date(NOW - 5 * day).toISOString(), {device_class: 'timestamp'})],
      ['sensor.backup_last_attempted_automatic_backup', null, st(new Date(NOW - 5 * day).toISOString(), {device_class: 'timestamp'})],
      ['sensor.backup_backup_manager_state', null, st('idle')]]],
  });
  ha.devices.find(d => d.id === 'tab').area_id = 'kitchen'; ha.areas.push({area_id: 'kitchen', name: 'Kitchen'});
  ha.devices.find(d => d.id === 'piper').entry_type = 'service';
  const repairs = [{domain: 'spook', issue_id: 'lovelace_unknown_entity_references_x', severity: 'warning', title: 'Unknown entities in a dashboard'}];
  const seen = new Map();
  const first = findHealth(ha, {now: NOW, repairs, seen});
  assert.ok(!first.some(i => i.type === 'temp'), 'a warm freezer waits 20 minutes (a door opened briefly is normal)');
  const got = findHealth(ha, {now: NOW + 21 * 60000, repairs, seen});
  const by = Object.fromEntries(got.map(i => [i.key, i]));
  assert.equal(by['update|update.piper_update'].detail, '2.5.5 → 2.5.6');
  assert.equal(by['update|update.piper_update'].system, true, 'an add-on has no room: Home Assistant');
  assert.equal(by['update|update.hall_display_update'].room, 'Kitchen');
  assert.equal(by['update|update.hall_display_update'].detail, 'Kiosk Satellite 1 → 2');
  assert.ok(!by['update|update.old_lamp'], 'a skipped update is off');
  assert.equal(by['temp|sensor.icebox_freezer_temperature'].reading, '22°F');
  assert.ok(!by['temp|sensor.icebox_fridge_temperature'], '36°F is a normal fridge');
  assert.equal(by['backup|automatic'].detail, 'No backup for 5 days');
  assert.equal(by['backup|automatic'].page, '/config/backup/overview');
  const rep = by['repair|spook.lovelace_unknown_entity_references_x'];
  assert.equal(rep.name, 'Unknown entities in a dashboard');
  assert.equal(rep.page, '/config/repairs');
  // A failed automatic backup alerts at once; a non-admin gets the sensor's details instead of the page.
  ha.states['sensor.backup_last_attempted_automatic_backup'] = st(new Date(NOW - 3600e3).toISOString());
  const failed = findHealth(ha, {now: NOW, admin: false}).find(i => i.type === 'backup');
  assert.match(failed.detail, /failed · last good one 5 days ago/);
  assert.equal(failed.page, null);
  // The page groups them: rooms A–Z, then Home Assistant, then No room. Taps open HA, nothing runs.
  const {active} = splitIgnored(got, []);
  const html = renderAlerts({now: new Date(NOW), p: normalizeProfile({}), devices: ha.devices, alerts: {all: got, active, safety: [], count: active.length}});
  const heads = [...html.matchAll(/<h3>([^<]+)<\/h3>/g)].map(x => x[1]);
  assert.deepEqual(heads.slice(-4), ['Kitchen', 'Porch', 'Home Assistant', 'No room']);
  assert.match(html, /data-act="more" data-id="update.piper_update"/, 'an update opens HA’s own dialog: Install or Skip there');
  assert.match(html, /data-act="ha-page" data-path="\/config\/repairs"/);
  assert.match(html, /data-act="ha-page" data-path="\/config\/backup\/overview"/);
  assert.doesNotMatch(html, /update\/install|backup\.create/);
  assert.match(html, /Hall Display<\/b><span>Update available · Kiosk Satellite 1 → 2/, 'names keep their capitals');
  const pop = haPageSheet({path: '/config/backup/overview'});
  assert.match(pop, /<h2>Backups<\/h2>/);
  assert.match(pop, /data-keep[^>]*><iframe src="\/config\/backup\/overview"/);
  assert.match(pop, /data-act="close-sheet"/);
  const menu = issueMenuSheet({alerts: {all: got}}, 'update|update.piper_update');
  assert.match(menu, /Review update[\s\S]*Install or skip in Home Assistant/);
  // Ignored sheet names them even when cleared.
  assert.match(ignoredSheet({alerts: {all: []}, devices: [], states: {}, p: normalizeProfile({ignored: ['backup|automatic', 'repair|spook.some_issue']})}), /Automatic backups[\s\S]*Some Issue/);
});

test('Alerts can be switched off per display in Settings, like the other pages', async () => {
  const {allSettings} = await import('./settings-pages.js');
  const {buildModel} = await import('../src/core/model.js');
  const m = buildModel({states: {}, areas: [], floors: []});
  const on = allSettings({m, p: normalizeProfile({id: 'a'}), household: {hidden: []}, layout: {name: 'wide'}, now: new Date(NOW), states: {}});
  assert.match(on, /data-act="toggle-page" data-v="alerts" role="switch" aria-checked="true"/);
  const off = allSettings({m, p: normalizeProfile({id: 'a', services: ['rooms'], navV: 2}), household: {hidden: []}, layout: {name: 'wide'}, now: new Date(NOW), states: {}});
  assert.match(off, /data-v="alerts" role="switch" aria-checked="false"/);
});
