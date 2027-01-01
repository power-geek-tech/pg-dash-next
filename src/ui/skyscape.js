// The painter behind Enhanced animations: draws the sky of wxsky.js on one small canvas the size of the tile (about 140 px) or the
// forecast's top. Clouds, fog, the moon and the sun's rays are computed once from noise, with light falling through them, and kept as
// small pictures; a frame only slides those pictures and draws the rain, snow or lightning over them. No image files and no WebGL.
// Every scene is a function of time alone, so any moment is a finished picture and a paused sky carries on from where it stopped.

const SK_FRAME = 32, SK_DPR = 2;   // ms between frames (about 30 a second), and the sharpest canvas
const skClamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const skMix = (a, b, t) => a + (b - a) * t;
const skStep = (a, b, v) => { const t = skClamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const skMod = (v, n) => ((v % n) + n) % n;

/** Random numbers that are the same every time for a seed. */
export function skRandom(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ── noise ──
const SK_PERM = (() => {
  const r = skRandom(7), p = Array.from({length: 256}, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return Uint8Array.from([...p, ...p]);
})();
const SK_GX = Float32Array.from({length: 16}, (_, i) => Math.cos(i * Math.PI / 8)), SK_GY = Float32Array.from({length: 16}, (_, i) => Math.sin(i * Math.PI / 8));

/** Smooth noise, about -0.7 to 0.7. With `wrap` it repeats every `wrap` across, so a strip can scroll forever. */
export function skNoise(x, y, wrap = 256) {
  const xf = Math.floor(x), yf = Math.floor(y), dx = x - xf, dy = y - yf;
  const x0 = skMod(xf, wrap), x1 = (x0 + 1) % wrap, y0 = yf & 255, y1 = (y0 + 1) & 255;
  const u = dx * dx * dx * (dx * (dx * 6 - 15) + 10), v = dy * dy * dy * (dy * (dy * 6 - 15) + 10);
  const a = SK_PERM[SK_PERM[x0 & 255] + y0] & 15, b = SK_PERM[SK_PERM[x1 & 255] + y0] & 15, c = SK_PERM[SK_PERM[x0 & 255] + y1] & 15, d = SK_PERM[SK_PERM[x1 & 255] + y1] & 15;
  const n0 = SK_GX[a] * dx + SK_GY[a] * dy, n1 = SK_GX[b] * (dx - 1) + SK_GY[b] * dy, n2 = SK_GX[c] * dx + SK_GY[c] * (dy - 1), n3 = SK_GX[d] * (dx - 1) + SK_GY[d] * (dy - 1);
  return skMix(skMix(n0, n1, u), skMix(n2, n3, u), v);
}
function skFbm(x, y, oct, wrap = 256) {
  let s = 0, a = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * skNoise(x, y + i * 17.3, wrap); n += a; a *= .5; x *= 2; y *= 2; wrap *= 2; }
  return s / n;
}

// ── pictures made once ──
// Each recipe is a generator that yields every few rows, so making a cloud never holds up a tap on a slow tablet.

const skCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const skRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** Light 0–1 and cover 0–1 per pixel → a picture, through three colors: shade, middle, lit. */
function skTone(w, h, light, cover, tones) {
  const c = skCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), px = im.data, [a, b, d] = tones.map(skRgb);
  for (let i = 0, o = 0; i < w * h; i++, o += 4) {
    const l = skClamp(light[i]), lo = l < .5, t = lo ? l * 2 : l * 2 - 1, p = lo ? a : b, q = lo ? b : d;
    px[o] = skMix(p[0], q[0], t); px[o + 1] = skMix(p[1], q[1], t); px[o + 2] = skMix(p[2], q[2], t); px[o + 3] = 255 * skClamp(cover[i]);
  }
  g.putImageData(im, 0, 0);
  return c;
}

/** Smooth noise in three dimensions, about -1 to 1: two slices of skNoise's kind would show seams, so this one has its own corners. */
function skNoise3(x, y, z) {
  const xf = Math.floor(x), yf = Math.floor(y), zf = Math.floor(z), dx = x - xf, dy = y - yf, dz = z - zf, X = xf & 255, Y = yf & 255, Z = zf & 255;
  const u = dx * dx * (3 - 2 * dx), v = dy * dy * (3 - 2 * dy), w = dz * dz * (3 - 2 * dz), P = SK_PERM;
  const A = P[X] + Y, B = P[X + 1 & 255] + Y, a0 = P[A & 255] + Z, a1 = P[A + 1 & 255] + Z, b0 = P[B & 255] + Z, b1 = P[B + 1 & 255] + Z;
  const x0 = P[a0 & 255] + (P[b0 & 255] - P[a0 & 255]) * u, x1 = P[a1 & 255] + (P[b1 & 255] - P[a1 & 255]) * u;
  const x2 = P[a0 + 1 & 255] + (P[b0 + 1 & 255] - P[a0 + 1 & 255]) * u, x3 = P[a1 + 1 & 255] + (P[b1 + 1 & 255] - P[a1 + 1 & 255]) * u;
  const y0 = x0 + (x1 - x0) * v, y1 = x2 + (x3 - x2) * v;
  return (y0 + (y1 - y0) * w) / 127.5 - 1;
}

/**
 * One heaped cloud as a small block of air: rounded heaps roughened by noise, sunlight carried down through it from the upper right and
 * dimmed by what it passes, then looked at from the front. That's what gives it bright shoulders, soft edges and a gray base.
 */
function* skCumulus(seed) {
  const W = 182, H = 104, D = 22, r = skRandom(seed), base = .8, puffs = [], peak = .35 + .3 * r();
  const heap = (k, up, rad) => puffs.push([.22 + 1.31 * k, base - up, (r() - .5) * .12, rad]);
  for (let i = 0; i < 10; i++) { const k = (i + .5) / 10, dome = Math.max(0, 1 - Math.abs(k - peak) * 1.5), rad = .085 + .085 * dome + .03 * r(); heap(k, rad * .6, rad); }
  for (let i = 0; i < 9; i++) { const k = skClamp(peak + (r() - .5) * .62, .1, .9), dome = 1 - Math.abs(k - peak) * 1.7; heap(k, .1 + .17 * dome * r(), .085 + .08 * r() * dome); }
  for (let i = 0; i < 5; i++) heap(peak + (r() - .5) * .26, .2 + .2 * r(), .095 + .05 * r());
  const dens = new Float32Array(W * H * D), sun = new Float32Array(W * H * D), light = new Float32Array(W * H), cover = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const v = y / H;
    for (let x = 0; x < W; x++) {
      const u = x / H, here = [];
      for (const [px, py, pz, pr] of puffs) { const e = 1 - ((u - px) ** 2 + (v - py) ** 2) / (pr * pr); if (e > -.55) here.push(e, pz, 1 / (pr * pr)); }
      if (!here.length) continue;
      for (let z = 0; z < D; z++) {
        const q = (z / D - .5) * .46;
        let near = -1;
        for (let k = 0; k < here.length; k += 3) { const e = here[k] - (q - here[k + 1]) ** 2 * here[k + 2]; if (e > near) near = e; }
        if (near < -.55) continue;
        const n = skNoise3(u * 8 + seed * 7, v * 8, q * 8) * .5 + skNoise3(u * 17, v * 17 + seed, q * 17) * .28 + skNoise3(u * 35, v * 35, q * 35 + seed) * .16;
        const m = (near * .75 + n * .95 + .12) * 1.5;
        if (m > 0) dens[(y * W + x) * D + z] = Math.min(1, m) * (1 - skStep(base - .05, base + .06, v + n * .05));
      }
    }
    if (y % 2) yield;
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
      const i = (y * W + x) * D + z;
      let l = 1;
      if (y && x < W - 1) { const up = ((y - 1) * W + x) * D, z1 = Math.max(0, z - 1); l = .42 * sun[up + z] + .33 * sun[up + D + z] + .16 * sun[up + z1] + .09 * sun[up + D + z1]; }
      sun[i] = l * Math.exp(-dens[i] * .15);
    }
    if (y % 8 === 7) yield;
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let through = 1, lit = 0;
      const open = .34 * (1 - skStep(.3, base, y / H)) + .08;   // the open sky lights the top more than the base
      for (let z = 0; z < D && through > .01; z++) {
        const i = (y * W + x) * D + z, d = dens[i];
        if (!d) continue;
        const stop = 1 - Math.exp(-d * .55);
        lit += through * stop * (sun[i] * .95 + open);
        through *= 1 - stop;
      }
      const i = y * W + x, c = 1 - through;
      cover[i] = skStep(0, .95, c); light[i] = c > .004 ? lit / c * 1.16 - .13 : 0;
    }
  }
  return {W, H, light, cover};
}

