// 2.15.6: a phone's page buttons slide when they don't all fit, with a thin indicator instead of More (item 46).
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {navIndicator, phoneNav} from '../src/core/phone.js';
import {renderSettings} from '../src/ui/settings.js';
import {PHONE_CSS} from '../src/ui/phone-styles.js';

const settings = (p, section) => renderDeep({m: buildModel({areas: [], entities: [], states: {}}), p, now: new Date(), use24: false, section, layout: {name: 'phone', width: 390, height: 844, zoom: 1}, household: {hidden: []}, states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: []});

test('item 46: scrolling navigation is on for new displays and for every display that updates', () => {
  assert.equal(defaultProfile('d').navScroll, true);
  const old = {...defaultProfile('d')}; delete old.navScroll;   // saved before 2.15.6
  assert.equal(normalizeProfile(old).navScroll, true);
  assert.equal(normalizeProfile({...old, navScroll: false}).navScroll, false, 'switched back: stays off');
  assert.equal(normalizeProfile({...old, navScroll: 'yes'}).navScroll, true);
});

test('item 46: the choice is exported and comes back', () => {
  const p = normalizeProfile({...defaultProfile('d'), navScroll: false});
  const has = {entity: () => true, device: () => true, area: () => true};
  assert.equal(planImport(readSettings(exportSettings(p, {version: '2.15.6'})).file, normalizeProfile(defaultProfile('e')), has).profile.navScroll, false);
});

test('item 46: the switch is in Settings → Layout & Pages (This Device until punch list 60), and Pages says how the bar behaves', () => {
  const on = normalizeProfile(defaultProfile('d')), off = {...on, navScroll: false};
  assert.match(settings(on, 'navigation'), /data-k="navScroll" data-v="false"[^>]*aria-checked="true"/);
  assert.match(settings(on, 'navigation'), /Scrolling dock/);
  assert.match(settings(off, 'navigation'), /rest are under More/);
  assert.doesNotMatch(settings(on, 'device'), /navScroll/);
  assert.doesNotMatch(settings(on, 'navigation'), /under More/);
  assert.match(settings(off, 'navigation'), /over five, the rest go under More/);
});

test('item 46: the indicator: length is how much fits, place is where you are', () => {
  assert.deepEqual(navIndicator({pos: 0, size: 360, all: 360}), {start: 0, width: 1, flag: null}, 'everything fits');
  const a = navIndicator({pos: 0, size: 360, all: 720});
  assert.equal(a.width, 0.5); assert.equal(a.start, 0);
  const z = navIndicator({pos: 360, size: 360, all: 720});
  assert.equal(z.start, 0.5, 'at the end the thumb touches the end');
  assert.equal(navIndicator({pos: 0, size: 100, all: 1000}).width, 1 / 6, 'never shorter than a sixth');
  assert.ok(navIndicator({pos: 900, size: 100, all: 1000}).start <= 1 - 1 / 6 + 1e-9);
});

test('item 46: a page out of view that needs attention marks its end', () => {
  const at = pos => navIndicator({pos, size: 360, all: 648, flagged: [[504, 72]]}).flag;
  assert.equal(at(0), 'end');
  assert.equal(at(288), null, 'in view');
  assert.equal(navIndicator({pos: 288, size: 360, all: 648, flagged: [[0, 72], [216, 72]]}).flag, 'start');
  assert.equal(navIndicator({pos: 100, size: 360, all: 648, flagged: [[0, 72], [504, 72]]}).flag, 'both');
});

test('item 46: the bar keeps its size, and off keeps More', () => {
  assert.match(PHONE_CSS, /\.navscroll>\.navbtn\{flex:0 0 20%/, 'each button a fifth of the bar, as with five');
  assert.match(PHONE_CSS, /\.navind\{[^}]*position:absolute[^}]*height:3px/, 'the indicator sits in the padding, out of the flow');
  const nine = Array.from({length: 9}, (_, i) => [`p${i}`, `P${i}`, 'x']);
  assert.equal(phoneNav(nine).bar.length, 4);
  assert.equal(phoneNav(nine).more.length, 5);
});

test('item 46: a phone opens Clock Mode from Home (since 3.0.6 its PG button, which starts the screen saver by default)', async () => {
  const {renderPhoneHome} = await import('../src/ui/phone.js');
  assert.equal(typeof renderPhoneHome, 'function');
  const src = (await import('node:fs')).readFileSync(new URL('../src/ui/phone.js', import.meta.url), 'utf8');
  assert.match(src, /pgButton\(ctx\.m, p, ctx\.tabs, \{cls: 'ph-pg'/);
});
