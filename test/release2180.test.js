// 2.18.0: themes in their own file (item 7C), and the first one, Christmas (item 8b). A seasonal theme is Flat underneath; its
// styles and pictures load from dist/pg-dash-theme-<id>.json, beside the main file or from jsDelivr, and Flat shows until they do.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {defaultProfile, normalizeProfile, SKINS, MODE_SKINS, MOVING_SKINS} from '../src/core/profiles.js';
import {normalizeSchedule, shownSkin} from '../src/core/schedule.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {FILE_SKINS, SEASON_SKINS, THEME_OPTS, normalizeThemeOpts, themeOptsOf, themeFileUrls, themeFileCss, createThemeFiles} from '../src/core/themefile.js';
import {buildThemes} from '../scripts/themes.mjs';
import {buildModel} from '../src/core/model.js';
import {renderSettings, SKIN_INFO} from '../src/ui/settings.js';
import {isLockedAct} from '../src/core/lock.js';
import {CSS} from '../src/ui/styles.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const V = pkg.version, MAIN = 'http://ha.local:8123/hacsfiles/pg-dash-next/pg-dash-next.js?hacstag=123';
const settle = () => new Promise(r => setTimeout(r, 0));

test('7C: displays saved before 2.18 keep their theme, and Christmas has its defaults', () => {
  const old = defaultProfile('d'); delete old.themeOpts;
  const p = normalizeProfile({...old, skin: 'starship'});
  assert.equal(p.skin, 'starship');
  assert.deepEqual(p.themeOpts, {});
  assert.deepEqual(themeOptsOf(p.themeOpts, 'christmas'), {lights: 'twinkle', snow: 'off'});
  assert.deepEqual(themeOptsOf(p.themeOpts, 'flat'), {});
});

test('7C: theme settings keep only known themes, keys and values', () => {
  assert.deepEqual(normalizeThemeOpts({christmas: {lights: 'steady', snow: 'maybe', extra: 1}, nope: {a: 1}}), {christmas: {lights: 'steady'}});
  assert.deepEqual(normalizeThemeOpts('junk'), {});
  assert.deepEqual(normalizeThemeOpts(null), {});
  const p = normalizeProfile({...defaultProfile('d'), themeOpts: {christmas: {lights: 'off', snow: 'on'}}});
  assert.deepEqual(readSettings(exportSettings(p)).file.settings.themeOpts, {christmas: {lights: 'off', snow: 'on'}}, 'exported with the display');
});

test('8b: Christmas is a theme to choose and schedule, with Flat’s modes and accents, and it moves', () => {
  for (const list of [SKINS, MODE_SKINS, MOVING_SKINS, FILE_SKINS, SEASON_SKINS]) assert.ok(list.includes('christmas'));
  assert.equal(SKIN_INFO.christmas[0], 'Christmas');
  const s = normalizeSchedule({rules: [{skin: 'christmas', from: {m: 12, d: 1}, to: {m: 12, d: 31}}]}, SKINS);
  assert.equal(s.rules.length, 1);
  const p = normalizeProfile({...defaultProfile('d'), themeSchedule: s});
  assert.equal(shownSkin(p, {now: new Date(2026, 11, 19, 12)}).skin, 'christmas');
  assert.equal(shownSkin(p, {now: new Date(2026, 10, 19, 12)}).skin, 'flat');
});

test('7C: the file comes from beside the main file first, then from jsDelivr at this release', () => {
  assert.deepEqual(themeFileUrls('christmas', MAIN, '2.18.0'), ['http://ha.local:8123/hacsfiles/pg-dash-next/pg-dash-theme-christmas.json', 'https://cdn.jsdelivr.net/gh/power-geek-tech/pg-dash-next@v2.18.0/dist/pg-dash-theme-christmas.json', 'https://raw.githubusercontent.com/power-geek-tech/pg-dash-next/v2.18.0/dist/pg-dash-theme-christmas.json']);
  assert.deepEqual(themeFileUrls('christmas', null, '2.18.0').length, 2, 'no address for the main file: jsDelivr, then GitHub');
});

test('7C: a theme file is styles only, for the right theme and version', () => {
  const ok = {id: 'christmas', version: V, css: '.pg[data-season=christmas] .th-a{background:url("data:image/svg+xml,%3Csvg%3E")}'};
  assert.equal(themeFileCss(ok, 'christmas', V), ok.css);
  assert.equal(themeFileCss({...ok, version: '2.17.0'}, 'christmas', V), null, 'another release');
  assert.equal(themeFileCss({...ok, id: 'winter'}, 'christmas', V), null);
  for (const bad of ['@import "x.css";', '.a{background:url(https://example.com/x.png)}', '.a{background:url(x.svg)}', '</style><script>alert(1)</script>']) assert.equal(themeFileCss({...ok, css: bad}, 'christmas', V), null, bad);
});