/** A strip of layered cloud that repeats across. `kind`: overcast (heavy, rolling), bank (the same with a soft top edge), wisps (thin, combed by wind) or mist (soft and flat). */
function* skStrip(kind, seed) {
  const W = kind === 'mist' ? 256 : 512, H = kind === 'mist' ? 80 : 150, over = kind === 'overcast' || kind === 'bank';
  const [fx, fy, oct, warp] = {overcast: [5, 2.6, 5, .9], bank: [6, 2.6, 5, 1], wisps: [4, 5.5, 5, 1.3], mist: [3, 1.6, 4, .6]}[kind];
  const d = new Float32Array(W * H), light = new Float32Array(W * H), cover = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W * fx, v = y / H * fy + seed * 5.1, q = skFbm(u, v + 31, 3, fx);
      d[y * W + x] = .5 + .85 * skFbm(u + warp * q, v + warp * q * .6, oct, fx) + (over ? .22 * Math.abs(skNoise(u * 3 + q, v * 3, fx * 3)) : 0);
    }
    if (y % 6 === 5) yield;
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x, v = y / H;
      let thick = 0;
      for (let k = 1; k <= 6; k++) thick += Math.max(0, d[Math.max(0, y - k * 3) * W + (x + k * 2) % W] - .38);
      const edge = skStep(0, .16, v) * (1 - skStep(.6, 1, v));
      light[i] = over ? .04 + 1.12 * Math.exp(-thick * 1.35) + .8 * (d[i] - .5) : kind === 'mist' ? .35 + .6 * d[i] : .6 + .4 * d[i];
      cover[i] = over ? (kind === 'bank' ? skStep(.3, .62, d[i]) * skStep(.02, .34, v + (d[i] - .5) * .3) : skStep(.22, .55, d[i] + .25 * (1 - v))) * (1 - skStep(.58, 1, v + (d[i] - .5) * .5)) : kind === 'mist' ? skStep(.3, .8, d[i]) * skStep(0, .4, v) * (1 - skStep(.6, 1, v)) : skStep(.5, .95, d[i]) * edge;
    }
    if (y % 12 === 11) yield;
  }
  return {W, H, light, cover};
}

