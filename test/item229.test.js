// Item 229 (GitHub #52): each of Home's Home Assistant cards is a Home card of its own on Classic, placed, moved and hidden on its own,
// mixed with PG Dash's cards. Existing layouts come through unchanged; 4.x still reads them. The keyed morph itself is checked in a
// browser by scripts/morph-check.mjs (no DOM here).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {hidePatch, hiddenIn, HOME_CARDS} from '../src/core/arrange.js';
import {homeArrangement, normalizeHomeLayout, keepHidden, homeAreas} from '../src/core/homelayout.js';
import {renderHome, arrangeHome, hasCard, showsCard, homeCardName} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {haMenuSheet, haCardsSheet} from '../src/ui/hacards.js';
import {hiddenSheet} from '../src/ui/arrange.js';
import {deep} from './settings-pages.js';

const INDEX = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const st = (state, attributes = {}) => ({state, attributes});
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [{entity_id: 'light.den_lamp', area_id: 'den'}], states: {'light.den_lamp': st('on', {friendly_name: 'Den Lamp'}), 'person.kit': st('home', {friendly_name: 'Kit'})}});
const card = (id, name, page) => ({id, name, yaml: 'type: entities\nentities:\n  - light.den_lamp', ...(page ? {page} : {})});
const four = {haCards: [card('ca', 'Internet'), card('cb', 'Living Lights'), card('cp', 'On a page', 'p1'), card('cc', 'Hot Water'), card('cd', 'Wi-Fi')], haPages: [{id: 'p1', name: 'Pg'}]};
const HA = ['ha~ca', 'ha~cb', 'ha~cc', 'ha~cd'];
const prof = o => normalizeProfile({...defaultProfile('d'), room: 'den', ...four, ...o});
const ctx = (p, layout = 'wide', more = {}) => ({m, p, now: new Date(2026, 11, 23, 9, 0), use24: false, arrange: null, events: [], states: {}, issues: [], timers: [],
  alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: layout, width: 1280, height: 800}, weather: null, kioskName: null, watchCleared: {}, ...more});
const order = html => [...html.matchAll(/data-key="(hac-\w+|status|sc|room|media|clock|glance|people|agenda|camera|energy|sports|shades)"/g)].map(x => x[1]);
const WIDE = [['clock', 'glance', 'agenda', 'people'], ['room', 'media', 'hacards', 'chores', 'todo'], ['status', 'camera', 'shades', 'energy', 'sports', 'sc']];

test('migration: four cards in the middle column become four cards there, same order, same place among PG Dash’s', () => {
  const p = prof({homeLayout: {wide: WIDE}});
  assert.deepEqual(p.homeLayout.wide[1], ['room', 'media', ...HA, 'hacards', 'chores', 'todo'], 'a page’s card isn’t Home’s');
  assert.deepEqual(normalizeProfile(p).homeLayout, p.homeLayout, 'repeatable: a second pass changes nothing');
  assert.deepEqual(normalizeProfile(normalizeProfile(p)).homeLayout.wide.flat().filter(x => x.startsWith('ha~')), HA, 'never duplicated');
  const html = renderHome(ctx(p)), mid = html.split('<div class="col">')[2];
  assert.deepEqual(order(mid), ['room', 'hac-ca', 'hac-cb', 'hac-cc', 'hac-cd']);
  for (const kind of ['portrait', 'phone']) {
    const list = homeArrangement(prof({homeLayout: {[kind]: ['hacards', 'clock', 'glance']}}), kind);
    assert.deepEqual(list.slice(0, 5), [...HA, 'hacards'], `${kind}: where the one card was`);
  }
  const std = prof({});
  assert.deepEqual(std.homeLayout, {}, 'a standard layout stays standard');
  assert.deepEqual(homeArrangement(std, 'wide')[2].slice(-5), [...HA, 'hacards'], 'last in the last column, as before');
});

test('the example from #52: HA cards and PG Dash cards mixed, in any column; drawn in those places', () => {
  const wide = [['clock', 'glance', 'people', 'ha~ca'], ['ha~cb', 'room', 'ha~cc'], ['sc', 'ha~cd', 'status', 'hacards']];
  const p = prof({homeLayout: {wide}});
  assert.deepEqual(p.homeLayout.wide.map(c => c.filter(x => x.startsWith('ha~'))), [['ha~ca'], ['ha~cb', 'ha~cc'], ['ha~cd']]);
  const cols = renderHome(ctx(p)).split('<div class="col">').slice(1).map(order);
  assert.deepEqual(cols[0].slice(-2), ['people', 'hac-ca']);
  assert.deepEqual(cols[1].slice(0, 3), ['hac-cb', 'room', 'hac-cc']);
  assert.deepEqual(cols[2].slice(0, 3), ['sc', 'hac-cd', 'status']);
});

