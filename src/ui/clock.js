// Clock Mode's screen, its Settings card and its quick-action list. Returns HTML; index.js opens, moves and closes it.
import {icon} from './icons.js';
import {esc, entityIcon} from './html.js';
import {clockParts, timeText, whenText} from '../core/time.js';
import {CLOCK_IDLE, CLOCK_MAX_ACTIONS, LIGHTS_OFF, TIMER_ACTION, clockActions, tapCloses} from '../core/clock.js';
import {clockTimers} from './timers.js';
import {hasService} from '../core/profiles.js';
import {itemName} from './arrange.js';
import {calendarMark, severalCalendars} from './calmark.js';
import {weatherIcon, weatherLabel, alarmFor} from './home.js';

const MAX_EVENTS = 3;
const whole = n => Math.round(n);

/** The next alarm within a day, as the Home page would show it ("6:30 AM"); null with none coming or the alarm clock off. */
function clockAlarm(ctx) {
  const id = alarmFor(ctx), at = id && Date.parse(ctx.states[id]?.state);
  return at && at > ctx.now && at - ctx.now < 864e5 ? timeText(new Date(at), ctx.use24) : null;
}

/** The information that moves as one block: the time, then the date, weather and alarm, then what's next. */
export function clockFace(ctx) {
  const {p, now, use24, weather} = ctx, c = p.clock, w = c.weather && weather?.entity;
  const alarm = clockAlarm(ctx);
  const sub = [
    c.date ? `<span>${esc(now.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'}))}</span>` : '',
    w ? `<span>${icon(weatherIcon(w.state))}${w.temperature != null ? `<b class="num">${whole(w.temperature)}°</b>` : ''}${esc(weatherLabel(w.state))}</span>` : '',
    alarm ? `<span aria-label="Next alarm ${esc(alarm)}">${icon('bell')}<b class="num">${esc(alarm)}</b></span>` : '',
  ].join('');
  // The same calendars as Home's Up next: the ones on for this display, and none with the Calendar page off.
  const max = ctx.layout.tiny ? 1 : ctx.layout.name === 'mini' ? 2 : MAX_EVENTS;
  const evs = c.events && hasService(p, 'calendar') ? (ctx.events || []).filter(e => e.end > now).slice(0, max) : [];
  const several = evs.length > 0 && severalCalendars(ctx.m || {}, p);
  return `<div class="ck-time num">${clockParts(now, use24).time}</div>
    ${sub ? `<div class="ck-sub">${sub}</div>` : ''}
    ${clockTimers(ctx)}
    ${evs.length ? `<div class="ck-events">${evs.map(e => clockEvent(e, now, use24, several)).join('')}</div>` : ''}`;
}

// One event: its time and title, and with several calendars on, whose calendar it's from (a dot and a short name).
function clockEvent(e, now, use24, several) {
  const mark = several ? calendarMark(e) : null;
  return `<div data-key="ck-${esc(e.key)}"><span class="num">${esc(whenText(e, now, use24))}</span>${mark ? mark.dot : ''}<b>${esc(e.title)}</b>${mark ? mark.tag : ''}</div>`;
}

/** A quick action's name and icon, or null when it isn't available here (no Home room, or the entity is gone). */
function actionItem({m, p}, id) {
  if (id === LIGHTS_OFF) return m.rooms[p.room]?.lights.length ? {id, name: 'Lights off', icon: icon('power')} : null;
  if (id === TIMER_ACTION) return p.timersOn === false ? null : {id, name: 'Timer', icon: icon('clock')};
  const e = m.entities[id];
  return e ? {id, e, name: itemName(m, id), icon: entityIcon(e)} : null;
}
export function clockActionItems(ctx) { return clockActions(ctx.p.clock).map(id => actionItem(ctx, id)).filter(Boolean); }

/** The buttons along the bottom, shown after a tap: the quick actions, then the way out (with Tap anywhere to close, a hint instead of Exit). */
export function clockControls(ctx) {
  const out = tapCloses(ctx.p.clock) ? '<div class="ck-hint">Tap anywhere again to exit Clock Mode</div>'
    : `<button class="ck-exit" data-act="clock-exit" data-key="ck-exit">${icon('x')}<span>Exit Clock Mode</span></button>`;
  return `${clockActionItems(ctx).map(({id, e, name, icon: ic}) => `<button class="${e?.on ? 'on' : ''}" data-act="${id === LIGHTS_OFF ? 'clock-lights-off' : id === TIMER_ACTION ? 'clock-timer' : 'run'}" data-id="${esc(id)}" data-key="cka-${esc(id)}" ${e && !e.available ? 'disabled' : ''}>${ic}<span>${esc(name)}</span></button>`).join('')}
    ${out}`;
}

