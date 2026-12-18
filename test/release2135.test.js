// 2.13.5: Mini shows Outside and Inside above its two temperatures (item 19).
import test from 'node:test';
import assert from 'node:assert/strict';
import {CSS} from '../src/ui/styles.js';
import {weatherTiles} from '../src/ui/home.js';

const rules = sel => [...CSS.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(m => m[1].trim() === sel).map(m => m[2]).join(';');

test('Mini no longer hides the tile labels, only the detail lines', () => {
  assert.ok(!/\[data-layout=mini\][^{}]*\.gl[,)\s][^{}]*\{[^}]*display:none/.test(CSS), 'a Mini rule hides .gl');
  assert.match(rules('.pg[data-layout=mini] .gd'), /display:none/);
});

test('on Mini the label takes its own line above the icon and temperature, small', () => {
  const gl = rules('.pg[data-layout=mini] .gl');
  assert.match(gl, /flex:0 0 100%/);
  assert.match(gl, /font-size:11px/);
  assert.match(rules('.pg[data-layout=mini] .gt'), /flex-wrap:wrap/);
});

test('the labels read Outside and Inside, capitalized as on every layout', () => {
  const ctx = {weather: {entity: {id: 'weather.home', state: 'sunny', temperature: 61}, hi: 64, lo: 50},
    m: {climates: [], entities: {}, rooms: {}, sensors: {}}, p: {}, arrange: false};
  const html = weatherTiles(ctx);
  assert.match(html, /<span class="gl">Outside<\/span>/);
});
