// PG Dash's own screen savers (3.0, item 71): Bitten Fruit, Data Broker and Pixel Saver, drawn in the same full-screen layer as
// Night Clock, with its quick actions, tap to close and burn-in shift. Each is two parts: a background, drawn again only when what
// it shows changes (a tone, or Pixel Saver's sky), and the face, the time and what's under it. Everything is original and drawn in
// code: no pictures, fonts or art from anywhere else. Movement is transform and opacity only, on few, plain layers, and only while
// the display's motion is on (styles in saver-styles.js); a still frame is the finished picture.
import {icon} from './icons.js';
import {esc} from './html.js';
import {clockParts, whenText, usDate} from '../core/time.js';
import {hasService} from '../core/profiles.js';
import {cleanSaver, nowPlayingLines, nowPlayingIds} from '../core/saver.js';
import {handAngles, TIME_SIZES} from '../core/clock.js';
import {analogFace} from './analog.js';
import {weatherIcon, weatherLabel} from './home.js';
import {clockAlarm} from './clock.js';
import {clockTimers} from './timers.js';
import {zDay, zHour, zMinute} from '../core/zone.js';

const DAYFMT = {weekday: 'long', month: 'long', day: 'numeric'};

/** What every saver can show, by the display's What it shows switches (the same as Night Clock's). */
function saverFacts(ctx, max = 2) {
  const {p, now} = ctx, c = p.clock, w = c.weather && ctx.weather?.entity;
  const evs = c.events && hasService(p, 'calendar') ? (ctx.events || []).filter(e => e.end > now).slice(0, ctx.layout?.tiny ? 1 : max) : [];
  return {date: c.date ? usDate(now, DAYFMT) : '', w, alarm: clockAlarm(ctx), evs, timers: clockTimers(ctx)};
}
const temp = w => (w?.temperature != null ? `${Math.round(w.temperature)}°` : '');
/** A saver's own look (Settings → its Options): the time, its face, size, strength and place, and its colors. */
export const lookOf = (ctx, kind) => cleanSaver(ctx.p.saver).looks[kind];
const isHands = f => f === 'analog' || f === 'character';
/** The seconds hand: asked for, on a face with hands, and only while this display's motion is on. */
const handsSecs = (ctx, l) => isHands(l.face) && l.seconds && ctx.motion?.mode === 'on';
/** Any saver's dial: the shared one from analog.js (Night Clock's), in the saver's colors (CSS), with Bolt for Character. */
const svDial = (ctx, l, cls = '') => `<div class="sv-dial ${cls}" data-key="sv-dial-${l.face}-${l.dial}">${analogFace({now: ctx.now, look: l.face === 'character' ? 'character' : l.dial, seconds: handsSecs(ctx, l), label: esc(clockParts(ctx.now, ctx.use24).time)})}</div>`;
const ampm = t => (t.ampm ? `<small>${t.ampm}</small>` : '');
const when = (ctx, e) => esc(whenText(e, ctx.now, ctx.use24));

// ── Bitten Fruit: calm and minimal. Three soft fields of color drift under thin, large type, the date above it as on a phone's
// lock screen, and one quiet line of essentials under it. The color is radial gradients on plain layers: no blur filter.

