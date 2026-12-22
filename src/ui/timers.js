// Timers on the dashboard (core/timers.js): the running ones on Home's clock card and in Clock Mode, and the Timer popup that
// starts one. A countdown carries data-end, so a one-second tick in index.js changes its digits without drawing the page again.
import {icon} from './icons.js';
import {esc} from './html.js';
import {TIMER_PRESETS, timerLeft, leftText, timerDone, idleHelpers, timerTarget} from '../core/timers.js';
import {watchingNow} from '../core/watching.js';

/** Whether this display can start a timer: on the kiosk, or on an idle timer.* helper. */
export function canStartTimer(ctx) { return ctx.p?.timersOn !== false && !!timerTarget(ctx.p?.timer, ctx.states, !!ctx.ksTimers?.canStart); }

const tmClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;   // sheets.js's closeX; importing it would make a cycle through home.js
const countdown = (t, now, cls) => `<b class="${cls} num"${t.state === 'running' ? ` data-end="${t.endsAt}"` : ''}>${t.state === 'ringing' ? 'Done' : leftText(timerLeft(t, now))}</b>`;
const tmBtn = (t, action, ic, label) => `<button class="iconbtn sm" data-act="timer-ctl" data-id="${esc(t.id)}" data-src="${t.src}" data-v="${action}" aria-label="${esc(`${label} ${t.name}`)}" title="${label}">${ic}</button>`;

/** One running, paused or ringing timer: its name, the time left, a bar, and Pause or Resume, +1 min and Cancel (Dismiss while ringing). */
function timerRow(t, now) {
  const ctl = t.state === 'ringing' ? `<button class="chip accent" data-act="timer-ctl" data-id="${esc(t.id)}" data-src="${t.src}" data-v="dismiss">Dismiss</button>`
    : `${t.state === 'running' ? tmBtn(t, 'pause', icon('pause'), 'Pause') : tmBtn(t, 'resume', icon('play'), 'Resume')}${t.canEdit ? tmBtn(t, 'add', '<span class="tm-plus">+1</span>', 'One more minute for') : ''}${tmBtn(t, 'cancel', icon('x'), 'Cancel')}`;
  return `<div class="tm-row ${t.state}" data-key="tm-${esc(t.src)}-${esc(t.id)}"><span class="ic">${icon('clock')}</span>
    <div class="tm-t"><span class="tm-n">${esc(t.name)}${t.origin ? ` · ${esc(t.origin)}` : ''}${t.state === 'paused' ? ' · Paused' : ''}</span>${countdown(t, now, 'tm-left')}<i class="tm-bar" style="--p:${(timerDone(t, now) * 100).toFixed(1)}%"></i></div>
    <div class="tm-ctl">${ctl}</div></div>`;
}

/** Home's clock card: the timers, if any, then a Timer button when one can be started here. `button: false` (phones): the timers only. */
export function homeTimers(ctx, {button = true} = {}) {
  const list = ctx.timers || [], can = button && canStartTimer(ctx), wash = washChips(ctx);
  if (!list.length && !can && !wash) return '';
  // Mini always, and a tablet's clock card when timers and washer/dryer chips show together (3.0.0): one row of chips, so Up next
  // below keeps its room (a full timer row plus the chips took it all on a 1280×800 Home). A timer chip opens its controls.
  if (ctx.layout?.name === 'mini' || (wash && list.length && ctx.layout?.name !== 'phone')) return miniTimers(ctx, list, can, wash);
  const add = can ? `<button class="chip tm-new" data-act="timer-open" data-key="tm-new">${icon('clock')}${list.length ? 'Another timer' : 'Timer'}</button>` : '';
  return `<div class="tm-home">${list.map(t => timerRow(t, ctx.now)).join('')}
    ${wash ? `<div class="tm-wash">${wash}${add}</div>` : add}</div>`;
}

/**
 * Watching on Classic's clock card (3.0), as Tiles' clock shows it: a washer or dryer running is a chip with its countdown, which
 * opens its status; a finished one is a green Done chip until someone taps it (Got it, on every display).
 */
function washChips(ctx) {
  const list = watchingNow(ctx).filter(w => w.card.startsWith('wash.'));
  if (!list.length) return '';
  const chip = w => (w.state === 'done'
    ? `<button class="chip tm-chip tm-done" data-act="watch-got" data-id="${esc(w.key)}" data-key="twc-${esc(w.key)}" aria-label="${esc(`${w.name} is done. Got it`)}" title="Got it">${icon('check')}${esc(w.name)} done</button>`
    : `<button class="chip tm-chip ${w.state}" data-act="laundry-open" data-id="${esc(w.id)}" data-key="twc-${esc(w.key)}">${icon(w.icon)}${esc(w.name)} <b class="num"${w.endsAt ? ` data-end="${w.endsAt}"` : ''}>${esc(w.text)}</b></button>`);
  return list.map(chip).join('');
}

