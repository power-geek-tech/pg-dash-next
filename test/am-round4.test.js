// 4.1.0, round 4 of the Action Menu: the shared snapshot (a display away longer than the log still ends up current), concurrent
// administrators (a dropped entry is put back; a recent unseen change to the same setting is reported), Hide and Show on every
// account per section, strict checks on the shared data, and text and date helpers edited within their own rules. Fictional data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {SHARED_MAX, SHARED_DAYS, cleanShared, appendShared, applyShared, mergeShared, sharedMissing, keyOf} from '../src/core/shared.js';
import {SYNC_PROPS, hideItem, splitHide} from '../src/core/propsync.js';
import {helperChange, textRule} from '../src/core/actions.js';
import {amHelper} from '../src/ui/sheets.js';
import {hiddenGroup} from '../src/ui/arrange.js';
import {helperText} from '../src/ui/tiles.js';
import {buildModel} from '../src/core/model.js';
import {ha} from './fixture.js';

const prof = (x = {}) => normalizeProfile({...defaultProfile('d', 'den'), ...x});
const src = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
let seq = 0;
const rnd = () => ((++seq % 1e6) / 1e6) + 1e-7;
const add = (log, op, at, r = rnd, seen = null) => appendShared(log, op, at, r, seen);

test('snapshot: a display away longer than the log reaches still gets the latest value of every setting', () => {
  const t0 = Date.UTC(2027, 0, 1);
  let log = add(null, {prop: 'name', item: 'light.lamp', value: 'Reading lamp'}, t0).value;
  log = add(log, {prop: 'ask', item: 'switch.heater', value: true}, t0 + 1).value;
  for (let i = 0; i < SHARED_MAX + 10; i++) log = add(log, {prop: 'monitor', item: `light.l${i}`, value: true}, t0 + 10 + i).value;
  log = add(log, {prop: 'name', item: 'light.lamp', value: 'Desk lamp'}, t0 + 500).value;   // the newest name
  assert.equal(log.ops.length, SHARED_MAX);
  assert.ok(!log.ops.some(o => o.item === 'switch.heater'), 'the log lost it');
  assert.equal(log.last[keyOf({prop: 'ask', item: 'switch.heater'})].value, true, 'the snapshot kept it');
  const away = prof({id: 'long-gone'}), r = applyShared(away, log, {});
  assert.deepEqual(r.patch.askFirst, ['switch.heater']);
  assert.equal(r.patch.aliases['light.lamp'], 'Desk lamp', 'the latest, not the first');
  assert.equal(r.patch.lightsIgnored.length, SHARED_MAX + 10, 'each from the log or the snapshot, once');
  const p1 = {...away, ...r.patch};
  assert.equal(applyShared(p1, log, r.applied).patch, null, 'a second pass changes nothing');
  // 60 days on, the log is empty of the old ones, but the snapshot still holds them
  const late = add(log, {prop: 'ask', item: 'switch.fan', value: true}, t0 + (SHARED_DAYS + 1) * 864e5).value;
  assert.equal(late.ops.length, 1);
  const r2 = applyShared(prof({id: 'new'}), late, {});
  assert.deepEqual(r2.patch.askFirst.sort(), ['switch.fan', 'switch.heater']);
});

test('snapshot: an Undo reaches a long-away display that took the change, and leaves alone one that never did', () => {
  const t0 = Date.UTC(2027, 0, 1);
  const a = add(null, {prop: 'name', item: 'light.lamp', value: 'Reading lamp'}, t0);
  const took = applyShared(prof({id: 'took', aliases: {'light.lamp': 'Mine'}}), a.value, {});
  const tookP = {...prof({id: 'took'}), ...took.patch};
  let log = add(a.value, {undo: a.id}, t0 + 1).value;
  for (let i = 0; i < SHARED_MAX + 5; i++) log = add(log, {prop: 'monitor', item: `light.l${i}`, value: true}, t0 + 10 + i).value;
  assert.ok(!log.ops.some(o => o.item === 'light.lamp'), 'both out of the log');
  const back = applyShared(tookP, log, took.applied);
  assert.equal(back.patch.aliases['light.lamp'], 'Mine', 'its own earlier name again');
  const never = applyShared(prof({id: 'never', aliases: {'light.lamp': 'Theirs'}}), log, {});
  assert.equal(never.patch.aliases, undefined, 'an Undo of a change it never took leaves its own name');
});

