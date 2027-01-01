// Timers on the dashboard (core/timers.js): the running ones on Home's clock card and in Clock Mode, and the Timer popup that
// starts one. Since 3.1.0 the clock card opens one popup with three tabs, Timer, Alarm and Stopwatch (clockTabs()), and shows only
// pills: a running timer, the stopwatch, the next alarm, a washer or dryer. With none of those, nothing. A countdown carries data-end, so a one-second tick in index.js changes its digits without drawing the page again.
import {icon} from './icons.js';
import {esc} from './html.js';
import {TIMER_PRESETS, timerLeft, leftText, timerDone, idleHelpers, timerTarget, timerHelperPick} from '../core/timers.js';
import {watchingNow} from '../core/watching.js';
import {swActive, swElapsed, swText, swSplits} from '../core/stopwatch.js';

/** Whether this display can start a timer: on the kiosk, or on an idle timer.* helper. */
export function canStartTimer(ctx) { return ctx.p?.timersOn !== false && !!timerTarget(ctx.p?.timer, ctx.states, !!ctx.ksTimers?.canStart, ctx.timerHidden); }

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

/**
 * The clock card's pills (3.1.0, every layout): washers and dryers, each timer (tap: its controls in the Timer tab; ringing: Dismiss),
 * the stopwatch while it runs or holds a time, and `alarm`, the next alarm's pill (home.js draws it). Nothing at all with none of them.
 */
export function homeTimers(ctx, {alarm = ''} = {}) {
  const list = ctx.timers || [], wash = washChips(ctx), sw = swPill(ctx);
  if (!list.length && !wash && !sw && !alarm) return '';
  return miniTimers(ctx, list, wash, sw, alarm);
}

/** The stopwatch's pill: its time, counting by itself (data-sw-from) while it runs. */
function swPill(ctx) {
  const w = ctx.sw;
  if (!swActive(w)) return '';
  const ms = swElapsed(w, +ctx.now);
  return `<button class="chip tm-chip sw-pill ${w.run ? 'running' : 'paused'}" data-act="sw-open" data-key="sw-pill" aria-label="Stopwatch${w.run ? '' : ', paused'}">${icon('stopwatch')}<b class="num"${w.run ? ` data-sw-from="${w.run - w.acc}"` : ''}>${swText(ms)}</b></button>`;
}

