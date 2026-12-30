// The Settings design standard (docs/SETTINGS-DESIGN-STANDARD.md), the parts a test can hold without a browser: the approved demo
// kept byte for byte, the shared stylesheet's measured values, the sidebar's groups, every section drawn by the shared components,
// and no new one-off Settings styles. The browser half (computed sizes, touch reach, scrolling, pixels) is scripts/settings-visual.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {renderSettings, SETTINGS_PAGES, SETTINGS_SUBS} from '../src/ui/settings.js';
import {SETTINGS_CSS} from '../src/ui/settings-styles.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {buildModel} from '../src/core/model.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const REF = 'docs/design/settings/approved-settings-demo.html', REF_SHA = 'b7b6af7840ef194faa15bdad3f19d08e477cc4fb6c195e37827e7805d9667b9a';
const METRICS = JSON.parse(read('test/design/settings/metrics.json')), SCREENS = JSON.parse(read('test/design/settings/screens.json'));
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}});
const prof = (patch = {}) => normalizeProfile({...defaultProfile('d1', 'den'), ...patch});
const WIDE = {name: 'wide', width: 1280, height: 800, zoom: 1}, PHONE = {name: 'phone', width: 390, height: 844, zoom: 1};
const ctx = (over = {}) => ({m, p: prof(), layout: WIDE, household: {hidden: []}, states: {}, synced: true, version: '9.9.9', browser: null, find: {m, p: prof(), states: {}, registry: new Map()}, ...over});
const pages = () => Object.keys(SETTINGS_PAGES).flatMap(id => ['', ...Object.keys(SETTINGS_SUBS[id] || {})].map(sub => [id, sub || null]));

test('the standard is in docs, names the approved demo and its hash, and the demo (when present) is that exact file', () => {
  const std = read('docs/SETTINGS-DESIGN-STANDARD.md');
  assert.match(std, /^# PG Dash Next — Settings Design Standard/);
  assert.ok(std.includes(REF_SHA) && std.includes(REF), 'the standard names the reference and its SHA-256');
  // The demo's sample data names people, so it may be kept out of the public repository; where it's present it must be untouched.
  const file = new URL(`../${REF}`, import.meta.url);
  if (existsSync(file)) assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), REF_SHA, 'the approved demo is byte for byte the approved file');
});

test('neither the standard nor the demo ships: the Marketplace takes dist/pg-dash-next.js and Pages takes demo/ and dist/', () => {
  assert.equal(JSON.parse(read('hacs.json')).filename, 'pg-dash-next.js');
  const pages = read('.github/workflows/pages.yml');
  assert.ok(!/docs\/design|test\/design/.test(pages), 'Pages never publishes the design references');
  const dist = read('dist/pg-dash-next.js');
  assert.ok(!dist.includes('pgr-') && !dist.includes('approved-settings-demo'), 'nothing of the demo is in the build');
});

