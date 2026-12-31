// Are Home's embedded Home Assistant cards rebuilt when they needn't be? Runs the demo with two (hacard=1) and checks, step by
// step, whether the same elements survive: 40 light changes, a forced redraw, the card above them hidden and shown again, and
// another page and back. Since 221, hiding the card above rebuilds them (morph() pairs by position); item 229 is to fix that.
//
//   node scripts/bench/hacards.mjs [extra demo query]      (PLAYWRIGHT, CHROMIUM as for bench.mjs)
import {chromium, exe, serve, demoUrl, cardReady} from './lib.mjs';

const {base, close} = await serve();
const browser = await chromium.launch({executablePath: exe});
const page = await (await browser.newContext({viewport: {width: 1512, height: 982}})).newPage();
await page.goto(demoUrl(base, `hacard=1${process.argv[2] ? `&${process.argv[2]}` : ''}`));
await cardReady(page);
await page.waitForFunction(() => window.__card.shadowRoot.querySelector('.ha-host'));
await page.waitForTimeout(1500);
const r = await page.evaluate(async () => {
  const card = window.__card, sr = card.shadowRoot, wait = ms => new Promise(res => setTimeout(res, ms)), out = {};
  const hosts = () => [...sr.querySelectorAll('.ha-host')], els = () => hosts().map(h => h.firstElementChild);
  const kept = was => els().every((e, i) => e === was[i]);
  out.cards = hosts().length;
  let was = els();
  const lights = Object.keys(card._hass.states).filter(k => k.startsWith('light.')).slice(0, 6);
  for (let i = 0; i < 40; i++) { await card._hass.callService('light', 'toggle', {entity_id: lights[i % lights.length]}); await wait(60); }
  await wait(1500);
  out['40 light changes: kept'] = kept(was);
  card._refresh(); card._render(); await wait(300);
  out['forced redraw: kept'] = kept(was);
  const col = hosts()[0].closest('.col'), keys = [...col.children].map(c => c.dataset.key), above = keys.slice(0, keys.indexOf('hacards')).filter(Boolean).pop();
  const hid = card._profile.hidden?.['home-cards'] || [], sibs = [...col.children];
  out['card above'] = above;
  was = els();
  await card._save({hidden: {...card._profile.hidden, 'home-cards': [...hid, `card.${above}`]}}); await wait(800);
  out['card above hidden: kept'] = kept(was);
  out['card above hidden: column nodes kept'] = `${[...col.children].filter(c => sibs.includes(c)).length}/${col.children.length}`;
  was = els();
  await card._save({hidden: {...card._profile.hidden, 'home-cards': hid}}); await wait(800);
  out['card above shown again: kept'] = kept(was);
  was = els();
  card._go('climate'); await wait(500); card._go('home'); await wait(1200);
  out['another page and back: kept'] = kept(was);
  return out;
});
for (const [k, v] of Object.entries(r)) console.log(`${k}: ${v}`);
await browser.close(); await close();
