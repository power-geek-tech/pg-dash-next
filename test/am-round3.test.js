// 4.1.0, round 3 of the Action Menu: a speaker's or TV's own controls, helpers' compact controls, a thermostat's Temperature history,
// Start screensaver on the PG button, vehicles' and speakers' extra rows, and every-display sync for a door's type, a TV's volume
// source and Outside's and Inside's source. Fictional data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ha} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {menuSheet, amHelper} from '../src/ui/sheets.js';
import {MP} from '../src/core/actions.js';
import {SYNC_PROPS, syncPatch} from '../src/core/propsync.js';
import {sourceSheet} from '../src/ui/home.js';
import {remoteCall, REMOTE_NAMES} from '../src/core/remote.js';

const m0 = buildModel(ha);
const prof = (x = {}) => normalizeProfile({...defaultProfile('d', 'den'), ...x});
const ctx = (m, x = {}, extra = {}) => ({m, p: prof(x), states: ha.states || {}, issues: [], now: new Date(), arrange: null, hassUrl: u => u, layout: {name: 'wide'}, ...extra});
const src = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const TV = 'media_player.kitchen_player';
const withTv = patch => ({...m0, entities: {...m0.entities, [TV]: {...m0.entities[TV], ...patch}}});
const tvMenu = (patch, x = {}, extra = {}) => menuSheet(ctx(withTv(patch), x, extra), {type: 'item', id: TV, section: `room:${m0.entities[TV].room}`, haName: 'Kitchen'});

test('a speaker’s Action Menu: power, transport and volume from what it supports, nothing it can’t do', () => {
  const all = MP.on | MP.off | MP.play | MP.pause | MP.next | MP.prev | MP.volume | MP.mute;
  const html = tvMenu({features: all, state: 'playing', volume: 0.4, muted: false, title: 'Song', artist: 'Band'});
  assert.match(html, /role="switch"[^>]*data-act="mpower"|data-act="mpower"[^>]*role="switch"/, 'power is a switch');
  for (const c of ['prev', 'toggle', 'next']) assert.match(html, new RegExp(`data-act="media" data-cmd="${c}"[^>]*data-stay`), `${c} stays open`);
  assert.match(html, /class="hslider[^"]*" data-vol="media_player\.kitchen_player"/, 'the player’s own volume slider');
  assert.match(html, /data-stay data-act="mute"|data-act="mute"[^>]*/, 'mute');
  assert.match(html, /data-act="player-open"/, 'the full player is a row away');
  assert.doesNotMatch(html, /<span class="am-l">Pause<\/span>/, 'no second Pause row under the transport');
  // −/+ only, for one that can only step (PG Android TV Ultimate, Android TV Remote): no made-up level
  const step = tvMenu({features: MP.play | MP.pause | MP.step, state: 'playing', volume: null});
  assert.doesNotMatch(step, /data-vol=/);
  assert.match(step, /data-act="vol-step"[^>]*data-v="down"/);
  // without next/previous support those buttons are there but disabled; off: only power
  assert.match(tvMenu({features: MP.play | MP.pause, state: 'playing'}), /data-cmd="next"[^>]*disabled/);
  const off = tvMenu({features: all, state: 'off'});
  assert.match(off, /data-act="mpower"/);
  assert.doesNotMatch(off, /data-act="media" data-cmd|data-vol=/);
});

test('a speaker’s Action Menu: Source, Sound mode, Play together and Remote open the full player’s pages, with Back to the menu', () => {
  const html = tvMenu({features: MP.play | MP.source, state: 'playing', ctl: {...m0.entities[TV].ctl, source: {id: TV, list: ['TV', 'HDMI 1'], now: 'HDMI 1'}}, remote: {id: 'remote.x', platform: 'pg_android_tv_ultimate', via: 'remote'}});
  assert.match(html, /data-act="media-pick-open"[^>]*data-k="source"/);
  assert.match(html, /HDMI 1/);
  assert.match(html, /data-act="remote-open"[\s\S]*?PG Android TV Ultimate/);
  for (const act of ['volume-from-open', 'group-open', 'media-pick-open', 'remote-open', 'player-open']) {
    const line = src.split('\n').find(l => l.includes(`case '${act}':`));
    assert.match(line, /\['(player|room)', 'item'\]\.includes\(this\._sheet\?\.type\)/, `${act}: Back returns to the Action Menu`);
  }
});