/** The moon: a lit ball with its dark seas, a thick crescent, the rest just visible in earthshine. */
function* skMoonBall() {
  const W = 96, R = 46, light = new Float32Array(W * W), cover = new Float32Array(W * W);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const a = (x + .5 - W / 2) / R, b = (y + .5 - W / 2) / R, rr = a * a + b * b, i = y * W + x;
    if (rr > 1.05) continue;
    const c = Math.sqrt(Math.max(0, 1 - rr)), seas = skStep(-.05, .3, skFbm(a * 1.7 + 4, b * 1.7 + 9, 4)), pits = skFbm(a * 7, b * 7 + 3, 3);
    const lit = skStep(-.06, .34, a * .86 - b * .34 - c * .3);
    light[i] = (.96 - .34 * seas + .22 * pits) * (.07 + .93 * lit);
    cover[i] = skStep(1.03, .95, Math.sqrt(rr)) * (.2 + .8 * lit);
  }
  yield;
  return {W, H: W, light, cover};
}

/** Soft light shafts around the sun; two of these turning against each other shimmer. */
function* skShafts(seed) {
  const W = 256, light = new Float32Array(W * W).fill(1), cover = new Float32Array(W * W);
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const a = (x - W / 2) / (W / 2), b = (y - W / 2) / (W / 2), r = Math.hypot(a, b), t = (Math.atan2(b, a) / (2 * Math.PI) + .5);
      const n = skNoise(t * 18, seed, 18) + .7 * skNoise(t * 42, seed + 5, 42);
      cover[y * W + x] = skStep(-.25, .75, n) * (1 - skStep(.08, 1, r)) * skStep(.02, .3, r);
    }
    if (y % 24 === 23) yield;
  }
  return {W, H: W, light, cover};
}

const SK_RECIPES = {cumulus: skCumulus, strip: skStrip, moon: skMoonBall, shafts: skShafts};
const skShapes = new Map(), skPics = new Map(), skJobs = [];
let skTimer = 0;
function skWork() {
  skTimer = 0;
  const until = performance.now() + 7;
  while (skJobs.length && performance.now() < until) {
    const {it, done} = skJobs[0], s = it.next();
    if (s.done) { skJobs.shift(); done(s.value); }
  }
  if (skJobs.length) skTimer = setTimeout(skWork, 9);
}
/** A picture by recipe and tones, once it's ready; until then null, and `ready` is called when it is. */
function skPicture([recipe, ...args], tones, ready) {
  const shape = [recipe, ...args].join(), key = `${shape}|${tones}`;
  if (skPics.has(key)) return skPics.get(key);
  const known = skShapes.get(shape);
  if (known?.light) { const c = skTone(known.W, known.H, known.light, known.cover, tones); skPics.set(key, c); return c; }
  if (known) known.push(ready);
  else {
    const wait = [ready];
    skShapes.set(shape, wait);
    skJobs.push({it: SK_RECIPES[recipe](...args), done: v => { skShapes.set(shape, v); for (const f of new Set(wait)) f(); }});
    skTimer ||= setTimeout(skWork, 0);
  }
  return null;
}

let skDots = null;
/** The few shared brushes: a soft dot, a crisper flake and a raindrop's streak. */
function skBrushes() {
  if (skDots) return skDots;
  const dot = (stops, n = 64) => { const c = skCanvas(n, n), g = c.getContext('2d'), f = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); for (const [a, o] of stops) f.addColorStop(a, `rgba(255,255,255,${o})`); g.fillStyle = f; g.fillRect(0, 0, n, n); return c; };
  const streak = skCanvas(8, 96), g = streak.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 96);
  for (const [a, o] of [[0, 0], [.55, .3], [.92, .95], [1, 0]]) f.addColorStop(a, `rgba(214,232,255,${o})`);
  g.fillStyle = f;
  g.beginPath(); g.moveTo(4, 0); g.quadraticCurveTo(7, 70, 6.6, 90); g.arc(4, 91, 2.6, 0, Math.PI); g.quadraticCurveTo(1, 70, 4, 0); g.fill();
  return (skDots = {soft: dot([[0, 1], [.25, .6], [.6, .16], [1, 0]]), flake: dot([[0, 1], [.42, .95], [.7, .35], [1, 0]]), bokeh: dot([[0, .55], [.7, .5], [.88, .3], [1, 0]]), streak});
}

// ── what each sky is made of ──
const SK_DAY = {white: ['#7489a8', '#c3d0e2', '#ffffff'], gray: ['#3f4a5c', '#76849a', '#b9c5d6'], rain: ['#232d3d', '#4a586e', '#8494ab'], storm: ['#15182a', '#343a55', '#6a7191'], snow: ['#5d6d85', '#8c9db6', '#cfdbea']};
const SK_NIGHT = {white: ['#141c36', '#36446c', '#8b9cc8'], gray: ['#10162a', '#2a3350', '#566386'], rain: ['#0b1020', '#222b42', '#47546f'], storm: ['#0a0b18', '#22253d', '#4c5274'], snow: ['#1a2440', '#3b4969', '#7c8db0']};

