// The birthday overlay (item 8c): decorations on top of whatever theme shows, while someone's birthday is on (core/birthday.js).
// Everything is SVG and CSS drawn for PG Dash: a pennant garland across the top of the page area, foil streamers and a bunch of
// balloons in its corners, a confetti burst when Home opens or the display wakes, and the person's photo and name on Home.
// It sits above the cards and below panels and toasts, never takes a tap (pointer-events:none), stays at the edges, and is a
// finished still picture: it sways and bobs only with data-motion=on, and holds still under a panel and in Clock Mode.
import {esc} from './html.js';
import {namesText, birthdayLine} from '../core/birthday.js';

// Six party colors, each a light and a shaded face.
const BD_COLORS = [['#ff6b6b', '#d63c4a'], ['#ffc94d', '#e29a17'], ['#2ec4b6', '#178f86'], ['#8b7bff', '#5a45e0'], ['#ff7eb6', '#e0458c'], ['#4dabf7', '#1c7ed6']];
// A fixed scatter, so the same screen draws the same picture every time (a redraw changes nothing).
const bdRand = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const f1 = n => Math.round(n * 10) / 10;

// A cloth pennant: a triangle lit from above, with a folded hem, a stitched edge, a shaded half and an optional letter.
function bdPennant(x, y, w, h, [a, b], ch, i) {
  const id = `bdp${i}`, l = f1(x - w / 2), r = f1(x + w / 2), hem = f1(y + w * 0.16), tip = f1(y + h);
  return `<g class="bd-pn" style="--dl:${f1(-bdRand(i) * 5)}s;transform-origin:${f1(x)}px ${f1(y)}px">
    <linearGradient id="${id}" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
    <path d="M${l} ${f1(y)}L${r} ${f1(y)}L${f1(x)} ${tip}Z" fill="url(#${id})"/>
    <path d="M${l} ${f1(y)}L${r} ${f1(y)}L${f1(r - 1.2)} ${hem}L${f1(l + 1.2)} ${hem}Z" fill="${b}"/>
    <path d="M${f1(x)} ${hem}L${f1(r - 1.2)} ${hem}L${f1(x)} ${tip}Z" fill="#000" opacity=".1"/>
    <path d="M${f1(l + w * .15)} ${f1(hem + 2.5)}L${f1(r - w * .15)} ${f1(hem + 2.5)}L${f1(x)} ${f1(tip - h * .2)}Z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8" stroke-dasharray="2 2"/>
    ${ch ? `<text x="${f1(x)}" y="${f1(y + h * .5)}" text-anchor="middle" font-size="${Math.round(w * .46)}" font-weight="800" fill="#fff">${ch}</text>` : ''}</g>`;
}

/**
 * The garland across `width` pixels: a twine cord in shallow swags between pins, with pennants (`size` wide) hanging from it, the
 * center ones spelling HAPPY BIRTHDAY when there's room. Returns the SVG.
 */
export function bdGarland(width, size = 28, word = 'HAPPY BIRTHDAY') {
  const x0 = 6, x1 = Math.max(x0 + 100, width - 8), span = x1 - x0, step = size * 1.18, n = Math.max(3, Math.floor(span / step)), gap = span / n;
  const swags = Math.max(1, Math.round(span / 330)), sw = span / swags, dip = size * .18, top = 4;
  const yAt = x => { const t = ((x - x0) % sw) / sw; return top + dip * 4 * t * (1 - t); };
  const letters = n >= word.length + 2 ? word : '', first = Math.floor((n - letters.length) / 2);
  let cord = `M${x0} ${top}`, pins = '', pns = '';
  for (let i = 0; i < swags; i++) { const a = x0 + i * sw; cord += `Q${f1(a + sw / 2)} ${f1(top + dip * 2)} ${f1(a + sw)} ${top}`; }
  for (let i = 0; i <= swags; i++) { const x = f1(x0 + i * sw); pins += `<circle cx="${x}" cy="${top}" r="3.2" fill="#f4e6c8"/><circle cx="${x}" cy="${top}" r="1.4" fill="#b89b6a"/>`; }
  for (let i = 0; i < n; i++) {
    const c = letters[i - first], x = x0 + gap * (i + .5);
    if (c === ' ') continue;   // the space between the words
    const k = c ? 1 : .78;
    pns += bdPennant(x, yAt(x) + 1, size * k, size * k * (c ? 1.03 : 1.12), BD_COLORS[i % 6], c || '', i);
  }
  const h = Math.ceil(top + dip + size * 1.2 + 10);
  return `<svg class="bd-garland" width="${Math.round(width)}" height="${h}" viewBox="0 0 ${Math.round(width)} ${h}" aria-hidden="true">
    <path d="${cord}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="2.4" transform="translate(0 1.5)"/><path d="${cord}" fill="none" stroke="#eadbbd" stroke-width="1.6"/>${pns}${pins}</svg>`;
}

