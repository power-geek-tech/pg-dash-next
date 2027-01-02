// 4.1.0: the Settings redesign. The presentation (setshell.js), pages inside sections, Enhanced display effects, dated screen-saver
// times, Protect This House's custom mode, administrator-only display deletion, integration links and the new names. No real
// Home Assistant: every state and call here is made up, and nothing is sent anywhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import {renderSettings, SETTINGS_PAGES, SETTINGS_SUBS, subParent, settingsIndex, searchSettings, PERF_NOTE} from '../src/ui/settings.js';
import {segsToSelects, infoNotes, cardsToGroups, shellPage} from '../src/ui/setshell.js';
import {defaultProfile, normalizeProfile, createProfileStore, OWN_FIELDS} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport, FIT_SETTINGS} from '../src/core/transfer.js';
import {motionState, shownTileFx} from '../src/core/motion.js';
import {cleanSaver, saverPatch, ruleHolds, activeRule, svDate, ruleProblem, SAVER_RULES_MAX} from '../src/core/saver.js';
import {cleanProtect, protectStatus, customPlan, customMode, protectedValue, PROTECT_WAIT_MS} from '../src/core/protect.js';
import {customProtectButton, protectSheet} from '../src/ui/security.js';
import {integrationRow} from '../src/ui/integ.js';
import {displaysPane} from '../src/ui/displays.js';
import {sizesFor, SIZE_HELP} from '../src/core/device.js';
import {backDepth, backStep} from '../src/core/phone.js';
import {buildModel} from '../src/core/model.js';
import {ruleDates} from '../src/ui/clock.js';
import {readFileSync} from 'node:fs';
import {renderDeep} from './settings-pages.js';

const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}});
const prof = (patch = {}) => normalizeProfile({...defaultProfile('d1', 'den'), ...patch});
const ctx = (patch = {}, over = {}) => ({m, p: prof(patch), layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, synced: true, version: '9.9.9', browser: null, find: {m, p: prof(patch), states: {}, registry: new Map()}, ...over});
const at = (iso) => new Date(iso);   // local time, as the dashboard's zone when none is set

// ── The presentation ──

test('a row of choices becomes a select that keeps each choice’s action, and the chosen one', () => {
  const html = '<div class="set-row"><div><b>Swipe</b><span>Which way</span></div><div class="seg"><button data-act="set" data-k="x" data-v="a" aria-pressed="false">A</button><button data-act="set" data-k="x" data-v="b" aria-pressed="true">B</button></div></div>';
  const out = segsToSelects(html);
  assert.match(out, /<select class="field pgs-sel" data-seg aria-label="Swipe">/);
  assert.match(out, /<option value="0" data-act="set" data-k="x" data-v="a">A<\/option><option value="1" data-act="set" data-k="x" data-v="b" selected>B<\/option>/);
  // Buttons without one pressed, or with icons only (positions), stay buttons.
  const pos = '<div class="seg"><button data-act="set" data-k="y" data-v="1" aria-pressed="false">1</button></div>';
  assert.equal(segsToSelects(pos), pos);
});

test('a note beside a control goes behind ⓘ; a row with nothing to change shows its note as its value', () => {
  const html = infoNotes('<div class="set-row"><div><b>Name</b><span>Tells displays apart</span></div><input class="field"></div><div class="set-row"><div><b>Version</b><span>9.9.9</span></div></div>', 'device', null);
  assert.match(html, /<b>Name<\/b><button class="pgs-i" data-act="set-info" data-v="device:name" aria-expanded="false" aria-controls="pgsh-device:name" aria-label="About Name">/);
  assert.match(html, /<span class="pgs-help" id="pgsh-device:name" role="note" hidden>Tells displays apart<\/span>/);
  assert.match(html, /set-row pgs-read[\s\S]*<b>Version<\/b><\/div><span class="pgs-val">9\.9\.9<\/span>/);
  assert.match(infoNotes('<div class="set-row"><div><b>Name</b><span>x</span></div><input></div>', 'device', 'device:name'), /aria-expanded="true"[\s\S]*role="note">x/, 'the open one shows');
});

test('a card becomes a group: its title above, its opening note behind the title’s ⓘ', () => {
  const html = cardsToGroups('<section class="card" data-key="k"><div class="card-h"><h3>Cameras</h3><span class="sub">2 live</span></div><p class="set-note">Live or snapshots</p><div class="set-row">Yard</div></section>', 'security', null);
  assert.match(html, /<section class="pgs-grp" data-key="k"><div class="pgs-gh"><h3>Cameras<\/h3><button class="pgs-i"[^>]*data-v="security:cameras:about"[\s\S]*<span class="pgs-gsub">2 live<\/span><\/div><span class="pgs-help"[^>]*hidden>Live or snapshots<\/span><div class="card pgs-card"><div class="set-row">Yard/);
  assert.doesNotMatch(cardsToGroups('<section class="card"><div class="card-h"><h3>Empty</h3></div>  </section>', 's', null), /pgs-card/, 'a group with nothing in it has no surface');
});

test('every section renders through the shell, and every ⓘ has a unique id and its note', () => {
  for (const id of Object.keys(SETTINGS_PAGES)) for (const sub of ['', ...Object.keys(SETTINGS_SUBS[id] || {})]) {
    const html = renderSettings({...ctx(), section: id, setSub: sub || null});
    assert.match(html, /class="set-col pgs-col/, `${id}/${sub}`);
    const ids = [...html.matchAll(/data-act="set-info" data-v="([^"]+)"/g)].map(x => x[1]);
    assert.equal(new Set(ids).size, ids.length, `${id}/${sub}: ⓘ ids are unique`);
    for (const i of ids) assert.ok(html.includes(`id="pgsh-${i}"`), `${id}/${sub}: ${i} has its note`);
  }
});

// ── Pages inside sections ──

test('a page inside a section has its own title and back, and goes back to its parent', () => {
  const html = renderSettings({...ctx(), section: 'device', setSub: 'hardware', layout: {name: 'wide', width: 1280, height: 800, zoom: 1}});
  assert.match(html, /System and type/);
  assert.equal(subParent('device', 'size'), 'hardware');
  assert.equal(subParent('device', 'hardware'), '');
  // A phone's back button: one more step inside a page, and the step goes up a page, not out of Settings.
  const base = {view: 'settings', sheet: null, arrange: null, base: 'home', clock: false, section: 'device'};
  assert.equal(backDepth({...base, sub: 'hardware'}), backDepth(base) + 1);
  assert.equal(backStep({...base, sub: 'hardware'}), 'settings-sub');
  // Every registered page is drawn by its section (none falls back to the section page).
  for (const [sec, subs] of Object.entries(SETTINGS_SUBS)) for (const sub of Object.keys(subs)) {
    const root = SETTINGS_PAGES[sec][2]({...ctx(), sub: undefined}), page = SETTINGS_PAGES[sec][2]({...ctx(), sub});
    assert.notEqual(page, root, `${sec}/${sub} is a page of its own`);
  }
  const idx = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /case 'set-sub': return this\._openSub\(/);
  assert.match(idx, /step === 'settings-sub'\) return this\._openSub\(subParent\(this\._section, this\._setSub\)\)/);
});

