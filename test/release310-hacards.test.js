// 3.1.0, item 83: Home Assistant cards on Home. A Lovelace card the user writes in YAML, kept per display, drawn last on Classic's and a
// phone's Home and as a Tiles card; PG Dash's own small YAML reader; the card's touches are its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {isLockedAct} from '../src/core/lock.js';
import {parseYaml, readYaml} from '../src/core/yaml.js';
import {cleanHaCards, haConfig, haCustomTag, haCardName, haKey, newHaId, MAX_HA_CARDS} from '../src/core/hacards.js';
import {cardOf, cardExists, addChoices, withHaNew} from '../src/core/cardreg.js';
import {renderHome, hasCard} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {tileHtml, classicAddSheet, tileCardSheet} from '../src/ui/tiles.js';
import {haEditSheet, haMenuSheet, haCardsHome} from '../src/ui/hacards.js';
import {homeArrangement, normalizeHomeLayout} from '../src/core/homelayout.js';

const INDEX = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const st = (state, attributes = {}) => ({state, attributes});
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [{entity_id: 'light.den_lamp', area_id: 'den'}], states: {'light.den_lamp': st('on', {friendly_name: 'Den Lamp'}), 'person.kit': st('home', {friendly_name: 'Kit'})}});
const LIGHTS = 'type: custom:mushroom-light-card\nentity: light.den_lamp';
const prof = o => normalizeProfile({...defaultProfile('d'), room: 'den', ...o});
const ctx = (p, layout = 'wide', more = {}) => ({m, p, now: new Date(2026, 11, 23, 9, 0), use24: false, arrange: null, events: [], states: {}, issues: [], timers: [],
  alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: layout, width: 1280, height: 800}, weather: null, kioskName: null, watchCleared: {}, ...more});
const two = {haCards: [{id: 'c1', name: 'Lamp', yaml: LIGHTS}, {id: 'c2', name: '', yaml: 'type: entities\ntitle: Den\nentities:\n  - light.den_lamp'}]};

test('the YAML reader reads what card configs use', () => {
  assert.deepEqual(parseYaml(`type: vertical-stack   # a comment
cards:
  - type: custom:mushroom-template-card
    primary: '{{ states("sensor.t") }} it''s'
    tap_action: {action: navigate, navigation_path: /lovelace/0}
  - type: markdown
    content: |
      # Hi
      two
  - - a
    - "b: c"
grid_options:
  columns: 6
  rows: 2.5
list: [1, true, null, ~, "x, y"]
multi: [
  one, two
]
folded: >-
  a
  b
entities:
- light.a
- entity: light.b
  name: B
off: false
url: http://homeassistant.local:8123/x`), {
    type: 'vertical-stack',
    cards: [{type: 'custom:mushroom-template-card', primary: '{{ states("sensor.t") }} it\'s', tap_action: {action: 'navigate', navigation_path: '/lovelace/0'}},
      {type: 'markdown', content: '# Hi\ntwo\n'}, ['a', 'b: c']],
    grid_options: {columns: 6, rows: 2.5}, list: [1, true, null, null, 'x, y'], multi: ['one', 'two'], folded: 'a b',
    entities: ['light.a', {entity: 'light.b', name: 'B'}], off: false, url: 'http://homeassistant.local:8123/x'});
  assert.deepEqual(parseYaml('{"type": "button", "entity": "light.a"}'), {type: 'button', entity: 'light.a'}, 'JSON too');
  assert.deepEqual(parseYaml('---\ntype: x\nempty:\nquoted: "a\\nb"'), {type: 'x', empty: null, quoted: 'a\nb'});
});

test('what it can’t read says which line and why', () => {
  assert.deepEqual(readYaml('type: x\n\tentity: y'), {error: 'Use spaces to indent, not tabs', line: 2});
  assert.deepEqual(readYaml('type: x\n  entity: y'), {error: 'This line is indented more than the one above it', line: 2});
  assert.equal(readYaml('type: x\nbase: &a 1').line, 2);
  assert.match(readYaml('type: x\nother: *a').error, /aren’t supported/);
  assert.match(readYaml('type: x\nlist: [a, b').error, /isn’t closed/);
  assert.match(readYaml("type: 'x").error, /quote/);
  assert.match(readYaml('type: x\n---\ntype: y').error, /one card/);
  assert.match(haConfig('type:x').error, /space after its colon/);
});

