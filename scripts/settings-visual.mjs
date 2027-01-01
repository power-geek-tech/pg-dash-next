// The Settings visual check (docs/SETTINGS-DESIGN-STANDARD.md, section 8): the real Settings, drawn by the real card in the demo
// house, held to the approved design. No Home Assistant, nothing personal: the demo's made-up house at a fixed moment.
//
//   PLAYWRIGHT=/path/to/playwright-core/index.mjs node scripts/settings-visual.mjs [options]
//     (default)          every gate below, then each baseline screen compared with test/design/settings/baseline/
//     --reference        also draw each screen beside the approved demo's public copy (sanitized-settings-demo.html) at the same window size (needs ImageMagick's `magick`)
//     --write-baseline   write the screens into baseline/ (a candidate until the owner approves: see screens.json)
//     --only a,b         just these screens (names from screens.json)
//     --out DIR          where the report, pictures and differences go (default tmp/settings-visual, which git ignores)
//   CHROMIUM=/path/to/chrome if it isn't Playwright's default. Dev-only: nothing here is installed or shipped.
//
// The gates (any failure exits 1):
//   metrics   the computed sizes, type and colors in test/design/settings/metrics.json, ±1 px
//   palette   Flat's Settings colors, light and dark, are the demo's
//   sidebar   one continuous column: no group drawn as a box, one row lit, every row the same width and edge
//   split     side by side only when the Settings window is wider than 595 px, docks included; the dock never covers it
//   scroll    the sidebar and the section scroll on their own; nothing spills sideways on any baseline screen
//   info      a tap on ⓘ opens its note and never flips the switch beside it; a second tap closes it
//   touch     each control in metrics.json's touchTargets answers a tap over 44 × 44 px on a touch screen
//   fallback  without the customizable select (Chrome and WebView before 135) the browser's own list follows the theme's
//             mode and a choice still saves
//   pixels    each screen against its baseline: on the browser the baseline was made with, any change fails; on another
//             (fonts and anti-aliasing differ) the differences are listed for review instead
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const design = path.join(root, 'test/design/settings');
const METRICS = JSON.parse(fs.readFileSync(path.join(design, 'metrics.json'), 'utf8'));
const SCREENS = JSON.parse(fs.readFileSync(path.join(design, 'screens.json'), 'utf8'));
const args = process.argv.slice(2), flag = f => args.includes(f), opt = f => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const out = path.resolve(opt('--out') || path.join(root, 'tmp/settings-visual'));
const only = opt('--only')?.split(',');
const {chromium} = await import(process.env.PLAYWRIGHT || 'playwright-core');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg'};

const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'}).end(fs.readFileSync(file));
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(process.env.CHROMIUM ? {executablePath: process.env.CHROMIUM} : {});
const engine = `Chromium ${browser.version()}`;
fs.mkdirSync(out, {recursive: true});

const fails = [], notes = [], log = [];
const fail = (gate, msg) => { fails.push(`${gate}: ${msg}`); log.push(`  ✗ ${gate}: ${msg}`); };
const pass = (gate, msg) => log.push(`  ✓ ${gate}: ${msg}`);
const F = SCREENS.fixture;

