// 3.11.0: Settings → About tidy-ups (items 148 to 154), the Dock's name (was "navigation"), and the Dock's swipe (item 155).
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {updateStatus} from '../src/core/selfupdate.js';
import {updateCard, githubCard, supportCard, renderSettings} from '../src/ui/settings.js';
import {PHONE_CSS} from '../src/ui/phone-styles.js';
import {CSS} from '../src/ui/styles.js';

const ent = (latest = 'v2.45.0') => ({'update.pg_dash_next': {state: latest === 'v2.44.0' ? 'off' : 'on', attributes: {friendly_name: 'PG Dash (Next)', installed_version: 'v2.44.0', latest_version: latest, supported_features: 23}}});
const card = states => updateCard({p: {updateNotice: true}, version: '2.44.0', updStatus: updateStatus(states), updCheck: null, admin: true});
const settings = (p, section) => renderDeep({m: buildModel({areas: [], entities: [], states: {}}), p, now: new Date(), use24: false, section, layout: {name: 'phone', width: 390, height: 844, zoom: 1}, household: {hidden: []}, states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: []});

test('148 to 150: Review Changes, Update notice on Home Page, and no Look again', () => {
  for (const html of [card(ent()), card(ent('v2.44.0'))]) {
    assert.match(html, /data-act="more" data-id="update.pg_dash_next">[\s\S]*?Review Changes<\/button>/, '148: same button, new name');
    assert.doesNotMatch(html, /Open in Home Assistant|Look again/);
    assert.match(html, /Update notice on Home Page/);
  }
  assert.match(card(ent('v2.44.0')), /Check for updates/, 'Check for updates (4.1.0: Check now) stays while there’s nothing newer');
});

test('151: Help is just Dashboard Tutorial with Start', () => {
  const html = settings(normalizeProfile(defaultProfile('d')), 'about');
  assert.match(html, /<b>Dashboard Tutorial<\/b><\/div><button class="chip" data-act="lesson-open-again">/);
  assert.doesNotMatch(html, /pretend lamp/);
});

test('152 and 153: GitHub’s buttons beside the description, one line of three on a phone', () => {
  const html = githubCard();
  assert.match(html, /<div class="set-row gh-row"><div><b>PG Dash on GitHub<\/b>[\s\S]*<div class="set-links gh-links">/, 'the buttons are in the description’s row');
  assert.equal((html.match(/class="chip"/g) || []).length, 4, 'three for GitHub, one for the website (234)');
  assert.match(CSS, /\.gh-links\{margin:0;flex-wrap:nowrap;gap:6px\}/);
  assert.match(PHONE_CSS, /\.pg\[data-layout=phone\] \.gh-links\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(PHONE_CSS, /\.pg\[data-layout=phone\] \.gh-long\{display:none\}/, 'Open on GitHub is just GitHub on a phone');
});

test('154: Ko-fi and Patreon buttons in their own look, drawn inline, centered', () => {
  const html = supportCard();
  assert.match(html, /<div class="sup-links"><a class="sup-btn kofi" href="https:\/\/ko-fi\.com\/powergeektech" target="_blank" rel="noopener"><svg[^>]*aria-hidden="true">[\s\S]*?<\/svg>Support me on Ko-fi<\/a>/);
  assert.match(html, /<a class="sup-btn patreon" href="https:\/\/www\.patreon\.com\/c\/powergeektech" target="_blank" rel="noopener"><svg[\s\S]*?<\/svg>Become a member<\/a>/);
  assert.doesNotMatch(html, /<img|https?:\/\/[^"]*\.(png|svg|js)/, 'no outside pictures or scripts');
  assert.match(CSS, /\.sup-links\{display:flex;flex-wrap:wrap;justify-content:center/);
  assert.match(CSS, /\.sup-btn\.kofi\{background:#72a5f2;color:#202020\}/);
});

test('the Dock: its settings call it the Dock', () => {
  const html = settings(normalizeProfile(defaultProfile('d')), 'navigation');
  assert.match(html, /Dock position – Portrait/); assert.match(html, /Dock position – Landscape/); assert.match(html, /Scrolling dock/);
  assert.doesNotMatch(html, /Navigation position|Scrolling navigation/);
  for (const f of ['SETTINGS.md', 'PHONES.md']) assert.doesNotMatch(readFileSync(new URL(`../docs/${f}`, import.meta.url), 'utf8'), /Navigation position|Scrolling navigation/, f);
});

test('157: explanations are shorthand, and the safety points stay', () => {
  const p = normalizeProfile(defaultProfile('d')), dev = settings(p, 'device'), sec = settings(p, 'security');
  assert.match(dev, /Stops moving, renaming, hiding and adding · everything still works · isn’t security: anyone can turn it off/);
  assert.match(dev, /In hold menus and lists, e\.g\. light\.kitchen_island · tap to copy/);
  assert.doesNotMatch(dev, /to tell devices apart when troubleshooting/);
  assert.match(sec, /Asks first: unlock, open the garage, arm, disarm/);
  assert.match(settings(p, 'navigation'), /Drag [\s\S]*to reorder · switch to turn a page on or off · off pages keep their place/);
  assert.doesNotMatch(settings(p, 'covers'), /\(also Calendar/, 'a note from the proposal never reaches the page');
});

test('156: two columns on wide panes, tighter on short screens, phone controls beside their names when they fit', () => {
  assert.match(CSS, /\.set-pane\{container-type:inline-size\}/);
  assert.match(CSS, /@container \(min-width:1200px\)\{\.set-pane \.set-col\{display:block;columns:2/);
  assert.match(CSS, /\.set-pane \.set-col>\*\{break-inside:avoid/);
  assert.match(CSS, /@media \(max-height:820px\)\{\.pg:not\(\[data-layout=phone\]\) \.settings-v \.page-h/);
  assert.match(PHONE_CSS, /\.pg\[data-layout=phone\] \.set-row>div:first-child\{min-width:0;flex:1 1 110px\}/);
  const home = settings(normalizeProfile(defaultProfile('d')), 'home');
  const card = home.slice(home.indexOf('data-key="home-style"'), home.indexOf('</section>', home.indexOf('data-key="home-style"')));
  assert.match(card, /data-key="layout-home"/, 'Page layout is in the Home style card, not a card of its own');
});