// ── Settings ──

const idleWords = s => (!s ? 'Off' : `${s / 60} min`);
/** One of Clock Mode's on/off settings. Weather and Calendar show theirs too. */
export const clockSwitch = (k, on, name, note) => `<div class="set-row inline"><div><b>${name}</b><span>${note}</span></div>
          <button class="set-switch" data-act="clock-set" data-k="${k}" data-v="${!on}" role="switch" aria-checked="${on}" aria-label="${name}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`;

/** Every quarter hour, plus the saved time if it's another one. */
function timeSelect(k, value, label, use24) {
  const all = Array.from({length: 96}, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String(i % 4 * 15).padStart(2, '0')}`);
  if (!all.includes(value)) all.push(value);
  return `<label class="ck-when"><span>${label}</span><select class="field" data-clock="${k}" aria-label="Clock Mode ${label.toLowerCase()}">${all.sort().map(t => `<option value="${t}" ${t === value ? 'selected' : ''}>${clockTimeText(t, use24)}</option>`).join('')}</select></label>`;
}
function clockTimeText(t, use24) { return timeText(new Date(2000, 0, 1, +t.slice(0, 2), +t.slice(3)), use24); }

export function clockCard(ctx) {
  const {m, p, kiosk, use24, motion} = ctx, c = p.clock, acts = clockActionItems(ctx), tc = tapCloses(c);
  const saver = c.idle ? `Opens after ${idleWords(c.idle)} without a tap${kiosk ? ' · Kiosk Satellite’s screensaver waits while PG Dash is open' : ''}`
    : kiosk ? 'Off · Kiosk Satellite’s own screensaver runs as set there' : 'Off · for displays without a screensaver of their own';
  const when = c.from === c.to ? 'All day' : `${clockTimeText(c.from, use24)} to ${clockTimeText(c.to, use24)}${c.from > c.to ? ' the next day' : ''}`;
  const calOff = !hasService(p, 'calendar') || !m.calendars.length;
  return `<section class="card" data-key="clock-card">
        <div class="set-row inline"><div><b>Open Clock Mode</b><span>Or tap ${ctx.layout.name === 'phone' ? (ctx.p.navScroll ? 'the clock at the top of Home' : 'More, then Clock Mode') : 'the PG logo'} on any page</span></div><button class="chip" data-act="clock">${icon('clockmode')}Open now</button></div>
        <div class="set-row"><div><b>Use as screensaver</b><span>${saver}</span></div>
          <div class="seg">${CLOCK_IDLE.map(v => `<button data-act="clock-set" data-k="idle" data-v="${v}" aria-pressed="${c.idle === v}">${idleWords(v)}</button>`).join('')}</div></div>
        ${clockSwitch('schedule', c.schedule, 'Schedule', c.schedule ? `${when} · if you close it early, it returns after 5 min without a tap` : 'Off · opens and closes Clock Mode at set times')}
        ${c.schedule ? `<div class="set-row ck-times">${timeSelect('from', c.from, 'Start', use24)}${timeSelect('to', c.to, 'End', use24)}</div>` : ''}
      </section>
      <section class="card">
        <div class="card-h"><h3>What it shows</h3></div>
        ${clockSwitch('date', c.date, 'Date', 'Under the time')}
        ${clockSwitch('weather', c.weather, 'Weather', 'The temperature and conditions outside')}
        ${clockSwitch('events', c.events, 'Upcoming events', calOff ? 'None to show · the Calendar page is off, or there are no calendars' : 'From the calendars on for this display')}
        <div class="set-row inline"><div><b>Quick actions</b><span>${acts.length ? esc(acts.map(a => a.name).join(' · ')) : 'None'} · tap the clock to show them</span></div><button class="chip" data-act="clock-actions">${icon('plus')}Choose</button></div>
        ${clockSwitch('tapClose', tc, 'Tap anywhere to close', !tc ? 'Off · close it with Exit Clock Mode, under the buttons' : acts.length ? 'The first tap shows the buttons, the next one outside them closes · the buttons never close it' : 'One tap closes it · there are no quick actions to show')}
      </section>
      <section class="card">
        <div class="card-h"><h3>Screen</h3></div>
        ${kiosk ? clockSwitch('dim', c.dim, 'Dim the screen', c.dim ? 'To its lowest level · a tap brightens it for a moment' : 'Off · the screen keeps its brightness') : ''}
        ${photoRows(c)}
        ${clockSwitch('shift', c.shift, 'Reduce burn-in', burnInWords(c, motion))}
        ${c.shift && c.photo ? `<div class="set-row"><div><b>What moves</b><span>${{text: 'The clock only · the photo stays still', photo: 'The photo only · it shifts a few pixels every 5 minutes, too little to notice', both: 'The clock, and the photo by a few pixels every 5 minutes'}[c.shiftWhat]}</span></div>
          <div class="seg">${[['text', 'Clock'], ['photo', 'Photo'], ['both', 'Both']].map(([v, n]) => `<button data-act="clock-set" data-k="shiftWhat" data-v="${v}" aria-pressed="${c.shiftWhat === v}">${n}</button>`).join('')}</div></div>` : ''}
      </section>`;
}

function burnInWords(c, motion) {
  if (!c.shift) return 'Off · everything stays in one place';
  if (c.photo && c.shiftWhat === 'photo') return 'Shifts the photo a few pixels every 5 minutes';
  return ['off', 'static'].includes(motion?.mode) ? 'Moves the clock a little every minute, without animation' : 'Glides the clock to a new spot every minute';
}

// Your own photo behind the clock (issue 2): Upload until one is set, then Clear background and how it shows.
function photoRows(c) {
  const up = `<label class="chip">${icon('upload')}Upload a background photo<input type="file" accept="image/*" data-clock-photo hidden></label>`;
  if (!c.photo) return `<div class="set-row"><div><b>Background photo</b><span>Off · a photo from this device behind the clock, instead of black</span></div>${up}</div>`;
  const looks = [['clear', 'None'], ['weak', 'Weak'], ['medium', 'Medium'], ['strong', 'Strong']];
  return `<div class="set-row"><div><b>Background photo</b><span>Your own photo, behind the clock · a soft shadow keeps the text readable, and it dims at night</span></div><button class="chip" data-act="clock-photo-clear">Clear background</button></div>
        <div class="set-row"><div><b>Photo blur</b><span>${{clear: 'None · the photo as it is', weak: 'A light blur · the photo still easy to make out', medium: 'A medium blur · softer, and the time stands out more', strong: 'A strong blur · only colors and shapes, so the time stands out most'}[c.photoLook]}</span></div>
          <div class="seg">${looks.map(([v, n]) => `<button data-act="clock-set" data-k="photoLook" data-v="${v}" aria-pressed="${c.photoLook === v}">${n}</button>`).join('')}</div></div>`;
}

/** What Home's shortcut picker shows when it's choosing quick actions: its own title and count, and the built-in Lights off first. */
export function clockPicker(m, p) {
  const chosen = clockActionItems({m, p}).map(a => a.id);
  return {title: 'Clock Mode quick actions', note: `<b>${chosen.length}</b> of up to ${CLOCK_MAX_ACTIONS}`, lead: lightsOffPick(m, p, chosen) + timerPick(chosen)};
}

function timerPick(chosen) {
  const on = chosen.includes(TIMER_ACTION);
  return `<button class="pick ${on ? 'sel' : ''}" data-act="pick" data-id="${TIMER_ACTION}"><span class="ic">${icon('clock')}</span><span style="min-width:0"><b>Timer</b><small>Leaves Clock Mode and opens the Timer</small></span><span class="st">${on ? icon('check') : ''}</span></button>`;
}

function lightsOffPick(m, p, chosen) {
  const room = m.rooms[p.room];
  if (!room?.lights.length) return '';
  const on = chosen.includes(LIGHTS_OFF);
  return `<button class="pick ${on ? 'sel' : ''}" data-act="pick" data-id="${LIGHTS_OFF}"><span class="ic">${icon('power')}</span><span style="min-width:0"><b>Lights off</b><small>All of ${esc(room.name)}’s lights</small></span><span class="st">${on ? icon('check') : ''}</span></button>`;
}
