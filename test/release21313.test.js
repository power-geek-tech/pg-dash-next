// 2.13.13: what a room card says (item 9): open doors, windows and garage first, then lights on, fans, switches, Playing, offline.
import test from 'node:test';
import assert from 'node:assert/strict';
import {roomLine} from '../src/ui/rooms.js';

const base = {on: 0, total: 0, offline: 0, fansOn: 0, switchesOn: 0, things: 0, doorsOpen: 0, doorOut: false, windowsOpen: 0, garageOpen: 0, playing: false};
const say = x => roomLine({...base, ...x}).map(p => (p.tone ? `[${p.tone}] ${p.text}` : p.text)).join(' · ');

test('lights say only how many are on', () => {
  assert.equal(say({on: 3, total: 7, things: 7}), '3 lights on');
  assert.equal(say({on: 1, total: 2, things: 2}), '1 light on');
});

test('a room with nothing on says All off; a room with nothing to turn on says nothing, never "No lights"', () => {
  assert.equal(say({total: 2, things: 2}), 'All off');
  assert.equal(say({things: 1}), 'All off', 'a room with only a switch');
  assert.equal(say({}), '');
});

test('switches count, one and many', () => {
  assert.equal(say({switchesOn: 1, things: 1}), '1 switch on');
  assert.equal(say({switchesOn: 2, things: 2}), '2 switches on');
});

test('open doors come first, red for a way into the house and amber for an inside door', () => {
  assert.equal(say({doorsOpen: 1, doorOut: true, on: 1, things: 1}), '[bad] Door open · 1 light on');
  assert.equal(say({doorsOpen: 2, doorOut: false}), '[warn] 2 doors open');
  assert.equal(say({windowsOpen: 1}), '[bad] Window open');
  assert.equal(say({garageOpen: 1}), '[bad] Garage open');
});

test('order: open, lights, fans, switches, Playing, offline', () => {
  assert.equal(say({on: 1, fansOn: 1, playing: true, things: 2}), '1 light on · 1 fan on · Playing');
});

test('past three parts, what is open and the lights stay and the rest folds into "+N more"', () => {
  assert.equal(say({doorsOpen: 1, doorOut: true, on: 2, fansOn: 1, switchesOn: 1, playing: true, things: 4}), '[bad] Door open · 2 lights on · +3 more');
  assert.equal(say({on: 2, fansOn: 1, switchesOn: 1, playing: true, things: 4}), '2 lights on · +3 more');
});