const FRUIT = {
  dawn: ['#1c1426', '#ff8f6b', '#cf5a92', '#6a4fd0'],
  sea: ['#06141f', '#1f8fae', '#2fc0a0', '#3d5fd6'],
  moss: ['#0e150f', '#7ba343', '#d0a940', '#2b6e5a'],
  dusk: ['#120d1b', '#e66a5c', '#f2a64a', '#7c3c92'],
};
export function fruitBg(tone) {
  const [base, a, b, c] = FRUIT[tone] || FRUIT.dawn;
  return `<div class="fr-bg" style="--fr0:${base};--fr1:${a};--fr2:${b};--fr3:${c}"><i class="fr-a"></i><i class="fr-b"></i><i class="fr-c"></i><i class="fr-v"></i></div>`;
}
/** One quiet line: the weather, the next event and the alarm (Bitten Fruit and Custom). */
function quietLine(ctx, f, big) {
  const bits = [f.w ? `<span>${icon(weatherIcon(f.w.state))}${temp(f.w)} ${esc(weatherLabel(f.w.state))}</span>` : '',
    !big && f.evs[0] ? `<span>${icon('calendar')}${when(ctx, f.evs[0])} · ${esc(f.evs[0].title)}</span>` : '', !big && f.alarm ? `<span>${icon('bell')}${esc(f.alarm)}</span>` : ''].filter(Boolean);
  return bits.length ? `<div class="fr-line">${bits.join('')}</div>` : '';
}
/** Bitten Fruit's and Custom's face: the date above the time, as on a phone's lock screen, and the quiet line under it. */
function calmFace(ctx, kind) {
  const l = lookOf(ctx, kind), t = clockParts(ctx.now, ctx.use24), f = saverFacts(ctx, 1), big = l.face === 'big';
  const time = !l.time ? '' : isHands(l.face) ? svDial(ctx, l, 'fr-dial') : big ? `<div class="fr-big num">${t.time}${ampm(t)}</div>` : `<div class="fr-time num">${t.time}${ampm(t)}</div>`;
  return `<div class="fr ${kind === 'custom' ? 'cu' : ''}">
    ${f.date ? `<div class="fr-date">${esc(f.date)}</div>` : ''}${time}${quietLine(ctx, f, big)}${big ? '' : f.timers}</div>`;
}

// ── Data Broker: bold and friendly, in the spirit of a modern phone's home screen (not a copy of one). The hours and the minutes in
// two colors, very large and heavy; beside them, rounded tiles: the weather in a scalloped badge that turns very slowly, the date in
// a pill, the next event on a card and the alarm in a circle. Four color sets, each a deep ground with one warm and one cool color.

const BROKER = {
  sky: {bg: '#0d1520', s: '#1a2636', a: '#a9c8ff', b: '#dbe6ff', c: '#ffb4a2', on: '#3a0b02', t: '#2b4a7a'},
  lime: {bg: '#10150b', s: '#1e2916', a: '#b8e470', b: '#e9f7c9', c: '#ffd166', on: '#3a2900', t: '#3a5420'},
  coral: {bg: '#1b100e', s: '#2e1b18', a: '#ffb59c', b: '#ffdcd1', c: '#9ed4c6', on: '#002a23', t: '#6e3326'},
  grape: {bg: '#14101b', s: '#241d30', a: '#d6bbff', b: '#f0dcff', c: '#a2e3ff', on: '#002b3a', t: '#4b3a6e'},
};
/** A scalloped badge: a circle with `n` soft bumps, as an SVG path in a 100 × 100 box. */
export function scallop(n = 9, depth = .075) {
  const pts = Array.from({length: 144}, (_, i) => {
    const a = i / 144 * Math.PI * 2, r = 46 * (1 - depth + depth * Math.cos(n * a));
    return `${(50 + Math.sin(a) * r).toFixed(1)} ${(50 - Math.cos(a) * r).toFixed(1)}`;
  });
  return `M${pts.join('L')}Z`;
}
const BADGE = scallop(9), FLOWER = scallop(4, .16);
const brokerVars = tone => { const k = BROKER[tone] || BROKER.sky; return `--db0:${k.bg};--dbs:${k.s};--dba:${k.a};--dbb:${k.b};--dbc:${k.c};--dbon:${k.on};--dbt:${k.t}`; };
export function brokerBg(tone) {
  return `<div class="db-bg" style="${brokerVars(tone)}"><svg class="db-fl" viewBox="0 0 100 100" aria-hidden="true"><path d="${FLOWER}"/></svg><i class="db-dot"></i></div>`;
}
function brokerFace(ctx) {
  const l = lookOf(ctx, 'broker'), t = clockParts(ctx.now, ctx.use24), [h, m] = t.time.split(':'), f = saverFacts(ctx, 1);
  const d = ctx.now, tall = ctx.layout && ctx.layout.height > ctx.layout.width * 1.05, big = l.face === 'big', ev = f.evs[0];
  const label = `aria-label="${esc(t.time)}${t.ampm ? ` ${t.ampm}` : ''}"`;
  const time = !l.time ? '' : isHands(l.face) ? `<div class="db-face">${svDial(ctx, l, 'db-dial')}</div>`
    : big ? `<div class="db-big num" ${label}><b class="db-h">${h}</b><b class="db-m">${m}</b>${ampm(t)}</div>`
    : `<div class="db-time num" ${label}><b class="db-h">${h}</b><b class="db-m">${m}</b>${ampm(t)}</div>`;
  const badge = f.w ? `<div class="db-badge"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${BADGE}"/></svg><span>${icon(weatherIcon(f.w.state))}<b class="num">${temp(f.w)}</b></span></div>` : '';
  const pill = f.date ? `<div class="db-pill"><span>${esc(usDate(d, {weekday: 'short'}))}</span><b class="num">${zDay(d)}</b><span>${esc(usDate(d, {month: 'short'}))}</span></div>` : '';
  const side = big ? `<div class="db-side row">${badge}${pill}</div>` : `<div class="db-side">${badge}${pill}
      ${ev ? `<div class="db-card"><small>${when(ctx, ev)}</small><b>${esc(ev.title)}</b></div>` : ''}
      ${f.alarm ? `<div class="db-alarm">${icon('bell')}<b class="num">${esc(f.alarm)}</b></div>` : ''}
      ${f.w && !ev ? `<div class="db-card"><small>Outside</small><b>${esc(weatherLabel(f.w.state))}</b></div>` : ''}</div>`;
  return `<div class="db ${tall || big ? 'tall' : ''}" style="${brokerVars(l.tone)}">${time}${side}${big ? '' : f.timers}</div>`;
}