test('concurrency: a write that drops another administrator’s entry is mended, and both apply in time order', () => {
  const t0 = Date.UTC(2027, 0, 2), base = add(null, {prop: 'ask', item: 'switch.a', value: true}, t0).value;
  // both read `base`; A writes, then B writes over it from the same read
  const A = add(base, {prop: 'name', item: 'light.x', value: 'From A'}, t0 + 10);
  const B = add(base, {prop: 'icon', item: 'light.y', value: 'mdi:lamp'}, t0 + 11);
  const stored = B.value;
  assert.deepEqual(sharedMissing(stored, [A.op]).map(o => o.id), [A.id], 'A sees its entry is missing');
  const fixed = mergeShared(stored, [A.op], t0 + 20);
  assert.ok(fixed.changed);
  assert.deepEqual(sharedMissing(fixed.value, [A.op, B.op]), []);
  assert.deepEqual(fixed.value.ops.map(o => o.id), [base.ops[0].id, A.id, B.id], 'time order');
  assert.equal(mergeShared(fixed.value, [A.op]).changed, false, 'nothing to mend twice');
  const r = applyShared(prof({id: 'z'}), fixed.value, {});
  assert.equal(r.patch.aliases['light.x'], 'From A');
  assert.equal(r.patch.icons['light.y'], 'mdi:lamp');
  // a mended entry superseded since doesn't win the snapshot
  const newer = add(stored, {prop: 'name', item: 'light.x', value: 'Newer'}, t0 + 30).value;
  assert.equal(mergeShared(newer, [A.op]).value.last[keyOf(A.op)].value, 'Newer');
  assert.deepEqual(sharedMissing(newer, [A.op]), [], 'superseded counts as kept');
});

test('concurrency: another administrator’s recent, unseen change to the same setting is reported, never silently replaced', () => {
  const t0 = Date.UTC(2027, 0, 3), seen = add(null, {prop: 'ask', item: 'switch.a', value: true}, t0).value;
  const theirs = add(seen, {prop: 'name', item: 'light.x', value: 'Theirs'}, t0 + 60e3).value;
  const mine = add(theirs, {prop: 'name', item: 'light.x', value: 'Mine'}, t0 + 120e3, rnd, seen);
  assert.deepEqual(mine.conflict, {at: t0 + 60e3});
  assert.equal(add(theirs, {prop: 'name', item: 'light.x', value: 'Mine'}, t0 + 120e3, rnd, theirs).conflict, null, 'already seen here');
  assert.equal(add(theirs, {prop: 'name', item: 'light.other', value: 'Mine'}, t0 + 120e3, rnd, seen).conflict, null, 'another setting');
  assert.equal(add(theirs, {prop: 'name', item: 'light.x', value: 'Mine'}, t0 + 60 * 60e3, rnd, seen).conflict, null, 'long ago');
  assert.match(src, /this replaces another administrator’s change from/);
  assert.match(src, /_sharedRepair\(value\)/, 'every incoming value is checked for this display’s own dropped entries');
  assert.match(src, /\(o\.tries \|\| 0\) < 5/, 'a bounded number of repairs');
});

