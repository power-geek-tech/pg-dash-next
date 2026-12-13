// The phone layout's own pieces: a Home page regrouped for one-handed use, and the More menu behind the bottom bar.
// Everything else on a phone (service pages, panels) is the shared markup, adapted by the phone styles.
import {icon} from './icons.js';
import {esc} from './html.js';
import {hasService} from '../core/profiles.js';
import {houseCard} from './house.js';
import {greetingFor} from '../core/time.js';
import {homeArrangement} from '../core/homelayout.js';
import {cardHold} from './cards.js';
import {arrangeHome, shortcutsCard, agenda, peopleCard, hasCard, weatherSplit, nextAlarmRow, alertRow, micButton, primaryName, showsStatus, showsCard, emptyHome, statusFrame} from './home.js';

const PAGE_NOTES = {rooms: 'Every room’s lights and fans', climate: 'Thermostats and room temperatures', media: 'Speakers and TVs',
  security: 'Doors, locks and cameras', calendar: 'The month ahead', tasks: 'To-do lists', settings: 'Layout and look on this phone'};
const MAX_ATTENTION = 3;

/**
 * Phone Home, top to bottom (the cards below the greeting can be rearranged): a greeting, the weather and inside temperature, the next alarm, the Status card (what needs
 * attention), the shortcuts, a summary of the house (lights on, what's playing) and what's next.
 * A phone moves around the house, so Home shows no room's devices; Rooms and Media in the bar are a tap away.
 * The Home room is optional on a phone (it only picks the alarm clock and the inside temperature), so there's no room picker.
 */
export function renderPhoneHome(ctx) {
  if (ctx.arrange === 'home-cards') return arrangeHome(ctx, 'phone');
  const {p, now} = ctx;
  const n = hasService(p, 'alerts') ? ctx.alerts.count : 0;
  const bell = n ? `<button class="chip ph-bell" data-act="nav" data-v="alerts" aria-label="Alerts: ${n} need${n === 1 ? 's' : ''} attention">${icon('bell')}<span class="num">${n}</span></button>` : '';
  const glance = weatherSplit(ctx), alarm = nextAlarmRow(ctx);
  const cards = {glance: () => (glance || alarm ? `<section class="card ph-glance" data-key="ph-glance"${cardHold(ctx, 'glance')}>${glance}${alarm}</section>` : ''),
    status: () => (showsStatus(p) ? phoneStatus(ctx) : ''), sc: () => shortcutsCard(ctx), house: () => houseCard(ctx), agenda: () => agenda(ctx, 4), people: () => peopleCard(ctx)};
  return `<div class="home phone-home view" data-key="home">
    <header class="ph-head" data-key="ph-head">
      <div class="ph-hi"><h1>${esc(greetingFor(now.getHours(), primaryName(ctx)))}</h1>
        <span>${esc(now.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'}))}</span></div>
      <div class="ph-tools">${bell}${micButton(ctx.mic)}</div>
    </header>
    ${homeArrangement(p, 'phone').filter(id => hasCard(ctx, id) && showsCard(p, id)).map(id => cards[id]()).filter(Boolean).join('\n    ') || emptyHome()}
  </div>`;
}

/** The Status card on a phone: what needs attention (the first few, then a way to the rest), or one "All secure" line. */
function phoneStatus(ctx) {
  const {m, p, issues} = ctx;
  const E = Object.values(m.entities);
  const locks = E.filter(e => e.kind === 'lock').length, garages = E.filter(e => e.kind === 'cover' && e.deviceClass === 'garage').length;
  const home = m.people.filter(x => x.home).length;
  const summary = [locks ? 'Doors locked' : '', garages ? `garage${garages > 1 ? 's' : ''} closed` : ''].filter(Boolean).join(' · ');
  const more = issues.length - MAX_ATTENTION;
  const body = issues.length ? `<div class="status">${issues.slice(0, MAX_ATTENTION).map(alertRow).join('')}</div>
    ${more > 0 ? `<button class="chip ph-all" data-act="nav" data-v="security">${more} more on Security${icon('chev')}</button>` : ''}`
    : `<button class="ph-ok" data-act="nav" data-v="security" data-key="ph-ok"><span class="ic">${icon('shield')}</span><span><b>All secure</b><small>${esc(summary || 'Nothing needs attention')}</small></span><span class="go">${icon('chev')}</span></button>`;
  return statusFrame(ctx, {key: 'ph-status', cls: 'ph-attn', sub: m.people.length ? `${home} home` : '', body});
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
    <button class="page-row" data-act="clock"><span class="ic">${icon('moon')}</span><span class="pr-t"><b>Clock Mode</b><small>A full-screen clock</small></span><span class="go">${icon('chev')}</span></button>
    ${items.filter(is).map(row).join('')}</div>`;
}
