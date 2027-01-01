// Item 232: Performance mode, each device's own (This Device → Performance; Enhanced display effects until 5.0): Full effects,
// Balanced (the same look, decoration rests while nobody uses the display) or Low power (still, no blur), and Rest when idle.
// Every existing display keeps its look; nothing is lowered on its own; resting pauses decoration only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderSettings, settingsIndex, searchSettings, PERF_NOTE, REST_NOTE} from '../src/ui/settings.js';
import {defaultProfile, normalizeProfile, OWN_FIELDS, syncSplit, syncView} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport, FIT_SETTINGS} from '../src/core/transfer.js';
import {motionState, perfOf, restOf, perfPatch, restDue} from '../src/core/motion.js';
import {buildModel} from '../src/core/model.js';
import {CSS as STYLES} from '../src/ui/styles.js';

const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}});
const prof = (patch = {}) => normalizeProfile({...defaultProfile('d1', 'den'), ...patch});
const ctx = p => ({m, p, layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, synced: true, version: '9.9.9', browser: null, find: {m, p, states: {}, registry: new Map()}, section: 'device'});
const card = p => renderSettings(ctx(p)).split('data-key="dev-effects"')[1].split('</section>')[0];
const MIN = 60000;

test('232: every display keeps its look on update: effects on is Full effects, off is Low power; new displays start on Full effects', () => {
  assert.deepEqual([perfOf(prof()), restOf(prof())], ['full', 0], 'a new display');
  assert.deepEqual([normalizeProfile({id: 'a'}).perf, normalizeProfile({id: 'a'}).rest], ['full', 0], 'saved before 5.0, effects on');
  assert.equal(normalizeProfile({id: 'a', effects: false}).perf, 'low', 'saved before 5.0, effects off');
  assert.equal(normalizeProfile({id: 'a', effects: false, perf: 'balanced'}).perf, 'low', 'a 4.x device turned effects off: Low power');
  assert.equal(normalizeProfile({id: 'a', effects: true, perf: 'low'}).perf, 'full', 'a 4.x device turned them back on: Full effects');
  assert.equal(normalizeProfile({id: 'a', perf: 'nonsense', rest: 7}).perf, 'full');
  assert.equal(normalizeProfile({id: 'a', perf: 'nonsense', rest: 7}).rest, 0, 'only 0, 5, 10 or 30 minutes');
});

test('232: choosing a mode: Full starts without resting, Balanced at 10 minutes (or the 5 or 30 chosen), Low power is effects off', () => {
  assert.deepEqual(perfPatch(prof(), 'low'), {perf: 'low', effects: false});
  assert.deepEqual(perfPatch(prof(), 'balanced'), {perf: 'balanced', effects: true, rest: 10});
  assert.deepEqual(perfPatch(prof({rest: 30}), 'balanced'), {perf: 'balanced', effects: true, rest: 30});
  assert.deepEqual(perfPatch(prof({perf: 'balanced', rest: 5}), 'full'), {perf: 'full', effects: true, rest: 0});
  assert.equal(restOf(prof({perf: 'balanced', rest: 0})), 10, 'Balanced always rests');
  assert.equal(restOf(prof({perf: 'full', rest: 30})), 30, 'Full rests only when asked');
  const low = prof({effects: false, rest: 30});
  assert.equal(restOf(low), 0, 'Low power has nothing to rest');
  assert.equal(low.rest, 30, 'but keeps the choice for when it leaves Low power');
});

test('232: rest comes after the chosen time with no touch, click or key, and never in Full effects without it', () => {
  const b = prof(perfPatch(prof(), 'balanced'));
  assert.equal(restDue(b, 9 * MIN), false);
  assert.equal(restDue(b, 10 * MIN), true);
  assert.equal(restDue(prof(), 24 * 60 * MIN), false, 'Full effects: never');
  assert.equal(restDue(prof({effects: false, perf: 'low'}), 24 * 60 * MIN), false);
  assert.equal(motionState({rest: true}).mode, 'rest');
  assert.equal(motionState({rest: true, animations: false}).mode, 'static', 'Animation off still wins');
  assert.equal(motionState({rest: true, reduced: true}).mode, 'off', 'so does reduced motion');
  assert.equal(motionState({rest: true, effects: false}).mode, 'static');
});

test('232: resting pauses the themes’ layers where they are (no jump on waking); Low power and Animation off still stop them', () => {
  const pause = STYLES.split('\n').find(l => l.includes('animation-play-state:paused!important') && l.includes('th-fx'));
  assert.match(pause, /\.pg:not\(\[data-motion=on\]\)/, 'anything but on pauses, rest included');
  const none = STYLES.split('\n').find(l => l.includes('animation:none!important') && l.includes('data-motion=off'));
  assert.doesNotMatch(none, /data-motion=rest/, 'rest pauses rather than resets');
});