test('a new card goes after the last one, where the marker is; a deleted one leaves no gap', () => {
  const wide = [['clock', 'glance', 'agenda', 'people', 'ha~ca'], ['room', 'media', 'chores', 'todo'], ['status', 'camera', 'shades', 'energy', 'sports', 'sc', 'ha~cb', 'ha~cc', 'ha~cd', 'hacards']];
  const p = prof({homeLayout: {wide}, haCards: [...four.haCards, card('ce', 'New')]});
  assert.deepEqual(homeArrangement(p, 'wide')[2].slice(-3), ['ha~cd', 'ha~ce', 'hacards']);
  const gone = prof({homeLayout: {wide}, haCards: four.haCards.filter(c => c.id !== 'ca')});
  assert.deepEqual(gone.homeLayout, {}, 'with it gone the layout is the standard one again');
  assert.equal(renderHome(ctx(gone)).includes('hac-ca'), false);
});

test('a drop keeps hidden cards and the marker where they were; Arrange Home shows each card alone', () => {
  const p = prof({hidden: {[HOME_CARDS]: ['card.ha~cb']}});
  const arr = arrangeHome(ctx(p, 'wide', {arrange: 'home-cards'}), 'wide');
  for (const k of ['ha~ca', 'ha~cc', 'ha~cd']) assert.ok(arr.includes(`data-move="card.${k}"`), k);
  assert.ok(!arr.includes('data-move="card.ha~cb"') && !arr.includes('data-move="card.hacards"'), 'hidden and the marker: not shown');
  assert.match(arr, /data-move="card.ha~ca"[^]*<b>Internet<\/b>/);
  const before = homeArrangement(p, 'wide'), shown = before.map(c => c.filter(x => x !== 'ha~cb' && x !== 'hacards'));
  const moved = [[...shown[0], 'ha~ca'], shown[1], shown[2].filter(x => x !== 'ha~ca')];
  const after = normalizeHomeLayout({wide: keepHidden('wide', before, moved)}, HA).wide;
  assert.deepEqual(after[0].at(-1), 'ha~ca', 'moved to the first column');
  assert.deepEqual(after[2].filter(x => x === 'ha~cc' || x === 'ha~cd'), ['ha~cc', 'ha~cd'], 'the rest stay, in order');
  assert.ok(after[2].includes('ha~cb') && after[2].includes('hacards'), 'the hidden card and the marker keep their places');
});

test('hiding: one card only; the old one-card hide hides each, once; 4.x’s marker only while every one is hidden', () => {
  const one = prof({hidden: {[HOME_CARDS]: ['card.ha~cb']}});
  assert.ok(!showsCard(one, 'ha~cb') && showsCard(one, 'ha~ca'));
  assert.ok(!hiddenIn(one, HOME_CARDS).includes('card.hacards'));
  const old = prof({hidden: {[HOME_CARDS]: ['card.hacards']}});
  assert.deepEqual(old.hidden[HOME_CARDS].sort(), ['card.ha~ca', 'card.ha~cb', 'card.ha~cc', 'card.ha~cd', 'card.hacards'].sort(), 'hidden before 5.0: each hidden, 4.x still sees the one card hidden');
  assert.deepEqual(hiddenIn(old, HOME_CARDS).sort(), HA.map(k => `card.${k}`).sort(), 'the marker is never listed as hidden');
  const shown = prof(hidePatch(old, HOME_CARDS, 'card.ha~cc', false));
  assert.ok(showsCard(shown, 'ha~cc') && !showsCard(shown, 'ha~ca') && !shown.hidden[HOME_CARDS].includes('card.hacards'), 'one shown again: the marker goes, the rest stay hidden');
  const last = prof({haCards: [card('ca', 'Only')], hidden: {[HOME_CARDS]: ['card.ha~ca', 'card.hacards']}});
  const back = prof(hidePatch(last, HOME_CARDS, 'card.ha~ca', false));
  assert.ok(showsCard(back, 'ha~ca'), 'the only card shown again stays shown (the marker doesn’t hide it again)');
  const all = prof({hidden: {[HOME_CARDS]: HA.map(k => `card.${k}`)}});
  assert.ok(all.hidden[HOME_CARDS].includes('card.hacards'), 'every one hidden by hand: 4.x hides its one card too');
  assert.ok(!prof({hidden: {[HOME_CARDS]: ['card.ha~zz']}}).hidden[HOME_CARDS]?.includes('card.ha~zz'), 'a card that’s gone leaves the list');
  assert.equal(renderHome(ctx(one)).includes('hac-cb'), false);
  assert.ok(haCardsSheet(ctx(one, 'mini')).includes('Internet') && !haCardsSheet(ctx(one, 'mini')).includes('Living Lights'), 'Compact and Mini’s popup leaves it out too');
  assert.match(hiddenSheet(ctx(one), HOME_CARDS), /<span>Living Lights<\/span>/, 'Hidden lists it by name');
});