/**
 * Mini's clock card is one short row: each timer is a chip with its countdown, which opens the Timer popup (its controls are there),
 * and a ringing one is a Dismiss chip. With none running, the Timer chip.
 */
function miniTimers(ctx, list, can, wash = '') {
  const chip = t => (t.state === 'ringing'
    ? `<button class="chip accent tm-chip ringing" data-act="timer-ctl" data-id="${esc(t.id)}" data-src="${t.src}" data-v="dismiss" data-key="tmc-${esc(t.src)}-${esc(t.id)}" aria-label="${esc(`Dismiss ${t.name}`)}">${icon('bell')}Dismiss</button>`
    : `<button class="chip tm-chip ${t.state}" data-act="timer-open" data-key="tmc-${esc(t.src)}-${esc(t.id)}" aria-label="${esc(`${t.name} timer${t.state === 'paused' ? ', paused' : ''}: pause, add a minute or cancel`)}">${icon(t.state === 'paused' ? 'pause' : 'clock')}${countdown(t, ctx.now, 'tm-left')}</button>`);
  return `<div class="tm-home tm-chips">${wash}${list.map(chip).join('')}${!list.length && can ? `<button class="chip tm-new" data-act="timer-open" data-key="tm-new">${icon('clock')}Timer</button>` : ''}</div>`;
}

/** The running timers at the top of the Timer popup, with their controls: on Mini that's the only place they are. */
const sheetTimers = ctx => ((ctx.timers || []).length ? `<div class="tm-home tm-sheet">${ctx.timers.map(t => timerRow(t, ctx.now)).join('')}</div>` : '');

/** Clock Mode: each timer as a pill under the time. */
export function clockTimers(ctx) {
  const list = ctx.timers || [];
  return list.length ? `<div class="ck-timers">${list.map(t => `<span class="ck-tm ${t.state}" data-key="ckt-${esc(t.id)}">${icon('clock')}<span>${esc(t.name)}</span>${countdown(t, ctx.now, 'ck-tm-left')}</span>`).join('')}</div>` : '';
}

/**
 * The Timer popup. `s`: {min (the custom length, minutes), helper (the timer.* helper chosen, without a kiosk)}.
 * Where it runs follows the display's Timer setting (timerTarget()): the kiosk's own timer, which rings there, or a Home Assistant
 * timer helper.
 */
export function timerSheet(ctx, s) {
  const target = timerTarget(ctx.p?.timer, ctx.states, !!ctx.ksTimers?.canStart), ks = target?.src === 'ks', helpers = idleHelpers(ctx.states);
  const helper = helpers.find(h => h.id === s.helper) || helpers.find(h => h.id === target?.id) || helpers[0];
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('clock')}</span><div><h2>Timer</h2><span>${ks ? 'Rings on this display' : helper ? esc(helper.name) : 'Home Assistant timer'}</span></div><span class="end"><button class="chip tm-alarm" data-act="alarms-open">${icon('bell')}Alarm</button>${tmClose}</span></div>`;
  if (!ks && !helper) {
    return `${head}${sheetTimers(ctx)}<div class="hist-empty">${icon('clock')}<b>No timer to start</b><span>${(ctx.timers || []).some(t => t.src === 'ha') ? 'Every timer helper is running.' : 'Add a Timer helper in Home Assistant (Settings → Devices &amp; services → Helpers).'} PG Dash starts it from here. On a Kiosk Satellite display, timers are the kiosk's own.</span></div>`;
  }
  const min = Math.min(23 * 60 + 59, Math.max(1, s.min || 10));
  const preset = m => `<button class="chip tm-preset" data-act="timer-start" data-v="${m * 60}">${m < 60 ? `${m} min` : `${m / 60} h`}</button>`;
  const step = (d, label) => `<button class="chip" data-act="timer-min" data-v="${d}" aria-label="${label}">${d > 0 ? '+' : '−'}${Math.abs(d)}</button>`;
  return `${head}${sheetTimers(ctx)}
    ${!ks && helpers.length > 1 ? `<div class="set-row"><div><b>Timer helper</b></div><select class="field" data-timer-helper aria-label="Timer helper">${helpers.map(h => `<option value="${esc(h.id)}" ${h.id === helper.id ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}</select></div>` : ''}
    ${ks ? `<input class="field tm-name" data-timer-name maxlength="40" placeholder="Name (optional), such as Pasta" aria-label="Timer name" value="${esc(s.name || '')}">` : ''}
    <div class="tm-presets">${TIMER_PRESETS.map(preset).join('')}</div>
    <div class="tm-custom">${step(-5, '5 minutes less')}${step(-1, 'One minute less')}<b class="num">${min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60 ? `${min % 60} min` : ''}`}</b>${step(1, 'One minute more')}${step(5, '5 minutes more')}
      <button class="btn primary" data-act="timer-start" data-v="${min * 60}">Start</button></div>`;
}
