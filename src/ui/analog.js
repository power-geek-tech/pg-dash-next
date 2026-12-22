// An analog clock face as SVG (3.0, item 67): a dial with hour and minute hands, and the same dial with Bolt, an original
// robot whose arms are the hands. Drawn in currentColor lines only, so it takes the color of wherever it sits (Clock Mode's
// amber, a tile's ink), lights few pixels against burn-in, and costs a weak tablet nothing to redraw once a minute. The hands
// turn with an SVG transform; the seconds hand, when there is one, sweeps by a CSS animation the caller starts in step.
import {handAngles} from '../core/clock.js';

const AN_C = 100;   // the dial's middle, in a 200 × 200 viewBox
const anRot = a => `rotate(${Math.round(a * 10) / 10} ${AN_C} ${AN_C})`;

// The twelve marks round the edge: the quarters longer and heavier.
const AN_TICKS = Array.from({length: 12}, (_, i) => {
  const q = i % 3 === 0;
  return `<line x1="${AN_C}" y1="${q ? 7 : 9}" x2="${AN_C}" y2="${q ? 21 : 16}" stroke-width="${q ? 4.5 : 2.5}" transform="rotate(${i * 30} ${AN_C} ${AN_C})"/>`;
}).join('');
// The minutes between, as faint dots (plain dial only).
const AN_DOTS = Array.from({length: 60}, (_, i) => (i % 5 ? `<circle cx="${AN_C}" cy="10.5" r=".9" transform="rotate(${i * 6} ${AN_C} ${AN_C})"/>` : '')).join('');

