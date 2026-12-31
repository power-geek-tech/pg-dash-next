// 2.12.3: the press-and-hold menu ends with the item's Home Assistant entity ID, which a tap copies.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ha as house} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {menuSheet} from '../src/ui/sheets.js';
import {menuIdLine} from '../src/ui/html.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {isLockedAct} from '../src/core/lock.js';
import {CSS} from '../src/ui/styles.js';

const m = buildModel(house), p = normalizeProfile(defaultProfile('d', 'kitchen'));
const menu = (id, q = p, extra = {}) => menuSheet({m, p: q}, {id, section: 'room:kitchen', haName: 'HA name', ...extra});
// 4.1.0: the Action Menu's foot line, ACTION MENU and then the ID, is its last line.
const last = html => html.trim().match(/<button class="menu-id"[^>]*>[^<]*<\/button>(?=<\/div>$)/)?.[0];

test('the last line of the menu is the real entity ID, even when the item has a name of its own', () => {
  assert.equal(last(menu('light.kitchen_ceiling')), '<button class="menu-id" data-act="copy-id" data-v="light.kitchen_ceiling" aria-label="Copy light.kitchen_ceiling">light.kitchen_ceiling</button>');
  const named = menu('light.kitchen_ceiling', {...p, aliases: {'light.kitchen_ceiling': 'Big Light'}});
  assert.match(named, /<h2>Big Light<\/h2>/);
  assert.match(last(named), />light\.kitchen_ceiling</);
});

test('a room shows its area ID, and copies only the ID', () => {
  assert.equal(last(menu('area.study', p, {section: 'rooms'})), '<button class="menu-id" data-act="copy-id" data-v="study" aria-label="Copy study">area: study</button>');
});

test('a speaker Home Assistant has twice shows the ID its controls use', () => {
  const tv = Object.values(m.entities).find(e => e.duplicates?.length);
  assert.ok(tv, 'the fixture has a duplicated player');
  assert.match(last(menu(tv.id, p, {section: 'players'})), new RegExp(`data-v="${tv.id.replace('.', '\\.')}"`));
});

test('the interface-lock menu has it too', () => {
  const html = menu('light.kitchen_ceiling', {...p, locked: true});
  assert.match(html, /Interface lock is on/);
  assert.match(last(html), /light\.kitchen_ceiling/);
  assert.equal(isLockedAct('copy-id'), false, 'copying changes nothing');
});

test('an item with no room shows its ID once', () => {
  const lone = Object.values(m.entities).find(e => !e.room && e.kind);
  assert.ok(lone, 'the fixture has an item with no room');
  const on = menu(lone.id, p, {section: null}), off = menu(lone.id, {...p, showIds: false}, {section: null});
  assert.doesNotMatch(on, new RegExp(`<span>${lone.id.replace('.', '\\.')}</span>`), 'not in the subtitle as well');
  assert.match(on, /<span>No room<\/span>/);
  assert.match(off, new RegExp(`<span>${lone.id.replace('.', '\\.')}</span>`), 'with the setting off, the subtitle keeps it as before');
  assert.equal(last(off), undefined);
});

test('Show entity IDs in menus: on by default, saved, and carried by an export', () => {
  assert.equal(normalizeProfile({}).showIds, true);
  assert.equal(normalizeProfile({showIds: false}).showIds, false);
  const back = readSettings(exportSettings({...p, showIds: false}));
  assert.equal(back.file.settings.showIds, false);
});

test('the ID is small, faint, centered and selectable', () => {
  const rule = CSS.match(/(?:^|[}\n])\.menu-id\{[^}]*\}/)[0];   // the rule itself, not one scoped to a menu
  for (const want of ['font-size:12px', 'color:var(--ink2)', 'text-align:center', 'user-select:text', 'overflow-wrap:anywhere']) assert.ok(rule.includes(want), want);
});
