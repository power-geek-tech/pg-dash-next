// The Dashboard Tutorial: shown once on a new display, after setup and before the dashboard, and again from Settings. It's practice with a
// pretend lamp and fan that exist only here, so nothing in the house can change. They answer to a finger as the real tiles do: a tap
// switches, a sideways drag dims or sets the speed, the paintbrush opens colors, and holding opens a menu. Each step waits until it has
// been tried, or done with a button by anyone who can't slide or hold (a mouse, a keyboard, a screen reader).
import {icon} from './icons.js';
import {esc} from './html.js';

/**
 * Tutorial state: {step, on, level (1–100) and color (an index into COLORS) of the lamp, fan (its speed, 0–3), brush (the colors are open),
 * did (what has been tried), short (a tap where a hold was asked for), picked (a menu row), again (opened from Settings)}.
 */
export const startLesson = (again = false) => ({step: 'tap', on: false, level: 100, color: 0, fan: 0, brush: false, did: {}, short: false, picked: null, again});
const STEPS = ['tap', 'slide', 'color', 'hold', 'menu', 'page'];
const toStep = (s, step) => ({...s, step, brush: false, short: false, picked: null});
/** The step before, or null from the first. The menu isn't a place to stop: back from the last step is the lamp to hold again. */
export const lessonBack = s => (s.step === 'tap' ? null : toStep(s, s.step === 'page' ? 'hold' : STEPS[STEPS.indexOf(s.step) - 1]));
/** The step after. The color step needs a lamp that's on to show anything. */
export const lessonNext = s => { const step = STEPS[Math.min(STEPS.length - 1, STEPS.indexOf(s.step) + 1)]; return {...toStep(s, step), on: step === 'color' ? true : s.on}; };

const COLORS = [['Warm white', '255,183,98'], ['Red', '255,90,80'], ['Yellow', '255,214,70'], ['Green', '96,220,120'], ['Blue', '90,140,255'], ['Purple', '184,110,255'], ['Pink', '255,120,190']];
export const LESSON_SPEEDS = ['Off', 'Low', 'Medium', 'High'];

/** A tap on the lamp or the fan. */
export function lessonTap(s, what) {
  if (what === 'fan') return {...s, fan: s.fan ? 0 : 2, did: {...s.did, fanTap: true}};
  return {...s, on: !s.on, short: s.step === 'hold', did: {...s.did, tap: true}};
}
/** Where a finger `v` (0–1) across the tile puts it: the lamp's brightness, or the fan's nearest speed up, as on the real tiles. */
export const lessonAt = (what, v) => (what === 'fan' ? Math.max(1, Math.ceil(v * 3)) : Math.max(1, Math.round(v * 100)));
export const lessonSlide = (s, what, val) => (what === 'fan' ? {...s, fan: val, did: {...s.did, slideFan: true}} : {...s, on: true, level: val, did: {...s.did, slide: true}});
export const lessonColor = (s, i) => ({...s, on: true, color: COLORS[i] ? i : 0, did: {...s.did, color: true}});
/** What the tile shows in its corner while it's dragged. */
export const lessonText = (what, val) => (what === 'fan' ? LESSON_SPEEDS[val] : `${val}%`);

const MENU = [['sun', 'Brightness & color', 'The lamp’s own controls come first.'], ['pencil', 'Rename', 'Gives it another name on this display. Home Assistant keeps its own.'],
  ['grip', 'Move', 'Everything in the list wiggles, and you drag it into the order you like.'], ['eyeoff', 'Hide', 'Takes it off this display. Settings → Hidden Items brings it back.']];

const lamp = (s, brush = false) => `<button class="tile lesson-lamp ${s.on ? 'on lvl' : ''}" data-lesson="lamp" data-key="lesson-lamp" style="--v:${s.on ? Math.max(.06, s.level / 100) : 0};--tglow:${COLORS[s.color][1]}" aria-describedby="lesson-how">
    <span class="fill"></span><span class="top"><span class="ic">${icon('lamp')}</span><span class="pct num">${s.on ? `${s.level}%` : ''}</span>${brush ? `<span class="cbtn" role="button" tabindex="0" data-act="lesson-brush" aria-label="Color for Practice lamp" aria-expanded="${s.brush}"${s.on ? ` style="--c:rgb(${COLORS[s.color][1]})"` : ''}>${icon('brush')}</span>` : ''}</span><span><b>Practice lamp</b><small>${s.on ? 'On' : 'Off'}</small></span></button>`;
const fan = s => `<button class="tile fan lesson-lamp ${s.fan ? 'on' : ''}" data-lesson="fan" data-key="lesson-fan" style="--v:${s.fan / 3};--spd:${s.fan || 1};--tglow:120,200,255" aria-describedby="lesson-how">
    <span class="fill"></span><span class="top"><span class="ic">${icon('fan')}</span><span class="pct">${s.fan ? LESSON_SPEEDS[s.fan] : ''}</span></span><span><b>Practice fan</b><small>${LESSON_SPEEDS[s.fan]}</small></span></button>`;

// Two cards with space around them, and a fingertip on that space.
const PAGE_ART = `<svg class="lesson-art" viewBox="0 0 240 110" aria-hidden="true"><rect class="pg0" x="2" y="2" width="236" height="106" rx="12"/><g class="cd"><rect x="16" y="16" width="88" height="46" rx="8"/><rect x="120" y="16" width="104" height="30" rx="8"/><rect x="120" y="58" width="104" height="36" rx="8"/></g><circle class="rg" cx="60" cy="84" r="15"/><circle class="dt" cx="60" cy="84" r="7"/></svg>`;