// A latex balloon: a teardrop with a soft rim, a highlight, a knot and a curling string.
function bdBalloon(cx, cy, r, [a, b], len, curl, i) {
  const id = `bdb${i}`, h = r * 1.22;
  const body = `M${cx} ${f1(cy + h)}C${f1(cx - r * 1.05)} ${f1(cy + h * .62)} ${f1(cx - r * 1.1)} ${f1(cy - h * .95)} ${cx} ${f1(cy - h)}C${f1(cx + r * 1.1)} ${f1(cy - h * .95)} ${f1(cx + r * 1.05)} ${f1(cy + h * .62)} ${cx} ${f1(cy + h)}Z`;
  let s = `M${cx} ${f1(cy + h + 5)}`; for (let k = 1; k <= 4; k++) s += `q${k % 2 ? curl : -curl} ${f1(len / 8)} 0 ${f1(len / 4)}`;
  const hx = f1(cx - r * .38), hy = f1(cy - h * .42);
  return `<g class="bd-bl" style="--dl:${f1(-bdRand(i + 40) * 6)}s;--d:${f1(6 + bdRand(i + 50) * 3)}s">
    <radialGradient id="${id}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".18" stop-color="${a}"/><stop offset=".78" stop-color="${b}"/><stop offset="1" stop-color="${b}" stop-opacity=".92"/></radialGradient>
    <path d="${s}" fill="none" stroke="#e8e2d6" stroke-opacity=".75" stroke-width="1.1"/><path d="${body}" fill="url(#${id})"/>
    <ellipse cx="${hx}" cy="${hy}" rx="${f1(r * .16)}" ry="${f1(r * .3)}" fill="#fff" opacity=".55" transform="rotate(28 ${hx} ${hy})"/>
    <path d="M${cx - 4} ${f1(cy + h + 6)}L${cx + 4} ${f1(cy + h + 6)}L${cx} ${f1(cy + h - 1)}Z" fill="${b}"/></g>`;
}

/** Three balloons tied with a bow, for the page area's bottom corner (`scale` 1 is about 90 by 190 pixels). */
export function bdBalloons(scale = 1) {
  const w = Math.round(90 * scale), h = Math.round(190 * scale);
  return `<svg class="bd-balloons" width="${w}" height="${h}" viewBox="0 0 90 190" aria-hidden="true">
    ${bdBalloon(64, 58, 24, BD_COLORS[3], 110, 4, 1)}${bdBalloon(84, 92, 22, BD_COLORS[0], 80, -4, 2)}${bdBalloon(54, 120, 20, BD_COLORS[1], 60, 3, 3)}
    <path d="M60 178q-8-6-2-12q8 4 2 12q10 0 12-8q-8-4-12 8" fill="#ff7eb6"/></svg>`;
}

// A curled foil streamer hanging from the top, its two faces in two shades and a glint along it.
function bdStreamer(x, len, [a, b], amp, flip) {
  let d = `M${x} -4`; const turns = Math.round(len / 34);
  for (let i = 0; i < turns; i++) { const s = (i % 2 ? -1 : 1) * amp * (flip ? -1 : 1); d += `c${s} 8 ${s} 26 0 34`; }
  return `<path d="${d}" fill="none" stroke="${b}" stroke-width="6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${a}" stroke-width="3.4" stroke-linecap="round" transform="translate(-1 0)"/>
    <path d="${d}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1" stroke-dasharray="6 28" transform="translate(-1.5 0)"/>`;
}

