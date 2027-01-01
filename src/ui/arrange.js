// The shared press-and-hold pattern, as markup. Every list or grid that can be arranged is a "section":
// its container carries data-section, each item carries data-hold (press and hold for the menu), and while the
// section is being arranged its items wiggle, carry data-move (drag to reorder) and a red badge (hide).
// Long lists drag by a grip on the right so the rest of the row still scrolls.
import {icon} from './icons.js';
import {esc, rowId} from './html.js';
import {hiddenIn} from '../core/arrange.js';
import {haCardOf, haCardName, haConfig} from '../core/hacards.js';
import {HOME_CARD_INFO} from './cards.js';
import {PAGES} from '../core/profiles.js';
import {wrestlingShowName, WR_SHOW_ID} from '../core/wrestling.js';

/**
 * Attributes and extras for one item. `cls` goes on the item's class list, `attrs` in its tag, `badge` and
 * `grip` inside it. `on` is true while its section is being arranged (render no tap action then).
 */
export function itemBits(ctx, section, id, {grip = false} = {}) {
  const on = ctx.arrange === section;
  return {
    on,
    cls: on ? ` wiggle${grip ? ' by-grip' : ''}` : '',
    attrs: on ? `data-move="${esc(id)}"` : `data-hold="${esc(id)}" data-sec="${esc(section)}"`,
    badge: on ? `<span class="rm" data-act="hide-item" data-sec="${esc(section)}" data-id="${esc(id)}" role="button" aria-label="Hide">${icon('minus')}</span>` : '',
    grip: on && grip ? `<span class="grip" aria-label="Drag to move">${icon('grip')}</span>` : '',
  };
}

export function sectionAttr(section) { return `data-section="${esc(section)}"`; }

/** What a section is called in menus and in Settings. */
export function sectionLabel(m, section) {
  const [kind, arg] = section.split(':');
  if (kind === 'ann' && arg) return 'Announcements';   // a room's speakers on the Announce page
  if (kind === 'page') return PAGES.find(([id]) => id === arg)?.[1] || 'Page';
  if (kind === 'room') return m.rooms[arg]?.name || (arg?.startsWith('pg~') ? 'This room card' : 'Room');
  if (kind === 'scenes') return `${m.rooms[arg]?.name || 'Room'} scenes`;
  if (kind === 'rooms') return `Rooms · ${m.floors.find(f => f.id === arg)?.name || 'Other'}`;
  if (kind === 'sensors') return `${m.rooms[arg]?.name || 'Room'} sensors`;
  if (kind === 'car-read' || kind === 'car-ctl') return `${m.cars?.find(c => c.id === arg)?.name || 'Car'} ${kind === 'car-read' ? 'readings' : 'controls'}`;
  if (kind === 'ptz' || kind === 'ptzp') return `${m.entities[`camera.${arg}`]?.name || 'Camera'} ${kind === 'ptz' ? 'positions' : 'patrols'}`;
  if (kind === 'camsc') return `${m.entities[`camera.${arg}`]?.name || 'Camera'} favorites`;
  if (kind === 'climate') return `Climate · ${m.floors.find(f => f.id === arg)?.name || 'Other rooms'}`;
  return {players: 'Media Players', locks: 'Locks & garage', 'doors-out': 'Outside doors & windows', 'doors-in': 'Inside doors',
    cameras: 'Cameras', cars: 'Vehicles', teams: 'Sports', ann: 'Announcements', safety: 'Smoke, CO & leaks', thermostats: 'Thermostats', todos: 'To-do lists', shortcuts: 'Favorites', 'climate-sc': 'Climate favorites', 'home-cards': 'Home', security: 'Security', 'home-media': 'Home media', 'home-ha': 'Home Assistant cards'}[kind] || section;
}

/** Security's lists can be hidden whole too (3.1.0), so the cameras can have the page: kept beside its summary in `hidden.security`. */
export const SEC_LIST_NAMES = {'card.locks': 'Locks & garage', 'card.doors_out': 'Outside doors & windows', 'card.doors_in': 'Inside doors', 'card.safety': 'Smoke, CO & leaks'};   // hidden ids: no hyphens (ITEM_ID)

/** Name of anything a section can hold: an entity or a room ("area.<id>"). `states` names what the model doesn't keep (a car's readings). */
export function itemName(m, id, states) {
  if (id === 'card.summary') return 'Security status';   // Security's card, hidden from `security` (item 59)
  if (SEC_LIST_NAMES[id]) return SEC_LIST_NAMES[id];   // and its lists (3.1.0)
  if (id.startsWith('card.')) return HOME_CARD_INFO[id.slice(5)]?.[0] || 'Card';
  if (id.startsWith('area.')) return m.rooms[id.slice(5)]?.name || id.slice(5);
  if (m.ptzItems?.[id]) return m.ptzItems[id].name;
  if (m.fxItem?.(id)) return m.fxItem(id).name;   // a light's effect, preset or color as a shortcut (lightfx.js)
  if (id.startsWith(WR_SHOW_ID)) return wrestlingShowName(states, id);   // a card for one wrestling show (3.0.0)   // a PTZ camera's position or patrol
  const e = m.entities[id] || m.sensors?.[id] || m.readings?.[id];
  if (id.startsWith('car.')) return m.cars?.find(c => c.id === id.slice(4))?.name || 'Car';   // a car, by its device
  return e ? (e.kind === 'action' ? e.fullName || e.name : e.name) : states?.[id]?.attributes?.friendly_name || id;
}