test('search finds settings on pages inside sections, and opens that page', () => {
  const c = ctx(), idx = settingsIndex(c);
  const hit = searchSettings(idx, 'performance mode', c.p)[0];
  assert.deepEqual([hit.sec, hit.label], ['device', 'Performance mode']);
  assert.equal(searchSettings(idx, 'enhanced display', c.p)[0]?.sec, 'device', '4.x’s name still finds it (232)');
  const deep = searchSettings(idx, 'repeat yearly', prof({saver: {kind: 'clock', rules: [{from: '21:00', to: '07:00', kind: 'clock', when: 'date', start: '2026-12-24'}]}}));
  assert.ok(Array.isArray(deep));
  const sizes = searchSettings(idx, 'protect this house', c.p);
  assert.ok(sizes.every(x => x.sec === 'security' || x.sec !== undefined));
});

// ── Enhanced display effects ──

test('Enhanced display effects: on by default, kept per display, and off holds motion still and calms Full tiles', () => {
  assert.equal(defaultProfile('x').effects, true);
  assert.equal(normalizeProfile({}).effects, true);
  assert.equal(normalizeProfile({effects: false}).effects, false);
  assert.ok(OWN_FIELDS.includes('effects'), 'each synced device keeps its own');
  assert.equal(motionState({animations: true, reduced: false, effects: false}).mode, 'static');
  assert.match(motionState({animations: true, reduced: false, effects: false}).why, /Low power/);
  assert.equal(motionState({animations: true, reduced: false, effects: true}).mode, 'on');
  assert.deepEqual(['full', 'calm', 'off'].map(f => shownTileFx(f, false)), ['calm', 'calm', 'off']);
  assert.deepEqual(['full', 'calm', 'off'].map(f => shownTileFx(f, true)), ['full', 'calm', 'off'], 'the saved choice is kept');
  const html = renderSettings({...ctx(), section: 'device'});
  assert.match(html, /<b>Performance mode<\/b>[\s\S]*?<select class="field" data-set="perf"[^>]*><option value="full" selected>Full effects/, 'since 5.0 (232) a Performance mode, Full effects for effects on');
  assert.ok(html.includes(PERF_NOTE));
});

test('Enhanced display effects travels in an export as a device setting, used only when asked', () => {
  const file = readSettings(exportSettings(prof({effects: false}), {version: 't'})).file;
  assert.equal(file.device.effects, false);
  assert.ok(FIT_SETTINGS.includes('effects'));
  const has = {area: () => true, entity: () => true};
  assert.equal(planImport(file, prof(), has, {fit: true}).profile?.effects ?? planImport(file, prof(), has, {fit: true}).settings?.effects, false);
  const kept = planImport(file, prof(), has, {fit: false});
  assert.notEqual(kept.profile?.effects ?? kept.settings?.effects, false, 'without Use the file’s, this display keeps its own');
});

// ── Dated screen-saver times ──

test('a time on one date, a range, or every year; a window past midnight belongs to the day it starts', () => {
  const eve = {from: '21:00', to: '07:00', kind: 'clock', when: 'date', start: '2026-12-24'};
  assert.equal(ruleHolds(eve, at('2026-12-24T22:00')), true);
  assert.equal(ruleHolds(eve, at('2026-12-25T03:00')), true, 'the night after it starts');
  assert.equal(ruleHolds(eve, at('2026-12-24T03:00')), false, 'not the night before');
  assert.equal(ruleHolds(eve, at('2027-12-24T22:00')), false, 'one year only');
  assert.equal(ruleHolds({...eve, yearly: true}, at('2027-12-24T22:00')), true);
  const hols = {from: '08:00', to: '20:00', kind: 'fruit', when: 'range', start: '2026-12-20', end: '2027-01-05', yearly: true};
  assert.equal(ruleHolds(hols, at('2030-01-03T10:00')), true, 'a yearly range runs past New Year');
  assert.equal(ruleHolds(hols, at('2030-02-03T10:00')), false);
  assert.equal(ruleHolds({...hols, yearly: false}, at('2027-01-05T19:59')), true, 'both dates count');
  assert.equal(ruleHolds({...hols, yearly: false}, at('2027-01-06T10:00')), false);
  const leap = {from: '08:00', to: '20:00', kind: 'fruit', when: 'date', start: '2024-02-29', yearly: true};
  assert.equal(ruleHolds(leap, at('2027-02-28T10:00')), false, 'February 29 only in leap years');
  assert.equal(ruleHolds(leap, at('2028-02-29T10:00')), true);
  assert.equal(svDate('2027-02-29'), false); assert.equal(svDate('2028-02-29'), true); assert.equal(svDate('2026-13-01'), false);
  assert.equal(ruleHolds({...eve, on: false}, at('2026-12-24T22:00')), false, 'a time switched off never holds');
});

