// 2.13.1: the light, fan and shade popups end with the entity ID too, and lists of devices show each row's ID.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ha as house} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {lightSheet, fanSheet, coverSheet, pickerList, pickerSheet, roomSheet} from '../src/ui/sheets.js';
import {rowId} from '../src/ui/html.js';
import {roomSensorSheet, contactSheet, findList} from '../src/ui/finder.js';
import {volumeFromSheet, groupSheet, playerPickerSheet} from '../src/ui/player.js';
import {sourceSheet} from '../src/ui/home.js';
import {hiddenGroup, hiddenSheet} from '../src/ui/arrange.js';
import {historySheet} from '../src/ui/history.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {CSS} from '../src/ui/styles.js';
import {PHONE_CSS} from '../src/ui/phone-styles.js';

const m = buildModel(house), p = normalizeProfile(defaultProfile('d', 'kitchen')), off = {...p, showIds: false};
const E = Object.values(m.entities), of = k => E.find(e => e.kind === k);
const idLine = id => `<button class="menu-id" data-act="copy-id" data-v="${id}" aria-label="Copy ${id}">${id}</button>`;
const ends = (html, id) => assert.ok(html.trim().replace(/<\/div>$/, '').endsWith(idLine(id)), `ends with ${id}`);
const rows = html => [...html.matchAll(/<small class="row-id">([^<]*)<\/small>/g)].map(x => x[1]);

test('it is on by default, as before', () => assert.equal(p.showIds, true));

test('the light, fan and shade popups end with the ID line, and drop it with the setting off', () => {
  // 4.1.0: a light's own page is its Color & effects page, from its Action Menu, with the same foot line.
  const light = E.find(x => x.kind === 'light' && x.hue), lp = q => ({m, p: q});
  ends(lightSheet(light, lp(p)), light.id);
  assert.doesNotMatch(lightSheet(light, lp(off)), /menu-id/);
  ends(lightSheet(light, lp({...p, locked: true})), light.id);
  for (const [k, sheet] of [['fan', fanSheet], ['cover', coverSheet]]) {
    const e = E.find(x => x.kind === k && (k !== 'cover' || !x.access)) || of(k);
    assert.ok(e, `the fixture has a ${k}`);
    ends(sheet(e, m, 'room:kitchen', {ids: true}), e.id);
    assert.doesNotMatch(sheet(e, m, 'room:kitchen', {ids: false}), /menu-id/);
    assert.doesNotMatch(sheet(e, m, 'room:kitchen'), /menu-id/, 'off unless asked');
    ends(sheet(e, m, 'room:kitchen', {ids: true, locked: true}), e.id);
  }
});

test('a door sensor’s popup and a sensor’s history end with its ID', () => {
  const c = m.contacts?.[0];
  if (c) { ends(contactSheet({m, p}, c.id), c.id); assert.doesNotMatch(contactSheet({m, p: off}, c.id), /menu-id/); }
  const s = Object.values(m.sensors || {}).find(x => m.rooms[x.room]);
  assert.ok(s, 'the fixture has a room sensor');
  const sheet = q => historySheet({m, p: q, now: new Date(), use24: false}, {room: s.room, id: s.id, range: '24h'}, null);
  ends(sheet(p), s.id);
  assert.doesNotMatch(sheet(off), /menu-id/);
});

test('rowId is faint text, and nothing with the setting off or no ID', () => {
  assert.equal(rowId('light.a'), '<small class="row-id">light.a</small>');
  assert.equal(rowId('light.a', false), '');
  assert.equal(rowId(''), '');
  assert.equal(rowId('<x>'), '<small class="row-id">&lt;x&gt;</small>');
});