// ── Pixel Saver: a little blocky world, 192 × 108 pixels, scaled up with crisp edges. Its sky follows the sun (Home Assistant's
// sun.sun where there is one, else the hour): dawn, day, dusk and night each have their own colors, the sun or moon crosses the sky,
// the house's window lights up at night and stars come out. Clouds drift and the chimney smokes while motion is on.

const PX_W = 192, PX_H = 108, PX_HORIZON = 72;
const SKY = {
  day: ['#4fa7ea', '#66b5ee', '#7fc3f1', '#9ad1f4', '#b8e0f7', '#d4edf9'],
  dawn: ['#3a4688', '#5f5a9e', '#9b6b9e', '#d9828a', '#f6a37f', '#ffcc94'],
  dusk: ['#262c66', '#4b3878', '#8a4878', '#c9616a', '#ec8a5c', '#f8b46a'],
  night: ['#080d26', '#0c1330', '#111a3c', '#162148', '#1b2852', '#22305c'],
};
const sv_LAND = {
  day: {far: '#86a0c4', farHi: '#a3b8d6', hill: '#5ea85a', hillHi: '#79c26a', grass: '#4f9c3e', grassHi: '#86cf62', dirt: '#8b5d3b', dirtLo: '#6e472c', pine: '#2e6d3b', pineHi: '#3f8a4a', trunk: '#6b4428', wall: '#e2cc9f', wallLo: '#c4ad80', roof: '#b9543c', roofHi: '#d76d4f', win: '#a9d8ff', cloud: '#ffffff', cloudLo: '#d8e9f6'},
  dawn: {far: '#7d6c9c', farHi: '#9a83b0', hill: '#56795f', hillHi: '#6c9070', grass: '#4a7a46', grassHi: '#6f9a5c', dirt: '#7a5240', dirtLo: '#5e3e30', pine: '#2c5340', pineHi: '#38664a', trunk: '#5a3a2a', wall: '#d9b99a', wallLo: '#b49579', roof: '#a8493c', roofHi: '#c66450', win: '#ffd88a', cloud: '#ffd9c4', cloudLo: '#e8a8a0'},
  dusk: {far: '#5d4a7e', farHi: '#76608f', hill: '#47634f', hillHi: '#5a7a5c', grass: '#3f6640', grassHi: '#5a8350', dirt: '#6a4436', dirtLo: '#4f3229', pine: '#26473a', pineHi: '#305745', trunk: '#4e3226', wall: '#c9a48a', wallLo: '#a5836c', roof: '#94403a', roofHi: '#b0564a', win: '#ffcf6b', cloud: '#f7c2a6', cloudLo: '#d38f8a'},
  night: {far: '#1a2347', farHi: '#232e58', hill: '#132a2a', hillHi: '#1a3633', grass: '#123020', grassHi: '#1b432b', dirt: '#2e2120', dirtLo: '#221817', pine: '#0b1f1a', pineHi: '#102a22', trunk: '#241a15', wall: '#4a4560', wallLo: '#3a3650', roof: '#3a2333', roofHi: '#4a2c40', win: '#ffd36b', cloud: '#2b3666', cloudLo: '#222b55'},
};

