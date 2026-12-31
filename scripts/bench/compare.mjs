// One bench file as a table, or two side by side with the change: before and after a fix, or one release against another.
//
//   node scripts/bench/compare.mjs tmp/bench/a.json [tmp/bench/b.json] [--md]
//
// Runs of the same configuration (REPS > 1) are averaged. Two files are compared only where their configurations match, and
// any difference in how they were measured (machine, Chromium, viewport, throttling, GPU, timing) is printed first, since that
// can explain a change on its own. --md prints a Markdown table, for the punch list or a release note.
import fs from 'node:fs';

const files = process.argv.slice(2).filter(a => !a.startsWith('--')), md = process.argv.includes('--md');
if (!files.length || files.length > 2) { console.error('usage: node scripts/bench/compare.mjs a.json [b.json] [--md]'); process.exit(2); }
const read = f => { const d = JSON.parse(fs.readFileSync(f, 'utf8')); if (d.format !== 'pg-dash-bench') throw new Error(`${f}: not a bench file`); return d; };
const [a, b] = files.map(read);

const COLS = [['cpu', 'CPU %', 1], ['mainMsPerS', 'main ms/s', 1], ['stylesPerS', 'styles/s', 0], ['layerize', 'layerize ms/s', 1], ['paint', 'paint ms/s', 1],
  ['fps', 'fps', 1], ['p99', 'p99 ms', 1], ['over20pct', '>20 ms %', 1], ['layers', 'layers', 0], ['ready', 'ready ms', 0], ['heapMB', 'heap MB', 1]];
const flat = r => ({cpu: r.cpu, mainMsPerS: r.mainMsPerS, stylesPerS: r.stylesPerS, layerize: r.trace.Layerize?.msPerS || 0, paint: r.trace.Paint?.msPerS || 0,
  fps: r.frames.fps, p99: r.frames.p99, over20pct: r.frames.over20pct, layers: r.layers, ready: r.ready, heapMB: r.heapMB});
function byConfig(d) {
  const m = new Map();
  for (const r of d.results) (m.get(r.name) || m.set(r.name, []).get(r.name)).push(flat(r));
  return new Map([...m].map(([k, rs]) => [k, Object.fromEntries(COLS.map(([c]) => { const v = rs.map(x => x[c]).filter(x => x != null); return [c, v.length ? v.reduce((s, x) => s + x, 0) / v.length : null]; }))]));
}
const fmt = (v, dp) => (v == null ? '–' : v.toFixed(dp));
const head = d => `${d.meta.version} @ ${d.meta.commit}${d.meta.dirty ? '+' : ''} · ${d.meta.profile}${d.meta.simulated ? ' (simulated)' : ''} · ${d.meta.viewport.W}×${d.meta.viewport.H}@${d.meta.viewport.DPR} · Chromium ${d.meta.chromium} · ${d.meta.at.slice(0, 16)}`;
const row = cells => (md ? `| ${cells.join(' | ')} |` : cells.join('  '));
const out = [];

if (!b) {
  out.push(head(a), '');
  out.push(row(['cfg', ...COLS.map(c => c[1])]));
  if (md) out.push(row(['---', ...COLS.map(() => '---')]));
  for (const [k, v] of byConfig(a)) out.push(row([k, ...COLS.map(([c, , dp]) => fmt(v[c], dp))]));
} else {
  out.push(`before: ${head(a)}`, `after:  ${head(b)}`);
  const keys = ['cpu', 'renderer', 'chromium', 'gpu', 'simulated', 'threads', 'throttle', 'uncapped', 'staticCameras', 'pad', 'clock', 'urlx'];
  const diff = keys.filter(k => JSON.stringify(a.meta[k]) !== JSON.stringify(b.meta[k]));
  if (JSON.stringify(a.meta.viewport) !== JSON.stringify(b.meta.viewport)) diff.push('viewport');
  if (JSON.stringify(a.meta.timing) !== JSON.stringify(b.meta.timing)) diff.push('timing');
  out.push(diff.length ? `MEASURED DIFFERENTLY: ${diff.map(k => `${k} ${JSON.stringify(a.meta[k])} → ${JSON.stringify(b.meta[k])}`).join('; ')}` : 'measured the same way', '');
  const A = byConfig(a), B = byConfig(b), both = [...A.keys()].filter(k => B.has(k) && a.meta.configs[k] === b.meta.configs[k]);
  const show = ['cpu', 'mainMsPerS', 'layerize', 'paint', 'fps', 'p99', 'over20pct', 'ready'];
  out.push(row(['cfg', ...show.map(c => COLS.find(x => x[0] === c)[1])]));
  if (md) out.push(row(['---', ...show.map(() => '---')]));
  for (const k of both) out.push(row([k, ...show.map(c => { const dp = COLS.find(x => x[0] === c)[2], x = A.get(k)[c], y = B.get(k)[c]; return x == null || y == null ? '–' : `${fmt(x, dp)} → ${fmt(y, dp)}${x ? ` (${y >= x ? '+' : ''}${Math.round(100 * (y - x) / x)}%)` : ''}`; })]));
  const only = [...new Set([...A.keys(), ...B.keys()])].filter(k => !both.includes(k));
  if (only.length) out.push('', `not compared (in one file only, or a different query): ${only.join(', ')}`);
}
console.log(out.join('\n'));