test('a card needs a type; custom: types name their element; never PG Dash inside itself', () => {
  assert.deepEqual(haConfig(LIGHTS), {config: {type: 'custom:mushroom-light-card', entity: 'light.den_lamp'}});
  assert.match(haConfig('').error, /starting with type:/);
  assert.match(haConfig('entity: light.a').error, /Start with type:/);
  assert.match(haConfig('- a').error, /key: value/);
  assert.match(haConfig('type: custom:pg-dash-next').error, /itself/);
  assert.equal(haCustomTag({type: 'custom:mushroom-light-card'}), 'mushroom-light-card');
  assert.equal(haCustomTag({type: 'entities'}), null);
  assert.equal(haCardName({name: 'Mine'}, {type: 'entities'}), 'Mine');
  assert.equal(haCardName({name: ''}, {type: 'entities', title: 'Den'}), 'Den');
  assert.equal(haCardName({name: ''}, {type: 'custom:mini-graph-card'}), 'Mini graph');
});

test('kept per display, cleaned, and carried in an export', () => {
  assert.deepEqual(defaultProfile('d').haCards, []);
  const p = normalizeProfile({...defaultProfile('d'), haCards: [{id: 'c1', name: '  Lamp ', yaml: LIGHTS}, {id: 'c1', yaml: 'dup'}, {id: 'BAD!', yaml: 'x'}, {id: 'c2'}, 'junk']});
  assert.deepEqual(p.haCards, [{id: 'c1', name: 'Lamp', yaml: LIGHTS}]);
  assert.equal(cleanHaCards(Array.from({length: 20}, (_, i) => ({id: `c${i}`, yaml: 'type: x'}))).length, MAX_HA_CARDS);
  assert.equal(newHaId([{id: 'c0'}], (k => () => [0, 0.5][k++])(0)), `c${Math.floor(0.5 * 36 ** 5).toString(36)}`);
  const back = planImport(readSettings(exportSettings(prof(two), {version: '3.1.0'})).file, prof({}), {area: () => true, entity: () => true});
  assert.deepEqual(back.profile.haCards, two.haCards, 'an import brings them');
});