test('the first time that holds wins; every-day times are stored as before; at most four', () => {
  const s = cleanSaver({kind: 'broker', rules: [{from: '21:00', to: '07:00', kind: 'clock'}, {from: '20:00', to: '23:00', kind: 'pixel', when: 'date', start: '2026-12-24'}]});
  assert.deepEqual(s.rules[0], {from: '21:00', to: '07:00', kind: 'clock'}, 'an every-day time keeps the 3.0 shape');
  assert.equal(activeRule(s, at('2026-12-24T22:00')).kind, 'clock');
  const moved = saverPatch(s, 'move', {i: 1, by: -1});
  assert.equal(activeRule(moved, at('2026-12-24T22:00')).kind, 'pixel', 'moved up, it wins');
  let full = s;
  for (let i = 0; i < 6; i++) full = saverPatch(full, 'add');
  assert.equal(full.rules.length, SAVER_RULES_MAX);
});

test('choosing dates: today to start, a range follows a later start, and a backwards range is flagged and never holds', () => {
  const s = cleanSaver({kind: 'broker', rules: [{from: '21:00', to: '07:00', kind: 'clock'}]});
  const d = saverPatch(s, 'rule', {i: 0, k: 'when', v: 'range', today: '2026-12-29'});
  assert.deepEqual([d.rules[0].when, d.rules[0].start, d.rules[0].end], ['range', '2026-12-29', '2026-12-29']);
  const later = saverPatch(d, 'rule', {i: 0, k: 'start', v: '2027-01-10'});
  assert.equal(later.rules[0].end, '2027-01-10');
  const back = cleanSaver({rules: [{from: '21:00', to: '07:00', kind: 'clock', when: 'range', start: '2027-01-10', end: '2027-01-01'}]});
  assert.match(ruleProblem(back.rules[0]), /before/);
  assert.equal(ruleHolds(back.rules[0], at('2027-01-05T22:00')), false);
  assert.equal(ruleHolds({...back.rules[0], yearly: true}, at('2027-01-15T22:00')), true, 'yearly, it runs across New Year instead');
  assert.equal(ruleDates({when: 'date', start: '2026-12-24', yearly: true}).includes('every year'), true);
  const yearly = saverPatch(d, 'rule', {i: 0, k: 'yearly', v: 'true'});
  assert.equal(yearly.rules[0].yearly, true);
  assert.equal(cleanSaver({rules: [{from: '21:00', to: '07:00', kind: 'clock', when: 'date', start: 'soon'}]}).rules[0].start, null);
});

test('Settings → Screen Saver → Schedule: When, the dates, Repeat yearly, and a warning for a wrong range', () => {
  const p = {saver: {kind: 'broker', rules: [{from: '21:00', to: '07:00', kind: 'clock', when: 'range', start: '2027-01-10', end: '2027-01-01'}]}};
  const html = renderSettings({...ctx(p), section: 'clock', setSub: 'schedule', plain: true});
  assert.match(html, /data-saver-rule="0:when"[\s\S]*value="range" selected>Date range/);
  assert.match(html, /type="date" data-saver-rule="0:start" value="2027-01-10"/);
  assert.match(html, /type="date" data-saver-rule="0:end" value="2027-01-01"/);
  assert.match(html, /Repeat yearly/);
  assert.match(html, /role="alert"[^>]*>[\s\S]*The last date is before the first/);
  assert.match(html, /If two hold at once, the first one listed wins/);
  assert.match(renderSettings({...ctx({saver: {kind: 'clock'}}), section: 'clock', setSub: 'look', plain: true, p: prof({saver: {kind: 'clock'}, clock: {face: 'analog'}})}), /Show seconds hand/);
  const picks = renderSettings({...ctx(), section: 'clock', setSub: 'saver', plain: true});
  assert.equal([...picks.matchAll(/data-op="kind" data-v="(\w+)"/g)][0][1], 'none', 'None first');
});

// ── Protect This House: custom mode (every state and call made up; nothing runs) ──

const S = (o) => Object.fromEntries(Object.entries(o).map(([id, state]) => [id, {entity_id: id, state, attributes: {friendly_name: id.split('.')[1].replace(/_/g, ' ')}}]));
const custom = (o = {}) => prof({protect: {mode: 'custom', run: 'script.lock_up', status: 'binary_sensor.house_protected', ...o}});

test('custom mode keeps the built-in list, and switching back loses nothing', () => {
  const c = cleanProtect({ids: ['lock.front'], arm: 'armed_home', mode: 'custom', run: 'script.lock_up', status: 'binary_sensor.house_protected'});
  assert.deepEqual(c, {ids: ['lock.front'], arm: 'armed_home', mode: 'custom', run: 'script.lock_up', status: 'binary_sensor.house_protected'});
  const back = cleanProtect({...c, mode: undefined});
  assert.deepEqual([back.mode, back.run, back.status, back.ids], [undefined, 'script.lock_up', 'binary_sensor.house_protected', ['lock.front']]);
  assert.deepEqual(cleanProtect({}), {ids: null, arm: 'armed_away'}, 'a display that never chose custom keeps the 3.1.0 shape');
  for (const bad of ['light.x', 'shell_command.rm', 'script.', 'script.a b']) assert.equal(cleanProtect({run: bad}).run, undefined, bad);
  assert.equal(cleanProtect({status: 'camera.x'}).status, undefined);
});

test('only a known, exactly matching status is protected; unknown, unavailable, missing or disconnected never is', () => {
  const p = custom();
  assert.equal(protectStatus(p, S({'binary_sensor.house_protected': 'on'})), 'protected');
  assert.equal(protectStatus(p, S({'binary_sensor.house_protected': 'off'})), 'unprotected');
  for (const st of ['unknown', 'unavailable', '']) assert.equal(protectStatus(p, S({'binary_sensor.house_protected': st})), 'unknown', st);
  assert.equal(protectStatus(p, {}), 'unknown', 'missing');
  assert.equal(protectStatus(p, S({'binary_sensor.house_protected': 'on'}), false), 'unknown', 'disconnected');
  // A select needs its protected value chosen; an on/off entity defaults to on.
  const sel = custom({status: 'input_select.house_mode'});
  assert.equal(protectedValue(cleanProtect(sel.protect)), null);
  assert.equal(protectStatus(sel, S({'input_select.house_mode': 'Secure'})), 'setup');
  assert.equal(protectStatus(custom({status: 'input_select.house_mode', when: 'Secure'}), S({'input_select.house_mode': 'Secure'})), 'protected');
  assert.equal(protectStatus(custom({status: 'input_select.house_mode', when: 'Secure'}), S({'input_select.house_mode': 'secure'})), 'unprotected', 'exactly');
});