/** The floating bar shown while a section is being arranged. */
export function arrangeBar(ctx) {
  const s = ctx.arrange;
  if (!s || s === 'dock') return '';   // the dock's icons: no bar, a tap outside the dock ends it
  if (s === 'tiles') return `<div class="arrange-bar" role="toolbar" aria-label="Arranging Home"><span>${icon('grip')}<b>Home</b><small>Drag to move · tap − to remove</small></span>
    <button class="chip accent" data-act="arrange-done">Done</button></div>`;   // Tiles (3.0): a removed tile is gone, not hidden; Add a card brings it back
  const from = {'page:climate': 'thermostats', 'page:tasks': 'todos', 'page:sports': 'teams', 'page:security': 'security'}[s] || s;   // what a page's blocks are hidden from
  const n = s === 'shortcuts' || s === 'home-media' || s === 'home-ha' ? 0 : hiddenIn(ctx.p, from).length, hides = s !== 'home-ha' && (!s.startsWith('page:') || from !== s);   // Home Assistant cards: moved only, deleted from their menu
  return `<div class="arrange-bar" role="toolbar" aria-label="Arranging ${esc(sectionLabel(ctx.m, s))}">
    <span>${icon('grip')}<b>${esc(sectionLabel(ctx.m, s))}</b><small>Drag to move${hides ? ` · tap − to ${s === 'shortcuts' || s === 'home-media' ? 'remove' : 'hide'}` : ''}</small></span>
    ${n ? `<button class="chip" data-act="show-hidden" data-sec="${esc(from)}">${icon('eyeoff')}Hidden (${n})</button>` : ''}
    <button class="chip accent" data-act="arrange-done">Done</button></div>`;
}

/** Sheet listing what's hidden in one section (or every section), each with Show. */
export function hiddenSheet(ctx, section) {
  const many = Array.isArray(section), sections = many ? section : section ? [section] : Object.keys(ctx.p.hidden || {});
  const groups = sections.map(s => [s, hiddenIn(ctx.p, s)]).filter(([, ids]) => ids.length);
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon('eyeoff')}</span><div><h2>Hidden${section && !many ? ` from ${esc(sectionLabel(ctx.m, section))}` : ''}</h2><span>On this display only</span></div>
      <span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    ${groups.length ? groups.map(([s, ids]) => hiddenGroup(ctx.m, s, ids, !section || many, ctx.p.showIds, ctx.states, showAllOk(ctx), ctx.p)).join('') : '<div class="empty">Nothing hidden here.</div>'}`;
}

/** 4.1.0: an administrator can show a hidden item again on every display too (this login's, and every account's with system data). */
export const showAllOk = ctx => !!(ctx.admin && !ctx.p?.locked && ((ctx.displayCount || 0) > 1 || ctx.sharedOk));
const NO_SHOW_ALL = /^(shortcuts$|home-media$|climate-sc$|home-camera$|camsc:|ptzp?:)/;   // a display's own lists, as Hide on every display leaves them out
export function hiddenGroup(m, s, ids, title = true, showIds = false, states, all = false, p = null) {
  const every = all && !NO_SHOW_ALL.test(s);
  const haName = id => (c => (c ? haCardName(c, haConfig(c.yaml).config) : 'Home Assistant card'))(p && haCardOf(p, id.slice(5)));   // one of Home's Home Assistant cards (item 229)
  return `${title ? `<div class="sect-t">${esc(sectionLabel(m, s))}</div>` : ''}<div class="hidden-list">${ids.map(id => `<div class="gn" data-key="hid-${esc(s)}-${esc(id)}"><span>${esc(s === 'ann' ? states?.[id]?.attributes?.friendly_name || itemName(m, id, states) : id.startsWith('card.ha~') ? haName(id) : itemName(m, id, states))}</span>${rowId(m.entities[id] || m.sensors?.[id] || m.readings?.[id] ? id : '', showIds)}<button class="chip" data-act="unhide-item" data-sec="${esc(s)}" data-id="${esc(id)}">Show</button>${every ? `<button class="chip" data-act="unhide-all" data-sec="${esc(s)}" data-id="${esc(id)}" data-tip="Show it again on every display">Show everywhere</button>` : ''}</div>`).join('')}</div>`;
}

/** A button that opens one of Settings' sections (SETTINGS_PAGES in settings.js), for a page that has nothing to show. */
export const settingsLink = (section, label) => `<button class="chip" data-act="set-open" data-v="${section}">${icon('settings')}${label}</button>`;