test('PG Android TV Ultimate’s remote: its own key names, and its name', () => {
  const r = {id: 'remote.living_room_tv', platform: 'pg_android_tv_ultimate', via: 'remote'};
  assert.deepEqual(remoteCall(r, 'up'), {domain: 'remote', service: 'send_command', data: {entity_id: r.id, command: 'DPAD_UP'}});
  assert.equal(remoteCall(r, 'ok').data.command, 'DPAD_CENTER');
  assert.equal(REMOTE_NAMES.pg_android_tv_ultimate, 'PG Android TV Ultimate');
});

test('helpers: a number steps inside its range, a counter resets, a short list is choices, a long one a page, text is a field (round 4)', () => {
  const base = {id: 'input_number.x', kind: 'helper', available: true, unit: '%', step: 5};
  const n = amHelper({...base, domain: 'input_number', num: 50, value: '50', min: 0, max: 100});
  assert.match(n, /data-act="helper-step"[^>]*data-by="-1"[^>]*data-stay/);
  assert.match(n, /50 %/);
  assert.match(amHelper({...base, domain: 'input_number', num: 100, value: '100', min: 0, max: 100}), /data-by="1"[^>]*disabled/, 'can’t go past its max');
  assert.match(amHelper({...base, id: 'counter.c', domain: 'counter', num: 3, value: '3', step: 1, initial: 0}), /data-act="helper-reset"[\s\S]*To 0/);
  const few = amHelper({...base, id: 'input_select.s', domain: 'input_select', options: ['Home', 'Away'], value: 'Away'});
  assert.match(few, /data-act="helper-pick"[^>]*data-v="Away"[^>]*aria-pressed="true"/);
  const many = amHelper({...base, id: 'input_select.s', domain: 'input_select', options: 'abcdefghij'.split(''), value: 'c'});
  assert.match(many, /data-act="am-sub"[^>]*data-v="hpick"/);
  const txt = amHelper({...base, id: 'input_text.t', domain: 'input_text', value: 'Hello'});
  assert.match(txt, /value="Hello"/);
  assert.match(txt, /data-act="helper-text"/, 'round 4: a text helper is edited in place (am-round4.test.js)');
});

test('a thermostat’s Temperature history: its room’s graph when the room has a sensor, else Home Assistant’s own history', () => {
  const id = 'climate.upstairs', e = m0.entities[id], menu = mm => menuSheet(ctx(mm), {type: 'item', id, section: 'thermostats', haName: e.name});
  const html = menu(m0);
  assert.match(html, /Temperature history/);
  const noRoom = {...m0, entities: {...m0.entities, [id]: {...e, room: null}}};
  assert.match(menu(noRoom), /data-act="more"[^>]*>[\s\S]*?Temperature history/);
  assert.match(src, /cur\?\.type === 'room' \|\| cur\?\.type === 'item' \? cur : null/, 'Back from the graph returns to the Action Menu');
});

test('every display: a door’s type, a TV’s volume source (its other copies’ choices go) and Outside’s source', () => {
  const a = prof({id: 'a', contactKinds: {'binary_sensor.other': 'window'}}), b = prof({id: 'b', contactKinds: {'binary_sensor.door': 'inside'}});
  const tally = {changed: 0, same: 0, full: 0};
  const out = [a, b].map(p => ({...p, ...(syncPatch('contact', 'binary_sensor.door', 'outside', null, tally, {})(p) || {})}));
  assert.deepEqual(out.map(p => p.contactKinds['binary_sensor.door']), ['outside', 'outside']);
  assert.equal(out[0].contactKinds['binary_sensor.other'], 'window', 'another door’s type stays');
  const e = {id: 'media_player.tv', copies: ['media_player.tv_cast']};
  const c = prof({id: 'c', volumeFrom: {'media_player.tv_cast': 'media_player.old_bar', 'media_player.x': 'media_player.y'}});
  const v = SYNC_PROPS.volume.patch(c, e.id, 'media_player.bar', e);
  assert.deepEqual(v.volumeFrom, {'media_player.x': 'media_player.y', 'media_player.tv': 'media_player.bar'});
  assert.equal(SYNC_PROPS.volume.patch({...c, volumeFrom: {'media_player.tv': 'media_player.bar'}}, e.id, 'media_player.bar', e), null, 'already matches');
  assert.deepEqual(SYNC_PROPS.weather.patch(prof({weather: 'weather.home'}), '', null), {weather: null}, 'Automatic too');
  assert.equal(SYNC_PROPS.inside.patch(prof({inside: 'climate.upstairs'}), '', 'climate.upstairs'), null);
  const html = sourceSheet(ctx(m0, {}, {}), 'out', {}), adm = sourceSheet({...ctx(m0), admin: true, displayCount: 2, userName: 'Sam'}, 'out', {});
  assert.doesNotMatch(html, /data-prop="weather"/, 'only for an administrator with more than one display');
  assert.match(adm, /data-act="prop-all"[^>]*data-prop="weather"/);
  assert.match(src, /SYNC_LABEL = \{[^}]*contact: 'Door type', volume: 'Volume from', weather: 'Weather source', inside: 'Inside source'/);
});

