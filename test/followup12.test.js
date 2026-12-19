// Follow-up 12: Home's Status card: collapse, expand, hide and restore, per display. Taps and sizes are checked in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile, createProfileStore} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {renderHome} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {allSettings} from './settings-pages.js';

const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {
  'lock.front': {state: 'locked', attributes: {friendly_name: 'Front Door'}}, 'person.kit': {state: 'home', attributes: {friendly_name: 'Kit'}}}});
const issue = {key: 'lock.front', title: 'Front Door', detail: 'Unlocked', severity: 'warn', icon: 'lock'};
const ctx = (p, issues = []) => ({m, p: normalizeProfile({...defaultProfile('d'), ...p}), now: new Date(2026, 11, 12, 9, 0), use24: false, arrange: null, events: [], states: {}, issues,
  alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: 'wide'}, weather: null, kioskName: null});
const homes = [['tablet', renderHome], ['phone', renderPhoneHome]];
const card = html => html.match(/<section class="card[^"]*a-status[^]*?<\/section>/)?.[0] || '';
const settings = (p, layout = 'wide') => allSettings({...ctx(p), layout: {name: layout, width: 1280, height: 800, zoom: 1}, household: {hidden: []}, synced: true, version: 't', browser: null, detected: null});

test('shown and open by default, including on displays saved before it', () => {
  for (const p of [defaultProfile('a'), normalizeProfile({id: 'a', navV: 2}), normalizeProfile({id: 'a', statusCard: 'no', statusOpen: null})]) assert.deepEqual([p.statusCard, p.statusOpen], [true, true]);
});

test('open: titled Around the house, with its contents and an upward chevron labeled Collapse', () => {
  for (const [name, render] of homes) for (const issues of [[], [issue]]) {
    const c = card(render(ctx({}, issues)));
    assert.match(c, /<h3>Around the house<\/h3>/, name);
    assert.match(c, /data-k="statusOpen" data-v="false"[^>]*aria-expanded="true" aria-label="Collapse Around the house"/, name);
    assert.match(c, /m6 15 6-6 6 6/, name);
    assert.match(c, issues.length ? /Front Door/ : /All secure/, name);
  }
});

test('collapsed: only the title, how many things need attention and a downward chevron labeled Expand', () => {
  for (const [name, render] of homes) for (const issues of [[], [issue]]) {
    const c = card(render(ctx({statusOpen: false}, issues)));
    assert.match(c, /data-k="statusOpen" data-v="true"[^>]*aria-expanded="false" aria-label="Expand Around the house"/, name);
    assert.match(c, /m6 9 6 6 6-6/, name);
    assert.equal(c.replace(/<[^>]+>/g, '').trim(), issues.length ? 'Around the house1' : 'Around the houseAll secure', name);
  }
});

test('hidden: no card at all, whether it was open or collapsed; with Security off it keeps the lights and music', () => {
  for (const [name, render] of homes) {
    for (const statusOpen of [true, false]) assert.equal(card(render(ctx({statusCard: false, statusOpen}, [issue]))), '', name);
    const c = card(render(ctx({services: ['rooms']}, [issue])));
    assert.match(c, /light/, name);
    assert.doesNotMatch(c, /Front Door|All secure/, `${name}: nothing from Security with its page off`);
    assert.equal(card(render(ctx({services: ['climate']}, [issue]))), '', name);
  }
});

test('both choices are kept after a reload, on that display only, and hiding keeps collapsed', async () => {
  const mem = new Map(), local = {getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v)};
  const a = createProfileStore({connection: null, local});
  await a.load();
  await a.save({...a.current(() => 'one'), statusCard: false, statusOpen: false});
  await a.save(defaultProfile('two'));
  const b = createProfileStore({connection: null, local});
  await b.load();
  assert.deepEqual([b.current().statusCard, b.current().statusOpen], [false, false]);
  assert.deepEqual([b.all().two.statusCard, b.all().two.statusOpen], [true, true]);
  await b.save({...b.current(), statusCard: true});
  assert.equal(b.current().statusOpen, false);
});

test('Settings has the switch, and says when the card cannot show', () => {
  for (const on of [true, false]) assert.match(settings({statusCard: on}), new RegExp(`data-k="statusCard" data-v="${!on}" role="switch" aria-checked="${on}" aria-label="Show Around the house"`));
  assert.match(settings({services: ['climate']}), /Security, Rooms and Media are all off on this display/);
  assert.match(settings({}, 'mini'), /Mini layout has no room for it/);
});

test('both travel in an export; a file from before them leaves this display as it is', () => {
  const has = {entity: () => true, area: () => true, device: () => true};
  const from = text => planImport(readSettings(text).file, normalizeProfile({...defaultProfile('new'), statusOpen: false}), has).profile;
  const text = exportSettings(normalizeProfile({...defaultProfile('old'), statusCard: false}));
  assert.deepEqual([from(text).statusCard, from(text).statusOpen], [false, true]);
  const f = JSON.parse(text); delete f.settings.statusCard; delete f.settings.statusOpen;
  assert.deepEqual([from(JSON.stringify(f)).statusCard, from(JSON.stringify(f)).statusOpen], [true, false]);
});
