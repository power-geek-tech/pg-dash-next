// Every animation running in the card for one demo configuration: what it animates and where, and Chrome's own verdict on
// whether it runs on the compositor (GPU) or has to tick on the main thread, and why. Finds what keeps a page drawing.
//
//   node scripts/bench/animations.mjs 'skin=sakura'        (PLAYWRIGHT, CHROMIUM, GPU=0 as for bench.mjs)
import {env, chromium, exe, serve, demoUrl, stillCameras, cardReady, chromeArgs} from './lib.mjs';

const q = process.argv[2] || 'skin=flat', {base, close} = await serve();
const browser = await chromium.launch({executablePath: exe, args: chromeArgs(`pganim${process.pid}`)});
const ctx = await browser.newContext({viewport: {width: +(env.W || 1512), height: +(env.H || 982)}, deviceScaleFactor: +(env.DPR || 2)});
const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), ev = [];
await stillCameras(page);
cdp.on('Tracing.dataCollected', e => ev.push(...e.value));
await cdp.send('Tracing.start', {transferMode: 'ReportEvents', traceConfig: {includedCategories: ['devtools.timeline', 'blink.animations', 'disabled-by-default-devtools.timeline']}});
await page.goto(demoUrl(base, q));
await cardReady(page);
await page.waitForTimeout(+(env.SETTLE || 5) * 1000);

const running = await page.evaluate(() => {
  const sr = window.__card.shadowRoot, out = {};
  const where = el => { const p = []; for (let e = el; e && p.length < 4; e = e.parentElement || e.getRootNode?.().host) p.push(e.localName + (e.classList?.length ? `.${[...e.classList].slice(0, 2).join('.')}` : '')); return p.join(' < '); };
  for (const a of sr.getAnimations({subtree: true})) {
    const t = a.effect?.target, props = [...new Set((a.effect?.getKeyframes?.() || []).flatMap(f => Object.keys(f).filter(x => !['offset', 'easing', 'composite', 'computedOffset'].includes(x))))];
    const k = `${a.animationName || a.constructor.name} @ ${t ? where(t) : '?'}${a.effect?.pseudoElement || ''} [${props}] ${a.playState}`;
    out[k] = (out[k] || 0) + 1;
  }
  out['SMIL <animate*> in the card'] = sr.querySelectorAll('animate,animateTransform,animateMotion').length;
  return out;
});
const done = new Promise(r => cdp.once('Tracing.tracingComplete', r));
await cdp.send('Tracing.end'); await done;
const verdicts = new Map();
for (const e of ev) if (e.name === 'Animation' && e.args?.data) {
  const id = e.id2?.local || e.id, d = e.args.data, o = verdicts.get(id) || {};
  if (d.name) o.name = d.name;
  if (d.compositeFailed !== undefined) { o.failed = d.compositeFailed; o.props = d.unsupportedProperties; }
  verdicts.set(id, o);
}
const agg = {};
for (const o of verdicts.values()) { const k = `${o.name || '?'} · ${o.failed ? `main thread (reason ${o.failed}${o.props?.length ? `: ${o.props.join(', ')}` : ''})` : o.failed === 0 ? 'compositor' : 'no verdict'}`; agg[k] = (agg[k] || 0) + 1; }
console.log(`Running in ${q}:\n${Object.entries(running).sort().map(([k, v]) => `  ${v}× ${k}`).join('\n')}\n\nChrome's verdict:\n${Object.entries(agg).sort().map(([k, v]) => `  ${v}× ${k}`).join('\n')}`);
await browser.close(); await close();
