// 5.1.0 fixes found on GitHub after 5.0.2.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const idx = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');

test('#85: Hide on every display, from a room’s panel, goes back to the room', () => {
  // A menu row closes its menu by one step, unless it manages the popup itself. _hideAll steps back once on its own, so it must be
  // one of those: otherwise it went back twice, past the room, to Rooms.
  const rule = idx.split('\n').find(l => l.includes("el.closest('.actions-list') && !el.classList.contains('gsw')"));
  assert.ok(rule, 'the close-on-tap rule is there');
  for (const act of ['hide-item', 'hide-all']) assert.ok(rule.includes(`'${act}'`), `${act} manages its own popup`);
  assert.match(idx, /async _hideAll\(sec, id\) \{[\s\S]*?this\._sheet = this\._sheet\?\.back \|\| null;/, 'and steps back exactly once');
});
