// The touch lesson: shown once on a new display, after setup and before the dashboard, and again from Settings. It's practice with
// a pretend lamp that exists only here, so nothing in the house can change. The lesson goes on once the lamp's menu has been opened,
// by holding it, or with a button for anyone who can't hold (a mouse, a keyboard, a screen reader).
import {icon} from './icons.js';
import {esc} from './html.js';

/** Lesson state: {step: 'hold' | 'menu' | 'page', on (the lamp), tapped, picked (a menu row), again (opened from Settings)}. */
export const startLesson = (again = false) => ({step: 'hold', on: false, tapped: false, picked: null, again});
const STEPS = ['hold', 'menu', 'page'];
/** The step before, or null from the first. The menu isn't a place to stop: back from the last step is the lamp again. */
export const lessonBack = s => (s.step === 'hold' ? null : {...s, step: 'hold', tapped: false, picked: null});

const MENU = [['sun', 'Brightness & color', 'The lamp’s own controls come first.'], ['pencil', 'Rename', 'Gives it another name on this display. Home Assistant keeps its own.'],
  ['grip', 'Move', 'Everything in the list wiggles, and you drag it into the order you like.'], ['eyeoff', 'Hide', 'Takes it off this display. Settings → Hidden Items brings it back.']];

const lamp = s => `<button class="tile lesson-lamp onoff ${s.on ? 'on' : ''}" data-lesson="lamp" data-key="lesson-lamp" style="--v:${s.on ? 1 : 0};--tglow:255,183,98" aria-describedby="lesson-how">
    <span class="fill"></span><span class="top"><span class="ic">${icon('lamp')}</span><span class="pct"></span></span><span><b>Practice lamp</b><small>${s.on ? 'On' : 'Off'}</small></span></button>`;

// Two cards with space around them, and a fingertip on that space.
const PAGE_ART = `<svg class="lesson-art" viewBox="0 0 240 110" aria-hidden="true"><rect class="pg0" x="2" y="2" width="236" height="106" rx="12"/><g class="cd"><rect x="16" y="16" width="88" height="46" rx="8"/><rect x="120" y="16" width="104" height="30" rx="8"/><rect x="120" y="58" width="104" height="36" rx="8"/></g><circle class="rg" cx="60" cy="84" r="15"/><circle class="dt" cx="60" cy="84" r="7"/></svg>`;

const BODY = {
  hold: s => ['Press and hold for more', `<p id="lesson-how">A tap turns a thing on or off. <b>Press and hold</b> it, and a menu opens with more you can do. Try it on this pretend lamp: keep your finger on it until the menu opens.</p>
    <div class="lesson-stage">${lamp(s)}</div>
    <p class="lesson-say" aria-live="polite">${s.tapped ? `That was a tap, so the lamp turned ${s.on ? 'on' : 'off'}. Now keep your finger down a little longer.` : 'It’s only practice. Nothing in your home changes.'}</p>`,
  `<button class="chip" data-act="lesson-open">${icon('hand')}Open the menu without holding</button>`],
  menu: s => ['That’s the menu', `<p>Most things on the dashboard have one: lights, rooms, doors, speakers, shortcuts. It starts with what that thing can do. Tap a line to see what it’s for, or go on.</p>
    <div class="actions-list lesson-menu">${MENU.map(([ic, label, note], i) => `<button class="gn" data-act="lesson-pick" data-v="${i}" aria-pressed="${s.picked === i}" data-key="lm-${i}"><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}${s.picked === i ? `<span class="note">${esc(note)}</span>` : ''}</button>`).join('')}</div>`,
  '<button class="chip accent go" data-act="lesson-next">Next</button>'],
  page: s => ['Hold an open space to rearrange', `<div class="lesson-stage">${PAGE_ART}</div><p>Press and hold an <b>empty part of a page</b>, between or around the cards, and choose <b>Adjust layout</b> to move things where you want them. It’s saved for this display only.</p>
    <p>Prefer not to hold? Settings has the same choices: each page’s layout is in its own section, and Find a Device can rename, add or hide things.</p>`,
  `<button class="chip accent go" data-act="lesson-done">${s.again ? 'Done' : 'Start using PG Dash'}</button>`],
};

export function renderLesson(s) {
  const [title, body, next] = BODY[s.step](s);
  return `<div class="setup lesson view" data-key="lesson-${s.step}"><section class="card">
    <div class="eyebrow">How it works · ${STEPS.indexOf(s.step) + 1} of ${STEPS.length}</div><h1 tabindex="-1">${title}</h1>${body}
    <div class="setup-nav">${s.step === 'hold' ? '' : `<button class="chip" data-act="lesson-back">${icon('back')}Try again</button>`}${s.again ? '<button class="chip" data-act="lesson-close">Close</button>' : ''}${next}</div>
  </section></div>`;
}