test('232: This Device → Performance: Performance mode, and Rest when idle for Full effects (with Never) and Balanced (without)', () => {
  const full = card(prof());
  assert.match(full, /<b>Performance mode<\/b>[\s\S]*?data-set="perf"[\s\S]*?<option value="full" selected>Full effects<\/option><option value="balanced" >Balanced<\/option><option value="low" >Low power<\/option>/);
  assert.match(full, /<b>Rest when idle<\/b>[\s\S]*?data-set="rest"[\s\S]*?<option value="0" selected>Never<\/option><option value="5" >After 5 minutes<\/option><option value="10" >After 10 minutes<\/option><option value="30" >After 30 minutes<\/option>/);
  const bal = card(prof(perfPatch(prof(), 'balanced')));
  assert.match(bal, /<option value="balanced" selected>Balanced/);
  assert.doesNotMatch(bal, />Never</, 'Balanced always rests');
  assert.match(bal, /<option value="10" selected>After 10 minutes/);
  const low = card(prof({effects: false}));
  assert.match(low, /<option value="low" selected>Low power/);
  assert.doesNotMatch(low, /Rest when idle/, 'nothing moves, so nothing to rest');
  assert.ok(full.includes(PERF_NOTE) && full.includes(REST_NOTE));
  assert.doesNotMatch(full, /set-switch/, 'one control, not the old switch beside it');
});

test('232: found in Settings search by its name, by Rest when idle, and by 4.x’s Enhanced display effects', () => {
  const c = ctx(prof()), idx = settingsIndex(c);
  assert.equal(searchSettings(idx, 'performance mode', c.p)[0].label, 'Performance mode');
  assert.ok(searchSettings(idx, 'rest when idle', c.p).some(x => x.label === 'Rest when idle'));
  assert.equal(searchSettings(idx, 'enhanced display effects', c.p)[0].sec, 'device');
});

test('232: each synced device keeps its own mode and rest; an export carries them as device settings, used only when asked', () => {
  assert.ok(['effects', 'perf', 'rest'].every(f => OWN_FIELDS.includes(f)));
  const stored = {...prof({skin: 'synthwave'}), devices: {tab1: {at: 1, name: 'Hall'}, tab2: {at: 1, name: 'Kitchen'}}};
  const saved = syncSplit(stored, {...syncView(stored, 'tab1'), ...perfPatch(stored, 'balanced')}, 'tab1', 2);
  assert.deepEqual([perfOf(syncView(saved, 'tab1')), restOf(syncView(saved, 'tab1'))], ['balanced', 10]);
  assert.deepEqual([perfOf(syncView(saved, 'tab2')), restOf(syncView(saved, 'tab2'))], ['full', 0], 'the other device is untouched');
  assert.equal(perfOf(saved), 'full', 'and so is the display’s first device');
  const file = readSettings(exportSettings(prof(perfPatch(prof(), 'balanced')), {version: 't'})).file;
  assert.deepEqual([file.device.perf, file.device.rest], ['balanced', 10]);
  assert.ok(FIT_SETTINGS.includes('perf') && FIT_SETTINGS.includes('rest'));
  const has = {area: () => true, entity: () => true}, pick = (o, k) => o.profile?.[k] ?? o.settings?.[k];
  assert.equal(pick(planImport(file, prof(), has, {fit: true}), 'perf'), 'balanced');
  assert.notEqual(pick(planImport(file, prof(), has, {fit: false}), 'perf'), 'balanced', 'without it, this display keeps its own');
});

test('232: resting never touches information: the rest check only changes motion, and the first touch wakes it', () => {
  const src = fs.readFileSync('src/index.js', 'utf8'), body = src.split('  _restCheck() {')[1].split('\n  }\n')[0];
  assert.doesNotMatch(body, /_render\(|_refresh\(|_save\(/, 'no redraw, rebuild or storage write');
  assert.match(src, /this\._onTouch = \(\) => \{[^\n]*if \(this\._rest\) this\._restCheck\(\)/, 'a touch wakes it at once');
  assert.match(src, /this\._idleCheck\(\); this\._popupCheck\(\); this\._restCheck\(\);/, 'checked in the existing 5 s idle check: no new timer');
  assert.match(src, /rest: !!this\._rest && !this\._clock\}/, 'Clock Mode and the screen saver keep their own motion (the second hand, the saver’s layers)');
});