// 3.1.2 moved them as one card; since 5.0 (item 229) each is a card of its own, and they start where that one card did.
test('Classic: the cards start last, in the last column, each a card of its own (5.0); hidden one by one', () => {
  const html = renderHome(ctx(prof(two)));
  const cols = html.split('<div class="col">');
  assert.match(cols[cols.length - 1], /data-stable="hac-c1"[^]*data-stable="hac-c2"/, 'in the last column, in their saved order');
  assert.match(html, /<section class="card hacard a-ha" data-hold="ha~c1" data-sec="home-ha" data-key="hac-c1" data-stable="hac-c1"/);
  assert.match(html, /class="ha-host" data-hacard="ha~c1" data-keep/);
  assert.doesNotMatch(html, /a-hacards/, 'no block around them');
  assert.deepEqual(homeArrangement(prof(two), 'wide')[2].slice(-3), ['ha~c1', 'ha~c2', 'hacards'], 'last in the last column, the marker after them');
  assert.deepEqual(normalizeHomeLayout({wide: [['clock', 'glance', 'agenda', 'people'], ['room', 'media', 'hacards'], ['status', 'camera', 'shades', 'energy', 'sports', 'sc']]}).wide[1], ['room', 'media', 'chores', 'todo', 'hacards'], 'moved to the middle column (GitHub #23)');
  assert.doesNotMatch(renderHome(ctx(prof({}))), /hacard/, 'none: nothing drawn');
  assert.doesNotMatch(renderHome(ctx(prof({...two, hidden: {'home-cards': ['card.hacards']}}))), /data-hacard/, 'hidden as one card before 5.0: each stays hidden');
  const one = renderHome(ctx(prof({...two, hidden: {'home-cards': ['card.ha~c1']}})));
  assert.ok(!one.includes('data-hacard="ha~c1"') && one.includes('data-hacard="ha~c2"'), 'one hidden, the other still shown');
  assert.match(renderHome(ctx(prof(two), 'portrait')), /"ha-c1 ha-c1" "ha-c2 ha-c2"'[^]*grid-area:ha-c1/, 'portrait gives each its grid row');
  assert.doesNotMatch(renderHome(ctx(prof(two), 'compact')), /data-hacard/, 'Compact and Mini keep their fixed Home, as with the camera card');
  assert.ok(hasCard(ctx(prof(two)), 'ha~c1') && !hasCard(ctx(prof(two)), 'hacards'), 'the marker draws nothing');
  assert.match(renderPhoneHome(ctx(prof(two), 'phone')), /hac-c1[^]*hac-c2/, 'a phone shows them last');
});

test('the name strip holds for the menu and has a ⋯; none of it under Interface lock', () => {
  const h = haCardsHome(ctx(prof(two)));
  assert.match(h, /data-act="hacard-menu" data-id="ha~c1" data-sec="home-ha"/);
  assert.match(h, /<b>Lamp<\/b>/);
  assert.match(h, /<b>Den<\/b>/, 'no name: its title');
  assert.doesNotMatch(haCardsHome(ctx(prof({...two, locked: true}))), /hacard-menu/);
  const menu = haMenuSheet(ctx(prof(two)), {id: 'ha~c1'});
  for (const want of ['data-act="hacard-edit" data-id="ha~c1"', 'data-act="hacard-delete" data-id="ha~c1"', 'data-act="hacard-new"', 'data-id="card.ha~c1"']) assert.ok(menu.includes(want), want);
  assert.ok(INDEX.includes("section === 'home-ha'"), 'a hold on the strip opens it');
});

test('Add a card: Classic offers it, and Tiles puts New Home Assistant card first in Other', () => {
  assert.match(classicAddSheet(ctx(prof({})), []), /data-act="hacard-new"/);
  const groups = withHaNew(addChoices({...ctx(prof(two)), m}));
  const other = groups.find(g => g.kind === 'Other');
  assert.deepEqual(other.cards.map(x => x.id), ['ha~new', 'ha~c1', 'ha~c2']);
  assert.deepEqual(withHaNew([]).map(g => g.cards.map(x => x.id)), [['ha~new']], 'with none saved yet, Other holds only New');
  assert.ok(!addChoices(ctx(prof({}))).some(g => g.kind === 'Other'), 'the register itself lists only saved cards');
});

test('as a Tiles card: its strip and host, no tap of its own, and a menu with Edit and Delete', () => {
  const c = ctx(prof({...two, homeStyle: 'tiles'}));
  assert.equal(cardOf('ha~c1', m).id, 'hacard');
  assert.ok(cardExists('ha~c1', c));
  assert.ok(!cardExists('ha~gone', c), 'a deleted card draws nothing');
  const t = tileHtml(c, {card: 'ha~c1', size: 'l'}, '0:3');
  assert.match(t, /class="card tt tt-l tt-ha/);
  assert.match(t, /data-hold="ha~c1" data-sec="tiles:0:3"/);
  assert.doesNotMatch(t.slice(0, t.indexOf('>')), /data-act=/, 'a tap is the card’s own');
  assert.match(t, /data-act="hacard-menu" data-id="ha~c1" data-sec="tiles:0:3"/);
  const menu = tileCardSheet(c, {id: 'ha~c1'});
  assert.match(menu, /<h2>Lamp<\/h2>/);
  assert.match(menu, /data-act="hacard-edit"/);
});

test('the editor: name, YAML, the error with its line, and a preview only of YAML that reads', () => {
  const blank = haEditSheet(ctx(prof({})), {id: null, name: '', yaml: 'type: ', shown: null});
  assert.match(blank, /A Home Assistant card/);
  assert.match(blank, /data-act="hacard-save"[^>]*>[^]*Add to Home/);
  assert.doesNotMatch(blank, /ha-err|data-hacard="draft"/);
  const bad = haEditSheet(ctx(prof({})), {id: null, name: '', yaml: 'type: x\n  y: 1', shown: 'type: x\n  y: 1'});
  assert.match(bad, /Line 2: This line is indented more/);
  assert.doesNotMatch(bad, /data-hacard="draft"/);
  const good = haEditSheet(ctx(prof(two)), {id: 'c1', name: 'Lamp', yaml: LIGHTS, shown: LIGHTS});
  assert.match(good, /Edit card/);
  assert.match(good, /data-hacard="draft"/);
  assert.match(good, /safety questions don’t cover these cards/);
  assert.ok(good.includes('custom:mushroom-light-card\nentity: light.den_lamp</textarea>'), 'the YAML as typed');
});

test('adding, editing and deleting are locked; the card’s touches never reach PG Dash’s holds', () => {
  for (const a of ['hacard-new', 'hacard-edit', 'hacard-preview', 'hacard-save', 'hacard-delete']) assert.ok(isLockedAct(a), a);
  assert.ok(!isLockedAct('hacard-menu'));
  assert.match(INDEX, /_down\(ev\) \{\n\s+if \(ev\.target\.closest\?\.\('\.ha-host'\)\) return;/);
  assert.match(INDEX, /'ll-rebuild'/, 'rebuilt when the card asks');
  assert.match(INDEX, /customElements\.whenDefined\(tag\)/, 'a card not installed yet shows itself once it is');
  assert.match(INDEX, /for \(const card of this\._haEls \|\| \[\]\) if \(card\.isConnected\) card\.hass = hass/, 'every update reaches the cards');
});
