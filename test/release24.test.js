// 2.4: Shortcuts without an Edit button (added from the hold menu, collapsible), and People as a card of its own on Home.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {normalizeHomeLayout} from '../src/core/homelayout.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {renderHome, homeCardSheet} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {menuSheet} from '../src/ui/sheets.js';
import {SETTINGS_PAGES} from '../src/ui/settings.js';

const s = (state, attributes = {}) => ({state, attributes, last_changed: '2026-12-13T08:00:00Z'});
const states = {'person.kit': s('home', {friendly_name: 'Kit'}), 'calendar.home': s('off', {friendly_name: 'Home'}), 'script.lights_out': s('off', {friendly_name: 'Lights Out'}), 'script.movie': s('off', {friendly_name: 'Movie'})};
const build = st => buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: st});
const m = build(states), ids = ['script.lights_out', 'script.movie'];
const ctx = (p = {}, name = 'wide', x = {}) => ({m, p: normalizeProfile({...defaultProfile('d'), ...p}), now: new Date(2026, 11, 13, 9, 0), use24: false, arrange: null, events: [], states, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u,
  layout: {name}, weather: null, kioskName: null, household: {hidden: []}, ...x});
const draw = c => (c.layout.name === 'phone' ? renderPhoneHome(c) : renderHome(c)), LAYOUTS = ['wide', 'portrait', 'phone', 'compact', 'mini'];

test('no shortcuts: one Add button. With some: no Edit or Add on Home, and the card holds everywhere', () => {
  for (const name of LAYOUTS) {
    const none = draw(ctx({}, name)), some = draw(ctx({shortcuts: ids}, name));
    assert.match(none, /class="sc add first" data-act="add-sc"/, name);
    assert.doesNotMatch(none, /fold-shortcutsOpen/, name);
    assert.doesNotMatch(some, /add-sc|edit-sc/, name);
    for (const h of [none, some]) assert.match(h, /a-sc[^>]*data-hold="card\.sc"/, name);
  }
});

test('Shortcuts collapses where Home can be arranged; arranging always shows them', () => {
  for (const name of LAYOUTS) {
    const shut = draw(ctx({shortcuts: ids, shortcutsOpen: false}, name)), fixed = name === 'compact' || name === 'mini';
    assert.equal(/Lights Out/.test(shut), fixed, name);
    assert.equal(/aria-label="Expand Favorites"/.test(shut), !fixed, name);
    if (!fixed) assert.match(shut, new RegExp(`<h3>Favorites</h3><span class="fold-n num" aria-label="${ids.length} favorites?">${ids.length}<`), name);
    const moving = draw(ctx({shortcuts: ids, shortcutsOpen: false}, name, {arrange: 'shortcuts'}));
    assert.match(moving, /sc-more" data-act="add-sc"[\s\S]*Lights Out/, name);
    assert.equal(draw(ctx({}, name, {arrange: 'shortcuts'})).split('data-act="add-sc"').length, 2, 'none left: only the wide one');
  }
  assert.match(draw(ctx({shortcutsOpen: false})), /add-sc/, 'none left: Add shows even if it was collapsed');
});

test('the menus add more; on a fixed layout the card can’t move, hide or collapse', () => {
  const p = {shortcuts: ids};
  assert.match(homeCardSheet(ctx(p), 'sc'), /add-sc[\s\S]*Add more favorites[\s\S]*data-sec="shortcuts"[\s\S]*home-arrange[\s\S]*Collapse[\s\S]*Hide this card/);
  assert.doesNotMatch(homeCardSheet(ctx(p, 'mini'), 'sc'), /home-arrange|Collapse|hide-item/);
  assert.doesNotMatch(homeCardSheet(ctx(), 'sc'), /Collapse|data-sec="shortcuts"/);
  assert.match(menuSheet(ctx(p), {id: ids[0], section: 'shortcuts', haName: 'Lights Out'}), /Add more favorites/);
  const page = x => SETTINGS_PAGES.home[2]({...ctx(x), sub: 'favorites'});   // 4.1.0: Home Page → Favorites
  assert.match(page(p), /sc-arrange/);
  assert.doesNotMatch(page({}), /sc-arrange/);
});

test('People is its own card, titled Family, and shows only where there are people', () => {
  for (const name of ['wide', 'portrait', 'phone']) {
    const h = draw(ctx({}, name));
    assert.match(h, /a-people"[^>]*data-hold="card\.people"><div class="card-h st-h"><h3>Family<\/h3>[\s\S]*<div class="people"[^>]*><button/, name);
    assert.ok(h.indexOf('a-agenda') < h.indexOf('a-people'), name);
    assert.doesNotMatch(draw(ctx({hidden: {'home-cards': ['card.people']}}, name)), /a-people/, name);
    assert.match(draw(ctx({hidden: {'home-cards': ['card.agenda']}}, name)), /a-people/, name);
  }
  const {'person.kit': _, ...rest} = states, alone = ctx({}, 'wide', {m: build(rest)});
  assert.doesNotMatch(draw(alone), /a-people/);
  assert.doesNotMatch(SETTINGS_PAGES.home[2](alone), /card\.people/);
});

test('a layout saved before People had a card keeps them under Up next; collapsed travels in an export', () => {
  assert.deepEqual(normalizeHomeLayout({wide: [['clock'], ['room'], ['agenda', 'status', 'sc']], portrait: ['agenda', 'clock', 'status', 'room', 'sc']}),
    {wide: [['clock', 'glance'], ['room', 'media', 'chores', 'todo'], ['agenda', 'people', 'status', 'camera', 'shades', 'energy', 'sports', 'sc', 'hacards']], portrait: ['agenda', 'energy', 'sports', 'people', 'chores', 'todo', 'clock', 'glance', 'status', 'camera', 'room', 'media', 'shades', 'sc', 'hacards']});
  assert.deepEqual(normalizeHomeLayout({wide: [['clock', 'agenda'], ['room'], ['status', 'sc']]}), {});
  const next = planImport(readSettings(exportSettings(ctx({shortcutsOpen: false}).p)).file, normalizeProfile(defaultProfile('b')), {entity: () => true, area: () => true, device: () => true}).profile;
  assert.equal(next.shortcutsOpen, false);
});
