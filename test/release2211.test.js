// 2.21.1: fixes for GitHub issues 4 to 8.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {primaryName} from '../src/ui/home.js';
import {CSS} from '../src/ui/styles.js';

const states = {'person.sam': {state: 'home', attributes: {friendly_name: 'Sam Rivera', user_id: 'u1'}}};
const m = {people: [{id: 'person.sam', name: 'Sam Rivera'}]};

test('issue 7: a phone with no person chosen greets the person linked to the signed-in user', () => {
  const ctx = {m, states, user: {id: 'u1'}, p: {person: null, aliases: {}}};
  assert.equal(primaryName({...ctx, layout: {name: 'phone'}}), 'Sam Rivera');
  assert.equal(primaryName({...ctx, layout: {name: 'wide'}}), null, 'a wall display, often signed in as someone, stays as it was');
  assert.equal(primaryName({...ctx, user: {id: 'u2'}, layout: {name: 'phone'}}), null);
  assert.equal(primaryName({...ctx, p: {person: 'person.sam', aliases: {'person.sam': 'Sammy'}}, layout: {name: 'wide'}}), 'Sammy', 'a chosen person still wins');
});

test('issue 4: Frequently Used notes wrap, but the entity ID stays clipped', () => {
  assert.match(CSS, /\.pick\.say \.t small\{white-space:normal/);
  assert.doesNotMatch(CSS, /\.pick\.say small\{/);
});

test('issue 5: the text buttons in Birthdays keep their width', () => {
  assert.match(CSS, /\.sched-tools\.txt \.chip\{width:auto/);
  assert.match(fs.readFileSync(new URL('../src/ui/settings.js', import.meta.url), 'utf8'), /sched-tools txt">\$\{b\.list\.length < MAX_BIRTHDAYS/);
});

test('issue 8: with devices on Home’s room card, the players share the height and scroll', () => {
  assert.match(CSS, /\.roomcard:has\(>\.tiles\) \.home-media\{flex:0 4 auto;min-height:120px;overflow-y:auto/);
});

test('issue 6: the scrolling dock is the list that is saved, with Done while moving', () => {
  const src = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /<div class="navscroll" data-section="dock">/);
  assert.match(src, /dock-done" data-act="arrange-done"/);
  assert.match(src, /row\.style\.scrollSnapType = 'none'/);
});
