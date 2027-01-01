// Shared parts of the performance benches (item 233): Playwright and Chromium, a local server for the repository, the
// demo's camera pictures held still, CPU time from /proc, and a description of the machine and build each result came from.
// Dev-only: nothing here is installed or shipped. See docs/PERFORMANCE.md.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync, execSync} from 'node:child_process';

export const env = process.env;
export const root = path.resolve(new URL('../..', import.meta.url).pathname);
export const {chromium} = await import(env.PLAYWRIGHT || 'playwright-core');
export const exe = env.CHROMIUM || undefined;

const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg'};

/** Serves the repository on 127.0.0.1 (a free port unless PORT is set), as the demo needs. → {base, close} */
export async function serve() {
  const server = http.createServer((req, res) => {
    let file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store'}).end(fs.readFileSync(file));
  }).listen(+(env.PORT || 0), '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  return {base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise(r => server.close(r))};
}

/** The demo's address for a configuration's query: no setup, no demo bar. */
export const demoUrl = (base, q) => `${base}/demo/?setup=0&bar=0&${q}${env.URLX ? `&${env.URLX}` : ''}`;

/**
 * The demo's cameras were animated SVGs until 5.0.1 (still photos since), which no real camera is: with the animation they made
 * Tile View look about twice as costly. An older demo's are served still unless STATICCAM=0.
 */
export async function stillCameras(page) {
  if (env.STATICCAM === '0') return;
  await page.route(/cam-[^/]*\.svg/, async r => {
    try { const res = await r.fetch(); const t = (await res.text()).replace(/<animate[^>]*\/>/g, '').replace(/<animate[\s\S]*?<\/animate\w*>/g, ''); await r.fulfill({response: res, body: t}); } catch {}
  });
}

/** Waits until the card has its model and has drawn a page. */
export const cardReady = page => page.waitForFunction(() => window.__card?._model && window.__card.shadowRoot?.querySelector('#view [class]'), null, {timeout: 30000});

/** Chromium switches: a tag to find its processes, no background throttling, the GPU unless GPU=0, no vsync with UNCAPPED=1. */
export function chromeArgs(tag, {gpu = env.GPU !== '0', uncapped = !!env.UNCAPPED} = {}) {
  const args = [`--${tag}`, '--disable-background-timer-throttling', '--disable-renderer-backgrounding'];
  if (uncapped) args.push('--disable-gpu-vsync', '--disable-frame-rate-limit');
  if (gpu) args.push('--enable-gpu', '--ignore-gpu-blocklist');
  return args;
}

const HZ = 100;   // clock ticks a second in /proc/<pid>/stat on Linux
/** CPU time (ticks) of the browser started with `--<tag>` and every process under it, in all and by process type. Linux only. */
export function treeCpu(tag) {
  const ps = execSync('ps -eo pid,ppid,args --no-headers').toString().trim().split('\n').map(l => l.trim().split(/\s+/));
  const top = ps.find(p => p.slice(2).join(' ').includes(`--${tag}`) && !p[2].includes('ps'));
  if (!top) return {total: 0, byType: {}};
  const kids = new Map(); for (const p of ps) (kids.get(p[1]) || kids.set(p[1], []).get(p[1])).push(p);
  const out = {total: 0, byType: {}}, stack = [top];
  while (stack.length) {
    const p = stack.pop(); stack.push(...(kids.get(p[0]) || []));
    try {
      const f = fs.readFileSync(`/proc/${p[0]}/stat`, 'utf8').split(') ')[1].split(' '), cmd = p.slice(2).join(' ');
      const t = +f[11] + +f[12], type = (cmd.match(/--type=([\w-]+)/) || [, 'browser'])[1];
      const sub = type === 'utility' ? ((cmd.match(/--utility-sub-type=([\w.]+)/) || [])[1] || 'utility').split('.').pop() : type;
      out.total += t; out.byType[sub] = (out.byType[sub] || 0) + t;
    } catch {}
  }
  return out;
}
/** Percent of one core between two treeCpu() readings `secs` apart, in all and by process type. */
export const cpuPercent = (a, b, secs) => ({total: +(100 * (b.total - a.total) / HZ / secs).toFixed(1),
  byType: Object.fromEntries(Object.entries(b.byType).map(([k, v]) => [k, +(100 * (v - (a.byType[k] || 0)) / HZ / secs).toFixed(1)]))});

const run = (cmd, args) => { try { return execFileSync(cmd, args, {cwd: root, stdio: ['ignore', 'pipe', 'ignore']}).toString().trim(); } catch { return null; } };

/** What a result was measured on and with, so two files can be told apart and compared fairly. */
export async function machine(browser, {gpu, simulated}) {
  const page = await browser.newPage();
  const renderer = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl'); if (!c) return 'no WebGL'; const e = c.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
  await page.close();
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  return {version: pkg.version, commit: run('git', ['rev-parse', '--short', 'HEAD']), dirty: !!run('git', ['status', '--porcelain', '--', 'src', 'dist', 'themes', 'demo']),
    built: fs.statSync(path.join(root, 'dist/pg-dash-next.js')).mtime.toISOString(), chromium: browser.version(), renderer, gpu, simulated,
    cpu: os.cpus()[0]?.model?.trim(), threads: os.cpus().length, memGB: Math.round(os.totalmem() / 2 ** 30), platform: `${os.platform()} ${os.release()}`, node: process.version, at: new Date().toISOString()};
}

/** Writes results as JSON (and says where). */
export function save(file, data) {
  fs.mkdirSync(path.dirname(path.resolve(file)), {recursive: true});
  fs.writeFileSync(file, JSON.stringify(data, null, 1) + '\n');
  console.error(`wrote ${file}`);
}
