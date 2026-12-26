// 3.7.0, item 119: pages of Home Assistant cards made on the display (the idea from solacedesigns/pg-dash-next's custom_pages).
import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanHaCards, cleanHaPages, homeHaCards, pageHaCards, MAX_HA_CARDS, MAX_HA_PAGES} from '../src/core/hacards.js';
import {defaultProfile, normalizeProfile, orderedPages, enabledPages, hasService, startPage} from '../src/core/profiles.js';
import {cardPageView, ownPageSheet, haMenuSheet, HA_PAGE_NOTES} from '../src/ui/hacards.js';
import {isLockedAct} from '../src/core/lock.js';

const yaml = 'type: entities';
const prof = extra => normalizeProfile({...defaultProfile('d1'), haPages: [{id: 'pnet', name: 'Network', icon: 'bolt'}], ...extra}, 'd1');

test('pages are cleaned: ids, names, icons, at most six', () => {
  assert.deepEqual(cleanHaPages([{id: 'pa', name: '  ', icon: 'nope'}, {id: 'pa', name: 'Twice'}, {id: 'Bad!', name: 'x'}, {id: 'pb', name: 'Lab', icon: 'sun', off: true}]),
    [{id: 'pa', name: 'My page', icon: 'layout'}, {id: 'pb', name: 'Lab', icon: 'sun', off: true}]);
  assert.equal(cleanHaPages(Array.from({length: 9}, (_, i) => ({id: `p${i}`, name: 'P'}))).length, MAX_HA_PAGES);
});

test('cards keep their page, a card of a gone page goes, and Home and each page hold twelve', () => {
  const many = (page, n) => Array.from({length: n}, (_, i) => ({id: `${page || 'h'}${i}`, yaml, ...(page ? {page} : {})}));
  const out = cleanHaCards([...many(null, 14), ...many('pa', 14), {id: 'gone', yaml, page: 'zz'}], ['pa']);
  assert.equal(out.filter(c => !c.page).length, MAX_HA_CARDS);
  assert.equal(out.filter(c => c.page === 'pa').length, MAX_HA_CARDS);
  assert.ok(!out.some(c => c.id === 'gone'));
  const p = {haCards: out};
  assert.equal(homeHaCards(p).length, MAX_HA_CARDS); assert.equal(pageHaCards(p, 'pa').length, MAX_HA_CARDS);
});

test('a page sits in the page list, can be switched off, ordered, and opened on', () => {
  let p = prof();
  assert.deepEqual(orderedPages(p).at(-1), ['hp-pnet', 'Network', 'bolt']);
  assert.ok(hasService(p, 'hp-pnet')); assert.ok(enabledPages(p).some(([k]) => k === 'hp-pnet'));
  p = prof({haPages: [{id: 'pnet', name: 'Network', icon: 'bolt', off: true}]});
  assert.ok(!hasService(p, 'hp-pnet')); assert.ok(!enabledPages(p).some(([k]) => k === 'hp-pnet'));
  p = prof({pageOrder: ['hp-pnet', 'home'], defaultPage: 'hp-pnet'});
  assert.equal(orderedPages(p)[0][0], 'hp-pnet');
  assert.equal(p.defaultPage, 'hp-pnet'); assert.equal(startPage(p), 'hp-pnet');
  const gone = normalizeProfile({...p, haPages: []}, 'd1');
  assert.equal(gone.defaultPage, 'home'); assert.ok(!gone.pageOrder.includes('hp-pnet'));
});

test('the page: its cards, or how to add one; no editing under Interface lock', () => {
  const p = prof({haCards: [{id: 'c1', name: 'Wi-Fi', yaml, page: 'pnet'}, {id: 'c2', name: 'Plants', yaml}]});
  const html = cardPageView({p}, p.haPages[0]);
  assert.match(html, /<h1>Network<\/h1>/); assert.match(html, /data-hacard="ha~c1"/); assert.doesNotMatch(html, /ha~c2/);
  assert.match(html, /data-act="hacard-new" data-page="pnet"/);
  const locked = cardPageView({p: {...p, locked: true}}, p.haPages[0]);
  assert.doesNotMatch(locked, /hacard-new|cpage-edit|hacard-menu/);
  assert.match(cardPageView({p: {...p, haCards: []}}, p.haPages[0]), /No cards yet/);
  assert.match(haMenuSheet({p}, {id: 'ha~c1'}), /Home Assistant card on Network/);
  for (const a of ['cpage-new', 'cpage-edit', 'cpage-save', 'cpage-delete', 'hacard-move']) assert.ok(isLockedAct(a), a);
});

test('making a page says what it comes with, and where to ask for native support', () => {
  const html = ownPageSheet({p: prof()}, {id: null, name: '', icon: 'layout'});
  for (const [lead] of HA_PAGE_NOTES) assert.ok(html.includes(lead), lead);
  assert.match(html, /github\.com\/power-geek-tech\/pg-dash-next\/issues/);
  assert.doesNotMatch(ownPageSheet({p: prof()}, {id: 'pnet', name: 'Network', icon: 'bolt'}), /They come as is/);
});