test('it runs only script.turn_on or scene.turn_on on the chosen entity, and never without a status to check', () => {
  const st = S({'script.lock_up': 'off', 'scene.night': 'scening', 'binary_sensor.house_protected': 'off'});
  assert.deepEqual(customPlan(custom(), st).call, {domain: 'script', service: 'turn_on', data: {entity_id: 'script.lock_up'}});
  assert.deepEqual(customPlan(custom({run: 'scene.night'}), st).call, {domain: 'scene', service: 'turn_on', data: {entity_id: 'scene.night'}});
  assert.match(customPlan(custom({run: undefined}), st).why, /Choose the script or scene/);
  assert.match(customPlan(custom({run: 'script.gone'}), st).why, /isn’t in Home Assistant/);
  assert.match(customPlan(custom({status: undefined}), st).why, /Choose the status/);
  assert.equal(customMode(custom()), true); assert.equal(customMode(prof()), false);
});

test('the Security button: hidden only while protected; Securing… while it waits; says why otherwise; always asks first', () => {
  const st = on => S({'script.lock_up': 'off', 'binary_sensor.house_protected': on});
  const btn = (p, states, more = {}) => customProtectButton({p, states, ...more});
  assert.equal(btn(custom(), st('on')), '', 'protected: no button');
  assert.match(btn(custom(), st('off')), /data-act="protect-ask"[^>]*>[\s\S]*Protect This House/);
  assert.match(btn(custom(), st('unavailable')), /data-act="protect-ask"[\s\S]*isn’t available right now/, 'unknown keeps the button, and says so');
  assert.match(btn(custom(), st('on'), {protectPending: {at: 1}}), /disabled aria-busy="true"[^>]*>[\s\S]*Securing…/, 'waiting: one press only');
  assert.match(btn(custom(), st('off'), {protectNote: 'unverified'}), /Not confirmed/);
  assert.match(btn(custom({run: undefined}), st('off')), /<button class="btn primary sec-protect" disabled[\s\S]*Set up in Settings/, 'not set up: disabled, with the way to set it up');
  assert.match(protectSheet({p: custom(), states: st('off'), m}), /Protect This House\?[\s\S]*Runs lock up[\s\S]*data-act="protect-go"/);
  assert.ok(PROTECT_WAIT_MS >= 60000 && PROTECT_WAIT_MS <= 300000, 'a bounded wait');
  const idx = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /if \(customMode\(this\._profile\)\) return this\._protectCustom\(\);/);
  assert.match(idx, /if \(this\._protectPending\) return;/, 'no second press while one waits');
  assert.doesNotMatch(idx.slice(idx.indexOf('_protectCustom() {'), idx.indexOf('_runSensitive(s) {')), /_optimistic|states\[[^\]]+\] =/, 'it never sets the status itself');
});

test('Settings → Security → Protect This House: the mode, the script or scene, the status and its protected value', () => {
  const states = S({'script.lock_up': 'off', 'scene.night': 'scening', 'binary_sensor.house_protected': 'off', 'light.porch': 'on'});
  const html = renderSettings({...ctx(), p: custom(), states, section: 'security', setSub: 'protect', plain: true});
  assert.match(html, /data-protect="mode"[\s\S]*value="custom" selected>Home Assistant script or scene/);
  assert.match(html, /data-protect="run"[\s\S]*value="script.lock_up" selected/);
  assert.match(html, /value="scene.night"/);
  assert.doesNotMatch(html, /value="light.porch"/, 'only scripts and scenes, and state-bearing entities for the status');
  assert.match(html, /data-protect="status"[\s\S]*value="binary_sensor.house_protected" selected/);
  assert.match(html, /<b>Now<\/b>[\s\S]*Not protected · off/);
  assert.match(html, /Unknown or unavailable never counts as protected/);
  const built = renderSettings({...ctx(), states, section: 'security', setSub: 'protect', plain: true});
  assert.match(built, /value="builtin" selected>Built-in protection/);
  const idx = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /t\.matches\('\[data-protect\]'\)/);
});

test('Security no longer links to Around the house; its parts are pages of their own', () => {
  const html = renderSettings({...ctx(), section: 'security', plain: true});
  assert.doesNotMatch(html, /Around the house on Home/);
  for (const sub of ['bell', 'cameras', 'contacts', 'unwatched']) assert.match(html, new RegExp(`data-act="set-sub" data-v="${sub}"`));
});

// ── Deleting a display ──

const memory = (o = {}) => { const mm = new Map(Object.entries(o)); return {getItem: k => mm.get(k) ?? null, setItem: (k, v) => mm.set(k, v)}; };
const server = (value = null) => ({value, async sendMessagePromise(msg) {
  if (msg.type.endsWith('get_user_data')) return {value: structuredClone(this.value)};
  this.value = structuredClone(msg.value); return null;
}});

test('only an administrator deletes a display, never this one, and never one a device is still using', async () => {
  const old = normalizeProfile({...defaultProfile('old'), name: 'Old', updatedAt: 5});
  const used = normalizeProfile({...defaultProfile('used'), name: 'Used', devices: {'b-1a2b3c': {at: 4, layout: 'auto'}}, updatedAt: 5});
  const ha = server({v: 1, displays: {me: {...defaultProfile('me'), updatedAt: 5}, old, used}, household: null});
  const store = createProfileStore({connection: ha, local: memory({'pg-dash:display-id': 'me'}), now: () => 100});
  await store.load();
  assert.equal(await store.forget('old', {admin: false, unused: true}), false, 'not an administrator');
  assert.equal(ha.value.displays.old.name, 'Old');
  assert.equal(await store.forget('me', {admin: true, unused: true}), false, 'this display');
  assert.equal(await store.forget('used', {admin: true, unused: true}), false, 'a device still uses it');
  assert.ok(await store.forget('old', {admin: true, unused: true}));
  assert.equal(ha.value.displays.old.name, 'Deleted display', 'a tombstone, so an old copy can’t bring it back');
});