/** The sky's own colors, top to bottom: [day, night]. wxsky.js paints the same ones under the canvas. */
export const SKY_COLORS = {
  sun: [['#0f4f9e', '#2f86d2', '#86c2ea'], ['#050a22', '#101c48', '#2b3566']],
  part: [['#17559f', '#3a86cb', '#8fc0e2'], ['#070d28', '#14214c', '#313d6a']],
  cloud: [['#3d4d63', '#5b6c84', '#7c8ca2'], ['#0b1122', '#1a2339', '#2b3650']],
  wind: [['#2f5a86', '#5484ad', '#8fb0c8'], ['#081024', '#17233f', '#2c3b5a']],
  rain: [['#26344a', '#3b4d66', '#566a83'], ['#090f1d', '#172135', '#26334a']],
  storm: [['#14172a', '#2a2f4c', '#474c6e'], ['#080916', '#171a30', '#2a2d4a']],
  snow: [['#4c627f', '#6d84a1', '#96a9c0'], ['#0e1730', '#24314f', '#3f4e6e']],
  fog: [['#5a6674', '#76828f', '#8b959f'], ['#141a27', '#252d3c', '#384252']],
  plain: [['#3d4d63', '#54647b', '#6d7d94'], ['#0b1122', '#1a2339', '#2b3650']],
};
/** Which colors a sky uses. */
export const skyColorsOf = (kind, night) => (SKY_COLORS[{clear: 'sun', pour: 'rain', sleet: 'rain', hail: 'rain', stormrain: 'storm'}[kind] || kind] || SKY_COLORS.plain)[kind === 'clear' || night ? 1 : 0];

/** How much falls in a sky, per 100 px of width (a wide banner stops at 500): rain [far, middle, near], snow the same, hail. */
export const SKY_FALL = {rain: {rain: [26, 14, 4]}, pour: {rain: [40, 25, 7], fast: 1.35}, stormrain: {rain: [36, 22, 6], fast: 1.25}, snow: {snow: [30, 16, 5]}, sleet: {rain: [18, 9, 2], snow: [12, 8, 1]}, hail: {rain: [14, 6, 1], hail: 9}};

// ── lightning ──
const SK_EVERY = 7.5;
/** A lightning strike at `t` seconds: which one, how bright its bolt is and how lit the clouds are (0–1). Two pulses at most, then a fade: gentle on eyes sensitive to flashing. */
export function skyStrike(t) {
  const n = Math.floor(t / SK_EVERY), s = t - n * SK_EVERY - .6 - skRandom(n + 3)() * 2.4;
  if (s < 0 || s > 1.1) return {n, bolt: 0, glow: 0};
  const bolt = s < .05 ? s / .05 : s < .4 ? 1 - .55 * skStep(.05, .16, s) + .4 * skStep(.2, .26, s) * (1 - skStep(.28, .4, s)) : .45 * (1 - skStep(.4, .75, s));
  return {n, bolt, glow: s < .4 ? bolt : .45 * (1 - skStep(.4, 1.1, s))};
}
/** The moment a sky starts from, and the one a still sky shows: for a storm, a bolt already fading, so the picture says storm without moving. */
export function skyStart(kind) {
  if (kind !== 'storm' && kind !== 'stormrain') return 11.3;
  let t = SK_EVERY;
  while (skyStrike(t).bolt < .9) t += .02;
  return t + .22;
}
/** A bolt from (0,0) to about (0,1): lines of [x, y] points, the trunk first, then its branches. */
export function skyBolt(seed) {
  const r = skRandom(seed * 13 + 5), out = [];
  const path = (x, y, dx, len, w, depth) => {
    const n = Math.max(4, Math.round(len * 20)), pts = [[x, y]];
    for (let i = 1; i <= n; i++) {
      x += dx / n + (r() - .5) * .085 * (depth ? .7 : 1); y += len / n * (.75 + r() * .5);
      pts.push([x, y]);
      if (depth < 2 && i > 2 && i < n - 1 && r() < (depth ? .1 : .24)) path(x, y, (r() < .5 ? -1 : 1) * (.14 + r() * .22), (.16 + r() * .26) * (1 - .45 * depth), w * .5, depth + 1);
    }
    out[depth ? 'push' : 'unshift']({pts, w});
  };
  path(0, 0, (r() - .5) * .3, 1, 1, 0);
  return out;
}