/** dawn, day, dusk or night: from sun.sun's elevation where Home Assistant has it, else from the hour. */
export function pixelPhase(states, now = new Date()) {
  const sun = states?.['sun.sun'], el = Number(sun?.attributes?.elevation);
  if (sun && Number.isFinite(el)) return el < -5 ? 'night' : el < 7 ? (sun.attributes.rising ? 'dawn' : 'dusk') : 'day';
  const h = zHour(now) + zMinute(now) / 60;
  return h < 5.5 || h >= 20.5 ? 'night' : h < 7.5 ? 'dawn' : h < 17.5 ? 'day' : 'dusk';
}

// Pixels as one path each: "M x y h1 v1 h-1 z" per pixel, runs of a row merged, so a whole layer costs one element.
function runs(rows, x0 = 0, y0 = 0, on = '1') {
  let d = '';
  rows.forEach((row, y) => { for (let x = 0; x < row.length;) { if (row[x] !== on) { x++; continue; } let w = 1; while (row[x + w] === on) w++; d += `M${x0 + x} ${y0 + y}h${w}v1h-${w}z`; x += w; } });
  return d;
}
const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h-${w}z`;
const disc = (cx, cy, r) => { let d = ''; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * .8)); d += rect(cx - w, cy + y, w * 2 + 1, 1); } return d; };
// A seeded pseudo-random stream, so the mountains and stars are the same on every display and every minute.
const seeded = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// The ranges never change: computed once.
const FAR = (() => { const r = seeded(7); let h = 22, d = '', hi = ''; for (let x = 0; x < PX_W; x += 3) { h = Math.max(8, Math.min(26, h + Math.round((r() - .5) * 8))); d += rect(x, PX_HORIZON - h, 3, h + 12); if (r() > .55) hi += rect(x, PX_HORIZON - h, 3, 1); } return {d, hi}; })();
const PX_DITHER = Array.from({length: PX_W}, (_, x) => (x % 2 ? '.' : '1')).join('');
const hillTop = x => { x -= x % 2; return PX_HORIZON + 4 - Math.round(9 + Math.sin(x / 23) * 5 + Math.sin(x / 9 + 1) * 2); };
const HILL = (() => { let d = '', hi = ''; for (let x = 0; x < PX_W; x += 2) { const t = hillTop(x); d += rect(x, t, 2, 93 - t); hi += rect(x, t, 2, 1); } return {d, hi}; })();
const sv_STARS = (() => { const r = seeded(31), a = [], b = []; for (let i = 0; i < 46; i++) (i % 3 ? a : b).push(rect(Math.floor(r() * PX_W), Math.floor(r() * (PX_HORIZON - 26)), 1, 1)); return {a: a.join(''), b: b.join('')}; })();
const PINE = ['..1..', '.111.', '..1..', '.111.', '11111', '.111.', '11111', '..2..', '..2..'];
const PINES = [6, 17, 28, 39, 138, 150, 163, 176].map(x => [x, hillTop(x + 2) + 3]);
const CLOUDS = [['..1111....', '.11111111.', '1111111111', '.22222222.'], ['...111.....', '.1111111...', '11111111111', '.222222222.'], ['.111..', '111111', '.2222.']];

/** The sun or moon's place on its arc: 0 at the left horizon, 1 at the right. */
function skyArc(now, night) {
  const h = zHour(now) + zMinute(now) / 60;
  const f = night ? ((h + 24 - 19) % 24) / 12 : (h - 6) / 12;
  const t = Math.min(1, Math.max(0, f));
  return [Math.round(16 + t * (PX_W - 32)), Math.round(PX_HORIZON - 12 - Math.sin(t * Math.PI) * 34)];
}

export function pixelBg(states, now = new Date()) {
  const ph = pixelPhase(states, now), sky = SKY[ph], L = sv_LAND[ph], night = ph === 'night';
  const band = PX_HORIZON / sky.length;
  // Each band, then a dithered row of the next one's color along its lower edge (every other pixel, two rows staggered), as old games blended.
  const bands = sky.map((c, i) => `<path fill="${c}" d="${rect(0, Math.floor(i * band), PX_W, Math.ceil(band) + 1)}"/>`).join('')
    + sky.slice(1).map((c, i) => { const y = Math.floor((i + 1) * band); return `<path fill="${c}" d="${runs([PX_DITHER, PX_DITHER.slice(1) + '.', PX_DITHER], 0, y - 3)}"/>`; }).join('');
  const [sx, sy] = skyArc(now, night);
  const orb = night ? `<path fill="#eef0ff" d="${disc(sx, sy, 6)}"/><path fill="${sky[1]}" d="${disc(sx + 3, sy - 2, 5)}"/>`
    : `<path fill="${ph === 'day' ? '#fff1a8' : '#ffd38a'}" opacity=".45" d="${disc(sx, sy, 9)}"/><path fill="${ph === 'day' ? '#ffe066' : '#ffb35c'}" d="${disc(sx, sy, 6)}"/>`;
  const stars = night ? `<path class="px-st" fill="#fff" d="${sv_STARS.a}"/><path class="px-st b" fill="#cfd8ff" d="${sv_STARS.b}"/>` : ph === 'dawn' || ph === 'dusk' ? `<path fill="#fff" opacity=".35" d="${sv_STARS.b}"/>` : '';
  const clouds = CLOUDS.map((rows, i) => `<g class="px-cl c${i}"><path fill="${L.cloud}" d="${runs(rows, 0, [14, 26, 8][i])}"/><path fill="${L.cloudLo}" d="${runs(rows, 0, [14, 26, 8][i], '2')}"/></g>`).join('');
  const pines = PINES.map(([x, y]) => `<path fill="${L.pine}" d="${runs(PINE, x, y - 9)}"/><path fill="${L.pineHi}" d="${rect(x + 2, y - 9, 1, 1)}${rect(x + 1, y - 6, 1, 1)}"/><path fill="${L.trunk}" d="${runs(PINE, x, y - 9, '2')}"/>`).join('');
  // The house: walls, a stepped roof, a chimney with smoke, a door, a window (lit at night) and a path to the front.
  const hx = 90, gy = 92;
  const roof = Array.from({length: 7}, (_, i) => rect(hx - 2 + i, gy - 22 + i, 30 - i * 2, 1)).reverse().join('');
  const house = `<path fill="${L.wallLo}" d="${rect(hx, gy - 15, 26, 15)}"/><path fill="${L.wall}" d="${rect(hx, gy - 15, 24, 15)}"/>
    <path fill="${L.roof}" d="${roof}"/><path fill="${L.roofHi}" d="${rect(hx + 4, gy - 21, 18, 1)}"/>
    <path fill="${L.wallLo}" d="${rect(hx + 19, gy - 26, 4, 7)}"/>
    <path fill="${L.trunk}" d="${rect(hx + 4, gy - 9, 5, 9)}"/><path fill="${L.win}" d="${rect(hx + 14, gy - 11, 6, 5)}"/><path fill="${L.wallLo}" d="${rect(hx + 16, gy - 11, 1, 5)}${rect(hx + 14, gy - 9, 6, 1)}"/>
    ${night ? `<path fill="#ffd36b" opacity=".12" d="${rect(hx + 12, gy - 13, 10, 9)}"/><path fill="#ffd36b" opacity=".22" d="${rect(hx + 3, gy, 9, 3)}"/>` : ''}
    <g class="px-smoke"><path fill="${night ? '#5b6385' : '#e6e9ef'}" d="${rect(hx + 20, gy - 30, 2, 2)}"/><path class="s2" fill="${night ? '#4c5578' : '#d4d9e2'}" d="${rect(hx + 22, gy - 34, 3, 2)}"/></g>`;
  const ground = `<path fill="${L.grass}" d="${rect(0, gy, PX_W, 4)}"/><path fill="${L.grassHi}" d="${runs([Array.from({length: PX_W}, (_, x) => ((x * 7) % 5 < 2 ? '1' : '.')).join('')], 0, gy)}"/>
    <path fill="${L.dirt}" d="${rect(0, gy + 4, PX_W, PX_H - gy - 4)}"/><path fill="${L.dirtLo}" d="${runs([Array.from({length: PX_W}, (_, x) => ((x * 13) % 11 < 2 ? '1' : '.')).join(''), '', Array.from({length: PX_W}, (_, x) => ((x * 5 + 3) % 9 < 1 ? '1' : '.')).join('')], 0, gy + 6)}"/>
    <path fill="${L.dirt}" d="${rect(hx + 4, gy, 5, 4)}${rect(hx + 3, gy + 1, 7, 3)}"/>`;
  return `<div class="px-bg" data-phase="${ph}"><svg viewBox="0 0 ${PX_W} ${PX_H}" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true">
    ${bands}${stars}${orb}${clouds}
    <path fill="${L.far}" d="${FAR.d}"/><path fill="${L.farHi}" d="${FAR.hi}"/>
    <path fill="${L.hill}" d="${HILL.d}"/><path fill="${L.hillHi}" d="${HILL.hi}"/>
    ${pines}${house}${ground}</svg></div>`;
}

// A 5 × 7 pixel font for the time, our own: the digits, a colon and the letters of AM and PM.
const GLYPHS = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'], 3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ':': ['0', '0', '1', '0', '1', '0', '0'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'], M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
};
/** Text in the pixel font as one SVG: the letters with a one-pixel shadow down and to the right. */
export function pixelText(text, cls = '') {
  let x = 0; const rows = Array.from({length: 7}, () => '');
  for (const ch of String(text)) { const g = GLYPHS[ch]; if (!g) { x += 3; rows.forEach((_, i) => (rows[i] += '000')); continue; } g.forEach((r, i) => (rows[i] += `${r}0`)); x += g[0].length + 1; }
  const w = Math.max(1, x - 1), d = runs(rows);
  return `<svg class="px-txt ${cls}" viewBox="0 0 ${w + 1} 8" shape-rendering="crispEdges" style="aspect-ratio:${w + 1}/8" aria-hidden="true"><path class="sh" transform="translate(1 1)" d="${d}"/><path d="${d}"/></svg>`;
}
/** Pixel Saver's dial, its own: a 41 × 41 pixel clock face, its ring, twelve marks and two hands drawn pixel by pixel. */
export function pixelDial(now) {
  const N = 41, C = 20, g = Array.from({length: N}, () => Array(N).fill('.')), put = (x, y, ch) => { if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = ch; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x - C, y - C); if (d < 19.6) g[y][x] = d >= 18.4 ? 'r' : 'b'; }
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; for (let r = i % 3 ? 15.5 : 14; r <= 17; r += .5) put(Math.round(C + Math.sin(a) * r), Math.round(C - Math.cos(a) * r), 'r'); }
  const hand = (deg, len, ch, thick) => { const a = deg * Math.PI / 180; for (let r = 0; r <= len; r += .4) { const x = Math.round(C + Math.sin(a) * r), y = Math.round(C - Math.cos(a) * r); put(x, y, ch); if (thick) { put(x + 1, y, ch); put(x, y + 1, ch); } } };
  const {h, m} = handAngles(now);
  hand(m, 15, 'm', false); hand(h, 9, 'h', true); put(C, C, 'h');
  const rows = g.map(r => r.join(''));
  return `<svg class="px-dial" viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges" aria-hidden="true"><path class="pd-b" d="${runs(rows, 0, 0, 'b')}"/><path class="pd-r" d="${runs(rows, 0, 0, 'r')}"/><path class="pd-m" d="${runs(rows, 0, 0, 'm')}"/><path class="pd-h" d="${runs(rows, 0, 0, 'h')}"/></svg>`;
}
function pixelFace(ctx) {
  const l = lookOf(ctx, 'pixel'), t = clockParts(ctx.now, ctx.use24), f = saverFacts(ctx, 2), big = l.face === 'big';
  const lines = [f.date ? `<b>${esc(f.date)}</b>` : '', f.w ? `<span>${icon(weatherIcon(f.w.state))}${temp(f.w)} ${esc(weatherLabel(f.w.state))}</span>` : '',
    ...(big ? [] : f.evs.map(e => `<span>${icon('calendar')}${when(ctx, e)} · ${esc(e.title)}</span>`)), !big && f.alarm ? `<span>${icon('bell')}${esc(f.alarm)}</span>` : ''].filter(Boolean);
  const time = !l.time ? '' : isHands(l.face) ? `<div class="px-face">${pixelDial(ctx.now)}</div>` : `<div class="px-time ${big ? 'big' : ''}">${pixelText(t.time)}${t.ampm ? pixelText(t.ampm, 'ampm') : ''}</div>`;
  return `<div class="px" data-phase="${pixelPhase(ctx.states, ctx.now)}" aria-label="${esc(t.time)}${t.ampm ? ` ${t.ampm}` : ''}">${time}
    ${lines.length ? `<div class="px-box">${lines.join('')}</div>` : ''}${big ? '' : f.timers}</div>`;
}