test('device lists show each row’s ID, and none with the setting off', () => {
  const room = Object.values(m.sensors || {}).find(x => m.rooms[x.room]).room;
  const media = E.filter(e => e.kind === 'media'), player = media[0];
  const ctx = q => ({m, p: q, units: {ha: 'F'}, find: {states: house.states, registry: new Map(), devices: [], areas: []}});
  const cases = [
    ['room sensor', q => roomSensorSheet(ctx(q), {room, kind: 'temperature'})],
    ['volume from', q => volumeFromSheet(m, player, q.showIds)],
    ['group', q => groupSheet(m, player, media.slice(1), q.showIds)],
    ['players', q => playerPickerSheet(ctx(q), {mode: 'add'})],
    ['source', q => sourceSheet(ctx(q), 'in', {sub: 'pick'})],
  ];
  for (const [name, f] of cases) {
    const on = rows(f(p));
    assert.ok(on.length, `${name} has row IDs`);
    assert.ok(on.every(id => /^[a-z_]+\.[a-z0-9_]+$/.test(id)), `${name}: real entity IDs only (${on.join(', ')})`);
    assert.equal(rows(f(off)).length, 0, `${name} without IDs when off`);
  }
  // 3.7.1: the shortcut picker's lights: the room after the name on one line, the ID on the second as for switches; none with the setting off.
  const light = E.find(e => e.kind === 'light' && m.rooms[e.room]), lit = q => pickerList(m, [], 'Lights', '', q);
  assert.match(lit(true), new RegExp(`<b>${light.name}<small class="pk-room">${m.rooms[light.room].name}</small></b><small>${light.id.replace('.', '\\.')}</small>`));
  assert.doesNotMatch(lit(true), /row-id/);
  assert.doesNotMatch(lit(false), new RegExp(`<small>${light.id.replace('.', '\\.')}</small>`));
});

test('the shortcut picker keeps the ID it already showed for non-lights, without a second one', () => {
  const html = pickerList(m, [], 'Scripts', '', true);
  assert.equal(rows(html).length, 0);
});

test('hidden items show their IDs; a hidden card (not an entity) does not', () => {
  const light = of('light');
  const html = hiddenGroup(m, 'room:kitchen', [light.id, 'card.glance'], true, true);
  assert.deepEqual(rows(html), [light.id]);
  assert.equal(rows(hiddenGroup(m, 'room:kitchen', [light.id])).length, 0, 'Settings passes it explicitly');
  assert.deepEqual(rows(hiddenSheet({m, p: {...p, hidden: {'room:kitchen': [light.id]}}}, 'room:kitchen')), [light.id]);
});

test('Find a Device shows each result’s ID', () => {
  const ctx = q => ({m, p: q, find: {m, p: q, states: house.states, registry: new Map(house.entities.map(e => [e.entity_id, e])), devices: house.devices || [], areas: house.areas || []}});
  const on = rows(findList(ctx(p), 'light'));
  assert.ok(on.includes('light.kitchen_ceiling') && on.every(id => /^[a-z_]+\.[a-z0-9_]+$/.test(id)), on.join(', '));
  assert.equal(rows(findList(ctx(off), 'light')).length, 0);
});

test('3.7.1: the room panel’s sensor rows don’t show their IDs (their hold menu does)', () => {
  const id = Object.keys(house.states).find(x => x.startsWith('sensor.')), room = Object.keys(m.rooms)[0];
  const mm = buildModel(house, {placed: {[id]: room}});
  assert.ok(mm.rooms[room].readings.includes(id), 'a sensor added by hand is a line in its room');
  const html = q => roomSheet({m: mm, p: {...q, placed: {[id]: room}}, layout: {name: 'wide'}}, room);
  assert.equal(rows(html(p)).length, 0);
  assert.equal(rows(html(off)).length, 0);
});

test('styles: faint, cut short at the right end; their own line on phones, Mini and tiny', () => {
  assert.match(CSS, /\.row-id\{[^}]*color:var\(--ink2\)[^}]*text-overflow:ellipsis/);
  assert.match(CSS, /\.row-id\{[^}]*contain:inline-size/, 'a long ID never widens its list');
  assert.match(CSS, /\[data-layout=phone\] \.pick>\.row-id,\[data-layout=mini\] \.pick>\.row-id,\[data-tiny\] \.pick>\.row-id\{order:9;flex-basis:100%/);
  assert.match(PHONE_CSS, /\.pick>:not\(\.ic\):not\(\.st\):not\(\.row-id\)/);
});
