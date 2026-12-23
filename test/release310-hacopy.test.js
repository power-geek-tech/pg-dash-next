// 3.1.0, item 86: Home Assistant cards, Copy from a dashboard. The dashboards, one dashboard's cards view by view (sections too), and
// a picked card's YAML in the editor, written so PG Dash's own reader gives back the same config.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseYaml, writeYaml} from '../src/core/yaml.js';
import {haDashboards, haDashMessage, haDashCards, haCopyYaml, haConfig} from '../src/core/hacards.js';
import {haEditSheet, haCopySheet} from '../src/ui/hacards.js';
import {isLockedAct} from '../src/core/lock.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';

const INDEX = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const MOCK = fs.readFileSync(new URL('../demo/mock-ha.js', import.meta.url), 'utf8');
const ctx = {p: normalizeProfile(defaultProfile('d'))};

test('the YAML writer gives back what it was given', () => {
  const cfgs = [
    {type: 'entities', title: 'Lights: front', entities: ['light.a', {entity: 'light.b', name: 'Bee # x'}], state_color: true},
    {type: 'custom:mushroom-template-card', primary: "{{ states('x') }}", content: 'one\ntwo\n', n: '12', e: '', t: 'true', nest: {a: [[1, 2], {b: null}], c: {}}, d: [], k: '- dash', q: "it's", 'odd key': 1, colon: 'a: b', hash: 'a #b', y: 'yes'},
    {type: 'vertical-stack', cards: [{type: 'tile', entity: 'light.x', features: [{type: 'light-brightness'}]}, {type: 'markdown', content: '  indented\nx'}]},
    {type: 'grid', columns: 2.5, square: false, neg: -3, cards: []},
  ];
  for (const c of cfgs) assert.deepEqual(parseYaml(writeYaml(c)), c);
  assert.equal(writeYaml({type: 'tile', entity: 'light.a'}), 'type: tile\nentity: light.a\n');
  assert.match(writeYaml(cfgs[0]), /^entities:\n- light\.a\n- entity: light\.b\n {2}name: "Bee # x"$/m);
  assert.match(writeYaml(cfgs[1]), /content: \|\n {2}one\n {2}two/);
});

test('the dashboards: the default one first, then the rest by title', () => {
  const d = haDashboards([{url_path: 'zed', title: 'Zed', mode: 'storage'}, {url_path: 'abc', title: 'Alpha', mode: 'yaml'}, {title: 'no path'}, null]);
  assert.deepEqual(d.map(x => [x.path, x.title, x.mode]), [[null, 'Overview', 'storage'], ['abc', 'Alpha', 'yaml'], ['zed', 'Zed', 'storage']]);
  assert.deepEqual(haDashboards('nope').map(x => x.path), [null]);
  assert.deepEqual(haDashMessage(null), {type: 'lovelace/config', force: false});
  assert.deepEqual(haDashMessage('abc'), {type: 'lovelace/config', url_path: 'abc', force: false});
});

test('a dashboard’s cards: view by view, sections counted in, PG Dash left out, strategies said', () => {
  const r = haDashCards({views: [
    {title: 'Home', cards: [{type: 'tile', entity: 'light.a', name: 'Lamp'}, {type: 'custom:pg-dash-next'}, {type: 'vertical-stack', cards: [{type: 'markdown'}, {type: 'tile'}]}, 'junk', {no: 'type'}]},
    {path: 'out', sections: [{cards: [{type: 'entities', title: 'Yard', entities: ['light.y', 'light.z']}]}, null]},
    {title: 'Empty', cards: []},
    {title: 'Auto', strategy: {type: 'areas'}}]});
  assert.equal(r.strategy, false);
  assert.deepEqual(r.views.map(v => [v.view, v.strategy, v.cards.map(c => [c.n, c.name, c.type, c.what])]), [
    ['Home', false, [[0, 'Lamp', 'tile', 'light.a'], [1, 'Vertical stack', 'vertical-stack', '2 cards inside']]],
    ['out', false, [[2, 'Yard', 'entities', '2 entities']]],
    ['Auto', true, []]]);
  assert.equal(r.all[1].type, 'vertical-stack');
  assert.equal(haDashCards({strategy: {type: 'original-states'}}).strategy, true);
  assert.deepEqual(haDashCards(null).views, []);
});

test('a copied card reads back in the editor as the same card', () => {
  const cfg = {type: 'custom:button-card', entity: 'light.a', tap_action: {action: 'toggle'}, styles: {card: [{height: '80px'}]}, name: '[[[ return "x: y" ]]]'};
  assert.deepEqual(haConfig(haCopyYaml(cfg)).config, cfg);
});

test('the picker: loading, the list, a dashboard’s cards, and its messages', () => {
  const back = {type: 'hacard-edit', yaml: 'type: ', name: ''};
  assert.match(haEditSheet(ctx, {id: null, name: '', yaml: 'type: ', shown: null}), /data-act="hacard-copy"[^>]*>.*Copy from a dashboard/);
  assert.match(haCopySheet(ctx, {dashes: null, back}), /Loading the dashboards/);
  assert.match(haCopySheet(ctx, {dashes: 'error', back}), /didn’t give the list/);
  const list = haCopySheet(ctx, {dashes: haDashboards([{url_path: 'tab', title: 'Tablet', mode: 'yaml'}]), back});
  assert.match(list, /data-act="hacard-copy-dash" data-v="" data-name="Overview"/);
  assert.match(list, /data-v="tab" data-name="Tablet".*Written in YAML/);
  const cards = haDashCards({views: [{title: 'Home', cards: [{type: 'tile', entity: 'light.a'}]}]});
  const open = haCopySheet(ctx, {dashes: [], path: 'tab', title: 'Tablet', cards, back});
  assert.match(open, /aria-label="All dashboards"/);
  assert.match(open, /data-act="hacard-copy-pick" data-v="0".*tile · light\.a/);
  assert.match(haCopySheet(ctx, {path: null, title: 'Overview', cards: null}), /Loading its cards/);
  assert.match(haCopySheet(ctx, {path: null, title: 'Overview', cards: {views: [], all: [], strategy: true}}), /makes this dashboard by itself/);
  assert.match(haCopySheet(ctx, {path: null, title: 'Overview', cards: {error: 'Nope'}}), /Nope/);
});

test('copying is locked, goes back to the editor with the YAML and a preview, and the demo answers it', () => {
  for (const a of ['hacard-copy', 'hacard-copy-dash', 'hacard-copy-pick']) assert.ok(isLockedAct(a), a);
  assert.match(INDEX, /type: 'lovelace\/dashboards\/list'/);
  assert.match(INDEX, /this\._sheet = \{\.\.\.s\.back, yaml, shown: yaml, err: null\}/);
  assert.match(INDEX, /config_not_found/);
  assert.match(MOCK, /'lovelace\/dashboards\/list':/);
  assert.match(MOCK, /'lovelace\/config':/);
});