// ── Custom: your own photo (uploaded to Home Assistant, as Night Clock's is) or, without one, a deep wash of the accent color; the
// type is white, with the accent on the date, the icons and the minute hand.

export const CUSTOM_COLORS = {snow: '#ffffff', amber: '#ffb54d', mint: '#6fe3b4', sky: '#7cc6ff', rose: '#ff8fae', violet: '#b8a0ff'};
export function customBg(l, hassUrl) {
  const a = CUSTOM_COLORS[l.accent] || CUSTOM_COLORS.snow;
  return `<div class="cu-bg" style="--cua:${a}">${l.photo || l.video ? '' : '<i class="cu-wash"></i>'}<i class="cu-shade"></i></div>`;
}

/** A saver's background now: the same string while nothing in it changes, so it's drawn again only when it does. */
export function saverBg(ctx, kind) {
  const l = lookOf(ctx, kind);
  return kind === 'fruit' ? fruitBg(l.tone) : kind === 'broker' ? brokerBg(l.tone) : kind === 'pixel' ? pixelBg(ctx.states, ctx.now) : kind === 'custom' ? customBg(l) : '';
}
/** A saver's face: the time in its chosen face and what goes with it. */
export function saverFace(ctx, kind) {
  const html = kind === 'fruit' || kind === 'custom' ? calmFace(ctx, kind) : kind === 'broker' ? brokerFace(ctx) : kind === 'pixel' ? pixelFace(ctx) : '';
  return kind === 'custom' ? `<div class="cu-ink" style="--cua:${CUSTOM_COLORS[lookOf(ctx, kind).accent]}">${html}</div>` : html;
}
/**
 * Now playing (5.1.2), under every screen saver's face, Night Clock's too: a line for each player chosen in Settings → Screen Saver
 * that's playing now, its track and where it is. Plain text in the saver's own colors; nothing at all while none of them plays.
 */
export function nowPlayingBlock(ctx) {
  const {m, p, states} = ctx, ids = nowPlayingIds(p.saver);
  if (!ids.length) return '';
  const where = (id, name) => {
    const x = m?.entities?.[id] || m?.mediaAll?.find(y => y.id === id), n = x?.name || name, r = m?.rooms?.[x?.room]?.name;
    return r && !n.toLowerCase().includes(r.toLowerCase()) ? `${r} · ${n}` : n;
  };
  const lines = nowPlayingLines(ids, states, where);
  if (!lines.length) return '';
  return `<div class="sv-np" data-key="sv-np" aria-label="Now playing">${lines.map(l => `<div class="sv-np-row" data-key="svnp-${esc(l.id)}">${icon('music')}<span class="sv-np-t"><b>${esc(l.title)}</b>${l.by ? ` · ${esc(l.by)}` : ''}<small>${esc(l.where)}</small></span></div>`).join('')}</div>`;
}
/** Where its block sits, how large and how strong: the saver's own Position, Time size and Text strength. */
export const saverLook = (ctx, kind) => { const l = lookOf(ctx, kind); return {pos: l.pos, scale: TIME_SIZES[l.timeSize] || 1, opacity: l.textOpacity / 100}; };
