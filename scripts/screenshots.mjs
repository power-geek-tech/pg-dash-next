// Takes the README screenshots from the demo house (demo/index.html): no Home Assistant needed.
//   PLAYWRIGHT=/path/to/playwright-core/index.mjs node scripts/screenshots.mjs [name ...]
// Needs a Playwright Chromium (CHROMIUM=/path/to/chrome if it isn't Playwright's default).
// Writes PNGs to docs/screenshots/ (converted to WebP when ImageMagick's `magick` is available).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'docs/screenshots');
const {chromium} = await import(process.env.PLAYWRIGHT || 'playwright-core');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json'};

const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'}).end(fs.readFileSync(file));
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}/demo/index.html`;   // bar=0: without the demo's own bar

// A fixed, friendly moment: a weekday morning.
const AT = new Date(2026, 4, 12, 9, 41);
const tablet = {width: 1280, height: 800}, phone = {width: 412, height: 892}, portrait = {width: 800, height: 1280};
const open = (sheet) => async (p) => { await p.evaluate(s => { const c = window.__card; c._sheet = typeof s === 'function' ? s(c) : s; c._render(); }, sheet); };
const SHOTS = {
  'home-dark': {size: tablet},
  'home-light': {size: tablet, q: 'theme=light'},
  'rooms': {size: tablet, q: 'view=rooms'},
  'room-panel': {size: tablet, q: 'view=rooms', then: open({type: 'room', room: 'kitchen'})},
  'light-color': {size: tablet, then: open({type: 'light', id: 'light.living_room_floor_lamp', section: 'room:living_room', tab: 'color'})},
  'climate': {size: tablet, q: 'view=climate'},
  'media': {size: tablet, q: 'view=media'},
  'security': {size: tablet, q: 'view=security'},
  'calendar': {size: tablet, q: 'view=calendar'},
  'weather': {size: tablet, then: open({type: 'weather', id: 'weather.home'})},
  'alerts': {size: tablet, q: 'view=alerts'},
  'settings': {size: tablet, q: 'view=settings', then: p => p.evaluate(() => window.__card._openSection('show'))},
  'quick-setup': {size: tablet, q: 'setup=1', then: async p => { await p.evaluate(() => { const c = window.__card; c._go('settings'); c._openSection('show'); }); await p.waitForTimeout(400); await p.locator('pg-dash-next').locator('button', {hasText: 'Choose'}).first().click(); }},
  'history': {size: tablet, q: 'view=climate', then: p => p.locator('pg-dash-next').locator('[data-act=sensor-history]').first().click()},
  'clock-mode': {size: tablet, then: p => p.locator('pg-dash-next').locator('[data-act=clock]').first().click()},
  'theme-studio': {size: tablet, q: 'skin=studio'},
  'theme-starship': {size: tablet, q: 'skin=starship'},
  'theme-synthwave': {size: tablet, q: 'skin=synthwave'},
  'theme-steampunk': {size: tablet, q: 'skin=steampunk'},
  'theme-christmas': {size: tablet, q: 'skin=christmas&snow=1'},
  'theme-christmas-light': {size: tablet, q: 'skin=christmas&theme=light'},
  'theme-winter': {size: tablet, q: 'skin=winter'},
  'theme-winter-light': {size: tablet, q: 'skin=winter&theme=light'},
  'theme-spring': {size: tablet, q: 'skin=spring'},
  'theme-spring-light': {size: tablet, q: 'skin=spring&theme=light'},
  'theme-summer': {size: tablet, q: 'skin=summer'},
  'theme-summer-light': {size: tablet, q: 'skin=summer&theme=light'},
  'theme-fall': {size: tablet, q: 'skin=fall'},
  'theme-fall-light': {size: tablet, q: 'skin=fall&theme=light'},
  'theme-halloween': {size: tablet, q: 'skin=halloween'},
  'theme-halloween-light': {size: tablet, q: 'skin=halloween&theme=light'},
  'theme-datarain': {size: tablet, q: 'skin=datarain'},
  'theme-sakura': {size: tablet, q: 'skin=sakura'},
  'theme-beach': {size: tablet, q: 'skin=beach'},
  'theme-lodge': {size: tablet, q: 'skin=lodge'},
  'theme-chalet': {size: tablet, q: 'skin=chalet'},
  'theme-hyperspace': {size: tablet, q: 'skin=hyperspace'},
  'theme-command': {size: tablet, q: 'skin=command'},
  'theme-kaiju': {size: tablet, q: 'skin=kaiju'},
  'theme-beach-light': {size: tablet, q: 'skin=beach&theme=light'},
  'birthday': {size: tablet, q: 'bday=1'},
  'portrait': {size: portrait, q: 'tint=blue'},
  'hold-menu': {size: tablet, q: 'view=rooms', then: open({type: 'item', id: 'light.living_room_floor_lamp', section: 'room:living_room'})},
  'find-device': {size: tablet, q: 'view=settings', then: p => p.evaluate(() => window.__card._openSection('find'))},
  'home-energy': {size: tablet, q: 'energy=1'},
  'phone-home': {size: phone, q: 'layout=phone&room=none', scale: 2},
  'phone-more': {size: phone, q: 'layout=phone&room=none', scale: 2, then: open({type: 'more'})},
  'phone-light': {size: phone, q: 'layout=phone&room=none&view=rooms', scale: 2, then: open({type: 'light', id: 'light.living_room_floor_lamp', section: 'room:living_room'})},
};

const browser = await chromium.launch(process.env.CHROMIUM ? {executablePath: process.env.CHROMIUM} : {});
fs.mkdirSync(out, {recursive: true});
const want = process.argv.slice(2);
for (const [name, s] of Object.entries(SHOTS)) {
  if (want.length && !want.includes(name)) continue;
  const ctx = await browser.newContext({viewport: s.size, deviceScaleFactor: s.scale || 1.5, hasTouch: true, timezoneId: 'America/New_York', locale: 'en-US', reducedMotion: 'reduce'});
  const p = await ctx.newPage();
  await p.clock.install({time: AT});
  await p.goto(`${base}?bar=0&${s.q || ''}`);
  for (let i = 0; i < 100 && !(await p.evaluate(() => !!window.__card?._model)); i++) { await p.clock.runFor(100); await p.waitForTimeout(50); }
  await p.clock.runFor(2500);
  await p.clock.resume();   // let CSS fades and transitions finish in real time (a paused clock freezes them midway)
  await p.waitForTimeout(800);
  if (s.then) { await s.then(p); await p.waitForTimeout(1200); }
  const file = path.join(out, `${name}.png`);
  await p.screenshot({path: file});
  await ctx.close();
  try { execFileSync('magick', [file, '-quality', '82', file.replace(/\.png$/, '.webp')]); fs.rmSync(file); } catch { /* keep the PNG */ }
  console.log('✓', name);
}
await browser.close();
server.close();
