// 5.0.3: Media's large player on a wide screen sizes its artwork so the volume stays in the card (fitBigPlayer), the News Feed included.
import test from 'node:test';
import assert from 'node:assert/strict';
import {fitBigPlayer, BP_ART_MIN, BP_ART_MAX} from '../src/ui/media.js';
import {CSS as STYLES} from '../src/ui/styles.js';

globalThis.getComputedStyle ||= () => ({paddingBottom: '20px'});
/** A card `height` px tall whose volume row ends `rest` px plus the artwork below its top. */
function fakeView({rest, height, layout = 'wide'}) {
  const props = {}, classes = new Set();
  const art = {}, vol = {getBoundingClientRect: () => ({bottom: rest + parseFloat(props['--bp-art'] || 160)})};
  const card = {
    props, classes, clientWidth: 640, clientHeight: height, dataset: {key: 'bp-media_player.tv'},
    querySelector: sel => ({'.bp-top .art': art, '.vol': vol, '.meta': {textContent: 'Now playing'}})[sel] || null,
    closest: () => ({dataset: {layout}}),
    getBoundingClientRect: () => ({bottom: height}),
    classList: {add: c => classes.add(c), remove: c => classes.delete(c)},
    style: {setProperty: (k, v) => { props[k] = v; }, removeProperty: k => { delete props[k]; }},
  };
  return {card, querySelector: () => card};
}

test('the artwork shrinks by how far the volume would reach past the card, up to its largest', () => {
  const short = fakeView({rest: 400, height: 555});
  fitBigPlayer(short);
  assert.equal(short.card.props['--bp-art'], `${555 - 20 - 400}px`);
  assert.ok(short.card.classes.has('bp-fit'));
  const tall = fakeView({rest: 400, height: 1000});
  fitBigPlayer(tall);
  assert.equal(tall.card.props['--bp-art'], `${BP_ART_MAX}px`);
  const tiny = fakeView({rest: 400, height: 450});
  fitBigPlayer(tiny);
  assert.equal(tiny.card.props['--bp-art'], `${BP_ART_MIN}px`);
});

test('only on wide, and the CSS reads the size', () => {
  const compact = fakeView({rest: 400, height: 555, layout: 'compact'});
  compact.card.classes.add('bp-fit');
  fitBigPlayer(compact);
  assert.ok(!compact.card.classes.has('bp-fit'));
  assert.equal(compact.card.props['--bp-art'], undefined);
  assert.match(STYLES, /\.pg\[data-layout=wide\] \.bigplayer\.bp-fit \.art\{width:var\(--bp-art\);height:var\(--bp-art\)\}/);
});
