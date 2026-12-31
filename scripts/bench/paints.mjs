// What paints, invalidates and recalculates style each second, by element, and what asks for frames, for one demo
// configuration: the next step after bench.mjs says a page costs too much.
//
//   node scripts/bench/paints.mjs 'skin=sakura' [seconds, default 3]      (PLAYWRIGHT, CHROMIUM, GPU=0 as for bench.mjs)
import {env, chromium, exe, serve, demoUrl, stillCameras, cardReady, chromeArgs} from './lib.mjs';

const q = process.argv[2] || 'skin=flat', secs = +(process.argv[3] || 3), {base, close} = await serve();
const browser = await chromium.launch({executablePath: exe, args: chromeArgs(`pgpaint${process.pid}`)});
const ctx = await browser.newContext({viewport: {width: +(env.W || 1512), height: +(env.H || 982)}, deviceScaleFactor: +(env.DPR || 2)});
const page = await ctx.newPage();
await stillCameras(page);
await page.goto(demoUrl(base, q));
await cardReady(page);
await page.waitForTimeout(+(env.SETTLE || 6) * 1000);
const cdp = await ctx.newCDPSession(page), ev = [];
await cdp.send('DOM.getDocument', {depth: -1, pierce: true});
cdp.on('Tracing.dataCollected', e => ev.push(...e.value));
await cdp.send('Tracing.start', {transferMode: 'ReportEvents', traceConfig: {includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.invalidationTracking', 'disabled-by-default-devtools.timeline', 'cc', 'blink']}});
await page.waitForTimeout(secs * 1000);
const done = new Promise(r => cdp.once('Tracing.tracingComplete', r));
await cdp.send('Tracing.end'); await done;

const names = new Map();
async function describe(id) {
  if (!id) return '';
  if (names.has(id)) return names.get(id);
  let s = '?';
  try {
    const n = (await cdp.send('DOM.describeNode', {backendNodeId: id})).node, a = n.attributes || [], cls = a.includes('class') ? `.${a[a.indexOf('class') + 1].split(' ').slice(0, 3).join('.')}` : '';
    let up = '';
    try {
      const o = (await cdp.send('DOM.resolveNode', {backendNodeId: id})).object;
      up = ` < ${(await cdp.send('Runtime.callFunctionOn', {objectId: o.objectId, returnByValue: true, functionDeclaration: 'function(){let p=[],e=this.parentElement;for(let i=0;e&&i<4;i++,e=e.parentElement)p.push(e.localName+(e.classList.length?"."+[...e.classList].slice(0,2).join("."):""));return p.join(" < ")}'})).result.value}`;
    } catch {}
    s = `${n.localName || n.nodeName}${cls}${n.pseudoType ? `::${n.pseudoType}` : ''}${up}`;
  } catch {}
  names.set(id, s);
  return s;
}
const by = {};
for (const e of ev) {
  const d = e.args?.data || {};
  let k = null;
  if (e.name === 'Paint' && e.ph === 'X') k = ['paint', d.nodeId, ''];
  else if (e.name === 'PaintInvalidationTracking') k = ['invalidate', d.nodeId, d.reason];
  else if (e.name === 'StyleRecalcInvalidationTracking') k = ['style', d.nodeId, d.reason];
  else if (e.name === 'LayoutInvalidationTracking') k = ['layout', d.nodeId, d.reason];
  else if (/BeginMainFrame|RequestMainThreadFrame|SetNeedsAnimate|ServiceScriptedAnimations/.test(e.name)) k = ['frame', 0, e.name];
  else if (e.name === 'FunctionCall' && e.ph === 'X') k = ['js', 0, `${(d.url || '').split('/').pop()}:${d.lineNumber}:${d.functionName}`];
  if (!k) continue;
  const key = `${k[0]} | ${await describe(k[1])} | ${k[2] || ''}`;
  (by[key] ||= {n: 0, ms: 0}).n++; by[key].ms += (e.dur || 0) / 1000;
}
console.log(`Top 30 in ${q}, per second over ${secs} s:`);
for (const [k, v] of Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 30)) console.log(`${(v.n / secs).toFixed(1).padStart(7)} /s ${(v.ms / secs).toFixed(1).padStart(7)} ms/s  ${k}`);
await browser.close(); await close();
