// Punch list 54: an automation opens a page on a display, through a helper the display follows or ?page= in the address.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeProfile, defaultProfile, namedPage} from '../src/core/profiles.js';

const tablet = normalizeProfile({...defaultProfile('d1'), coversName: 'blinds'});

test('a page is named by its key or its name on this display, any case, and only while it’s on', () => {
  assert.equal(namedPage('security', tablet), 'security');
  assert.equal(namedPage(' Climate ', tablet), 'climate');
  assert.equal(namedPage('BLINDS', tablet), 'covers', 'the shades page by this display’s name for it');
  assert.equal(namedPage('covers', tablet), 'covers');
  for (const v of ['', 'none', 'unknown', null, undefined, 'settings']) assert.equal(namedPage(v, tablet), null, String(v));
  const off = normalizeProfile({...tablet, services: tablet.services.filter(k => k !== 'security')});
  assert.equal(namedPage('security', off), null, 'a page switched off on this display');
  assert.equal(namedPage('home', off), 'home');
});

test('the helper is kept per display: an input_select or input_text, nothing else', () => {
  assert.equal(defaultProfile('x').pageHelper, null, 'off unless chosen, so updated displays behave the same');
  assert.equal(normalizeProfile({pageHelper: 'input_select.tablet_page'}).pageHelper, 'input_select.tablet_page');
  assert.equal(normalizeProfile({pageHelper: 'input_text.tablet_page'}).pageHelper, 'input_text.tablet_page');
  assert.equal(normalizeProfile({pageHelper: 'light.kitchen'}).pageHelper, null);
});

test('the dashboard follows only a change of the helper, closes Clock Mode, and reads ?page= when it opens', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const follow = src.slice(src.indexOf('  _followPageHelper(before) {'), src.indexOf('  /** Notes the device this display is open on'));
  assert.match(follow, /now\.state === before\?\.\[id\]\?\.state/, 'only a change');
  assert.match(follow, /this\._closeClock\(\)/);
  assert.match(follow, /this\._lastTouch = Date\.now\(\)/, 'Return to Default Page counts from then');
  assert.match(src, /get\('page'\)/);
  assert.match(src, /this\._view = this\._askedPage\(\) \|\| startPage\(this\._profile\)/);
});