// The twelve numbers (Numerals), upright, inside the edge.
const AN_NUMS = Array.from({length: 12}, (_, i) => {
  const n = i || 12, r = i * Math.PI / 6, x = (AN_C + Math.sin(r) * 76).toFixed(1), y = (AN_C - Math.cos(r) * 76).toFixed(1);
  return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${n}</text>`;
}).join('');
// Minimal: only the four quarters, as short bars.
const AN_QUARTERS = [0, 90, 180, 270].map(d => `<line x1="${AN_C}" y1="8" x2="${AN_C}" y2="22" stroke-width="5" transform="rotate(${d} ${AN_C} ${AN_C})"/>`).join('');

/** The seconds hand: a wrapper the page keeps (data-keep), so the sweep started by the caller isn't restarted every minute. */
const secondsHand = () => `<g class="an-sec" data-keep data-key="an-sec"><g><line x1="${AN_C}" y1="${AN_C + 16}" x2="${AN_C}" y2="14" stroke-width="1.6"/><circle cx="${AN_C}" cy="${AN_C}" r="3" stroke="none" fill="currentColor"/></g></g>`;

/** A plain dial's hands: a short, heavy hour hand and a long minute hand, round-ended. */
function plainHands(a, mTip = 24) {
  return `<g class="an-h" transform="${anRot(a.h)}"><line x1="${AN_C}" y1="${AN_C + 8}" x2="${AN_C}" y2="52" stroke-width="7"/></g>
    <g class="an-m" transform="${anRot(a.m)}"><line x1="${AN_C}" y1="${AN_C + 10}" x2="${AN_C}" y2="${mTip}" stroke-width="4.5"/></g>
    <circle cx="${AN_C}" cy="${AN_C}" r="5.5" fill="currentColor" stroke="none"/>`;
}

// Bolt: a round-headed robot with an antenna and feet, his shoulders at the dial's middle, so his arms are the hands. His eyes
// look the way the minute hand points, which only changes once a minute.
function boltFigure(a) {
  const rad = a.m * Math.PI / 180, ex = Math.round(Math.sin(rad) * 2.6 * 10) / 10, ey = Math.round(-Math.cos(rad) * 2.6 * 10) / 10;
  // An arm: a dark outline first, so it reads clearly where it crosses his body, then the arm and a solid round glove.
  const arm = (len, w) => {
    const d = `M${AN_C} ${AN_C} L${AN_C} ${AN_C - len}`, gy = AN_C - len - w - 2;
    return `<path d="${d}" stroke="#000" stroke-width="${w + 5}"/><circle cx="${AN_C}" cy="${gy}" r="${w + 4.5}" fill="#000" stroke="#000" stroke-width="4"/>
      <path d="${d}" stroke-width="${w}"/><circle cx="${AN_C}" cy="${gy}" r="${w + 3}" fill="currentColor" stroke="none"/>`;
  };
  return `<g class="an-bolt" transform="translate(10 10) scale(.9)">
      <line x1="${AN_C}" y1="40" x2="${AN_C}" y2="31" stroke-width="2.5"/><circle cx="${AN_C}" cy="28" r="3.5"/>
      <rect x="74" y="40" width="52" height="40" rx="15" stroke-width="3"/>
      <circle cx="89" cy="58" r="6.5" stroke-width="2.5"/><circle cx="111" cy="58" r="6.5" stroke-width="2.5"/>
      <circle cx="${89 + ex}" cy="${58 + ey}" r="2.6" fill="currentColor" stroke="none"/><circle cx="${111 + ex}" cy="${58 + ey}" r="2.6" fill="currentColor" stroke="none"/>
      <path d="M92 70 Q100 75 108 70" stroke-width="2.5"/>
      <rect x="80" y="86" width="40" height="44" rx="11" stroke-width="3"/>
      <circle cx="100" cy="118" r="4" stroke-width="2"/>
      <path d="M90 130 L88 146 M110 130 L112 146" stroke-width="3.5"/><path d="M80 148 H94 M106 148 H120" stroke-width="5"/>
    </g>
    <g class="an-h" transform="${anRot(a.h)}">${arm(40, 5.5)}</g>
    <g class="an-m" transform="${anRot(a.m)}">${arm(64, 4)}</g>
    <circle cx="${AN_C}" cy="${AN_C}" r="5" fill="currentColor" stroke="none"/>`;
}

/** The dial's looks: 'plain' (ticks and minute dots), 'numerals' (the twelve numbers), 'minimal' (four marks), 'character' (ticks and Bolt). */
export const ANALOG_LOOKS = ['plain', 'numerals', 'minimal', 'character'];

/**
 * The face for a time. `look`: one of ANALOG_LOOKS, anything else draws plain. `seconds`: draw the seconds hand (the caller
 * decides, from the display's motion setting). `label`: what a screen reader hears, such as "10:42 PM".
 */
export function analogFace({now, look = 'plain', seconds = false, label = ''}) {
  const a = handAngles(now), lk = ANALOG_LOOKS.includes(look) ? look : 'plain';
  const marks = {plain: `<g class="an-ticks">${AN_TICKS}</g><g class="an-dots" fill="currentColor" stroke="none">${AN_DOTS}</g>`,
    numerals: `<g class="an-dots" fill="currentColor" stroke="none">${AN_DOTS}</g><g class="an-nums" fill="currentColor" stroke="none" font-size="21" font-weight="600">${AN_NUMS}</g>`,
    minimal: `<g class="an-ticks">${AN_QUARTERS}</g>`, character: `<g class="an-ticks">${AN_TICKS}</g>`}[lk];
  return `<svg class="an an-${lk}" viewBox="0 0 200 200" role="img" aria-label="${label}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
    ${lk === 'minimal' ? '' : `<circle class="an-ring" cx="${AN_C}" cy="${AN_C}" r="97" stroke-width="1.5"/>`}
    ${marks}
    ${lk === 'character' ? boltFigure(a) : plainHands(a, lk === 'numerals' ? 36 : 24)}
    ${seconds ? secondsHand() : ''}
  </svg>`;
}

/** The seconds hand's animation delay, so its sweep starts where the real second is: a negative delay into the 60 s turn. */
export const secondsDelay = (ms = Date.now()) => `${-((ms % 60000) / 1000).toFixed(2)}s`;
