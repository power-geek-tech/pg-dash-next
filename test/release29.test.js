// 2.9: the Dashboard Tutorial, and Find a Device's Frequently Used.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {canSuggest, countUses, frequentDevices, usageMessages, USAGE_MIN} from '../src/core/usage.js';
import {findList, findPage} from '../src/ui/finder.js';
import {startLesson, lessonBack, lessonNext, lessonTap, lessonAt, lessonSlide, lessonColor, lessonText, renderLesson} from '../src/ui/lesson.js';

// ── the tutorial ──
const walk = s => { const out = [s.step]; while (s.step !== 'page') { s = lessonNext(s); out.push(s.step); } return out; };
test('the tutorial goes tap, slide, color, hold, then the menu and the page', () => {
  assert.deepEqual(walk(startLesson()), ['tap', 'slide', 'color', 'hold', 'menu', 'page']);
  let s = {...startLesson(), step: 'page'}; const back = [];
  while ((s = lessonBack(s))) back.push(s.step);
  assert.deepEqual(back, ['hold', 'color', 'slide', 'tap'], 'the menu isn’t a place to stop');
});
test('the first time each step waits to be tried, with another way for anyone who can’t slide or hold', () => {
  let s = startLesson();
  assert.doesNotMatch(renderLesson(s), /lesson-(next|done|close)/);
  s = lessonTap(s, 'lamp'); assert.ok(s.on); assert.match(renderLesson(s), /lesson-next/);
  s = lessonNext(s); assert.doesNotMatch(renderLesson(s), /lesson-next/); assert.match(renderLesson(s), /lesson-dim/);
  s = lessonSlide(s, 'fan', 3); assert.doesNotMatch(renderLesson(s), /lesson-next/); assert.match(renderLesson(s), /High/);
  s = lessonSlide(s, 'lamp', 40); assert.match(renderLesson(s), /lesson-next/); assert.match(renderLesson(s), /40%/);
  s = lessonNext(lessonTap(s, 'lamp')); assert.ok(s.on, 'the color step starts with the lamp on');
  assert.match(renderLesson(s), /lesson-brush/); assert.doesNotMatch(renderLesson(s), /data-act="lesson-(next|color)"/);
  s = {...s, brush: true}; assert.match(renderLesson(s), /data-act="lesson-color"/);
  s = lessonColor(s, 4); assert.match(renderLesson(s), /Blue\./); assert.match(renderLesson(s), /lesson-next/);
  s = lessonNext(s); assert.doesNotMatch(renderLesson(s), /lesson-next|lesson-brush/); assert.match(renderLesson(s), /data-act="lesson-open"/);
  assert.match(renderLesson(lessonTap(s, 'lamp')), /That was a tap/);
  assert.match(renderLesson({...s, step: 'menu', picked: 3}), /Hidden Items/); assert.match(renderLesson({...s, step: 'page'}), /Adjust layout/);
  assert.match(renderLesson(startLesson(true)), /lesson-close/);
});
test('the practice tiles slide like real ones, and are no real device', () => {
  assert.deepEqual([0, .5, 1].map(v => lessonAt('lamp', v)), [1, 50, 100]); assert.deepEqual([0, .34, .5, 1].map(v => lessonText('fan', lessonAt('fan', v))), ['Low', 'Medium', 'Medium', 'High']);
  for (const step of ['tap', 'slide', 'color', 'hold', 'menu', 'page']) assert.doesNotMatch(renderLesson({...startLesson(), step, brush: true}), /data-tile|data-id/);
});