/** The card in the demo house at the fixture's moment, Settings open on `section`/`sub`. */
async function open({viewport: [width, height], touch = false, mobile = false}, {theme = 'light', skin = 'flat', accent = '', section, sub, dock, state, feed = false, info = false} = {}) {
  const ctx = await browser.newContext({viewport: {width, height}, deviceScaleFactor: F.deviceScaleFactor, hasTouch: touch, isMobile: mobile,
    timezoneId: F.timezoneId, locale: F.locale, reducedMotion: F.reducedMotion, colorScheme: theme});
  const p = await ctx.newPage();
  await p.clock.install({time: new Date(F.at)});
  // feed=off: the News Feed (5.0, item 230) is on by default now; the baseline was taken with the ticker off, as Settings is compared alone
  await p.goto(`${base}/demo/index.html?${F.query}&feed=off&theme=${theme}&skin=${skin}${accent ? `&accent=${accent}` : ''}`);
  for (let i = 0; i < 100 && !(await p.evaluate(() => !!window.__card?._model)); i++) { await p.clock.runFor(100); await p.waitForTimeout(30); }
  await p.clock.runFor(2500);
  await p.clock.resume();
  if (dock) { await p.evaluate(d => window.__card._save({dock: d, dockWide: d, dockPhone: d, dockPhoneWide: d}), dock); await p.waitForTimeout(300); }
  // feed: a News Feed page (230) with the feed on; its strip is hidden, so the screen is as steady as the rest (its clock and stepping move)
  if (feed) { await p.evaluate(() => { const c = window.__card, st = document.createElement('style'); st.textContent = '#ticker-root{display:none!important}'; c.shadowRoot.appendChild(st); return c._save({feed: {...c._profile.feed, on: true}}); }); await p.waitForTimeout(300); }
  if (state === 'lock') { await p.evaluate(() => window.__card._save({locked: true})); await p.waitForTimeout(300); }
  await p.evaluate(([s, u]) => { const c = window.__card; c._go?.('settings'); if (s) c._openSection(s); if (u) c._openSub(u); }, [section ?? null, sub ?? null]);
  await p.waitForTimeout(350);
  if (state === 'info' || info) { await p.locator('pg-dash-next').locator('.settings-v .pgs-card .pgs-i').first().click(); await p.waitForTimeout(250); }
  if (state?.startsWith('search:')) { await p.locator('pg-dash-next').locator('[data-set-search]').first().fill(state.slice(7)); await p.waitForTimeout(400); }
  await p.evaluate(() => document.fonts?.ready);
  return {p, ctx};
}
const inCard = (p, fn, arg) => p.evaluate(([src, a]) => (0, eval)(src)(window.__card.shadowRoot, a), [String(fn), arg]);

// ── metrics and palette ──
log.push('metrics');
const px = v => (/^-?[\d.]+px$/.test(v) ? parseFloat(v) : null);
for (const [cname, c] of Object.entries(METRICS.contexts)) {
  const {p, ctx} = await open(c, c);
  const vars = await inCard(p, r => { const s = getComputedStyle(r.querySelector('.settings-v')); return Object.fromEntries(['--pgs-surface', '--pgs-muted', '--pgs-line', '--pgs-text', '--pgs-on'].map(k => [k, s.getPropertyValue(k).trim()])); });
  const accent = await inCard(p, r => { const s = r.querySelector('.settings-v'); const t = document.createElement('i'); t.style.color = 'var(--accent)'; s.appendChild(t); const v = getComputedStyle(t).color; t.remove(); return v; });
  const resolve = await inCard(p, (r, vs) => { const s = r.querySelector('.settings-v'), o = {}; for (const [k, v] of Object.entries(vs)) { const t = document.createElement('i'); t.style.color = v; s.appendChild(t); o[k] = getComputedStyle(t).color; t.remove(); } return o; }, vars);
  for (const m of METRICS.metrics.filter(x => x.in.includes(cname))) {
    const got = await inCard(p, (r, m) => [...r.querySelectorAll(m.sel)].filter(e => e.getClientRects().length).slice(m.nth || 0, m.all ? 99 : (m.nth || 0) + 1).map(e => {
      const cs = getComputedStyle(e), b = e.getBoundingClientRect();
      return {css: Object.fromEntries(Object.keys(m.css || {}).map(k => [k, cs[k]])), box: {width: b.width, height: b.height, minHeight: b.height}};
    }), m);
    if (!got.length) { fail('metrics', `${m.name} (${cname}): nothing matches ${m.sel}`); continue; }
    let bad = 0;
    for (const g of got) {
      for (const [k, want0] of Object.entries(m.css || {})) {
        const want = want0.replace('{accent}', accent).replace(/\{(--pgs-[\w-]+)\}/g, (_, v) => resolve[v]), have = g.css[k];
        const ok = have === want || (px(have) != null && px(want) != null && Math.abs(px(have) - px(want)) <= METRICS.tolerancePx);
        if (!ok) { bad++; fail('metrics', `${m.name} (${cname}) ${k}: ${have}, the design has ${want}`); }
      }
      for (const [k, want] of Object.entries(m.box || {})) {
        const have = g.box[k], ok = k === 'minHeight' ? have >= want - METRICS.tolerancePx : Math.abs(have - want) <= METRICS.tolerancePx;
        if (!ok) { bad++; fail('metrics', `${m.name} (${cname}) ${k}: ${have.toFixed(1)} px, the design has ${k === 'minHeight' ? 'at least ' : ''}${want}`); }
      }
      if (bad) break;
    }
    if (!bad) pass('metrics', `${m.name} (${cname})`);
  }
  await ctx.close();
}
log.push('palette');
for (const theme of ['light', 'dark']) {
  const {p, ctx} = await open(METRICS.contexts.split, {theme, section: 'look'});
  const want = METRICS.palette[`flat-${theme}`];
  const have = await inCard(p, (r, keys) => { const s = getComputedStyle(r.querySelector('.settings-v')); return Object.fromEntries(keys.map(k => [k, s.getPropertyValue(k).trim().toLowerCase()])); }, Object.keys(want));
  const off = Object.entries(want).filter(([k, v]) => have[k] !== v.toLowerCase());
  off.length ? off.forEach(([k, v]) => fail('palette', `Flat ${theme} ${k}: ${have[k]}, the demo has ${v}`)) : pass('palette', `Flat ${theme}: the demo's seven colors`);
  await ctx.close();
}

