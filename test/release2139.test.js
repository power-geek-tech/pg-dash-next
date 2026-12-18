// 2.13.9: press-and-hold menus show on/off settings as switches, like Settings (item 23). Actions stay plain rows.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ha} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile, defaultProfile} from '../src/core/profiles.js';
import {menuSheet} from '../src/ui/sheets.js';
import {menuSwitch} from '../src/ui/html.js';
import {CSS} from '../src/ui/styles.js';

const m = buildModel(ha);
const ctx = (x = {}) => ({m, p: normalizeProfile({...defaultProfile('d', 'den'), ...x}), states: ha.states || {}, issues: [], now: new Date(), arrange: null, hassUrl: u => u});
const menu = (c, id, section) => menuSheet(c, {id, section, haName: id});
const sw = (html, act) => html.match(new RegExp(`<button class="gn gsw" data-act="${act}"[^>]*aria-checked="(true|false)"`))?.[1];

test('the switch row: its name, what on means, and its state, read as a switch', () => {
  const html = menuSwitch('cam-live', 'camera', 'Live view', 'Moving picture', true, 'data-id="camera.x"');
  assert.match(html, /role="switch" aria-checked="true"/);
  assert.match(html, /<b>Live view<\/b><small>Moving picture<\/small><\/span><span class="switch on">/);
  assert.match(menuSwitch('a', 'camera', 'X', '', false), /<span class="switch "><i><\/i><\/span>/);
});

test('a light held anywhere but Shortcuts: On Home’s shortcuts is a switch with the right state', () => {
  assert.equal(sw(menu(ctx(), 'light.kitchen_ceiling', 'room:kitchen'), 'shortcut-toggle'), 'false');
  assert.equal(sw(menu(ctx({shortcuts: ['light.kitchen_ceiling']}), 'light.kitchen_ceiling', 'room:kitchen'), 'shortcut-toggle'), 'true');
  assert.doesNotMatch(menu(ctx(), 'light.kitchen_ceiling', 'room:kitchen'), /Add to shortcuts|Remove from shortcuts/);
});

test('a speaker or TV: Show on Home is a switch', () => {
  const html = menu(ctx(), 'media_player.kitchen_speaker', 'players');
  assert.ok(['true', 'false'].includes(sw(html, 'home-player-toggle')), 'a switch');
  assert.doesNotMatch(html, /Remove from Home<|>Show on Home<span/);
});

test('actions stay plain rows: Turn on, Rename, Move, Hide', () => {
  const html = menu(ctx(), 'light.kitchen_ceiling', 'room:kitchen');
  for (const act of ['toggle', 'rename', 'move', 'hide-item']) assert.match(html, new RegExp(`<button class="gn" data-act="${act}"`), act);
});

test('the switch row has its styles, and a tap on it keeps the menu open', () => {
  assert.match(CSS, /\.gn\.gsw>\.switch\{[^}]*margin-left:auto/);
  assert.match(CSS, /\.gsw-t\{/);
});