/** The popup's tabs, under its heading: Timer (unless timers are off on this display), Alarm and Stopwatch. */
export function clockTabs(ctx, cur) {
  const tabs = [...(ctx.p?.timersOn === false ? [] : [['timer', 'timer-open', 'clock', 'Timer']]), ['alarm', 'alarms-open', 'bell', 'Alarm'], ['stopwatch', 'sw-open', 'stopwatch', 'Stopwatch']];
  return `<div class="seg ck-tabs" role="tablist">${tabs.map(([id, act, ic, name]) => `<button role="tab" data-act="${act}" aria-selected="${id === cur}" aria-pressed="${id === cur}">${icon(ic)}${name}</button>`).join('')}</div>`;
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

/** One short row of chips: each timer with its countdown, which opens the Timer popup (its controls are there); a ringing one is a Dismiss chip. */
function miniTimers(ctx, list, wash, sw, alarm) {
  const chip = t => (t.state === 'ringing'
    ? `<button class="chip accent tm-chip ringing" data-act="timer-ctl" data-id="${esc(t.id)}" data-src="${t.src}" data-v="dismiss" data-key="tmc-${esc(t.src)}-${esc(t.id)}" aria-label="${esc(`Dismiss ${t.name}`)}">${icon('bell')}Dismiss</button>`
    : `<button class="chip tm-chip ${t.state}" data-act="timer-open" data-key="tmc-${esc(t.src)}-${esc(t.id)}" aria-label="${esc(`${t.name} timer${t.state === 'paused' ? ', paused' : ''}: pause, add a minute or cancel`)}">${icon(t.state === 'paused' ? 'pause' : 'clock')}${countdown(t, ctx.now, 'tm-left')}</button>`);
  return `<div class="tm-home tm-chips" data-key="tm-chips">${list.map(chip).join('')}${sw}${alarm}${wash}</div>`;
}

/** The running timers at the top of the Timer popup, with their controls: on Mini that's the only place they are. */
const sheetTimers = ctx => ((ctx.timers || []).length ? `<div class="tm-home tm-sheet">${ctx.timers.map(t => timerRow(t, ctx.now)).join('')}</div>` : '');

/** Clock Mode: each timer as a pill under the time. */
export function clockTimers(ctx) {
  const list = ctx.timers || [], w = ctx.sw, sw = swActive(w) ? `<span class="ck-tm" data-key="ckt-sw">${icon('stopwatch')}<span>Stopwatch</span><b class="ck-tm-left num"${w.run ? ` data-sw-from="${w.run - w.acc}"` : ''}>${swText(swElapsed(w, +ctx.now))}</b></span>` : '';
  return list.length || sw ? `<div class="ck-timers">${list.map(t => `<span class="ck-tm ${t.state}" data-key="ckt-${esc(t.id)}">${icon('clock')}<span>${esc(t.name)}</span>${countdown(t, ctx.now, 'ck-tm-left')}</span>`).join('')}${sw}</div>` : '';
}

/**
 * The Timer popup. `s`: {min (the custom length, minutes), helper (the timer.* helper chosen, without a kiosk)}.
 * Where it runs follows the display's Timer setting (timerTarget()): the kiosk's own timer, which rings there, or a Home Assistant
 * timer helper.
 */
export function timerSheet(ctx, s) {
  const target = timerTarget(ctx.p?.timer, ctx.states, !!ctx.ksTimers?.canStart, ctx.timerHidden), ks = target?.src === 'ks', helpers = idleHelpers(ctx.states, ctx.timerHidden);
  const helper = timerHelperPick(helpers, s.helper, ctx.p?.timerLast, target, ctx.states);
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('clock')}</span><div><h2>Timer</h2><span>${ks ? 'Rings on this display' : helper ? esc(helper.name) : 'Home Assistant timer'}</span></div><span class="end">${tmClose}</span></div>${clockTabs(ctx, 'timer')}`;
  if (!ks && !helper) {
    return `${head}${sheetTimers(ctx)}<div class="hist-empty">${icon('clock')}<b>No timer to start</b><span>${(ctx.timers || []).some(t => t.src === 'ha') ? 'Every timer helper is running.' : 'Add a Timer helper in Home Assistant (Settings → Devices &amp; services → Helpers).'} PG Dash starts it from here. On a Kiosk Satellite display, timers are the kiosk’s own.</span></div>`;
  }
  const opts = helper && !helpers.some(h => h.id === helper.id) ? [helper, ...helpers] : helpers;   // a hidden helper picked in Settings
  const min = Math.min(23 * 60 + 59, Math.max(1, s.min || 10));
  const preset = m => `<button class="chip tm-preset" data-act="timer-start" data-v="${m * 60}">${m < 60 ? `${m} min` : `${m / 60} h`}</button>`;
  const step = (d, label) => `<button class="chip" data-act="timer-min" data-v="${d}" aria-label="${label}">${d > 0 ? '+' : '−'}${Math.abs(d)}</button>`;
  return `${head}${sheetTimers(ctx)}
    ${!ks && opts.length > 1 ? `<div class="set-row"><div><b>Timer helper</b></div><select class="field" data-timer-helper aria-label="Timer helper">${opts.map(h => `<option value="${esc(h.id)}" ${h.id === helper.id ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}</select></div>` : ''}
    ${ks ? `<input class="field tm-name" data-timer-name maxlength="40" placeholder="Name (optional), such as Pasta" aria-label="Timer name" value="${esc(s.name || '')}">` : ''}
    <div class="tm-presets">${TIMER_PRESETS.map(preset).join('')}</div>
    <div class="tm-custom">${step(-5, '5 minutes less')}${step(-1, 'One minute less')}<b class="num">${min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60 ? `${min % 60} min` : ''}`}</b>${step(1, 'One minute more')}${step(5, '5 minutes more')}
      <button class="btn primary" data-act="timer-start" data-v="${min * 60}">Start</button></div>`;
}

/**
 * The Stopwatch tab: big digits with tenths (index.js redraws them ten times a second while it runs and this popup is open: data-sw-big),
 * Start or Pause, Lap while it runs, Reset once stopped, and the laps, newest first.
 */
export function stopwatchSheet(ctx) {
  const w = ctx.sw, ms = swElapsed(w, +ctx.now), laps = swSplits(w);
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('stopwatch')}</span><div><h2>Stopwatch</h2><span>${w.run ? 'Running' : ms ? 'Paused' : 'On this display'}</span></div><span class="end">${tmClose}</span></div>${clockTabs(ctx, 'stopwatch')}`;
  const best = laps.length > 2 ? Math.min(...laps.map(l => l.split)) : -1, worst = laps.length > 2 ? Math.max(...laps.map(l => l.split)) : -1;
  return `${head}<div class="sw-big num" data-key="sw-big"${w.run ? ` data-sw-big="${w.run - w.acc}"` : ''}>${swText(ms, true)}</div>
    <div class="sw-ctl">${w.run ? '<button class="btn" data-act="sw-lap">Lap</button>' : ms ? '<button class="btn" data-act="sw-reset">Reset</button>' : '<span></span>'}
      <button class="btn primary" data-act="sw-go">${w.run ? `${icon('pause')}Pause` : `${icon('play')}${ms ? 'Resume' : 'Start'}`}</button></div>
    ${laps.length ? `<div class="sw-laps">${laps.map(l => `<div class="sw-lap${l.split === best ? ' best' : l.split === worst ? ' worst' : ''}"><span>Lap ${l.n}</span><b class="num">${swText(l.split, true)}</b><small class="num">${swText(l.total, true)}</small></div>`).join('')}</div>` : ''}
    <p class="hint">${icon('info')} The stopwatch is this display’s own; it keeps going through a reload.</p>`;
}
