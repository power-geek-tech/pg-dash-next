// 2.12: in the new Flat theme, what's lit is warm whatever the accent, and the Alerts button stays red on its own page.
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile} from '../src/core/profiles.js';
import {shortcutButton} from '../src/ui/home.js';
import {FLAT_CSS} from '../src/ui/flat-styles.js';

const button = e => shortcutButton({id: `${e.kind}.x`, name: 'X', available: true, ...e}, {p: defaultProfile('d'), edit: null});

test('a light that is on is marked as lit among the shortcuts; other things that are on are not', () => {
  assert.match(button({kind: 'light', on: true}), /class="sc on lit"/);
  assert.match(button({kind: 'switch', on: true}), /class="sc on"/);
  assert.match(button({kind: 'light', on: false}), /class="sc "/);
});

test('Flat draws a lit shortcut with the light color, not the accent', () => {
  assert.match(FLAT_CSS, /\.sc\.on\.lit\{background:rgba\(var\(--lit\)/);
  assert.match(FLAT_CSS, /\.sc\.on\.lit \.ic\{background:rgb\(var\(--lit\)\)/);
});

test('Flat keeps the Alerts button red on the Alerts page while something needs attention', () => {
  assert.match(FLAT_CSS, /\.navbtn\.bell\.alerting\[aria-current=page\] \.pill\{[^}]*color:var\(--bad\)/);
});
