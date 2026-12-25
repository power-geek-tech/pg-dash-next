// GitHub #34 (renaming a screen with the keyboard open), #35 (tiles keep their places; "full" only when there's no room) and #36 (Screen indicator).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {placeTiles, packTiles, tileFits, dropTile, shownTiles} from '../src/core/tiles.js';
import {cleanTiles, TILE_EDITS, pinScreen} from '../src/core/tileset.js';
import {cellAt} from '../src/ui/tiles.js';

const g54 = {cols: 5, rows: 4, cells: 20, most: 13};
// The issue's Main: two large, two wide, smalls down the right, and two free places bottom-right
const main = [['clock', 'l'], ['cam', 'l'], ['agenda', 'l'], ['tv', 'w'], ['vw', 'w'], ['a', 's'], ['b', 's']];

test('a tile with a place keeps it; the rest flow into the free places as before', () => {
  assert.deepEqual(placeTiles(main, g54), [[0, 0], [2, 0], [0, 2], [2, 2], [2, 3], [4, 0], [4, 1]]);
  const placed = [['x', 's', false, [4, 3]], ['clock', 'l']];
  assert.deepEqual(placeTiles(placed, g54), [[4, 3], [0, 0]]);
  assert.deepEqual(placeTiles([['a', 'l', false, [4, 0]]], g54), [[0, 0]], 'a place it can’t fit in is ignored');
  assert.equal(packTiles(placed, g54), 4);
});

test('#35: a card fits wherever there is room, with no cap on the number of tiles', () => {
  const many = [...main, ['c', 's'], ['d', 's'], ['e', 's'], ['f', 's'], ['g', 's'], ['h', 's']].slice(0, 9);
  assert.ok(tileFits(main, 'lock', 's', g54));
  assert.ok(tileFits(main, 'lock', 's', {...g54, most: 7}), 'beside empty places, never "full"');
  assert.ok(!tileFits(main, 'cam2', 'l', g54));
  assert.ok(tileFits(main, 'lock', 's', g54, null, [4, 3]));
  assert.ok(!tileFits(main, 'lock', 's', g54, null, [0, 0]));
  assert.equal(many.length, 9);
});

test('#35: a tapped free place puts the card there, or up and left of it for a bigger one', () => {
  assert.deepEqual(cellAt(main, 'lock', 's', g54, [4, 3]), [4, 3]);
  assert.deepEqual(cellAt([['a', 's']], 'big', 'l', g54, [4, 3]), [3, 2]);
  assert.equal(cellAt(main, 'tv2', 'w', g54, [4, 3]), null);
});

test('#35: dropping a tile moves only the tiles it covers, and never resizes one', () => {
  const sw = dropTile(main, 5, [4, 1], g54);   // a small onto the small below it: they swap
  assert.deepEqual(sw[5], [4, 1]); assert.deepEqual(sw[6], [4, 0]);
  assert.deepEqual(sw.slice(0, 5), placeTiles(main, g54).slice(0, 5), 'nothing else moves');
  const wide = dropTile(main, 4, [2, 2], g54);   // a wide onto the wide above it
  assert.deepEqual([wide[3], wide[4]], [[2, 3], [2, 2]]);
  const free = dropTile(main, 5, [4, 3], g54);   // into a free place: nothing else moves
  assert.deepEqual(free, [[0, 0], [2, 0], [0, 2], [2, 2], [2, 3], [4, 3], [4, 1]]);
  assert.equal(dropTile(main, 5, [0, 0], g54), null, 'a large tile can’t fit where a small one was: no drop');
  assert.deepEqual(dropTile(main, 0, [3, 0], g54)[0], [3, 0], 'a corner past the edge is pulled back inside');
});

test('#35: alerts take a free place, and keep the place of a tile they borrow', () => {
  const r = shownTiles(main.map(t => [t[0], t[1], false, null]), ['door'], g54, () => null);
  assert.deepEqual(r.tiles.at(-1), {id: 'door', size: 's', keep: false, came: true, at: [4, 2]});
});

test('#35: a place is saved, cleaned, and kept by every edit but a move to another screen', () => {
  const t = cleanTiles({sets: {m: [{name: 'Main', items: [{card: 'clock', size: 'l', at: [0, 0]}, {card: 'tv', size: 's', at: [9, 1]}, {card: 'x', size: 's', at: 'a'}]}]}});
  assert.deepEqual(t.sets.m[0].items, [{card: 'clock', size: 'l', at: [0, 0]}, {card: 'tv', size: 's'}, {card: 'x', size: 's'}]);
  const sc = [{id: 's1', name: 'Main', items: [{card: 'a', size: 's', at: [3, 1], keep: true}, {card: 'b', size: 's'}]}, {id: 's2', name: 'Two', items: []}];
  assert.deepEqual(TILE_EDITS.keep(sc, {screen: 0, i: 0, keep: false})[0].items[0], {card: 'a', size: 's', at: [3, 1]});
  assert.deepEqual(TILE_EDITS.move(sc, {screen: 0, i: 0, to: 1})[1].items[0], {card: 'a', size: 's', keep: true});
  assert.deepEqual(TILE_EDITS.add(sc, {screen: 0, card: 'c', size: 's', at: [4, 3]})[0].items[2], {card: 'c', size: 's', keep: true, at: [4, 3]});
  assert.deepEqual(TILE_EDITS.add(sc, {screen: 0, card: 'c', size: 's', swap: 0})[0].items[0].at, [3, 1], 'a replacement takes the place');
  assert.deepEqual(TILE_EDITS.places(sc, {screen: 0, spots: [[0, 0], null]})[0].items.map(x => x.at), [[0, 0], undefined]);
  // Earlier and Later go by reading order: b is drawn first (0,0), a after it (3,1)
  assert.deepEqual(TILE_EDITS.move(sc, {screen: 0, i: 1, by: 1, grid: g54})[0].items.map(x => x.card), ['a', 'b']);
  assert.deepEqual(pinScreen(sc, 0, g54)[0].items.map(x => x.at), [[3, 1], [0, 0]]);
});

test('#36: the screen indicator is labels, dots or none', () => {
  assert.equal(cleanTiles({}).indicator, 'labels');
  assert.equal(cleanTiles({indicator: 'dots'}).indicator, 'dots');
  assert.equal(cleanTiles({indicator: 'none'}).indicator, 'none');
  assert.equal(cleanTiles({indicator: 'big'}).indicator, 'labels');
});

test('#34: the keyboard opening keeps the layout as it was, on tablets too', () => {
  const src = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /if \(kb\) L = this\._layoutInfo;/);
  assert.match(src, /const touch = this\._layoutInfo\?\.name === 'phone' \|\| this\._hw\?\.os !== 'computer';/);
});
