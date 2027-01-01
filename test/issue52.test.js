// GitHub #52: Home's Home Assistant cards in order, by Move up/down and by dragging.
import test from 'node:test';
import assert from 'node:assert/strict';
import {haMenuSheet, haCardsHome} from '../src/ui/hacards.js';
import {arrangeBar} from '../src/ui/arrange.js';

const p = {haCards: [{id: 'ca', name: 'A', yaml: 'type: x'}, {id: 'cp', name: 'P', yaml: 'type: x', page: 'p1'}, {id: 'cb', name: 'B', yaml: 'type: x'}], haPages: [{id: 'p1', name: 'Pg'}], hidden: {}};
const ctx = (arrange = null) => ({p, m: {rooms: {}, floors: [], entities: {}}, arrange});

// Since 5.0 (item 229) each is a Home card of its own: Move up and Move down pass the card next to it (index.js works out which, and
// passes its name as s.up / s.down), Move opens Arrange Home, and there's no drag mode inside a block any more.
test('a Home card offers Move up and Move down by its neighbors, and Move for Arrange Home', () => {
  const first = haMenuSheet(ctx(), {id: 'ha~ca', down: 'B', arrange: true}), last = haMenuSheet(ctx(), {id: 'ha~cb', up: 'A', arrange: true});
  assert.ok(!first.includes('data-v="-1"') && first.includes('data-v="1"') && first.includes('Below B'));
  assert.ok(last.includes('data-v="-1"') && !last.includes('data-v="1"') && last.includes('Above A'));
  assert.ok(first.includes('data-act="home-arrange"') && !first.includes('data-act="move" data-sec="home-ha"'));
  assert.ok(!haMenuSheet(ctx(), {id: 'ha~ca'}).includes('data-act="home-arrange"'), 'none where Home can’t be arranged (Compact, Mini)');
  assert.ok(first.includes('data-id="card.ha~ca"') && !first.includes('card.hacards'), 'Hide: only this card');
});

test('Home’s cards hold for their menu; none of them is drawn in a drag mode of its own', () => {
  const h = haCardsHome(ctx());
  assert.ok(h.includes('data-hold="ha~ca"') && !h.includes('data-section="home-ha"'));
  assert.ok(!h.includes('ha~cp'), 'a page’s card isn’t Home’s');
  assert.ok(arrangeBar(ctx('home-ha')).includes('Home Assistant cards'), 'the bar still names the section, should an old state open it');
});
