import {test} from 'node:test';
import assert from 'node:assert/strict';
import {zoomTransform, zoomsHere, zoomPress, zoomOpen} from '../src/ui/zoom.js';

test('zoom: a popup starts exactly over what was tapped', () => {
  // A 760 × 400 popup centered on 1280 × 800, from a 200 × 100 tile at 40, 60.
  assert.equal(zoomTransform({x: 40, y: 60, width: 200, height: 100}, {x: 260, y: 200, width: 760, height: 400}), 'translate(-50%,-50%) translate(-500px,-290px) scale(0.2632,0.25)');
});

test('zoom: only with motion on, and never on a phone, whose popups rise from the bottom', () => {
  assert.equal(zoomsHere('on', 'wide'), true);
  assert.equal(zoomsHere('on', 'mini'), true);
  assert.equal(zoomsHere('on', 'phone'), false);
  assert.equal(zoomsHere('static', 'wide'), false);
  assert.equal(zoomsHere('off', 'wide'), false);
});

test('zoom: presses inside a popup keep its own starting point; an old press is forgotten', () => {
  const st = {}, tile = {dataset: {key: 'a'}, isConnected: true, closest: q => (q === '#sheet-root' ? null : tile), getBoundingClientRect: () => ({x: 0, y: 0, width: 10, height: 10})};
  zoomPress(st, tile, 1000);
  assert.equal(st.el, tile);
  const inside = {dataset: {}, closest: () => inside};
  zoomPress(st, inside, 1100);
  assert.equal(st.el, tile);
  assert.equal(zoomOpen(st, {}, 60000), false);   // nothing was pressed lately: an automation opened it
});