// ── the sidebar: one column, no boxes ──
log.push('sidebar');
for (const theme of ['light', 'dark']) {
  const {p, ctx} = await open(METRICS.contexts.split, {theme, section: 'look'});
  const r = await inCard(p, rt => {
    const list = rt.querySelector('.set-list'), lit = [], edges = new Set();
    for (const e of list.querySelectorAll('*')) {
      if (e.closest('.set-search') || e.matches('[aria-current], [aria-current] *')) continue;
      const cs = getComputedStyle(e);
      if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.boxShadow !== 'none' || parseFloat(cs.borderTopWidth) || parseFloat(cs.borderBottomWidth)) lit.push(`${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(' ')[0]}`);
    }
    for (const l of list.querySelectorAll('.set-link')) { const b = l.getBoundingClientRect(); edges.add(`${Math.round(b.left)}/${Math.round(b.width)}`); }
    return {lit: [...new Set(lit)], edges: [...edges], current: list.querySelectorAll('[aria-current]').length, groups: list.querySelectorAll('.set-group').length, headings: [...list.querySelectorAll('.sect-t')].map(h => h.textContent.trim())};
  });
  r.lit.length ? fail('sidebar', `${theme}: drawn as a box or band: ${r.lit.join(', ')}`) : pass('sidebar', `${theme}: one continuous column, nothing boxed`);
  r.edges.length === 1 ? pass('sidebar', `${theme}: every row ${r.edges[0]} (left/width), one column`) : fail('sidebar', `${theme}: rows at ${r.edges.join(', ')}`);
  r.current === 1 ? pass('sidebar', `${theme}: one row lit`) : fail('sidebar', `${theme}: ${r.current} rows lit`);
  const want = ['This display', 'Pages & features', 'Tools & support'];
  JSON.stringify(r.headings) === JSON.stringify(want) ? pass('sidebar', 'the three groups, in order') : fail('sidebar', `groups ${JSON.stringify(r.headings)}`);
  await ctx.close();
}