test('7C: loading falls back to jsDelivr, a failure says so, and Retry tries again', async () => {
  const good = {id: 'christmas', version: V, css: '.pg[data-season=christmas]{--x:1}'};
  let asked = [], cdnUp = false, changes = 0;
  const fetch = async url => { asked.push(url); if (url.startsWith('https://cdn') && cdnUp) return {ok: true, json: async () => good}; return {ok: false, json: async () => ({})}; };
  const files = createThemeFiles({fetch, scriptUrl: MAIN, version: V, onChange: () => changes++});
  assert.equal(files.state('christmas'), undefined);
  files.load('christmas');
  assert.equal(files.state('christmas'), 'loading');
  for (let i = 0; i < 5; i++) await settle();
  assert.equal(files.state('christmas'), 'failed');
  assert.equal(asked.length, 3, 'beside the main file, jsDelivr, then GitHub');
  files.load('christmas'); await settle();
  assert.equal(asked.length, 3, 'a failure stays put until Retry');
  cdnUp = true; files.retry('christmas');
  for (let i = 0; i < 5; i++) await settle();
  assert.equal(files.state('christmas'), 'ready');
  assert.equal(files.css('christmas'), good.css);
  assert.equal(changes, 2);
  asked = []; files.load('christmas'); assert.equal(asked.length, 0, 'loaded once a session; the browser caches the rest');
});

test('7C: every theme in themes/ builds into a scoped, styles-only file whose motion the core can stop', () => {
  const themes = buildThemes(path.join(root, 'themes'), V);
  assert.deepEqual(themes.map(t => t.id), FILE_SKINS.slice().sort());
  for (const t of themes) {
    assert.equal(themeFileCss(t, t.id, V), t.css, `${t.id}: passes the loader's check`);
    const scope = `.pg[data-season=${t.id}]`, body = t.css.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@(container|media)[^{]*\{/g, '');   // a rule inside @container or @media is checked as itself
    for (const [, sel, decl] of body.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      for (const one of sel.split(/,(?![^(]*\))/)) assert.ok(one.trim().startsWith(scope), `${t.id}: "${one.trim()}" is scoped`);
      if (/animation:(?!\s*none)/.test(decl)) assert.match(sel, /\.th-(wall|a|b|c|d|e|f|g|h|i|j|k|l|m|n|o|p|q|fx)\b/, `${t.id}: only .th-fx layers loop (${sel.trim()})`);
    }
    for (const [, name] of t.css.matchAll(/@keyframes\s+([\w-]+)/g)) assert.ok(name.startsWith(t.id + '-'), `${t.id}: keyframes ${name} are its own`);
    assert.ok(Buffer.byteLength(t.css) < 400 * 1024, `${t.id}: under 400 KB`);   // 300 until 2.25.4: the picture themes (Kaiju, Command, Hyperspace) carry a photo
  }
  const shipped = JSON.parse(fs.readFileSync(path.join(root, 'dist/pg-dash-theme-christmas.json'), 'utf8'));
  assert.equal(shipped.version, V, 'dist/ was built from this version');
  assert.ok(!fs.existsSync(path.join(root, 'dist/pg-dash-theme-probe.json')), '2.16.1’s test file is gone');
});

test('7C: the core stops a theme’s motion by its rules', () => {
  const P = ':is(.pg:not([data-motion=on]),.pg[data-sheet],.pg[data-clock])', N = ':is(.pg[data-motion=off],.pg[data-motion=static],.pg[data-motion=still])';
  assert.ok(CSS.includes(`${P} :is(.th-wall,.th-fx,.th-fx *),${P} .th-fx::before,${P} .th-fx::after{animation-play-state:paused!important}`), 'paused, pseudo-elements included');
  assert.ok(CSS.includes(`${N} :is(.th-wall,.th-fx,.th-fx *),${N} .th-fx::before,${N} .th-fx::after{animation:none!important}`), 'stopped, pseudo-elements included');
  // .th-wall too since 2.25.9: a picture theme pans its picture on a phone, and the picture must stop with the layers drawn over it
  assert.doesNotMatch(CSS, /:is\([^()]*\.th-fx::/, 'a pseudo-element inside :is() matches nothing');
  assert.match(CSS, /prefers-reduced-motion:reduce\)\{:is\(\.th-wall,\.th-fx/);
  assert.match(CSS, /\.th-wall,\.th-fx\)\{position:absolute;inset:0;display:none;pointer-events:none\}/);
});

test('8b: Settings → Appearance shows Christmas’s own settings, and Retry when its file couldn’t load', () => {
  const m = buildModel({areas: [], entities: [], states: {}});
  const look = (p, themeFile) => renderDeep({m, p: normalizeProfile({...defaultProfile('d'), ...p}), now: new Date(), use24: false, section: 'look', layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: [], bday: [], themeFile});
  const html = look({skin: 'christmas', themeOpts: {christmas: {snow: 'on'}}}, () => 'ready');
  assert.match(html, /data-key="look-theme"[^]*data-v="christmas" aria-pressed="true"/);
  assert.doesNotMatch(html, /data-act="topt"/, 'since 2.25.0 its lights and snow all run, by Animation');
  assert.match(html, /data-k="theme"/, 'Mode, as on Flat');
  assert.match(html, /data-k="flatColor"/, 'and Flat’s Color');
  assert.doesNotMatch(html, /theme-retry/);
  assert.match(look({skin: 'christmas'}, () => 'failed'), /Couldn’t load the theme[^]*data-act="theme-retry" data-v="christmas"/);
  assert.match(look({skin: 'christmas'}, () => 'loading'), /Loading the theme…/);
  assert.doesNotMatch(look({skin: 'flat'}, () => undefined), /data-act="topt"/);
  assert.ok(isLockedAct('topt'), 'Interface lock holds it back');
});