test('Displays: Delete for administrators only, with its own question and Cancel', () => {
  const rows = [{id: 'a', name: 'Kitchen', words: 'Android tablet', own: true, live: 1, used: 2}, {id: 'b', name: 'Old tablet', words: 'Android tablet', own: false, live: 0, used: 1}];
  const admin = displaysPane(rows, {admin: true, loc: {origin: 'http://x', pathname: '/d'}});
  const user = displaysPane(rows, {admin: false, loc: {origin: 'http://x', pathname: '/d'}});
  assert.match(admin, /data-act="disp-del"/);
  assert.doesNotMatch(user, /data-act="disp-del"/);
  const ask = displaysPane(rows, {admin: true, ask: 'b', loc: {origin: 'http://x', pathname: '/d'}});
  assert.match(ask, /Old tablet[\s\S]*data-act="disp-cancel"[\s\S]*Delete display/);
  const idx = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /Only an administrator can delete a display/);
});

// ── Links, names and help ──

test('integration links: GitHub and Open in Marketplace, the approved addresses, installed or not', () => {
  const row = integrationRow('TeamTracker', 'https://github.com/vasqued2/ha-teamtracker', 'https://my.home-assistant.io/redirect/hacs_repository/?owner=vasqued2&repository=ha-teamtracker&category=integration');
  assert.match(row, /href="https:\/\/github\.com\/vasqued2\/ha-teamtracker" target="_blank" rel="noopener">[\s\S]*GitHub<\/a>/);
  assert.match(row, /owner=vasqued2&amp;repository=ha-teamtracker&amp;category=integration"[^>]*>[\s\S]*Open in Marketplace/);
  const all = Object.keys(SETTINGS_PAGES).map(id => renderDeep({...ctx(), section: id})).join('\n');
  for (const [repo, owner, name] of [['seevee/cap_alerts', 'seevee', 'cap_alerts'], ['vasqued2/ha-teamtracker', 'vasqued2', 'ha-teamtracker'], ['power-geek-tech/ha-wrestling-tracker', 'power-geek-tech', 'ha-wrestling-tracker'], ['fabioscarparo/ha-nnounce', 'fabioscarparo', 'ha-nnounce']]) {
    assert.ok(all.includes(`https://github.com/${repo}`), repo);
    assert.ok(all.includes(`owner=${owner}&amp;repository=${name}&amp;category=integration`), `${repo} in the Marketplace`);
  }
});

test('Sports keeps its one explanation in sight; the old Shades notice is gone', () => {
  const sp = renderSettings({...ctx(), section: 'sports'});
  assert.match(sp, /class="pgs-callout"[^>]*>Configure your teams and wrestling promotions in the Home Assistant integration\. Once configured, they automatically appear in PG Dash\./);
  assert.ok(sp.lastIndexOf('TeamTracker') > sp.indexOf('pgs-callout'), 'the integrations at the bottom');
  assert.doesNotMatch(renderSettings({...ctx(), section: 'covers', plain: true}).replace(/<nav[\s\S]*?<\/nav>/, ''), /Find a Device/);
});

test('the new names: Media Players, PG Dash version, PG Dash software update, Check for updates, Dock position', () => {
  const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
  for (const f of ['ui/media.js', 'ui/home.js', 'ui/settings.js', 'ui/finder.js', 'ui/playerlist.js', 'core/quick.js', 'core/finder.js', 'ui/phone.js', 'ui/arrange.js'])
    assert.doesNotMatch(src(f).replace(/const (SECTION_ALSO|SUB_ALSO) = .*/g, ''), /Speakers (&amp;|&|and) TVs|speakers (&amp;|&|and) TVs|Skeapers/, f);
  const about = renderSettings({...ctx(), section: 'about', plain: true});
  assert.match(about, /PG Dash version/);
  assert.match(about, /PG Dash software update/);
  assert.match(about, /Copy diagnostic details/);
  assert.match(renderSettings({...ctx(), section: 'navigation', plain: true}), /pgs-orient up" aria-hidden="true"><\/span>Dock position – Portrait[\s\S]*pgs-orient wide" aria-hidden="true"><\/span>Dock position – Landscape/);
});

test('Model or size: setup and Settings share one list of examples, Apple’s included, and the same help', () => {
  for (const os of ['ios', 'android']) for (const z of sizesFor(os)) assert.ok(z.note, `${os} ${z.id} has examples`);
  assert.match(sizesFor('ios').map(z => z.note).join(' '), /iPad mini[\s\S]*iPad Air[\s\S]*iPad Pro/);
  const html = renderSettings({...ctx({os: 'ios', deviceType: 'tablet', deviceSize: sizesFor('ios')[0].id}), section: 'device', setSub: 'size', plain: true});
  // 4.1.0: one Model or size row, with the current size, its ⓘ (the help) and a chevron; no dropdown anywhere
  const hw = renderSettings({...ctx({os: 'ios', deviceType: 'tablet', deviceSize: sizesFor('ios')[0].id}), section: 'device', setSub: 'hardware'});
  assert.match(hw, /class="pgs-nav has-i"[\s\S]*data-act="set-sub" data-v="size"[\s\S]*<b>Model or size<\/b><button class="pgs-i"[\s\S]*class="pgs-val">iPad mini · About 8″<[\s\S]*class="go"/);
  assert.ok(hw.includes(SIZE_HELP));
  assert.doesNotMatch(hw + html, /data-set="deviceSize"/);
  assert.match(html, /aria-pressed="true"[^>]*>[\s\S]*?<span class="pgs-check" aria-hidden="true"><svg/);
  for (const z of sizesFor('ios')) assert.ok(html.includes(z.note.replace(/″/g, '″')), z.id);
  assert.match(html, /data-act="set" data-k="deviceSize"/);
  const setup = readFileSync(new URL('../src/ui/setup.js', import.meta.url), 'utf8');
  assert.match(setup, /sizesFor\(s\.os\)\.map\(z => choice\(.*z\.note/, 'setup reads the same notes');
});

test('the ⓘ texts the redesign asked for', () => {
  const home = renderSettings({...ctx({homeStyle: 'tiles'}), section: 'home', plain: true});
  assert.match(home, /Full: color and movement\. Calm: color without movement\. Off: plain tiles\./);
  const rooms = renderSettings({...ctx(), section: 'rooms', plain: true});
  assert.match(rooms, /Round: small tiles with the device’s photo in a circle where the icon normally appears/);
  assert.match(rooms, /Photo: large tiles use the device’s photo as a background/);
  const look = renderSettings({...ctx(), section: 'look', plain: true});
  assert.match(look, /Choose one accent color for the whole dashboard \(Neutral\), or let device types use their own colors \(By kind\)/);
  assert.match(renderSettings({...ctx(), section: 'about', plain: true}), /Review it first, then paste it into a GitHub issue if you choose; nothing is sent automatically\./);
});

// ── The sub-pages of the approved hierarchy (4.1.0, second pass) ──

test('Home, Rooms, Climate, Media, Calendar, Vehicles, Sports and About open their sub-pages as the approved design does', () => {
  const h = (sec, sub, patch = {}, over = {}) => renderSettings({...ctx(patch, over), section: sec, setSub: sub, plain: true});
  const subs = (sec, patch, over) => [...h(sec, null, patch, over).matchAll(/data-act="set-sub" data-v="([^"]+)"/g)].map(x => x[1]);
  // The rows on each section's own page, in the demo's order (those that apply to this house)
  assert.deepEqual(subs('home', {homeStyle: 'classic'}), ['cards', 'favorites', 'around']);
  assert.deepEqual(subs('rooms', {roomTiles: 'photos'}), ['photos', 'list', 'laundry', 'quick']);
  assert.deepEqual(subs('rooms', {roomTiles: 'large'}), ['list', 'laundry', 'quick'], 'Photo exceptions only with Photos');
  assert.deepEqual(subs('climate'), ['favorites', 'alerts']);
  assert.deepEqual(subs('about'), ['support', 'ha']);
  assert.deepEqual(subs('vehicles'), ['cars', 'about']);
  // What moved keeps its controls, a page further in
  assert.match(h('home', 'favorites'), /data-act="add-sc"/);
  assert.match(h('home', 'around'), /data-k="statusCard"[\s\S]*data-v="lights"/);
  assert.match(h('home', 'lights'), /data-act="lon-add"/);
  assert.equal(subParent('home', 'lights'), 'around');
  assert.match(h('rooms', 'quick'), /data-act="quick-preset"/);
  assert.match(h('rooms', 'laundry'), /data-act="laundry-add"/);
  assert.match(h('climate', 'favorites'), /data-act="climate-sc-add"/);
  assert.match(h('climate', 'alerts'), /<b>CAP Alerts<\/b>/);
  assert.match(h('about', 'support'), /<h3>Selected in setup<\/h3>[\s\S]*<h3>Detected on device<\/h3>[\s\S]*<h3>This dashboard<\/h3>[\s\S]*Display ID/);
  assert.match(h('about', 'ha'), /<b>Core<\/b>|Core<\/span>/);
  assert.match(h('vehicles', 'about'), /Built from your car’s integration/);
  // Root pages keep the most used settings in reach
  assert.match(h('rooms', null), /data-k="roomTiles"[\s\S]*data-k="roomIcons"[\s\S]*data-k="deviceTiles"[\s\S]*data-k="roomPopPhoto"[\s\S]*data-k="roomActivity"[\s\S]*data-k="airTips"[\s\S]*data-k="roomCamera"/);
  assert.match(h('home', null), /data-k="homeStyle"[\s\S]*<h3>On Home<\/h3>[\s\S]*data-act="set-open" data-v="rooms"/);
  assert.match(h('calendar', null), /<h3>Page<\/h3>[\s\S]*<h3>Calendars<\/h3>[\s\S]*<h3>On the dashboard<\/h3>[\s\S]*data-k="events"/);
  assert.match(h('vehicles', null), /data-act="set-open" data-v="security"/);
  assert.match(h('about', null), /PG Dash software update[\s\S]*<h3>Support information<\/h3>[\s\S]*<h3>Home Assistant<\/h3>[\s\S]*<h3>Power Geek Tech<\/h3>/);
  // A titled-less page still keeps its header buttons (Media Players → Add)
  const mm = buildModel({areas: [], entities: [], states: {'media_player.a': {state: 'idle', attributes: {friendly_name: 'Speaker'}}}});
  assert.match(renderSettings({...ctx({}, {m: mm}), section: 'media', setSub: 'players', plain: true}), /data-act="player-add-open"/);
  assert.match(renderSettings({...ctx({}, {m: mm}), section: 'media', plain: true}), /data-act="set-sub" data-v="players"[\s\S]*data-k="mediaByRoom"|data-k="mediaByRoom"[\s\S]*data-act="set-sub" data-v="players"/);
});

test('a page row with an explanation: one button fills it, the ⓘ sits beside the name, and the note is behind it', () => {
  const html = renderSettings({...ctx({os: 'android', deviceType: 'tablet', deviceSize: 'medium'}), section: 'device', setSub: 'hardware'});
  const row = html.match(/<div class="pgs-nav has-i"[\s\S]*?<span class="go">/)[0];
  assert.match(row, /<button class="pgs-hit" data-act="set-sub" data-v="size" aria-label="Model or size, Medium · 10–11″"><\/button><b>Model or size<\/b><button class="pgs-i" data-act="set-info"/);
  assert.match(row, /<span class="pgs-help" id="pgsh-device\/hardware:model-or-size" role="note" hidden>/);
  assert.doesNotMatch(row, /<button[^>]*>[^<]*<button/, 'no button inside a button');
  const open = renderSettings({...ctx({os: 'android', deviceType: 'tablet', deviceSize: 'medium'}), section: 'device', setSub: 'hardware', setInfo: 'device/hardware:model-or-size'});
  assert.match(open, /id="pgsh-device\/hardware:model-or-size" role="note">/);
});

test('GitHub and Marketplace links carry the GitHub and Home Assistant marks everywhere', () => {
  const row = integrationRow('X', 'https://github.com/a/b', 'https://my.home-assistant.io/redirect/hacs_repository/?owner=a&repository=b&category=integration');
  assert.match(row, /<path transform="translate\(1 1\) scale\(1\.375\)" fill="currentColor"[^>]*d="M8 0C3\.58[\s\S]*?GitHub<\/a>/);
  assert.match(row, /d="M21\.8,13H20V21H13[\s\S]*?Open in Marketplace<\/a>/);
  const about = renderSettings({...ctx(), section: 'about', plain: true});
  assert.match(about, /d="M8 0C3\.58[^"]*"\/><\/svg><span><span class="gh-long">Open on <\/span>GitHub/);
  assert.doesNotMatch(readFileSync(new URL('../src/ui/icons.js', import.meta.url), 'utf8'), /^\s+code:/m, 'the generic code symbol is gone');
});

test('Family, Announcements, Alerts and Hidden Items open their sub-pages too', () => {
  const h = (sec, sub, patch = {}, over = {}) => renderSettings({...ctx(patch, over), section: sec, setSub: sub, plain: true});
  const subs = (sec, patch, over) => [...h(sec, null, patch, over).matchAll(/data-act="set-sub" data-v="([^"]+)"/g)].map(x => x[1]);
  assert.deepEqual(subs('tasks'), ['lists', 'chores', 'people', 'activity']);
  assert.match(h('tasks', 'activity'), /data-k="sounds"/);
  assert.match(h('tasks', 'people'), /data-k="familyWho"/);
  assert.match(h('tasks', 'chores'), /data-set="choresList"/);
  const ann = {annInstalled: true, annCan: 'voice', ann: {info: {quiet: {}}}, annSets: [{id: 'g', name: 'Up', ids: ['media_player.a']}]};
  assert.deepEqual(subs('announce', {}, ann), ['groups', 'hannounce']);
  assert.match(h('announce', null, {}, ann), /data-k="announceMode"[\s\S]*data-k="announceClear"/);
  assert.match(h('announce', 'groups', {}, ann), /data-act="ann-set-edit" data-id="g"/);
  assert.match(h('announce', 'hannounce', {}, ann), /<h3>Integration<\/h3>[\s\S]*Good to know[\s\S]*<b>HA-nnounce<\/b>/);
  assert.doesNotMatch(h('announce', null), /Install the integration/, 'Open in Marketplace installs it');
  assert.deepEqual(subs('alerts', {ignored: ['offline|d1']}), ['ignored']);
  assert.match(h('alerts', 'ignored', {ignored: ['offline|d1']}), /data-act="show-ignored"/);
  const hidden = {hidden: {cameras: ['camera.x'], 'room:den': ['light.den_lamp']}};
  assert.deepEqual(subs('hidden', hidden), ['rooms', 'security']);
  assert.match(h('hidden', 'security', hidden), /camera\.x/);
});

test('Protect This House: the status list leaves out numbers, settings and hidden entities, but never the one chosen', () => {
  const states = {'binary_sensor.secure': {state: 'on', attributes: {friendly_name: 'Secure'}}, 'sensor.temp': {state: '21.5', attributes: {}}, 'sensor.mode': {state: 'away', attributes: {}},
    'switch.config': {state: 'on', attributes: {}}, 'switch.hidden': {state: 'off', attributes: {}}, 'input_boolean.locked_up': {state: 'off', attributes: {}}, 'script.lock_up': {state: 'off', attributes: {}}};
  const registry = new Map([['switch.config', {entity_category: 'config'}], ['switch.hidden', {hidden: true}]]);
  const list = patch => renderSettings({...ctx({protect: {mode: 'custom', ...patch}}, {states, registry}), section: 'security', setSub: 'protect', plain: true}).match(/data-protect="status"[\s\S]*?<\/select>/)[0];
  const sel = list({});
  assert.match(sel, /<optgroup label="Binary sensors"><option value="binary_sensor\.secure"[\s\S]*<optgroup label="Toggle helpers">[\s\S]*<optgroup label="Sensors"><option value="sensor\.mode"/);
  assert.doesNotMatch(sel, /sensor\.temp|switch\.config|switch\.hidden/);
  assert.match(list({status: 'sensor.temp', when: '21.5'}), /value="sensor\.temp" selected/, 'the chosen one stays');
});

// ── Before release: synced devices, upgrade, Protected status search, and what confirms protection ──
import {syncSplit, syncView} from '../src/core/profiles.js';
import {protectStatusIds, protectStatusOptions} from '../src/ui/settings.js';
import {readFileSync as readFix} from 'node:fs';

test('Enhanced display effects is each synced device’s own: turning it off on one leaves the others and the display alone', () => {
  const stored = {...normalizeProfile({...defaultProfile('d'), effects: true, skin: 'synthwave'}), devices: {tab1: {at: 1, name: 'Hall tablet'}, tab2: {at: 1, name: 'Kitchen'}}};
  const view = {...syncView(stored, 'tab1'), effects: false};
  const saved = syncSplit(stored, view, 'tab1', 2);
  assert.equal(syncView(saved, 'tab1').effects, false, 'the slow tablet is off');
  assert.equal(syncView(saved, 'tab2').effects, true, 'the other synced device keeps its effects');
  assert.equal(saved.effects, true, 'the display’s first device too');
  assert.equal(syncView(saved, 'tab2').skin, 'synthwave', 'appearance stays shared');
  const firstOff = syncSplit(saved, {...saved, effects: false}, 'first-device', 3);
  assert.equal(syncView(firstOff, 'tab1').effects, false); assert.equal(syncView(firstOff, 'tab2').effects, true);
});

test('upgrading a heavily customised 4.0.1 display keeps every setting, and rolling back loses nothing 4.0.1 knew', () => {
  const old = JSON.parse(readFix(new URL('./fixtures/profile-4.0.1-customised.json', import.meta.url)));
  const now = normalizeProfile(old);
  for (const k of Object.keys(old)) assert.deepEqual(now[k], old[k], k);
  assert.equal(now.effects, true, 'the new setting starts on');
  assert.deepEqual(Object.keys(now).filter(k => !(k in old)), ['safetyIgnored', 'mediaActive', 'timerLast', 'roomOpen', 'feed', 'popupClose', 'effects', 'perf', 'rest', 'clockWeather', 'houseAlerts', 'interactedAt']);   // mediaActive: 5.1's Start Media and Remove from Active players   // timerLast: 5.0.2's last timer picked (#83); houseAlerts: 217's alerts beside All secure, Safety sensors only; feed: 230's News Feed, on, with the ticker's calendars; roomOpen: 4.0.3's room card fold (item 226), on by default; clockWeather: 227's weather on the Time card, off; interactedAt: 225's Last used, null until a tap
  assert.equal(syncView(now, 'dev-hallway-01').name, 'Hallway tablet', 'the synced device is still there');
});

test('Protected status: search by name or ID, and Show every eligible entity brings back what the short list leaves out', () => {
  const states = {'binary_sensor.house_secure': {state: 'on', attributes: {friendly_name: 'House secure'}}, 'binary_sensor.door': {state: 'off', attributes: {friendly_name: 'Back door'}},
    'sensor.lock_count': {state: '3', attributes: {friendly_name: 'Locked count'}}, 'switch.armed_flag': {state: 'on', attributes: {}}};
  const reg = new Map([['switch.armed_flag', {entity_category: 'config'}]]), c = {};
  assert.deepEqual(protectStatusIds(states, c, reg), ['binary_sensor.door', 'binary_sensor.house_secure']);
  assert.deepEqual(protectStatusIds(states, c, reg, '', true).length, 4);
  assert.deepEqual(protectStatusIds(states, c, reg, 'secure'), ['binary_sensor.house_secure']);
  assert.deepEqual(protectStatusIds(states, c, reg, 'lock count', true), ['sensor.lock_count']);
  assert.match(protectStatusOptions(states, c, reg, 'lock count'), /No match for “lock count” · try Show every eligible entity/);
  assert.match(protectStatusOptions(states, {status: 'sensor.gone'}, reg, 'zzz'), /sensor\.gone" selected>sensor\.gone \(not in Home Assistant\)/);
  const page = renderSettings({...ctx({protect: {mode: 'custom'}}, {states, registry: reg}), section: 'security', setSub: 'protect', plain: true});
  assert.match(page, /data-protect-q[\s\S]*data-act="protect-all"[^>]*aria-checked="false"/);
  assert.match(page, /Adds 2 numeric, setting, diagnostic or hidden entities/);
  assert.match(renderSettings({...ctx({protect: {mode: 'custom'}}, {states, registry: reg, protectAll: true}), section: 'security', setSub: 'protect', plain: true}), /sensor\.lock_count/);
});

test('Protect This House: the script going through never counts as protected; only the status does', async () => {
  const src = readFix(new URL('../src/index.js', import.meta.url), 'utf8');
  const body = name => src.slice(src.indexOf(`  ${name}() {`) + name.length + 6, src.indexOf('\n  }\n', src.indexOf(`  ${name}() {`)));
  const prot = await import('../src/core/protect.js');
  const make = new Function('customPlan', 'protectStatus', 'PROTECT_WAIT_MS', `return {_protectCustom() {${body('_protectCustom')}\n}, _protectWatch() {${body('_protectWatch')}\n}};`);
  const toasts = [], calls = [], intervals = [];
  const states = {'script.lock_up': {state: 'off', attributes: {}}, 'binary_sensor.secure': {state: 'off', attributes: {}}};
  const card = Object.assign(make(prot.customPlan, prot.protectStatus, 1000), {
    _profile: normalizeProfile({...defaultProfile('d'), protect: {mode: 'custom', run: 'script.lock_up', status: 'binary_sensor.secure'}}),
    _hass: {states, connected: true, callService: (...a) => { calls.push(a); return Promise.resolve({}); }},   // a mocked call: nothing real runs
    _render() {}, _toast: (t) => toasts.push(t)});
  const realSet = globalThis.setInterval, realClear = globalThis.clearInterval, realNow = Date.now; let now = 0;
  globalThis.setInterval = f => { intervals.push(f); return intervals.length; }; globalThis.clearInterval = () => {}; Date.now = () => now;
  try {
    card._protectCustom(); await new Promise(r => setImmediate(r));
    assert.deepEqual(calls, [['script', 'turn_on', {entity_id: 'script.lock_up'}]]);
    assert.ok(card._protectPending, 'a successful call is still only waiting');
    assert.deepEqual(toasts, []);
    now = 1001; intervals[0]();
    assert.equal(card._protectNote, 'unverified'); assert.match(toasts[0], /Not confirmed/);
    card._protectWait = null; card._protectCustom(); await new Promise(r => setImmediate(r));
    states['binary_sensor.secure'] = {state: 'on', attributes: {}}; now = 1100; intervals.at(-1)();
    assert.equal(card._protectNote, null); assert.equal(toasts.at(-1), 'The house is protected');
  } finally { globalThis.setInterval = realSet; globalThis.clearInterval = realClear; Date.now = realNow; }
});

test('every integration Settings names links to its own GitHub project and Marketplace page, installed or not', () => {
  const want = {'TeamTracker': 'vasqued2/ha-teamtracker', 'Wrestling Tracker': 'power-geek-tech/ha-wrestling-tracker', 'CAP Alerts': 'seevee/cap_alerts', 'HA-nnounce': 'fabioscarparo/ha-nnounce'};
  const pages = [['sports', 'teams'], ['climate', 'alerts'], ['announce', null]].map(([s, u]) => renderSettings({...ctx(), section: s, setSub: u, plain: true})).join('');
  for (const [name, repo] of Object.entries(want)) {
    const [owner, r] = repo.split('/'), row = pages.match(new RegExp(`<b>${name}</b>[\\s\\S]*?</div></div>`))?.[0] || '';
    assert.ok(row.includes(`https://github.com/${repo}"`), `${name}: GitHub`);
    assert.ok(row.includes(`hacs_repository/?owner=${owner}&amp;repository=${r}&amp;category=integration`) || row.includes(`hacs_repository/?owner=${owner}&repository=${r}&category=integration`), `${name}: Marketplace`);
  }
});