/** Two streamers for the page area's top right, in the margin beside the cards. */
export const bdStreamers = () => `<svg class="bd-streamers" width="22" height="210" viewBox="0 0 22 210" aria-hidden="true">${bdStreamer(9, 200, BD_COLORS[1], 5, true)}${bdStreamer(15, 130, BD_COLORS[4], 4, false)}</svg>`;

/** Sizes for each layout: the pennants' width, the balloons' scale (0: none) and whether streamers fit in the margin. */
export function bdSizes(layout = {}) {
  if (layout.tiny) return {pennant: 15, balloons: 0, streamers: false};
  return {wide: {pennant: 28, balloons: 1, streamers: true}, portrait: {pennant: 28, balloons: 1, streamers: true}, compact: {pennant: 20, balloons: .72, streamers: false},
    mini: {pennant: 17, balloons: 0, streamers: false}}[layout.name] || {pennant: 28, balloons: 1, streamers: true};
}

/** The decorations over the page area (`width` pixels wide), or '' on phones, whose garland is a strip at the top of Home instead. */
export function bdDecor(layout, width) {
  if (!width || layout.name === 'phone') return '';
  const s = bdSizes(layout);
  return `${bdGarland(width, s.pennant)}${s.streamers ? bdStreamers() : ''}${s.balloons ? bdBalloons(s.balloons) : ''}`;
}

/** A confetti burst: about 70 pieces of paper falling the screen's `height`, once. */
export function bdConfetti(height = 800) {
  let out = '';
  for (let i = 0; i < 70; i++) {
    out += `<i class="${['', 'c', 's'][i % 3]}" style="left:${f1(bdRand(i + 100) * 100)}%;background:${BD_COLORS[i % 6][0]};--d:${f1(2.2 + bdRand(i + 200) * 1.6)}s;--dl:${f1(bdRand(i + 300) * .6)}s;--x:${Math.round(bdRand(i + 400) * 160 - 80)}px;--rt:${Math.round(bdRand(i + 500) * 900 - 450)}deg"></i>`;
  }
  return `<div class="bd-burst" style="--h:${Math.round(height) + 40}px" aria-hidden="true">${out}</div>`;
}

/** The phone's garland, a strip at the top of Home that scrolls away with it. */
export const bdStrip = width => `<div class="bd-strip" aria-hidden="true">${bdGarland(width, 20)}</div>`;

/** Photos in a rainbow ring (overlapping when there are two or three), with the age on a badge when there's one person. */
export function bdPhotos(list, hassUrl = u => u, cls = '') {
  const one = x => `<span class="bd-ph">${x.photo ? `<img src="${esc(hassUrl(x.photo))}" alt="">` : `<b>${esc([...x.name][0]?.toUpperCase() || '?')}</b>`}</span>`;
  const age = list.length === 1 && list[0].age ? `<em class="num">${list[0].age}</em>` : '';
  return `<span class="bd-photos ${cls}" data-n="${list.length}" aria-hidden="true">${list.map(one).join('')}${age}</span>`;
}

/** Home's greeting while a birthday is on: "Happy Birthday, Mia!" (or null when none is). */
export const bdGreeting = list => (list?.length ? `Happy Birthday, ${namesText(list)}!` : null);

/** The date line's lead while a birthday is on: "Turns 8 today ·", or ''. */
export const bdWhen = (list, now) => (list?.length ? `<b class="bd-when">${esc(birthdayLine(list[0], now))}</b> · ` : '');