const say = text => `<p class="lesson-say" aria-live="polite">${text}</p>`;
const NEXT = '<button class="chip accent go" data-act="lesson-next">Next</button>';

const BODY = {
  tap: s => ['Tap to turn on or off', `<p id="lesson-how">Lights, fans, switches and shades are tiles like this one. <b>Tap</b> a tile to turn it on or off. A shade opens or closes. Try this pretend lamp.</p>
    <div class="lesson-stage">${lamp(s)}</div>
    ${say(s.did.tap ? `The lamp is ${s.on ? 'on' : 'off'}. Tap it again to turn it ${s.on ? 'off' : 'on'}, or go on.` : 'It’s only practice. Nothing in your home changes.')}`,
  s.did.tap ? NEXT : ''],
  slide: s => ['Slide to dim', `<p id="lesson-how">Put a finger on the tile and <b>slide sideways</b>: right for brighter, left for dimmer. A fan slides through its speeds, and a shade opens part of the way. Things that are only on or off, like a plug, just tap.</p>
    <div class="lesson-stage two">${lamp(s)}${fan(s)}</div>
    ${say(s.did.slide && s.did.slideFan ? `Lamp: ${s.on ? `${s.level}%` : 'off'}. Fan: ${LESSON_SPEEDS[s.fan].toLowerCase()}. That’s all there is to it.`
    : s.did.slide ? `The lamp is ${s.on ? `at ${s.level}%` : 'off'}. Now try the fan, or go on.` : s.did.slideFan ? 'The fan changes in steps. Now dim the lamp.' : 'Slide across the lamp to dim it.')}`,
  s.did.slide ? NEXT : `<button class="chip" data-act="lesson-dim">${icon('sun')}Dim it without sliding</button>`],
  color: s => ['Change the color', `<p id="lesson-how">A light that can change color has a <b>paintbrush</b>. Tap it, then pick a color.</p>
    <div class="lesson-stage">${lamp(s, true)}</div>
    <div class="lesson-colors swatches" role="group" aria-label="Colors">${s.brush ? COLORS.map(([name, rgb], i) => `<button style="--c:rgb(${rgb})" data-act="lesson-color" data-v="${i}" data-key="lc-${i}" aria-label="${name}" title="${name}" aria-pressed="${s.color === i}"></button>`).join('') : ''}</div>
    ${say(s.did.color ? `${COLORS[s.color][0]}. On a real light, the same button also opens shades of white, any color in between, and its effects, where the light has them.` : s.brush ? 'Pick any color.' : 'The paintbrush is in the corner of the tile.')}`,
  s.did.color ? NEXT : ''],
  hold: s => ['Press and hold for more', `<p id="lesson-how"><b>Press and hold</b> a tile, and a menu opens with more you can do. Try it on the lamp: keep your finger on it until the menu opens.</p>
    <div class="lesson-stage">${lamp(s)}</div>
    ${say(s.short ? `That was a tap, so the lamp turned ${s.on ? 'on' : 'off'}. Now keep your finger down a little longer.` : 'Keep your finger still while you hold.')}`,
  `<button class="chip" data-act="lesson-open">${icon('hand')}Open the menu without holding</button>`],
  menu: s => ['That’s the menu', `<p>Most things on the dashboard have one: lights, rooms, doors, speakers, shortcuts. It starts with what that thing can do. Tap a line to see what it’s for, or go on.</p>
    <div class="actions-list lesson-menu">${MENU.map(([ic, label, note], i) => `<button class="gn" data-act="lesson-pick" data-v="${i}" aria-pressed="${s.picked === i}" data-key="lm-${i}"><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}${s.picked === i ? `<span class="note">${esc(note)}</span>` : ''}</button>`).join('')}</div>`, NEXT],
  page: s => ['Hold an open space to rearrange', `<div class="lesson-stage">${PAGE_ART}</div><p>Press and hold an <b>empty part of a page</b>, between or around the cards, and choose <b>Adjust layout</b> to move things where you want them. It’s saved for this display only.</p>
    <p>Prefer not to hold? Settings has the same choices: each page’s layout is in its own section, and Find a Device can rename, add or hide things.</p>`,
  `<button class="chip accent go" data-act="lesson-done">${s.again ? 'Done' : 'Start using PG Dash'}</button>`],
};

export function renderLesson(s) {
  const [title, body, next] = BODY[s.step](s);
  return `<div class="setup lesson view" data-key="lesson-${s.step}"><section class="card">
    <div class="eyebrow">Dashboard Tutorial · ${STEPS.indexOf(s.step) + 1} of ${STEPS.length}</div><h1 tabindex="-1">${title}</h1>${body}
    <div class="setup-nav">${s.step === 'tap' ? '' : `<button class="chip" data-act="lesson-back">${icon('back')}${s.step === 'menu' || s.step === 'page' ? 'Try again' : 'Back'}</button>`}${s.again ? '<button class="chip" data-act="lesson-close">Close</button>' : ''}${next}</div>
    ${s.again ? '' : '<p class="lesson-skip"><button class="linkbtn" data-act="lesson-skip">Skip tutorial</button><small>It’s always in Settings → This Device for later.</small></p>'}
  </section></div>`;
}