// ── frequently used ──
const DAY = 86400, T0 = new Date(2026, 5, 1, 12).getTime() / 1000;
const days = (n, per, a = 'on', b = 'off') => [{s: b, lu: T0}, ...Array.from({length: n}, (_, d) => Array.from({length: per}, (_, i) => [{s: a, lu: T0 + d * DAY + 60 + i * 120}, {s: b, lu: T0 + d * DAY + 120 + i * 120}])).flat(2)];
test('a use is turning something on, pressing, opening or closing, whoever did it', () => {
  assert.deepEqual(countUses('light.a', days(3, 2)), {uses: 6, days: 3});
  assert.deepEqual(countUses('light.a', [{s: 'on', lu: T0}, {s: 'unavailable', lu: T0 + 1}, {s: 'on', lu: T0 + 2}, {s: 'on', lu: T0 + 3}]), {uses: 0, days: 0}, 'offline and back');
  assert.equal(countUses('cover.a', [{s: 'closed', lu: 1}, {s: 'opening', lu: 2}, {s: 'open', lu: 3}, {s: 'closing', lu: 4}, {s: 'closed', lu: 5}]).uses, 2);
  assert.equal(countUses('media_player.a', [{s: 'off', lu: 1}, {s: 'playing', lu: 2}, {s: 'paused', lu: 3}, {s: 'playing', lu: 4}, {s: 'idle', lu: 5}]).uses, 1);
  assert.equal(countUses('button.a', [{s: 'unknown', lu: 1}, {s: '2026-06-01T10:00:00', lu: 2}, {s: 'unavailable', lu: 3}, {s: '2026-06-01T10:00:00', lu: 4}, {s: '2026-06-02T10:00:00', lu: 5}]).uses, 2);
  assert.deepEqual(countUses('light.a', undefined), {uses: 0, days: 0});
});

const st = (state, name, more = {}) => ({state, attributes: {friendly_name: name, ...more}});
const house = {
  areas: [{area_id: 'den', name: 'Den'}], floors: [], devices: [{id: 'd1', name: 'Heater plug'}],
  entities: [{entity_id: 'light.den', area_id: 'den'}, {entity_id: 'switch.heater', device_id: 'd1'}, {entity_id: 'switch.child_lock', device_id: 'd1', entity_category: 'config'}, {entity_id: 'light.shed'}, {entity_id: 'light.attic', area_id: 'den'}, {entity_id: 'script.night'}, {entity_id: 'vacuum.robo'}],
  states: {'light.den': st('on', 'Den Lamp'), 'switch.heater': st('off', 'Heater'), 'switch.child_lock': st('on', 'Child lock'), 'light.shed': st('off', 'Shed <Light>'), 'light.attic': st('off', 'Attic'), 'script.night': st('off', 'Night'), 'vacuum.robo': st('docked', 'Robo')},
};
const ctxOf = (patch = {}) => {
  const p = normalizeProfile({...defaultProfile('d', 'den'), os: 'android', ...patch}), m = buildModel(house, {placed: p.placed});
  return {p, m, find: {m, p, states: house.states, registry: new Map(house.entities.map(e => [e.entity_id, e])), devices: house.devices, areas: house.areas}};
};
const idsOf = groups => groups.flatMap(g => g.items.map(i => i.id));
const USES = new Map([['light.den', {uses: 90, days: 7}], ['switch.heater', {uses: 9, days: 6}], ['light.shed', {uses: 40, days: 1}], ['light.attic', {uses: 30, days: 7}], ['script.night', {uses: USAGE_MIN - 1, days: 2}], ['vacuum.robo', {uses: 20, days: 7}], ['switch.child_lock', {uses: 20, days: 7}], ['light.gone', {uses: 50, days: 7}]]);