test('the shared stylesheet carries the approved values', () => {
  const css = SETTINGS_CSS.replace(/\s+/g, ' ');
  for (const v of ['grid-template-columns:minmax(0,210px) minmax(0,1fr)', 'border-radius:14px', 'padding:15px 20px', 'font-size:27px', 'letter-spacing:-.7px',
    'margin:19px 0 7px', 'min-height:49px', 'border-radius:10px', 'width:17px;height:17px', 'border:1.5px solid currentColor', 'font:14px/1.4 system-ui,-apple-system,sans-serif'])
    assert.ok(css.includes(v), `settings-styles.js keeps ${v}`);
  for (const [k, v] of Object.entries(METRICS.palette['flat-dark'])) assert.ok(css.includes(`${k}:${v}`), `Flat dark ${k} is the demo's ${v}`);
  for (const [k, v] of Object.entries(METRICS.palette['flat-light'])) assert.ok(css.includes(`${k}:${v}`), `Flat light ${k} is the demo's ${v}`);
  assert.ok(!/@import|url\(https?:/.test(SETTINGS_CSS), 'no remote font or stylesheet');
});

test('the sidebar: This display, Pages & features, Tools & support, each section in the approved order, one column', () => {
  const html = renderSettings(ctx({section: 'look'}));
  const nav = html.slice(html.indexOf('<nav class="set-list"'), html.indexOf('</nav>'));
  assert.deepEqual([...nav.matchAll(/<h2 class="sect-t">([^<]+)</g)].map(x => x[1]), ['This display', 'Pages &amp; features', 'Tools &amp; support'].map(s => s.replace('&amp;', '&')));
  assert.deepEqual([...nav.matchAll(/data-act="set-open" data-v="([^"]+)"/g)].map(x => x[1]),
    ['device', 'navigation', 'look', 'clock', 'hidden', 'home', 'rooms', 'climate', 'covers', 'media', 'security', 'calendar', 'tasks', 'vehicles', 'sports', 'announce', 'alerts', 'find', 'backup', 'about']);
  assert.equal((nav.match(/aria-current="page"/g) || []).length, 1, 'one row lit');
});

test('split from a 595 px window; anything narrower, the lock screen included, is compact', () => {
  assert.match(renderSettings(ctx({section: 'look'})), /class="settings-v pgs-shell split view"/);
  assert.match(renderSettings(ctx({section: 'look', layout: PHONE})), /class="settings-v pgs-shell pgs-compact view"/);
  assert.match(renderSettings(ctx({layout: PHONE})), /class="settings-v pgs-shell pgs-compact view"/);
  assert.match(renderSettings(ctx({p: prof({locked: true}), layout: PHONE})), /pgs-shell pgs-compact view" data-key="settings-locked"/);
  assert.doesNotMatch(renderSettings(ctx({p: prof({locked: true})})), /pgs-compact/);
});

test('every page is drawn by the shared components: each card a group, no inline styles but colors, no page without a title', () => {
  for (const [id, sub] of pages()) {
    const html = renderSettings(ctx({section: id, setSub: sub})), at = `${id}/${sub || ''}`;
    const pane = html.slice(html.indexOf('<div class="set-pane"'));
    assert.match(pane, /<h2 class="set-title"/, `${at}: its title`);
    for (const [, cls] of pane.matchAll(/<section class="(card[^"]*)"/g)) assert.match(cls, /\bpgs-card\b/, `${at}: a card that isn't a group (${cls})`);
    for (const [, st] of pane.matchAll(/style="([^"]*)"/g)) {
      const rest = st.replace(/--[\w-]+:[^;]*;?/g, '').replace('background:var(--track)', '').trim();
      assert.equal(rest, '', `${at}: a one-off inline style (${st}); put it in the shared stylesheet`);
    }
  }
});

test('Settings styles live in the shared stylesheet: the older rules elsewhere may shrink, never grow', () => {
  // Counted 2026-12-30: rules from before 4.1.0 that still reach Settings. A new Settings rule goes in src/ui/settings-styles.js.
  const ALLOWED = {'styles.js': 18, 'displays.js': 4, 'phone-styles.js': 2};
  const dir = new URL('../src/ui/', import.meta.url);
  for (const f of readdirSync(dir)) {
    if (f === 'settings-styles.js' || !f.endsWith('.js')) continue;
    const n = [...readFileSync(new URL(f, dir), 'utf8').matchAll(/[^{}`]{0,60}\.(settings-v|pgs-[\w-]+)[^{}`;]{0,40}\{/g)].length;
    assert.ok(n <= (ALLOWED[f] || 0), `${f}: ${n} Settings rules (at most ${ALLOWED[f] || 0}); put new ones in settings-styles.js`);
  }
});

test('the visual baseline: each screen names a real page, and each picture it lists is there', () => {
  for (const s of SCREENS.screens) {
    if (s.section) assert.ok(SETTINGS_PAGES[s.section], `${s.name}: section ${s.section}`);
    if (s.sub) assert.ok(SETTINGS_SUBS[s.section]?.[s.sub], `${s.name}: page ${s.section}/${s.sub}`);
    for (const size of Object.keys(s.shots)) assert.ok(SCREENS.sizes[size], `${s.name}: size ${size}`);
  }
  assert.ok(['candidate', 'approved'].includes(SCREENS.status));
  if (SCREENS.status === 'approved') assert.ok(SCREENS.approvedBy && SCREENS.approvedOn, 'an approved baseline says who approved it and when');
  for (const sh of SCREENS.shots || []) assert.ok(existsSync(new URL(`../test/design/settings/baseline/${sh.name}.png`, import.meta.url)), `baseline/${sh.name}.png`);
  for (const k of Object.keys(METRICS.contexts)) assert.ok(METRICS.metrics.some(x => x.in.includes(k)), `metrics context ${k} is used`);
});
