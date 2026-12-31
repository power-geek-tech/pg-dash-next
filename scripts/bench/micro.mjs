// How long the card's own work takes, in the page: a model rebuild, a full redraw, a redraw with nothing changed, building
// the context, and the per-entity visibility check; plus the stylesheet's size. Classic and Tile Home on Flat.
//
//   node scripts/bench/micro.mjs [demo query …]      (PLAYWRIGHT, CHROMIUM as for bench.mjs; THROTTLE=4 to slow the CPU)
import {env, chromium, exe, serve, demoUrl, cardReady} from './lib.mjs';

const queries = process.argv.slice(2).length ? process.argv.slice(2) : ['skin=flat', 'home=tiles&skin=flat'], {base, close} = await serve();
const browser = await chromium.launch({executablePath: exe});
for (const q of queries) {
  const page = await (await browser.newContext({viewport: {width: 1512, height: 982}})).newPage();
  await page.goto(demoUrl(base, q));
  await cardReady(page);
  await page.waitForTimeout(3000);
  if (env.THROTTLE) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', {rate: +env.THROTTLE});
  console.log(q, JSON.stringify(await page.evaluate(() => {
    const c = window.__card, sr = c.shadowRoot, time = (f, n) => { f(); const s = performance.now(); for (let i = 0; i < n; i++) f(); return +((performance.now() - s) / n).toFixed(2); };
    const r = {rebuildMs: time(() => c._refresh(), 20), redrawMs: time(() => { c._html = null; c._render(); }, 20), redrawSameMs: time(() => c._render(), 50), ctxMs: time(() => c._ctx(), 50)};
    const ids = Object.keys(c._hass.states);
    r.showsPerEntityUs = +(1000 * time(() => { for (const id of ids) c._shows(id); }, 5) / ids.length).toFixed(2);
    return {...r, cssKB: Math.round([...sr.querySelectorAll('style')].reduce((a, s) => a + s.textContent.length, 0) / 1024), cssRules: [...sr.styleSheets].reduce((a, s) => a + s.cssRules.length, 0), entities: ids.length, dom: sr.querySelectorAll('*').length};
  })));
  await page.close();
}
await browser.close(); await close();