test('the menu: Move up and down pass the card beside it in its column; Move and Hide only this card', () => {
  assert.ok(INDEX.includes('_haHomeMove(ctx, key)') && INDEX.includes("html = haMenuSheet(ctx, {...s, ...this._haHomeMove(ctx, s.id)})"));
  const menu = haMenuSheet(ctx(prof({})), {id: 'ha~cb', up: 'Internet', down: 'Hot Water', arrange: true});
  assert.ok(menu.includes('Above Internet') && menu.includes('Below Hot Water') && menu.includes('data-act="home-arrange"'));
  assert.ok(menu.includes('data-id="card.ha~cb"') && menu.includes('Only this card'));
  assert.equal(homeCardName(ctx(prof({})), 'ha~cc'), 'Hot Water');
});

test('layouts: portrait gives each card a grid row; a phone shows each; Compact and Mini keep their fixed Home', () => {
  const p = prof({});
  assert.match(homeAreas(homeArrangement(p, 'portrait').filter(id => hasCard(ctx(p, 'portrait'), id))), /"ha-ca ha-ca" "ha-cb ha-cb" "ha-cc ha-cc" "ha-cd ha-cd"/);
  assert.match(renderHome(ctx(p, 'portrait')), /grid-area:ha-cd/);
  assert.match(renderPhoneHome(ctx(p, 'phone')), /hac-ca[^]*hac-cd/);
  assert.doesNotMatch(renderHome(ctx(p, 'compact')), /data-hacard/);
  assert.match(renderHome(ctx(p, 'compact', {layout: {name: 'compact', width: 1400, height: 900}})), /cmp-left[^]*a-hacards[^]*hac-ca/, 'a tall Compact: under the room, as before');
});

test('Settings → Home Page: a switch for each card, in the standard order where the one card was', () => {
  const html = deep({...ctx(prof({hidden: {[HOME_CARDS]: ['card.ha~cb']}})), layout: {name: 'wide', width: 1280, height: 800, zoom: 1}}, 'home');
  for (const k of HA) assert.ok(html.includes(`data-id="card.${k}"`), k);
  assert.ok(html.indexOf('data-key="hcs-ha~ca"') < html.indexOf('data-key="hcs-ha~cd"'));
  assert.match(html, /data-act="unhide-item" data-sec="home-cards" data-id="card.ha~cb"/);
  assert.doesNotMatch(html, /data-id="card.hacards"/);
});

test('per display, and through export and import, with nothing lost', () => {
  const p = prof({homeLayout: {wide: [['clock', 'glance', 'agenda', 'people', 'ha~cc'], ['room', 'media', 'chores', 'todo'], ['status', 'camera', 'shades', 'energy', 'sports', 'sc', 'ha~ca', 'ha~cb', 'ha~cd', 'hacards']]}, hidden: {[HOME_CARDS]: ['card.ha~cd']}});
  const file = readSettings(exportSettings(p, {version: '5.0.0'})).file;
  const back = planImport(file, prof({haCards: []}), {area: () => true, entity: () => true, device: () => true}).profile;
  assert.deepEqual(back.homeLayout, p.homeLayout);
  assert.deepEqual(back.hidden[HOME_CARDS], p.hidden[HOME_CARDS]);
  assert.ok(!('homeLayout' in Object.fromEntries(['seen', 'usedAt', 'interactedAt', 'learned', 'deviceName', 'name', 'effects', 'perf', 'rest'].map(k => [k, 1]))), 'the arrangement is the display’s, not the device’s');
});
