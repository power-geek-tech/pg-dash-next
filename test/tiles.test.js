import test from 'node:test';
import assert from 'node:assert/strict';
import {tilesFit, tileGrid, tileClass, packTiles, tileFits, suggestSwap, shownTiles, dimAxis} from '../src/core/tiles.js';

const S = {s: null, w: 's', l: 'w'}, down = (_, z) => S[z], ten = tileGrid(1168, 722, 'large');
const main = [['clock', 'l'], ['weather.home', 's'], ['climate.hall', 's'], ['agenda', 'w'], ['media_player.tv', 's'], ['media_player.kitchen', 's'], ['sports', 's'], ['people', 's']];

test('Tiles is offered from 700 pixels on the shorter side, never on a phone or Mini', () => {
  assert.ok(tilesFit({name: 'wide', width: 1280, height: 800}));
  assert.ok(tilesFit({name: 'portrait', width: 744, height: 1133}));
  assert.ok(!tilesFit({name: 'compact', width: 853, height: 533}));
  assert.ok(!tilesFit({name: 'mini', width: 960, height: 480}));
  assert.ok(!tilesFit({name: 'phone', width: 720, height: 1400}));
});
test('bigger displays hold more cards; three tile sizes', () => {
  const g = (w, h, s) => { const x = h > w ? tileGrid(w - 24, h - 174, s) : tileGrid(w - 112, h - 78, s); return [x.cols, x.rows]; };
  assert.deepEqual(['large', 'standard', 'compact'].map(s => g(1280, 800, s)), [[4, 3], [5, 4], [6, 5]], 'a 10-inch tablet: 12, 20 or 30 places');
  assert.deepEqual(['large', 'standard', 'compact'].map(s => g(800, 1280, s)), [[3, 4], [3, 6], [4, 6]]);
  assert.deepEqual(g(1133, 744, 'large'), [4, 3]);
  assert.deepEqual(g(1366, 1024, 'large'), [4, 4]);
  assert.deepEqual(g(1920, 1080, 'large'), [6, 4]);
  assert.deepEqual(g(1920, 1080, 'standard'), [8, 5]);
  assert.deepEqual(g(2194, 1234, 'large'), [7, 5]);          // 3840 × 2160 at PG Dash's own 1.75
  assert.deepEqual(g(1024, 768, 'large'), [3, 3]);            // four columns would be too narrow
  assert.deepEqual(g(1280, 800), g(1280, 800, 'standard'), 'Standard is the default');
});
test('each class of size has its own arrangement, and turning keeps it', () => {
  assert.equal(tileClass(tileGrid(1168, 722, 'large').cells), tileClass(tileGrid(776, 1106, 'large').cells));
  assert.deepEqual([12, 16, 24, 35].map(tileClass), ['s', 'm', 'l', 'xl']);
});
test('packing follows the dense grid', () => {
  assert.equal(packTiles(main, ten), 3);
  assert.equal(packTiles([...main, ['x', 's']], ten), 0);
  assert.equal(packTiles([['a', 's'], ['b', 'w'], ['c', 'w'], ['d', 's']], {cols: 3, rows: 2}), 2);
});
test('an alert borrows the last small tile, but never one that was chosen, and never a camera', () => {
  const a = shownTiles(main, ['binary_sensor.patio'], ten, down);
  assert.equal(a.tiles.at(-1).id, 'binary_sensor.patio');
  const cam = main.map((t, i) => (i === 7 ? ['camera.porch', 's', true] : t)), b = shownTiles(cam, ['binary_sensor.patio'], ten, down);
  assert.ok(b.tiles.some(t => t.id === 'camera.porch') && b.tiles.some(t => t.id === 'binary_sensor.patio'));
  const kept = shownTiles(main.map(t => [t[0], t[1], true]), ['binary_sensor.patio'], ten, down);
  assert.deepEqual([kept.waiting, kept.tiles.length], [['binary_sensor.patio'], 8]);
});
test('two alerts at most take tiles; the others wait, and none is lost', () => {
  const r = shownTiles(main, ['a', 'b', 'c'], ten, down);
  assert.equal(r.tiles.filter(t => t.came).length, 2);
  assert.deepEqual(r.waiting, ['c']);
});
test('adding to a full screen always has a place to offer', () => {
  assert.ok(!tileFits(main, 'camera.porch', 's', ten));
  assert.equal(suggestSwap(main, 'camera.porch', 's', ten), 7);
  assert.equal(suggestSwap(main, 'camera.porch', 'w', ten), 3);
  assert.equal(suggestSwap(main.slice(0, 3), 'camera.porch', 's', ten), null);
});
test('tiles that no longer fit are drawn smaller, not dropped', () => {
  const r = shownTiles([['a', 'l'], ['b', 'l'], ['c', 'l'], ['d', 'l']], [], ten, down);
  assert.equal(r.tiles.length, 4);
  assert.ok(packTiles(r.tiles.map(t => [t.id, t.size]), ten));
});
test('dimming', () => { assert.deepEqual([dimAxis('side', 3), dimAxis('auto', 1), dimAxis('auto', 3), dimAxis('up', 1)], ['side', 'side', 'up', 'up']); });