// ── split, docks and overlap ──
log.push('split');
for (const [w, h] of [[600, 1024], [610, 1024], [611, 1024], [640, 1024], [768, 1024], [800, 1280], [1024, 768]]) for (const dock of ['bottom', 'left', 'right']) {
  const {p, ctx} = await open({viewport: [w, h], touch: true}, {section: 'look', dock});
  const r = await inCard(p, rt => {
    const v = rt.querySelector('.settings-v'), b = v.getBoundingClientRect(), rail = rt.querySelector('.rail')?.getBoundingClientRect();
    const over = rail && rail.width && !(rail.right <= b.left + 0.5 || rail.left >= b.right - 0.5 || rail.bottom <= b.top + 0.5 || rail.top >= b.bottom - 0.5);
    return {split: v.classList.contains('split'), width: b.width, over, right: b.right, vw: innerWidth};
  });
  const want = r.width > 595;
  const tag = `${w}×${h} dock ${dock}: window ${Math.round(r.width)} px, ${r.split ? 'side by side' : 'one at a time'}`;
  r.split === want ? pass('split', tag) : fail('split', `${tag}; a ${Math.round(r.width)} px window should be ${want ? 'side by side' : 'one at a time'}`);
  if (r.over) fail('split', `${w}×${h} dock ${dock}: the dock covers the Settings window`);
  if (r.right > r.vw + 0.5) fail('split', `${w}×${h} dock ${dock}: the window runs past the screen`);
  await ctx.close();
}

// ── scrolling ──
log.push('scroll');
{
  const {p, ctx} = await open(METRICS.contexts.split, {section: 'clock'});
  const r = await inCard(p, rt => {
    const list = rt.querySelector('.set-list'), pane = rt.querySelector('.set-pane');
    list.scrollTop = 0; pane.scrollTop = 0; list.scrollTop = 120; const a = pane.scrollTop; list.scrollTop = 0; pane.scrollTop = 160; const bb = list.scrollTop;
    return {listScrolls: list.scrollHeight > list.clientHeight, paneScrolls: pane.scrollHeight > pane.clientHeight, paneMoved: a, listMoved: bb, pane: pane.scrollTop};
  });
  if (!r.listScrolls || !r.paneScrolls) notes.push(`scroll: at 1280×800 the ${!r.listScrolls ? 'sidebar' : 'section'} doesn't overflow, so independence was only partly checked`);
  r.paneMoved === 0 && r.listMoved === 0 ? pass('scroll', 'the sidebar and the section scroll on their own') : fail('scroll', `scrolling one moved the other (${r.paneMoved}, ${r.listMoved})`);
  await ctx.close();
}

// ── ⓘ never flips the switch beside it ──
log.push('info');
for (const c of [METRICS.contexts.split, METRICS.contexts.phone]) {
  const {p, ctx} = await open(c, {section: 'look'});
  const row = p.locator('pg-dash-next').locator('.settings-v .pgs-card .set-row:has(.pgs-i):has([role=switch])').first();
  const sw = row.locator('[role=switch]'), info = row.locator('.pgs-i');
  const before = await sw.getAttribute('aria-checked');
  await info.click(); await p.waitForTimeout(250);
  const after = await row.locator('[role=switch]').getAttribute('aria-checked'), expanded = await row.locator('.pgs-i').getAttribute('aria-expanded');
  const shown = await row.locator('.pgs-help:not([hidden])').count();
  await row.locator('.pgs-i').click(); await p.waitForTimeout(250);
  const closed = await row.locator('.pgs-help:not([hidden])').count();
  const tag = `${c.viewport.join('×')}`;
  before === after ? pass('info', `${tag}: the switch stays ${before === 'true' ? 'on' : 'off'}`) : fail('info', `${tag}: a tap on ⓘ flipped the switch`);
  expanded === 'true' && shown ? pass('info', `${tag}: the note opens, aria-expanded`) : fail('info', `${tag}: the note didn't open (${expanded}, ${shown})`);
  !closed ? pass('info', `${tag}: a second tap closes it`) : fail('info', `${tag}: a second tap left it open`);
  await ctx.close();
}

