// 3.1.0, item 74: Command Center colors the dock by position (data-n), not by page, so reordering never puts two of one color side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {numberDock} from '../src/ui/html.js';

const btn = v => `<button class="navbtn" data-act="nav" data-v="${v}"><span class="pill"></span>${v}</button>`;
const pages = ['home', 'rooms', 'climate', 'media', 'security', 'calendar', 'sports', 'shades', 'alerts'];

test('every dock button is numbered 0 to 5 in the order drawn, the logo left out', () => {
  const html = numberDock(`<button class="logo"><b>PG</b></button>${pages.map(btn).join('')}<div class="spacer"></div><button class="navbtn more"></button>`);
  const ns = [...html.matchAll(/data-n="(\d)"/g)].map(x => +x[1]);
  assert.deepEqual(ns, [0, 1, 2, 3, 4, 5, 0, 1, 2, 3]);
  assert.ok(!/class="logo"[^>]*data-n|data-n="\d" class="logo/.test(html));
  for (let i = 1; i < ns.length; i++) assert.notEqual(ns[i], ns[i - 1], 'neighbors differ');
});

test('reordering pages keeps colors by position', () => {
  const a = numberDock([...pages].reverse().map(btn).join(''));
  assert.match(a, /data-n="0" class="navbtn" data-act="nav" data-v="alerts"/);
  assert.match(a, /data-n="1" class="navbtn" data-act="nav" data-v="shades"/);
});

test('Command Center has six position colors and no page colors; black shows as white', () => {
  const css = readFileSync(new URL('../themes/command/theme.css', import.meta.url), 'utf8');
  for (let n = 0; n < 6; n++) assert.match(css, new RegExp(`navbtn\\[data-n="${n}"\\]\\{--hc:`));
  assert.doesNotMatch(css, /navbtn\[data-v=/);
  assert.match(css, /data-n="5"\]\{--hc:236,238,252\}/);
  assert.match(css, /:not\(\.alerting\)/, 'an alerting bell keeps its red');
});

test('the dock is numbered when drawn', () => {
  assert.match(readFileSync(new URL('../src/index.js', import.meta.url), 'utf8'), /rail = numberDock\(rail\);/);
});
