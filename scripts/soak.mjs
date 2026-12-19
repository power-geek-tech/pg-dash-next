// A long run in the demo: changes Home Assistant's states the way a busy home does, and reports, minute by minute, rebuilds,
// redraws, page changes, memory, open subscriptions and console messages. Then (unless REMOUNT=0) it removes and adds the
// card again 50 times, which should leave no subscriptions behind and memory where it was.
//
//   PLAYWRIGHT=/path/to/playwright-core/index.mjs node scripts/soak.mjs
//
// Options (environment): MIN (minutes, default 5), URL (default the demo at http://localhost:8765), PAD (extra made-up
// entities, default 3600, about a large home), NOISE ('busy': a shown reading, a diagnostic one and a light, the default;
// 'none'), REMOUNT (default 50). Serve the repository first, for example: python3 -m http.server 8765
const {chromium} = await import(process.env.PLAYWRIGHT || 'playwright-core');
const env = process.env, MIN = +(env.MIN || 5), PAD = +(env.PAD ?? 3600), NOISE = env.NOISE || 'busy', REMOUNT = +(env.REMOUNT ?? 50);
const url = env.URL || 'http://localhost:8765/demo/?setup=0&layout=wide&bar=0';
const browser = await chromium.launch(env.CHROMIUM ? {executablePath: env.CHROMIUM} : {});
const page = await browser.newPage({viewport: {width: 1280, height: 800}});
const logs = [];
page.on('console', m => { if (!/PG Dash \(Next\) %c v/.test(m.text())) logs.push(`${m.type()}: ${m.text().slice(0, 160)}`); });
page.on('pageerror', e => logs.push(`error: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' ').slice(0, 200)}`));
await page.goto(url);
await page.waitForFunction(() => window.__card?._model);
const cdp = await page.context().newCDPSession(page);
await cdp.send('Performance.enable');

await page.evaluate(({PAD, NOISE}) => {
  const card = window.__card, demo = window.__demo, s = window.__soak = {refresh: 0, render: 0, mutations: 0, sets: 0};
  for (const k of ['_refresh', '_render']) { const f = card[k].bind(card); card[k] = (...a) => { s[k.slice(1)]++; return f(...a); }; }
  new MutationObserver(l => { s.mutations += l.length; }).observe(card.shadowRoot, {subtree: true, childList: true, attributes: true, characterData: true});
  // Made-up entities the card doesn't show, as a large home has (in the states, not the registries). The demo pushes its own
  // states on every change it makes, so they're added to each update the card gets.
  const extra = {}, diag = 'sensor.soak_signal';
  for (let i = 0; i < PAD; i++) extra[`sensor.extra_${i}`] = {entity_id: `sensor.extra_${i}`, state: '1', attributes: {friendly_name: `Extra ${i}`}, last_changed: '', last_updated: ''};
  extra[diag] = {entity_id: diag, state: '-60', attributes: {friendly_name: 'Plug signal'}, last_changed: '', last_updated: ''};
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(card), 'hass').set;
  let merged = null, from = null;
  Object.defineProperty(card, 'hass', {configurable: true, get() { return this._hass; }, set(h) {
    if (h.states !== from) { from = h.states; merged = {...h.states, ...extra}; }   // only a new copy when something changed
    setter.call(this, {...h, states: merged});
  }});
  // One diagnostic entity, as the registries list it.
  card._registries = {...card._registries, entities: [...card._registries.entities, {entity_id: diag, entity_category: 'diagnostic'}]};
  card._unlisted = new Set([...(card._unlisted || []), diag]);
  card.hass = {...demo.hass};
  if (NOISE !== 'busy') return;
  const ids = Object.keys(demo.hass.states), shown = ids.find(id => id.startsWith('sensor.') && !isNaN(+demo.hass.states[id].state) && (card._shows ? card._shows(id) : !!card._model.sensors?.[id]));
  const bump = id => { const was = card._hass.states[id]; const v = {...was, state: String(+was.state + (s.sets % 2 ? 0.1 : -0.1)), last_updated: new Date().toISOString()};
    extra[id] = v;   // laid over the demo's own states, so its next update doesn't undo it
    from = null; s.sets++; card.hass = {...demo.hass}; };
  let n = 0;
  // Busy, like a real home measured for 2.15.2: about 1.6 changes a second, half of them diagnostic; a light now and then.
  setInterval(() => { n++; bump(diag); if (n % 2) bump(shown); if (n % 30 === 0) { s.sets++; demo.hass.callService('light', 'toggle', {entity_id: ids.find(id => id.startsWith('light.'))}); } }, 1000);
}, {PAD, NOISE});

const sample = async () => {
  await cdp.send('HeapProfiler.collectGarbage');
  const {metrics} = await cdp.send('Performance.getMetrics'), g = k => metrics.find(m => m.name === k)?.value;
  const s = await page.evaluate(() => ({...window.__soak, subs: window.__demo.hass.connection.liveSubscriptions()}));
  return {heapMB: +(g('JSHeapUsedSize') / 1048576).toFixed(2), nodes: g('Nodes'), listeners: g('JSEventListeners'), ...s};
};
const rows = [{min: 0, ...(await sample())}];
for (let i = 1; i <= MIN; i++) { await page.waitForTimeout(60000); rows.push({min: i, ...(await sample())}); }
const per = (k) => +((rows.at(-1)[k] - rows[0][k]) / MIN).toFixed(1);
const result = {url, minutes: MIN, entities: await page.evaluate(() => Object.keys(window.__card._hass.states).length), noise: NOISE,
  perMinute: {stateChanges: per('sets'), rebuilds: per('refresh'), redraws: per('render'), mutations: per('mutations')}, rows};

if (REMOUNT) {
  const before = await sample();
  await page.evaluate(async n => {
    const card = window.__card, parent = card.parentNode, next = card.nextSibling;
    for (let i = 0; i < n; i++) { card.remove(); await new Promise(r => setTimeout(r, 50)); parent.insertBefore(card, next); await new Promise(r => setTimeout(r, 150)); }
  }, REMOUNT);
  await page.waitForTimeout(2000);
  const removed = await page.evaluate(async () => { const c = window.__card, p = c.parentNode, nx = c.nextSibling; c.remove(); await new Promise(r => setTimeout(r, 200)); const left = window.__demo.hass.connection.liveSubscriptions(); p.insertBefore(c, nx); return left; });
  await page.waitForTimeout(2000);
  const after = await sample();
  result.remount = {times: REMOUNT, subsBefore: before.subs, subsAfter: after.subs, subsWhileRemoved: removed, heapBefore: before.heapMB, heapAfter: after.heapMB, listenersBefore: before.listeners, listenersAfter: after.listeners};
}
result.console = logs;
console.log(JSON.stringify(result, null, 1));
await browser.close();