// ── touch targets ──
log.push('touch');
{
  const T = METRICS.touchTargets, worst = {};
  for (const [section, sub] of [['device', null], ['look', null], ['clock', 'look'], ['calendar', 'colors'], ['announce', null], ['backup', null], ['home', null]]) for (const c of [METRICS.contexts.touch, METRICS.contexts.phone]) {
    const {p, ctx} = await open(c, {section, sub});
    const r = await inCard(p, (rt, sels) => {
      const o = {};
      for (const sel of sels) for (const el of rt.querySelectorAll(`.settings-v ${sel}`)) {
        el.scrollIntoView({block: 'center'});
        const q = el.getBoundingClientRect(); if (!q.width || !q.height) continue;
        const cx = q.left + q.width / 2, cy = q.top + q.height / 2, hits = (x, y) => { const t = rt.elementFromPoint(x, y); return t && (t === el || el.contains(t)); };
        // how far a tap still reaches it each way from its center: its real size to a finger, even when lopsided
        const reach = (dx, dy) => { let d = 0; while (d < 40 && hits(cx + dx * (d + 1), cy + dy * (d + 1))) d++; return d; };
        const wx = reach(-1, 0) + reach(1, 0) + 1, wy = reach(0, -1) + reach(0, 1) + 1;
        const k = Math.min(wx, wy); if (!(sel in o) || k < o[sel].k) o[sel] = {k, wx, wy};
      }
      return o;
    }, T.controls);
    for (const [sel, v] of Object.entries(r)) if (!worst[sel] || v.k < worst[sel].k) worst[sel] = {...v, at: `${section}${sub ? '/' + sub : ''} ${c.viewport.join('×')}`};
    await ctx.close();
  }
  for (const sel of T.controls) {
    const v = worst[sel];
    if (!v) { notes.push(`touch: ${sel} wasn't on the pages checked`); continue; }
    v.k >= T.min ? pass('touch', `${sel}: at least ${v.wx}×${v.wy}`) : fail('touch', `${sel}: ${v.wx}×${v.wy} at ${v.at}`);
  }
  for (const [what, why] of Object.entries(T.except)) notes.push(`touch, known exception: ${what}: ${why}`);
}

// ── the browser's own list (before Chrome 135) ──
log.push('fallback');
for (const [theme, skin] of [['light', 'flat'], ['dark', 'flat'], ['dark', 'starship']]) {
  const {p, ctx} = await open(METRICS.contexts.split, {theme, skin, section: 'clock'});
  const r = await inCard(p, rt => {
    let n = 0; for (const st of rt.querySelectorAll('style')) if (st.textContent.includes('appearance:base-select')) { st.textContent = st.textContent.replaceAll('@supports (appearance:base-select)', '@supports (appearance:pg-before-135)'); n++; }
    const sel = rt.querySelector('.settings-v .pgs-card select'), cs = getComputedStyle(sel), o = getComputedStyle(sel.options[0]);
    return {n, appearance: cs.appearance, scheme: cs.colorScheme, color: cs.color, optColor: o.color, value: sel.value, other: [...sel.options].find(x => !x.selected && !x.disabled)?.value};
  });
  const sel = p.locator('pg-dash-next').locator('.settings-v .pgs-card select').first();
  await sel.selectOption(r.other); await p.waitForTimeout(400);
  const now = await sel.inputValue().catch(() => null);
  const tag = `${skin} ${theme}`;
  r.n && r.appearance === 'none' ? pass('fallback', `${tag}: drawn without the customizable select`) : fail('fallback', `${tag}: couldn't take the customizable select away`);
  r.scheme === theme ? pass('fallback', `${tag}: the browser's list in ${theme} colors (text ${r.optColor})`) : fail('fallback', `${tag}: color-scheme ${r.scheme}`);
  now === r.other ? pass('fallback', `${tag}: a choice still saves`) : fail('fallback', `${tag}: the choice didn't hold (${now}, wanted ${r.other})`);
  await ctx.close();
}