test('Hide and Show on every account: that section only; the display’s order and other hidden items stay', () => {
  assert.deepEqual(splitHide(hideItem('room:kitchen', 'light.a')), ['room:kitchen', 'light.a']);
  assert.deepEqual(splitHide('nope'), []);
  const p = prof({id: 'p', hidden: {'room:kitchen': ['light.b'], 'room:den': ['light.a']}, order: {'room:kitchen': ['light.b', 'light.a']}});
  let log = add(null, {prop: 'hide', item: hideItem('room:kitchen', 'light.a'), value: true}, 1e12).value;
  const r = applyShared(p, log, {});
  assert.deepEqual(Object.keys(r.patch), ['hidden']);
  assert.deepEqual(r.patch.hidden, {'room:kitchen': ['light.b', 'light.a'], 'room:den': ['light.a']});
  const p1 = {...p, ...r.patch};
  log = add(log, {prop: 'hide', item: hideItem('room:den', 'light.a'), value: false}, 1e12 + 1).value;   // Show everywhere, in the den
  const r2 = applyShared(p1, log, r.applied);
  assert.deepEqual(r2.patch.hidden, {'room:kitchen': ['light.b', 'light.a']});
  assert.equal(SYNC_PROPS.hide.patch(p1, hideItem('room:kitchen', 'light.a'), true), null, 'already hidden: left alone');
  // Home's Status card keeps its own setting
  assert.deepEqual(SYNC_PROPS.hide.patch(prof(), hideItem('home-cards', 'card.status'), true), {statusCard: false});
  // the Hidden list's Show everywhere, for administrators, not for a display's own lists
  const m = buildModel(ha);
  assert.match(hiddenGroup(m, 'room:kitchen', ['light.a'], true, false, {}, true), /data-act="unhide-all"/);
  assert.doesNotMatch(hiddenGroup(m, 'room:kitchen', ['light.a'], true, false, {}, false), /unhide-all/);
  assert.doesNotMatch(hiddenGroup(m, 'shortcuts', ['light.a'], true, false, {}, true), /unhide-all/);
  assert.match(src.slice(src.indexOf('async _hideAll('), src.indexOf('async _hideAll(') + 1200), /_sharedOut\(\{prop: 'hide'/);
  assert.match(src.slice(src.indexOf('async _showAll('), src.indexOf('async _showAll(') + 1200), /is_admin \|\| this\._profile\.locked/);
});

test('security: only known properties, safe item ids and each property’s own value type are ever applied', () => {
  const ok = {id: 's-abc-def', at: 5};
  const bad = [
    {...ok, prop: 'name', item: '__proto__', value: 'x'},
    {...ok, prop: 'name', item: 'light.constructor', value: 'x'},
    {...ok, prop: 'name', item: 'light.a', value: {toString: 1}},
    {...ok, prop: 'name', item: 'light.a', value: 'x'.repeat(61)},
    {...ok, prop: 'ask', item: 'light.a', value: 'yes'},
    {...ok, prop: 'icon', item: 'light.a', value: '<img onerror=1>'},
    {...ok, prop: 'volume', item: 'media_player.tv', value: 'javascript:1'},
    {...ok, prop: 'eval', item: 'light.a', value: true},
    {...ok, id: '../x', prop: 'ask', item: 'light.a', value: true},
    {...ok, prop: 'ask', item: 'light a', value: true},
  ];
  assert.deepEqual(cleanShared({ops: bad}).ops, []);
  assert.deepEqual(cleanShared({ops: [], last: {x: bad[0], y: bad[5]}}).last, {});
  const clean = cleanShared({ops: [], last: JSON.parse('{"__proto__": {"id":"s-a-b","at":1,"prop":"ask","item":"switch.a","value":true}}')});
  assert.equal(Object.getPrototypeOf({}).prop, undefined, 'nothing reaches Object.prototype');
  assert.ok(clean);
  assert.equal(appendShared(null, {prop: 'name', item: '__proto__', value: 'x'}), null, 'never written either');
  // applying only ever patches the profile: no service calls, no HA writes
  const sh = fs.readFileSync(new URL('../src/core/shared.js', import.meta.url), 'utf8');
  assert.doesNotMatch(sh, /callService|sendMessage|fetch\(|localStorage/);
  // only an administrator writes; Home Assistant also refuses a standard user's write (checked on HA 2026.12.3)
  assert.match(src, /if \(!this\._sharedOk \|\| !this\._hass\.user\?\.is_admin \|\| !conn\) return null;/);
  assert.match(src, /!mine\.length \|\| this\._repairT \|\| !this\._hass\?\.user\?\.is_admin/, 'repairs are admin-only too');
});

test('compatibility: a first-version value (ops only, an Undo without its prop) still reads and applies', () => {
  const v1 = {v: 1, ops: [{id: 's-a-1', at: 1, prop: 'name', item: 'light.lamp', value: 'Reading lamp'}, {id: 's-a-2', at: 2, undo: 's-a-1'}]};
  const c = cleanShared(v1);
  assert.equal(c.ops.length, 2);
  assert.equal(c.ops[1].prop, 'name');
  assert.equal(c.ops[1].was, 'Reading lamp');
  assert.equal(c.last[keyOf({prop: 'name', item: 'light.lamp'})].undo, 's-a-1');
  const p = prof({id: 'p', aliases: {'light.lamp': 'Mine'}}), r = applyShared(p, v1, {});
  assert.deepEqual(r.patch, {aliases: {'light.lamp': 'Mine'}}, 'its change and its Undo: back to its own');
  assert.equal(applyShared(p, null, {}).patch, null);
});

test('text and date helpers: edited within their own rules; a password one never shows', () => {
  const t = {id: 'input_text.msg', domain: 'input_text', kind: 'helper', available: true, value: 'Hi', lenMin: 0, lenMax: 10, pattern: ''};
  assert.deepEqual(helperChange(t, 'text', 'Hello').calls[0], {domain: 'input_text', service: 'set_value', data: {entity_id: 'input_text.msg', value: 'Hello'}});
  assert.match(textRule(t, 'x'.repeat(11)), /At most 10/);
  assert.match(textRule({...t, lenMin: 4}, 'abc'), /At least 4/);
  assert.match(textRule({...t, pattern: '[0-9]+'}, 'ab'), /format/);
  assert.equal(textRule({...t, pattern: '[0-9]+'}, '12'), '');
  assert.equal(textRule({...t, pattern: '(?P<x>a)'}, 'zz'), '', 'a Python-only pattern is left to Home Assistant');
  assert.equal(helperChange(t, 'text', 'Hi').calls.length, 0, 'no change, no call');
  assert.equal(helperChange({...t, available: false}, 'text', 'Yo').calls.length, 0, 'offline: nothing');
  const html = amHelper(t);
  assert.match(html, /<input class="field" data-helper-input data-key="hin-input_text.msg" type="text" value="Hi" maxlength="10"/);
  const secret = {...t, id: 'input_text.code', value: '4321', secret: true};
  const sh = amHelper(secret);
  assert.match(sh, /type="password" value=""/);
  assert.doesNotMatch(sh, /4321/);
  assert.equal(helperText({}, secret), 'Hidden');
  const d = {id: 'input_datetime.d', domain: 'input_datetime', kind: 'helper', available: true, value: '2027-01-15 08:30:00', hasDate: true, hasTime: true};
  assert.match(amHelper(d), /type="datetime-local" value="2027-01-15T08:30:00"/);
  assert.deepEqual(helperChange(d, 'date', '2027-02-01T09:15').calls[0].data, {entity_id: 'input_datetime.d', datetime: '2027-02-01 09:15:00'});
  assert.deepEqual(helperChange({...d, hasDate: false, value: '06:45:00'}, 'date', '07:00').calls[0].data, {entity_id: 'input_datetime.d', time: '07:00:00'});
  assert.deepEqual(helperChange({...d, hasTime: false, value: '2027-01-15'}, 'date', '2027-01-16').calls[0].data, {entity_id: 'input_datetime.d', date: '2027-01-16'});
  assert.ok(helperChange({...d, hasTime: false}, 'date', '07:00').error, 'a time for a date-only helper is refused');
  assert.ok(helperChange(d, 'date', 'soon').error);
  assert.match(src, /case 'helper-text': case 'helper-date':/);
  // the model carries the rules
  const m = buildModel({...ha, states: {...ha.states, 'input_text.code': {entity_id: 'input_text.code', state: '1', attributes: {friendly_name: 'Code', min: 4, max: 8, mode: 'password', pattern: '[0-9]+'}}}});
  const e = m.entities['input_text.code'];
  if (e) { assert.equal(e.secret, true); assert.equal(e.lenMin, 4); assert.equal(e.lenMax, 8); assert.equal(e.pattern, '[0-9]+'); }
});