const ON = '.pg[data-motion=on]:not([data-sheet]):not([data-clock])';
export const BDAY_CSS = `
#bday-root{position:absolute;inset:0;z-index:32;pointer-events:none;overflow:hidden}
#bday-root:empty{display:none}
#bday-root svg{position:absolute;overflow:visible}
.bd-garland{top:0;left:0;filter:drop-shadow(0 4px 5px rgba(0,0,0,.35))}
.bd-garland text{font-family:inherit;paint-order:stroke;stroke:rgba(0,0,0,.18);stroke-width:1.2px}
.bd-streamers{top:0;right:0;filter:drop-shadow(0 4px 6px rgba(0,0,0,.3))}
.bd-balloons{right:0;bottom:0;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35))}
.pg[data-theme=light] :is(.bd-garland,.bd-streamers,.bd-balloons){filter:drop-shadow(0 3px 4px rgba(0,0,0,.18))}
${ON} .bd-pn{animation:bdSway 5s ease-in-out var(--dl) infinite alternate}
${ON} .bd-bl{animation:bdBob var(--d) ease-in-out var(--dl) infinite alternate}
@keyframes bdSway{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
@keyframes bdBob{from{transform:translateY(0) rotate(-1.5deg)}to{transform:translateY(-7px) rotate(1.5deg)}}
.bd-burst{position:absolute;inset:0;overflow:hidden}
.bd-burst i{position:absolute;top:-20px;width:8px;height:14px;border-radius:2px;will-change:transform;animation:bdFall var(--d) cubic-bezier(.25,.6,.4,1) var(--dl) both}
.bd-burst i.c{width:9px;height:9px;border-radius:50%}
.bd-burst i.s{width:4px;height:16px}
.pg:not([data-motion=on]) .bd-burst{display:none}
@keyframes bdFall{0%{transform:translate(0,0) rotate(0);opacity:1}85%{opacity:1}100%{transform:translate(var(--x),var(--h)) rotate(var(--rt));opacity:0}}
.bd-photos{display:flex;align-items:center;flex:none;position:relative}
.bd-ph{flex:none;position:relative;display:grid;place-items:center;width:66px;height:66px;border-radius:50%;padding:3px;box-sizing:border-box;
  background:conic-gradient(#ff6b6b,#ffc94d,#2ec4b6,#8b7bff,#ff7eb6,#ff6b6b);box-shadow:0 4px 14px rgba(0,0,0,.35)}
.bd-ph+.bd-ph{margin-left:-22px}
.bd-ph img,.bd-ph b{width:100%;height:100%;border-radius:50%;display:block;box-sizing:border-box;border:2px solid var(--glass-solid,#1c1c1f);object-fit:cover}
.bd-ph b{display:grid;place-items:center;background:linear-gradient(150deg,#ffd59e,#ff9fb4);color:#5a2a3a;font-size:26px;font-weight:800}
.bd-photos em{position:absolute;right:-4px;bottom:-4px;min-width:24px;height:24px;padding:0 5px;box-sizing:border-box;border-radius:12px;background:#ffc94d;color:#3b2400;font-size:13px;line-height:20px;font-weight:800;font-style:normal;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.35);border:2px solid var(--glass-solid,#1c1c1f)}
.hero:has(>.bd-photos){position:relative}
.hero>.bd-photos{position:absolute;top:26px;right:22px;z-index:1}
.pg[data-layout=compact] .hero>.bd-photos{top:20px;right:18px}
.pg[data-layout=compact] .hero>.bd-photos .bd-ph{width:56px;height:56px}
.pg[data-layout=mini] .hero>.bd-photos{display:none}   /* Mini's clock card is one row with no room: the greeting says it */
.pg[data-bar] .bd-balloons{display:none}   /* a bar along the bottom (or top) has pages scrolling under it: no room in the corner */
.bd-when{color:#ffc94d;font-weight:700}
.pg[data-theme=light] .bd-when{color:#b86e00}
.bd-strip{height:36px;margin:-8px -12px 0;overflow:hidden;position:relative;pointer-events:none}
.bd-strip svg{position:absolute;top:0;left:0;filter:drop-shadow(0 3px 4px rgba(0,0,0,.3))}
.bd-strip text{font-family:inherit}
.ph-head>.bd-photos{align-self:center;margin-right:10px}
.ph-head:has(>.bd-photos) h1{font-size:22px}
.ph-head>.bd-photos .bd-ph{width:44px;height:44px;padding:2.5px}
.ph-head>.bd-photos .bd-ph+.bd-ph{margin-left:-16px}
.ph-head>.bd-photos .bd-ph b{font-size:18px}
.ph-head>.bd-photos em{min-width:20px;height:20px;font-size:11px;line-height:16px;right:-5px;bottom:-5px}
.ck-bday{position:absolute;top:calc(var(--ch,8px)*4);left:0;right:0;text-align:center;font-size:clamp(16px,calc(var(--ch,8px)*4.2),44px);font-weight:600;letter-spacing:.01em;opacity:var(--ck-lo);pointer-events:none}
.ck-bday:empty{display:none}
`;