// ── the baseline screens ──
log.push('pixels');
const bdir = path.join(design, 'baseline');
const write = flag('--write-baseline'), withRef = flag('--reference');
if (write) fs.mkdirSync(bdir, {recursive: true});
const cmp = await (await browser.newContext()).newPage();
/** Pixels that differ by more than a rendering wobble (a channel off by over 32), and a picture of where. */
async function diff(a, b, file) {
  const r = await cmp.evaluate(async ([a, b]) => {
    const load = async s => createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob());
    const [x, y] = await Promise.all([load(a), load(b)]);
    if (x.width !== y.width || x.height !== y.height) return {size: `${x.width}×${x.height} → ${y.width}×${y.height}`};
    const c = new OffscreenCanvas(x.width, x.height), g = c.getContext('2d', {willReadFrequently: true});
    g.drawImage(x, 0, 0); const A = g.getImageData(0, 0, x.width, x.height); g.drawImage(y, 0, 0); const B = g.getImageData(0, 0, x.width, x.height);
    let n = 0; const D = g.createImageData(x.width, x.height);
    for (let i = 0; i < A.data.length; i += 4) {
      const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]));
      const gray = (B.data[i] + B.data[i + 1] + B.data[i + 2]) / 3;
      if (d > 32) { n++; D.data.set([255, 0, 90, 255], i); } else D.data.set([gray, gray, gray, 90], i);
    }
    if (!n) return {n};
    g.putImageData(D, 0, 0);
    const bytes = new Uint8Array(await (await c.convertToBlob()).arrayBuffer());
    let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return {n, of: x.width * x.height, png: btoa(s)};
  }, [a.toString('base64'), b.toString('base64')]);
  if (r.png) fs.writeFileSync(file, Buffer.from(r.png, 'base64'));
  return r;
}
const sameEngine = SCREENS.engine === engine;
const shots = [];
for (const s of SCREENS.screens.filter(x => !only || only.includes(x.name))) for (const [size, themes] of Object.entries(s.shots)) for (const theme of themes) {
  const name = `${s.name}-${size}-${theme}`, sz = SCREENS.sizes[size];
  const {p, ctx} = await open(sz, {...s, theme});
  const shell = p.locator('pg-dash-next').locator('.settings-v').first();
  // nothing may spill sideways
  const spill = await inCard(p, rt => { const v = rt.querySelector('.settings-v'), vb = v.getBoundingClientRect(), o = [];
    for (const sc of [v, ...v.querySelectorAll('.set-pane,.pgs-body,.set-list')]) if (sc.scrollWidth > sc.clientWidth + 1 && getComputedStyle(sc).overflowX !== 'visible') o.push(`${sc.className.split(' ')[0]} ${sc.scrollWidth}>${sc.clientWidth}`);
    for (const e of v.querySelectorAll('.pgs-card .set-row, .pgs-card .pgs-nav, .set-title')) { const b = e.getBoundingClientRect(); if (b.width && b.right > vb.right + 1) o.push(`${e.className.split(' ')[0]} past the window`); }
    return [...new Set(o)].slice(0, 4); });
  spill.length ? fail('scroll', `${name}: ${spill.join('; ')}`) : null;
  // what the display shows on opening, the dashboard around Settings included (its dock, at the size it has there)
  const png = await p.screenshot({animations: 'disabled', caret: 'hide'});
  // a floating bar may pass over the window while it scrolls, but never covers its end
  const endCovered = await inCard(p, rt => { const v = rt.querySelector('.settings-v'), sc = v.closest('#view') || document.scrollingElement; sc.scrollTop = sc.scrollHeight;
    const pane = v.querySelector('.set-pane,.pgs-body'); if (pane) pane.scrollTop = pane.scrollHeight;
    const rail = rt.querySelector('.rail')?.getBoundingClientRect(), last = [...v.querySelectorAll('.pgs-card, .set-link')].pop()?.getBoundingClientRect();
    const hit = rail && last && rail.width && rail.top < last.bottom - 0.5 && rail.bottom > last.top + 0.5 && rail.left < last.right && rail.right > last.left; sc.scrollTop = 0; if (pane) pane.scrollTop = 0; return hit; });
  if (endCovered) fail('split', `${name}: at the end of the scroll the dock still covers the last of Settings`);
  const cur = path.join(out, `${name}.png`); fs.writeFileSync(cur, png);
  const frame = await shell.boundingBox();
  if (withRef && s.ref) {
    const ref = await browser.newPage({viewport: {width: Math.round(frame.width) + 32, height: Math.round(frame.height) + 32}, colorScheme: theme, deviceScaleFactor: F.deviceScaleFactor, hasTouch: !!sz.touch});
    await ref.goto(`${base}/docs/design/settings/sanitized-settings-demo.html`); await ref.waitForTimeout(200);
    for (const [k, v] of s.ref) { await ref.evaluate(([k, v]) => (k === 'click' ? document.querySelector(v) : k === 'page' ? document.querySelector(`.pgr-sidebar [data-page="${v}"]`) : document.querySelector(`[data-sub="${v}"]`))?.click(), [k, v]); await ref.waitForTimeout(120); }
    const rp = path.join(out, `${name}-ref.png`);
    await ref.locator('.pgr-shell').first().screenshot({path: rp}).catch(() => ref.screenshot({path: rp}));
    try { execFileSync('magick', [rp, cur, '-background', '#ff3b8a', '-splice', '0x0', '+append', path.join(out, `${name}-vs-reference.png`)]); fs.unlinkSync(rp); } catch { notes.push('reference: ImageMagick (magick) not found, so the demo and PG Dash are saved as separate pictures'); }
    await ref.close();
  }
  shots.push({name, size, theme, viewport: sz.viewport, frame: [Math.round(frame.width), Math.round(frame.height)], touch: !!sz.touch});
  const bfile = path.join(bdir, `${name}.png`);
  if (write) fs.writeFileSync(bfile, png);
  else if (!fs.existsSync(bfile)) notes.push(`pixels: ${name} has no baseline yet`);
  else {
    const d = await diff(fs.readFileSync(bfile), png, path.join(out, `${name}-diff.png`));
    if (d.size) (sameEngine ? fail : (g, m) => notes.push(`${g}: ${m}`))('pixels', `${name}: the window is now ${d.size}`);
    else if (d.n) (sameEngine ? fail : (g, m) => notes.push(`${g} (review): ${m}`))('pixels', `${name}: ${d.n} pixels differ (${(100 * d.n / d.of).toFixed(2)}%), see ${name}-diff.png`);
    else pass('pixels', name);
  }
  await ctx.close();
}
if (write) {
  // with --only, the other screens' records stay as they were, in their order
  const all = only ? [...(SCREENS.shots || []).map(x => shots.find(y => y.name === x.name) || x), ...shots.filter(y => !(SCREENS.shots || []).some(x => x.name === y.name))] : shots;
  const next = {...SCREENS, engine, written: new Date().toISOString().slice(0, 10), shots: all};
  if (SCREENS.status === 'approved') { next.status = 'candidate'; next.approvedBy = null; next.approvedOn = null; notes.push('pixels: the approved baseline was replaced, so it is a candidate again until the owner approves it'); }
  fs.writeFileSync(path.join(design, 'screens.json'), JSON.stringify(next, null, 2) + '\n');
  log.push(`  wrote ${shots.length} baseline pictures (${next.status})`);
}
if (!write && !sameEngine && SCREENS.engine) notes.push(`pixels: the baseline was made with ${SCREENS.engine}, this is ${engine}: differences are listed for review, not failed`);

await browser.close(); server.close();
const report = [`# Settings visual check`, ``, `${new Date().toISOString()} · ${engine} · baseline: ${SCREENS.status}${SCREENS.engine ? ` (${SCREENS.engine})` : ''}`, ``,
  fails.length ? `**${fails.length} failed**` : '**Every gate passed**', ``, '```', ...log, '```', ``, ...(notes.length ? ['Notes:', ...notes.map(n => `- ${n}`)] : []),
  ``, 'Simulated in headless Chromium (viewport emulation, simulated touch). This is not a test on a physical device.'].join('\n');
fs.writeFileSync(path.join(out, 'report.md'), report + '\n');
console.log(log.join('\n'));
if (notes.length) console.log('\nNotes:\n' + notes.map(n => `- ${n}`).join('\n'));
console.log(`\n${fails.length ? `${fails.length} failed` : 'Every gate passed'} · report and pictures in ${path.relative(root, out) || out}`);
process.exit(fails.length ? 1 : 0);
