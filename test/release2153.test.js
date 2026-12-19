// 2.15.3: on wide displays, more cameras than fit scroll inside the camera card (GitHub issue #3).
import test from 'node:test';
import assert from 'node:assert/strict';
import {CSS} from '../src/ui/styles.js';
import {demoHouse} from '../demo/house.js';

test('wide: many cameras scroll inside their card, which keeps the page height', () => {
  const rule = CSS.match(/\.pg\[data-layout=wide\] \.security>\.cams\[data-n=many\]\{([^}]*)\}/);
  assert.ok(rule, 'the wide rule exists');
  for (const part of ['height:100%', 'min-height:0', 'overflow-y:auto']) assert.ok(rule[1].includes(part), part);
  assert.ok(CSS.indexOf(rule[0]) > CSS.indexOf('.cams[data-n=many]{'), 'after the general many-cameras rule, so it wins');
});

test('the demo can show a property with many cameras', () => {
  const cams = n => Object.keys(demoHouse(new Date(), {cams: n}).states).filter(id => id.startsWith('camera.')).length;
  assert.equal(cams(undefined), 3);
  assert.equal(cams(12), 12);
  assert.equal(cams(99), 16);
});
