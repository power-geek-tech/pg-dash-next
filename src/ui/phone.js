// The phone layout's own pieces: a Home page regrouped for one-handed use, and the More menu behind the bottom bar.
// Everything else on a phone (service pages, panels) is the shared markup, adapted by the phone styles.
import {icon} from './icons.js';
import {esc} from './html.js';
import {greetingFor, clockParts, usDate} from '../core/time.js';
import {bdPhotos, bdGreeting, bdWhen, bdStrip} from './birthday.js';
import {homeArrangement, isHaCard} from '../core/homelayout.js';
import {homeTimers} from './timers.js';
import {arrangeHome, shortcutsCard, agenda, peopleCard, energyCard, cameraCard, mediaCard, sportsCard, hasCard, glanceCard, alarmPill, micButton, primaryName, statusCard, showsCard, emptyHome, roomSection, homeRoomId} from './home.js';
import {updateNotice} from './update.js';
import {pgButton} from './pgbutton.js';
import {haCardHome} from './hacards.js';
import {zHour} from '../core/zone.js';

const PAGE_NOTES = {rooms: 'Every room’s lights and fans', climate: 'Thermostats and room temperatures', media: 'Media Players',
  security: 'Doors, locks and cameras', calendar: 'The month ahead', tasks: 'To-do lists', vehicles: 'Fuel, range and locks', sports: 'Your teams’ scores and games', announce: 'Speak or type to your speakers', covers: 'Open and close them, room by room', settings: 'Layout and look on this phone'};
const MAX_ATTENTION = 3;

/**
 * Phone Home, top to bottom (the cards below the greeting can be rearranged): a greeting, the weather and inside temperature, the next alarm, Around the house (what needs
 * attention, lights on, what's playing), the shortcuts, what's next and the family.
 * A phone moves around the house, so Home shows no room's devices; Rooms and Media in the bar are a tap away.
 * There's no alerts bell: Alerts is under More, whose button has a red dot when something needs attention.
 * The Home room is optional on a phone (it only picks the alarm clock and the inside temperature), so there's no room picker.
 * A Custom Home room (a name and devices from any room) does show, as the room card, once it has a name or a device.
 */
export function renderPhoneHome(ctx) {
  if (ctx.arrange === 'home-cards') return arrangeHome(ctx, 'phone');
  const {p, now} = ctx, bd = ctx.bday || [];
  const cards = {glance: () => glanceCard(ctx),
    status: () => statusCard(ctx, MAX_ATTENTION), room: () => (homeRoomId(ctx) ? roomSection(ctx) : ''), sc: () => shortcutsCard(ctx), agenda: () => agenda(ctx, 4), energy: () => energyCard(ctx), camera: () => cameraCard(ctx), media: () => mediaCard(ctx), sports: () => sportsCard(ctx), people: () => peopleCard(ctx), chores: () => ctx.homeFam?.(ctx, 'chores') || '', todo: () => ctx.homeFam?.(ctx, 'todo') || ''};   // chores and todo: missing until 146, so unhiding either crashed a phone's Home
  // The top (3.1.0): the greeting across the whole width, its type smaller as it gets longer (--n, its length); under it the date and
  // the clock, which opens Timer, Alarm and Stopwatch like a tablet's clock card, with the PG button and the microphone beside it;
  // then the pills of whatever is running. The phone's Timer button is gone: the clock does that now.
  const c = clockParts(now, ctx.use24), hi = bdGreeting(bd) || greetingFor(zHour(now), primaryName(ctx));
  return `<div class="home phone-home view" data-key="home">
    ${bd.length ? bdStrip(ctx.layout.width) : ''}<header class="ph-head" data-key="ph-head">
      <h1 class="ph-greet" style="--n:${Math.max(8, [...hi].length)}">${esc(hi)}</h1>
      <div class="ph-top">${bd.length ? bdPhotos(bd, ctx.hassUrl) : ''}<button class="ph-hi" data-act="clock-tools" data-key="ph-clock" aria-label="${esc(`${c.time}${c.ampm ? ` ${c.ampm}` : ''}. Timer, alarm and stopwatch`)}">
        <span>${bdWhen(bd, now)}${esc(usDate(now, bd.length ? {weekday: 'short', month: 'short', day: 'numeric'} : {weekday: 'long', month: 'long', day: 'numeric'}))}</span>
        <b class="ph-clock num">${c.time}${c.ampm ? `<small>${c.ampm}</small>` : ''}</b></button>
      <div class="ph-tools">${pgButton(ctx.m, p, ctx.tabs, {cls: 'ph-pg', still: !!ctx.arrange, key: 'ph-pg'})}${micButton(ctx.mic)}</div></div>
      ${homeTimers(ctx, {alarm: alarmPill(ctx)})}
    </header>
    ${updateNotice(ctx)}
    ${homeArrangement(p, 'phone').filter(id => hasCard(ctx, id) && showsCard(p, id)).map(id => (isHaCard(id) ? haCardHome(ctx, id) : cards[id]())).filter(Boolean).join('\n    ') || emptyHome()}
  </div>`;
}

/** The More menu: the pages that don't fit in the phone's bottom bar, with the current one marked. Clock Mode and then Settings come last. */
export function moreSheet(ctx, items, view) {
  const n = ctx.alerts.count, sec = ctx.issues.filter(i => !i.key.startsWith('common')).length;
  const note = id => id === 'alerts' ? (n ? `${n} need${n === 1 ? 's' : ''} attention` : 'All clear')
    : id === 'security' && sec ? `${sec} to check` : PAGE_NOTES[id] || '';
  const warn = id => (id === 'alerts' && n) || (id === 'security' && sec);
  const row = ([id, label, ic]) => `<button class="page-row ${warn(id) ? 'warn' : ''}" data-act="nav" data-v="${id}" ${view === id ? 'aria-current="page"' : ''}>
      <span class="ic">${icon(ic)}</span><span class="pr-t"><b>${esc(label)}</b><small>${esc(note(id))}</small></span><span class="go">${icon('chev')}</span></button>`;
  const is = ([id]) => id === 'settings';
  return `<div class="sheet-h"><div><h2>More</h2></div><span class="end"><button class="iconbtn sm" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="page-list more-list">${items.filter(i => !is(i)).map(row).join('')}
    <button class="page-row" data-act="clock"><span class="ic">${icon('clockmode')}</span><span class="pr-t"><b>Screen saver</b><small>Night Clock or another</small></span><span class="go">${icon('chev')}</span></button>
    ${items.filter(is).map(row).join('')}</div>`;
}