/** Builds the scene's layers for one size. Returns draw(g, t): the whole frame at `t` seconds. `pic` hands out pictures, or null while they're being made. */
function skScene(kind, night, w, h, pic) {
  const tones = night ? SK_NIGHT : SK_DAY, u = h / 140, wide = w / h, {soft, flake, bokeh, streak} = skBrushes(), rnd = skRandom(kind.length * 31 + 11), fall = SKY_FALL[kind] || {};
  const back = skCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))), bg = back.getContext('2d'), [c0, c1, c2] = skyColorsOf(kind, night);
  const grad = bg.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, c0); grad.addColorStop(.55, c1); grad.addColorStop(1, c2);
  bg.fillStyle = grad; bg.fillRect(0, 0, w, h);
  const dark = kind === 'clear' || night, steps = [], front = [];
  const glow = (g, x, y, r, color, a) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(${color},${a})`); f.addColorStop(.35, `rgba(${color},${a * .38})`); f.addColorStop(.7, `rgba(${color},${a * .08})`); f.addColorStop(1, `rgba(${color},0)`); g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const slides = new Map();   // a repeating fill, moved by its own transform: no joins to see
  const slide = (g, im, {y, tall, long, speed, a, from}, t) => {
    const W = tall * h * long * Math.min(1.5, Math.max(1, wide / 2.4)), H = tall * h, top = Math.max(0, y * h);
    if (!slides.has(im)) slides.set(im, g.createPattern(im, 'repeat-x'));
    const f = slides.get(im);
    f.setTransform(new DOMMatrix([W / im.width, 0, 0, H / im.height, skMod(t * speed * u + from * W, W), y * h]));
    g.globalAlpha = a; g.fillStyle = f; g.fillRect(0, top, w, y * h + H - top - 1); g.globalAlpha = 1;
  };
  const overW = Math.max(1, wide / 1.15);   // a wide banner spreads the same clouds over more room

  // A strip of cloud sliding along, repeated as often as the width needs.
  const strip = (name, seed, tone, {y, tall, long = 3.4, speed, a = 1, from = 0}) => { const p = ['strip', name, seed]; steps.push((g, t) => {
    const im = pic(p, tone); if (im) slide(g, im, {y, tall, long, speed, a, from}, t);
  }); };
  // Heaped clouds drifting across: [picture, start 0–1 across, top, width in tile heights, speed, opacity]
  // Behind the words they thin to a haze, so a white cloud never swallows white text.
  const reach = Math.min(w, 300 * u), air = skCanvas(back.width, back.height), ag = air.getContext('2d'), thin = ag.createLinearGradient(0, 0, reach, 0);
  for (const [k, a] of [[0, .68], [.55, .62], [.78, .3], [1, 0]]) thin.addColorStop(k, `rgba(0,0,0,${a})`);
  const heaps = (list, tone) => steps.push((g, t) => { ag.globalCompositeOperation = 'source-over'; ag.clearRect(0, 0, w, h); for (const [seed, x0, top, size, speed, a] of list) {
    const im = pic(['cumulus', seed], tone); if (!im) continue;
    const W = size * h, H = W * 104 / 182, span = w + W * 1.15;
    ag.globalAlpha = a;
    ag.drawImage(im, skMod(x0 * span + t * speed * u, span) - W * 1.05, top * h + Math.sin(t * .13 + seed) * 1.2 * u, W, H);
  }
    ag.globalAlpha = 1; ag.globalCompositeOperation = 'destination-out'; ag.fillStyle = thin; ag.fillRect(0, 0, reach, h);
    g.drawImage(air, 0, 0, w, h);
  });

  if (dark && (kind === 'clear' || kind === 'part')) {
    // stars: most are painted once, the bright ones twinkle on their own
    const n = Math.round(70 * Math.max(1, wide * .8)), tw = [];
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() ** 1.25 * h, m = rnd(), tint = rnd() < .22 ? '255,226,196' : rnd() < .4 ? '186,208,255' : '255,255,255';
      if (m > .84) tw.push([x, y, (1.1 + rnd()) * u, rnd() * 9, .7 + rnd() * 1.3]);
      else { bg.fillStyle = `rgba(${tint},${.18 + .62 * m * m})`; bg.beginPath(); bg.arc(x, y, (.32 + .42 * m) * u, 0, 7); bg.fill(); }
    }
    steps.push((g, t) => { g.globalCompositeOperation = 'lighter'; for (const [x, y, r, p, s] of tw) { const a = .5 + .5 * Math.sin(t * s + p) * Math.sin(t * s * .37 + p * 2), q = r * 4.4; g.globalAlpha = .25 + .75 * a; g.drawImage(soft, x - q / 2, y - q / 2, q, q); g.drawImage(flake, x - r * .5, y - r * .5, r, r); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; });
    const mx = w - 34 * u, my = 33 * u, mr = 17 * u;
    glow(bg, mx, my, 78 * u, '150,176,240', .34);
    if (kind === 'clear') strip('wisps', 4, ['#27335e', '#3d4c80', '#6679b4'], {y: .25, tall: .85, speed: .9, a: .34});
    steps.push(g => { const im = pic(['moon'], ['#0a1230', '#a9b4cf', '#fffdf3']); if (im) g.drawImage(im, mx - mr, my - mr, mr * 2, mr * 2); });
  }
  if (!dark && (kind === 'sun' || kind === 'part')) {
    const x = w - 25 * u, y = 23 * u, part = kind === 'part';
    glow(bg, x, y, 200 * u, '255,232,180', .42); glow(bg, x, y, 70 * u, '255,240,205', .45);
    strip('wisps', 2, ['#dbeaf8', '#f2f8fd', '#ffffff'], {y: part ? -.05 : .12, tall: .95, speed: 1.7, a: part ? .3 : .42});
    steps.push((g, t) => {
      const a = pic(['shafts', 1.5], ['#fff3cf', '#fff6dc', '#fff9e8']), b = pic(['shafts', 8.5], ['#fff3cf', '#fff6dc', '#fff9e8']);
      g.globalCompositeOperation = 'lighter';
      if (a && b) for (const [im, turn, al] of [[a, t * .016, .24], [b, -t * .021, .2]]) { const R = (150 + 5 * Math.sin(t * .4 + al * 9)) * u; g.save(); g.translate(x, y); g.rotate(turn); g.globalAlpha = al; g.drawImage(im, -R, -R, 2 * R, 2 * R); g.restore(); }
      const pulse = 1 + .035 * Math.sin(t * .7);
      g.globalAlpha = .62; let q = 46 * u * pulse; g.drawImage(soft, x - q, y - q, q * 2, q * 2);
      g.globalAlpha = 1; q = 14 * u; g.drawImage(flake, x - q, y - q, q * 2, q * 2);
      // the lens: faint ghosts on the line from the sun through the middle
      if (!part) for (const [k, r, al] of [[.62, 7, .1], [.86, 12, .07], [1.2, 5, .09], [1.46, 17, .05]]) { const gx = x + (w * .42 - x) * k + Math.sin(t * .11) * 2 * u, gy = y + (h * .62 - y) * k, s = r * u; g.globalAlpha = al; g.drawImage(bokeh, gx - s, gy - s, 2 * s, 2 * s); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    });
  }
  if (kind === 'part') {
    const more = Math.ceil(overW) - 1, list = [[12, .84, .04, .8, 2.1, .9], [3, .6, .36, 1.2, 3.6, 1], [15, .08, .46, .95, 3.0, .95]];
    for (let i = 0; i < more; i++) list.push([[12, 3, 15][i % 3], (.22 + i * .31) % 1, .06 + .4 * ((i * .37) % 1), .7 + .4 * ((i * .61) % 1), 2 + 1.5 * ((i * .43) % 1), .95]);
    heaps(list, tones.white);
  }
  if (kind === 'cloud' || kind === 'plain') {
    strip('overcast', 1, tones.gray, {y: -.2, tall: 1.1, speed: 2.2, a: .85});
    strip('bank', 5, tones.gray, {y: .16, tall: 1, long: 3, speed: 4.2, a: .9, from: .4});
    if (kind === 'cloud') heaps([[3, .7, .4, 1.3, 5, .8], ...(wide > 2 ? [[15, .2, .36, 1.1, 4.4, .75], [12, .45, .44, 1, 5.4, .75]] : [])], tones.gray);
  }
  if (kind === 'wind') {
    strip('wisps', 2, night ? ['#2a3960', '#46588a', '#7d90c0'] : ['#bcd0e2', '#dfeaf4', '#ffffff'], {y: -.1, tall: .8, speed: 16, a: .75});
    strip('wisps', 4, night ? ['#2a3960', '#46588a', '#7d90c0'] : ['#c9d9e8', '#eaf2f8', '#ffffff'], {y: .3, tall: .8, long: 4.2, speed: 27, a: .55});
    heaps([[15, .15, .02, .8, 17, .8], [12, .62, .46, .95, 24, .75], ...(wide > 2 ? [[3, .4, .16, 1, 20, .75], [15, .85, .44, .85, 22, .75]] : [])], tones.white);
    // gusts: long thin curls of air
    const gusts = Array.from({length: Math.round(5 * Math.max(1, wide * .7))}, () => [rnd(), .12 + .76 * rnd(), .5 + rnd() * .5, rnd() * 6, .6 + rnd() * .7]);
    steps.push((g, t) => { g.lineCap = 'round'; for (const [p, y, l, f, s] of gusts) {
      const k = skMod(p + t * s * .16 / Math.max(1, wide * .55), 1), x = (k * 1.7 - .5) * w, L = l * 92 * u, a = Math.sin(Math.PI * k) * .5;
      const f1 = g.createLinearGradient(x, 0, x + L, 0); for (const [at, o] of [[0, 0], [.35, .35], [.7, 1], [1, 0]]) f1.addColorStop(at, `rgba(255,255,255,${(a * o).toFixed(3)})`);
      g.strokeStyle = f1; g.lineWidth = .9 * u; g.beginPath();
      for (let q = 0; q <= L; q += 5 * u) g[q ? 'lineTo' : 'moveTo'](x + q, y * h + Math.sin(q / (34 * u) + f) * 4.5 * u);
      g.stroke();
    } });
  }
  if (kind === 'fog') {
    // ridges of trees fading into the distance, with banks of fog drifting between them
    const ridge = (base, amp, color, seed) => { const c = skCanvas(Math.round(w), Math.round(h)), g = c.getContext('2d'), r = skRandom(seed); g.fillStyle = color; g.beginPath(); g.moveTo(0, h);
      const step = 3.1 * u; for (let x = -step; x <= w + step; x += step) { const y = (base - amp * skFbm(x / (70 * u) + seed, seed, 3)) * h, tall = (3 + 8 * r() ** 2) * u * (1 + amp * 3); g.lineTo(x, y); g.lineTo(x + step * .5, y - tall); } g.lineTo(w, h); g.fill(); return c; };
    const [r1, r2, r3] = night ? ['rgba(30,38,52,.5)', 'rgba(20,27,39,.7)', 'rgba(11,16,25,.85)'] : ['rgba(88,101,113,.42)', 'rgba(66,79,91,.6)', 'rgba(44,56,67,.8)'], mist = night ? ['#222a38', '#3b4557', '#5c677a'] : ['#8d98a4', '#b2bbc4', '#d3d9de'];
    for (const [c, seed, y, speed, a] of [[ridge(.52, .22, r1, 3), 1, .18, 3.2, .7], [ridge(.7, .2, r2, 9), 2, .38, -4.6, .75], [ridge(.9, .16, r3, 14), 3, .5, 6.4, .72]]) { steps.push(g => g.drawImage(c, 0, 0, w, h)); strip('mist', seed, mist, {y, tall: .62, long: 4.4, speed, a, from: seed * .3}); }
  }

  const wet = !!fall.rain && kind !== 'stormrain' && kind !== 'storm', storm = kind === 'storm' || kind === 'stormrain';
  if (wet || storm || kind === 'snow') {
    const tone = storm ? tones.storm : kind === 'snow' ? tones.snow : tones.rain;
    strip('overcast', 2, tone, {y: -.24, tall: 1.05, speed: kind === 'snow' ? 1.8 : 3.2, a: .9});
    strip('overcast', 1, tone, {y: -.3, tall: .95, long: 2.9, speed: kind === 'snow' ? 3.4 : 6, a: .95, from: .35});
  }
  if (storm) {
    const bolts = new Map();
    steps.push((g, t) => {
      const {n, bolt, glow: lit} = skyStrike(t);
      if (lit <= 0) return;
      const r = skRandom(n + 40), x = w * (wide > 2 ? .45 + .45 * r() : .6 + .2 * r()), y = .06 * h;
      g.globalCompositeOperation = 'lighter';
      glow(g, x, y + .08 * h, 120 * u, '150,160,255', .5 * lit); glow(g, x, y, 40 * u, '225,228,255', .36 * lit);
      const im = pic(['strip', 'overcast', 1], ['#000000', '#3a3f70', '#a6aef0']);
      if (im) slide(g, im, {y: -.3, tall: .95, long: 2.9, speed: 6, a: .4 * lit, from: .35}, t);
      g.globalCompositeOperation = 'source-over';
    });
    front.push((g, t) => {
      const {n, bolt} = skyStrike(t), r = skRandom(n + 40), x = w * (wide > 2 ? .45 + .45 * r() : .6 + .2 * r()), y = .06 * h;
      if (bolt > .02) {
        g.globalCompositeOperation = 'lighter';
        if (!bolts.has(n)) { bolts.clear(); bolts.set(n, skyBolt(n)); }
        g.lineCap = g.lineJoin = 'round';
        for (const [extra, color, a] of [[9, '120,130,255', .1], [4.2, '160,170,255', .24], [0, '250,250,255', 1]]) for (const {pts, w: k} of bolts.get(n)) {
          g.strokeStyle = `rgba(${color},${a * bolt * (.45 + .55 * k)})`; g.lineWidth = (1.25 * k + .2 + extra * k) * u;
          g.beginPath(); pts.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](x + px * h * .62, y + py * h * .92)); g.stroke();
        }
      }
      g.globalCompositeOperation = 'source-over';
    });
  }
  const many = Math.min(5, w / (100 * u)), lean = kind === 'sleet' ? .12 : fall.fast ? .24 : .17;
  if (fall.rain) {
    // three depths: far drops are fine and slow, near ones long, quick and out of focus
    const sets = [[.62, 15, .38, 1.15], [.95, 28, .55, 1.75], [1.7, 50, .3, 2.5]].map(([thick, len, a, speed], d) => ({thick: thick * u, len: len * u, a, speed: speed * (fall.fast || 1) * 150 * u, drops: Array.from({length: Math.round(fall.rain[d] * many)}, () => [rnd(), rnd(), .72 + .5 * rnd()])}));
    const hits = Array.from({length: Math.round(many * fall.rain[1] * .4)}, () => [rnd(), rnd(), .8 + rnd() * .5]);
    if (kind === 'pour' || kind === 'stormrain') strip('mist', 2, night ? ['#1a2436', '#2c3a52', '#465674'] : ['#4d5f78', '#6c8099', '#8fa2ba'], {y: .42, tall: .7, long: 3.4, speed: 24, a: .5});
    steps.push((g, t) => {
      g.save(); g.transform(1, 0, -lean, 1, 0, 0);
      for (const {thick, len, a, speed, drops} of sets) { const span = h + len * 1.4, reach = w + lean * h; for (const [px, py, k] of drops) { const y = skMod(py * span + t * speed * k, span) - len; g.globalAlpha = a * (.6 + .4 * k); g.drawImage(streak, px * reach, y, thick * 1.6, len * k); } }
      g.restore();
      // drops landing on the tile's lower edge
      g.lineWidth = .7 * u;
      for (const [p, o, s] of hits) { const q = t * 1.9 * s + o, n = Math.floor(q), k = q - n, x = skMod(p + n * .618, 1) * w, r = (1 + 5 * k) * u; if (k > .75) continue; const f = 1 - k / .75;
        g.globalAlpha = .28 * f; g.strokeStyle = '#d6e6fb'; g.beginPath(); g.ellipse(x, h - 1.6 * u, r, r * .22, 0, 0, 7); g.stroke();
        g.globalAlpha = .7 * f; g.fillStyle = '#e8f2ff'; for (let i = 0; i < 3; i++) { const v = skMod(p * 97 + n * .37 + i * .41, 1) * 2 - 1, up = 8 + 9 * skMod(p * 53 + i * .63 + n * .29, 1); g.beginPath(); g.arc(x + v * 11 * k * u, h - 1.5 * u - Math.max(0, up * k * 1.5 - 19 * k * k) * u, (.75 - .4 * k) * u, 0, 7); g.fill(); } }
      g.globalAlpha = 1;
    });
  }
  if (fall.snow) {
    const sets = [[1.7, .7, 11, 3, flake], [3.5, .95, 19, 6, flake], [13, .5, 31, 10, soft]].map(([size, a, speed, sway, im], d) => ({a, im, flakes: Array.from({length: Math.round(fall.snow[d] * many)}, () => [rnd(), rnd(), size * (.65 + .7 * rnd()) * u, speed * (.75 + .5 * rnd()) * u * (kind === 'sleet' ? 2.6 : 1), sway * u * (.5 + rnd()), rnd() * 7, .35 + rnd() * .5])}));
    steps.push((g, t) => { for (const {a, im, flakes} of sets) { g.globalAlpha = a; for (const [px, py, s, v, sway, f, q] of flakes) { const y = skMod(py * (h + 2 * s) + t * v, h + 2 * s) - s, x = skMod(px * (w + 2 * s) + t * v * .22 + Math.sin(t * q + f) * sway, w + 2 * s) - s; g.drawImage(im, x - s / 2, y - s / 2, s, s); } } g.globalAlpha = 1; });
  }
  if (fall.hail) {
    // stones drop fast, bounce once on the lower edge and roll off
    const stones = Array.from({length: Math.round(fall.hail * many)}, () => [rnd(), rnd(), (1.7 + 1.9 * rnd()) * u, .8 + .5 * rnd(), rnd() < .5 ? -1 : 1]);
    const ball = skCanvas(32, 32), b = ball.getContext('2d'), f = b.createRadialGradient(20, 11, 1, 16, 16, 15); for (const [k, c] of [[0, '#ffffff'], [.45, '#dbe8f6'], [.85, '#8ea6c4'], [1, '#6f88a8']]) f.addColorStop(k, c); b.fillStyle = f; b.beginPath(); b.arc(16, 16, 15, 0, 7); b.fill();
    steps.push((g, t) => { for (const [p, o, r, s, side] of stones) {
      const q = t * .95 * s + o, n = Math.floor(q), k = q - n, x0 = skMod(p + n * .618, 1) * w, floor = h - r - .8 * u, hit = .42;
      let x = x0, y, a = 1;
      if (k < hit) { const e = k / hit; y = -r * 3 + (floor + r * 3) * e * (.55 + .45 * e); x = x0 - (1 - e) * 16 * u; g.globalAlpha = .16; g.drawImage(streak, x - r * .6, y - r * 6, r * 1.2, r * 6); }
      else { const e = (k - hit) / (1 - hit); x = x0 + side * e * 17 * u; y = floor - Math.abs(Math.sin(e * Math.PI * 1.7)) * 21 * u * (1 - e) ** 1.4; a = 1 - skStep(.65, 1, e); }
      g.globalAlpha = a; g.drawImage(ball, x - r, y - r, 2 * r, 2 * r);
    } g.globalAlpha = 1; });
  }
  // the side the text is on, a little darker, so white text reads over a passing cloud
  const veil = skCanvas(back.width, back.height), vg = veil.getContext('2d'), vf = vg.createLinearGradient(0, 0, reach, 0), deep = dark ? .3 : storm || wet ? .4 : .56;
  for (const [k, a] of [[0, 1], [.5, .86], [.75, .42], [1, 0]]) vf.addColorStop(k, `rgba(8,24,50,${deep * a})`);
  vg.fillStyle = vf; vg.fillRect(0, 0, w, h);
  if (kind === 'sun' || kind === 'clear' || kind === 'part') {   // but not over the sun or the moon
    const x = w - (dark ? 34 : 25) * u, y = (dark ? 33 : 23) * u, hole = vg.createRadialGradient(x, y, 15 * u, x, y, 52 * u);
    hole.addColorStop(0, '#000'); hole.addColorStop(.45, 'rgba(0,0,0,.5)'); hole.addColorStop(1, 'rgba(0,0,0,0)');
    vg.globalCompositeOperation = 'destination-out'; vg.fillStyle = hole; vg.fillRect(0, 0, w, h);
  }
  return (g, t) => { g.drawImage(back, 0, 0, w, h); for (const s of steps) s(g, t); g.drawImage(veil, 0, 0, w, h); for (const s of front) s(g, t); };
}

/**
 * Paints the sky in `host` (a .wxsky). `moves()` is asked before every frame: once it says no, the picture holds and no more frames are
 * requested until sync() is called. sync() also redraws after a change of weather, night or size. `zoom()` is the dashboard's own scale.
 */
export function createSky(host, moves, zoom = () => 1) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.className = 'wx-cv';
  host.append(cv);
  let raf = 0, wait = 0, last = 0, t = 0, w = 0, h = 0, was = '', draw = null, seen = true, waiting = false, gone = false;
  const pic = (recipe, tones) => { const im = skPicture(recipe, tones, redraw); if (!im) waiting = true; return im; };
  const paint = () => { waiting = false; draw(g, t); if (!waiting && !('ready' in cv.dataset)) cv.dataset.ready = ''; };   // once: a write every frame costs a style pass every frame (GitHub #81)
  function redraw() { if (!gone && draw && !raf && !wait) paint(); }
  // A frame is asked for only when one will be painted (228): after painting, a timer waits out most of SK_FRAME and then asks for the
  // next frame, so at 60 Hz or 120 Hz the main thread wakes about 30 times a second, not at every refresh of the screen.
  const ask = () => { wait = 0; raf = requestAnimationFrame(frame); };
  const frame = now => {
    raf = 0;
    if (gone || !seen || !host.isConnected || !moves()) return;
    const dt = now - last;
    if (dt < SK_FRAME - 4) { raf = requestAnimationFrame(frame); return; }
    last = now;
    t += Math.min(dt, 100) / 1000;
    paint();
    wait = setTimeout(ask, Math.max(0, SK_FRAME - 6 - (performance.now() - now)));
  };
  const going = () => raf || wait;
  const sync = () => {
    const cw = host.clientWidth, ch = host.clientHeight, kind = host.dataset.sky, night = 'night' in host.dataset;
    if (gone || !cw || !ch) return;
    if (!was) t = skyStart(kind);
    const k = Math.min(SK_DPR, (window.devicePixelRatio || 1) * (zoom() || 1)), now = [kind, night, cw, ch, k].join();
    if (now !== was) {
      was = now; w = cw; h = ch;
      cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      draw = skScene(kind, night, cv.width, cv.height, pic);
      paint();
    }
    if (!going() && seen && moves()) raf = requestAnimationFrame(frame);
  };
  const ro = new ResizeObserver(sync), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; sync(); });   // scrolled out of view, it rests
  ro.observe(host); io.observe(host);
  sync();
  return {host, sync, remove() { gone = true; cancelAnimationFrame(raf); clearTimeout(wait); raf = wait = 0; ro.disconnect(); io.disconnect(); cv.remove(); }};
}