test('vehicles and announcement speakers: the rows the approved menus add', () => {
  const v = fs.readFileSync(new URL('../src/ui/vehicles.js', import.meta.url), 'utf8'), a = fs.readFileSync(new URL('../src/ui/announce.js', import.meta.url), 'utf8');
  assert.match(v, /car\.tires\.length > 0 && row\('car-tires', 'tire', 'Tire pressure'/);
  assert.match(v, /row\('car-info', 'home', 'Home Assistant details'/);
  assert.match(a, /volumeRow\(pl, \{m: ctx\.m, labels: true\}\)/, 'a speaker’s own volume');
});

import {cleanShared, appendShared, applyShared, SHARED_MAX} from '../src/core/shared.js';
test('every account (system data): each display applies each entry once, only its property, and Undo puts back its own', () => {
  let log = null;
  const add = op => { const r = appendShared(log, op, Date.now()); log = r.value; return r.id; };
  const a = add({prop: 'name', item: 'light.lamp', value: 'Reading lamp'});
  add({prop: 'ask', item: 'switch.heater', value: true});
  const other = prof({id: 'other-user-display', aliases: {'light.x': 'Mine'}, askFirst: []});
  const r1 = applyShared(other, log, {});
  assert.deepEqual(r1.patch, {aliases: {'light.x': 'Mine', 'light.lamp': 'Reading lamp'}, askFirst: ['switch.heater']});
  const p1 = {...other, ...r1.patch};
  assert.equal(applyShared(p1, log, r1.applied).patch, null, 'applied once: a second pass (a reconnect) changes nothing');
  // a display that already matched records no earlier value, so Undo leaves it alone
  const same = applyShared({...prof({id: 'x'}), aliases: {'light.lamp': 'Reading lamp'}}, log, {});
  assert.deepEqual(same.applied[a], {same: 1});
  add({undo: a});
  const r2 = applyShared(p1, log, r1.applied);
  assert.deepEqual(r2.patch, {aliases: {'light.x': 'Mine'}}, 'Undo: its own earlier value (none) again; the other entry stays');
  // changed on that display since: Undo leaves that change
  const changed = {...p1, aliases: {...p1.aliases, 'light.lamp': 'Desk'}};
  assert.equal(applyShared(changed, log, r1.applied).patch, null);
  // the log stays short and safe
  for (let i = 0; i < SHARED_MAX + 5; i++) add({prop: 'ask', item: `switch.s${i}`, value: true});
  assert.equal(log.ops.length, SHARED_MAX);
  assert.deepEqual(cleanShared({ops: [{id: 'x', at: 1, prop: 'nope', item: 'a'}, 'junk']}).ops, [], 'unknown properties and junk are dropped');
  assert.equal(applyShared(other, {ops: 'bad'}, {}).patch, null);
});

test('every account: followed and written through Home Assistant’s system data, admin-only, with a fallback for older Home Assistant', () => {
  assert.match(src, /type: 'frontend\/subscribe_system_data', key: SHARED_KEY/);
  assert.match(src, /type: 'frontend\/set_system_data', key: SHARED_KEY/);
  assert.match(src, /if \(!this\._sharedOk \|\| !this\._hass\.user\?\.is_admin \|\| !conn\) return null;/, 'only an administrator writes, and only where Home Assistant has system data');
  assert.match(src, /\(\) => \{ this\._sharedOk = false; this\._unsubShared = null; \}/, 'unknown_command (before 2025.12): off');
  for (const f of ['_propAll', '_iconAll', '_aliasAll']) assert.match(src.slice(src.indexOf(`async ${f}(`), src.indexOf(`async ${f}(`) + 2500), /this\._sharedOut\(\{prop[,:]/, `${f} publishes`);
});