test('only what’s missing, can be added, and wasn’t hidden here is suggested', () => {
  const {find} = ctxOf({hidden: {'room:den': ['light.attic']}});
  assert.deepEqual(Object.keys(house.states).filter(id => canSuggest(find, id)), ['switch.heater', 'light.shed', 'script.night']);
});
test('a habit comes before one busy day, and adding something takes it off the list', () => {
  const hidden = {'room:den': ['light.attic']};
  assert.deepEqual(idsOf(frequentDevices(ctxOf({hidden}).find, USES)), ['switch.heater', 'light.shed']);
  assert.deepEqual(idsOf(frequentDevices(ctxOf({hidden, placed: {'switch.heater': 'den'}}).find, USES)), ['light.shed']);
  assert.deepEqual(idsOf(frequentDevices(ctxOf({hidden, shortcuts: ['light.shed']}).find, USES)), ['switch.heater']);
  assert.equal(idsOf(frequentDevices(ctxOf({hidden}).find, USES, {limit: 1})).length, 1);
});
test('a wall display’s own switches and buttons, and scripts only automations run, aren’t suggested', () => {
  const c = ctxOf(), states = {...house.states, 'switch.wall_screensaver_active': st('on', 'Screensaver active'), 'button.wall_reload_page': st('unknown', 'Reload page'), 'switch.fully_lock': st('off', 'Lock'), 'switch.pump': st('off', 'Pump'), 'media_player.wall': st('idle', 'Wall speaker')};
  const registry = new Map([...c.find.registry, ['switch.wall_screensaver_active', {platform: 'esphome', device_id: 'wall'}], ['button.wall_reload_page', {platform: 'esphome', device_id: 'wall'}], ['media_player.wall', {platform: 'esphome', device_id: 'wall'}],
    ['switch.fully_lock', {platform: 'fully_kiosk', device_id: 'tab'}], ['switch.pump', {platform: 'esphome', device_id: 'pump'}]]);
  const find = {...c.find, states, registry, devices: [...house.devices, {id: 'wall', name: 'Wall', manufacturer: 'kiosk_satellite'}, {id: 'tab', name: 'Tab'}, {id: 'pump', name: 'Pump', manufacturer: 'Espressif'}]};
  for (const id of ['switch.wall_screensaver_active', 'button.wall_reload_page', 'switch.fully_lock']) assert.ok(!canSuggest(find, id), id);
  for (const id of ['switch.pump', 'media_player.wall']) assert.ok(canSuggest(find, id), id);
  const at = u => idsOf(frequentDevices(find, new Map(u)));
  assert.deepEqual(at([['script.night', {uses: 724, days: 8}], ['switch.pump', {uses: 724, days: 8}]]), ['switch.pump'], 'a busy pump is a real device');
  assert.deepEqual(at([['script.night', {uses: 60, days: 7}]]), ['script.night']);
});
test('the page says searching finds more, and falls back when history has nothing', () => {
  const c = ctxOf(), ok = {status: 'ok', uses: USES};
  assert.match(findPage({...c, usage: ok}), /Searching finds much more than the list below/);
  const often = findList({...c, usage: ok}, '');
  assert.match(often, /Frequently Used/); assert.match(often, /used 9 times in 7 days/); assert.match(often, /Shed &lt;Light&gt;/); assert.match(often, /data-act="find-open"/);
  assert.match(findList({...c, usage: {status: 'loading'}}, ''), /Checking/);
  for (const usage of [undefined, {status: 'error'}, {status: 'ok', uses: new Map()}]) { const h = findList({...c, usage}, ''); assert.match(h, /Not on this display/); assert.doesNotMatch(h, /Frequently/); }
  const found = findList({...c, usage: ok}, 'heater'); assert.doesNotMatch(found, /Frequently|times in/); assert.match(findList({...c, usage: {status: 'loading'}}, 'heater'), /switch\.heater/);
});
test('history is asked for a week, states only, in batches', () => {
  const ids = Array.from({length: 230}, (_, i) => `light.l${i}`), msgs = usageMessages(ids, Date.UTC(2026, 5, 8));
  assert.deepEqual(msgs.map(m => m.entity_ids.length), [100, 100, 30]); assert.equal(msgs[0].start_time, '2026-06-01T00:00:00.000Z'); assert.ok(msgs.every(m => m.no_attributes && m.minimal_response));
  assert.deepEqual(usageMessages([]), []);
});
