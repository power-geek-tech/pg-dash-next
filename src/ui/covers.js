// The shades page: every room's shades, blinds, drapes and other window coverings, as the same tiles Home shows. Each display picks
// what the page is called (Shades, Blinds, Covers or Drapes) and whether a tile is dragged left to right or up and down.
// Garage doors, gates and doors aren't here: they're on Security, and never move without asking.
import {icon} from './icons.js';
import {esc} from './html.js';
import {pageEntry} from '../core/profiles.js';
import {shownRooms} from '../core/quick.js';
import {roomDeviceIds, coverTile, deviceTiles} from './home.js';
import {itemBits, sectionAttr, settingsLink} from './arrange.js';

export const isShade = e => e?.kind === 'cover' && !e.access;
const isOpen = e => e.available && (e.state === 'open' || e.state === 'opening' || (e.position ?? 0) > 0);

/** The rooms this display shows that have shades, by floor, each with its shades in the room's order (hidden ones left out). */
export function shadeRooms(ctx) {
  return shownRooms(ctx.p, ctx.m).flatMap(([, floor, rs]) => rs.map(rid => ({rid, floor, ids: roomDeviceIds(ctx, rid).filter(id => isShade(ctx.m.entities[id]))})))
    .filter(r => r.ids.length);
}

export function renderCovers(ctx) {
  const {m, p} = ctx, [, name, ic] = pageEntry('covers', p), rooms = shadeRooms(ctx);
  const all = rooms.flatMap(r => r.ids.map(id => m.entities[id])), open = all.filter(isOpen).length, floors = new Set(rooms.map(r => r.floor)).size;
  if (!all.length) return `<div class="view" data-key="covers"><div class="page-h"><h1>${esc(name)}</h1></div><div class="empty">${m.shades ? `Every one is hidden, or in a room that’s off on this display. ${settingsLink('rooms', 'Rooms settings')}` : 'Home Assistant has no shades, blinds or curtains yet.'}</div></div>`;
  const dt = deviceTiles(ctx);   // Settings → Rooms → Device tiles (item 111): Small, and photos, here too
  const card = r => {
    const R = m.rooms[r.rid], es = r.ids.map(id => m.entities[id]), n = es.filter(isOpen).length, sec = `room:${r.rid}`, live = es.some(e => e.available);
    return `<section class="card shade-room" data-key="shr-${esc(r.rid)}"><div class="room-h"><div>${floors > 1 ? `<div class="eyebrow">${esc(r.floor)}</div>` : ''}<h2>${esc(R.name)}</h2>
        <div class="meta"><span>${icon(ic)}${n ? `${n} of ${es.length} open` : es.length > 1 ? 'All closed' : 'Closed'}</span></div></div>
        ${live && !ctx.arrange ? `<div class="end"><button class="chip" data-act="shades-room" data-room="${esc(r.rid)}" data-v="open" aria-label="Open every one in ${esc(R.name)}">${icon('up')}Open</button><button class="chip" data-act="shades-room" data-room="${esc(r.rid)}" data-v="close" aria-label="Close every one in ${esc(R.name)}">${icon('down')}Close</button></div>` : ''}</div>
      <div class="tiles${dt.cls}${ctx.arrange === sec ? ' arranging' : ''}" ${sectionAttr(sec)}>${es.map(e => coverTile(e, itemBits(ctx, sec, e.id), dt.photo(e.id))).join('')}</div></section>`;
  };
  return `<div class="view scroll" data-key="covers"><div class="page-h"><h1>${esc(name)}</h1><span class="sub">${open ? `${open} open` : 'All closed'} · ${p.coverSwipe === 'updown' ? 'drag up to open, down to close' : 'drag right to open, left to close'}</span></div>
    <div class="shades">${rooms.map(card).join('')}</div></div>`;
}

export const COVERS_CSS = `
.shades{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:var(--gap);align-items:start;padding-bottom:16px}
.shade-room .room-h{margin-bottom:16px}
.shade-room .end{display:flex;gap:6px}
.shade-room .tiles{grid-template-columns:repeat(auto-fill,minmax(140px,1fr));grid-auto-rows:118px}
.shade-room .tile>span:last-child{min-width:0}.shade-room .tile b,.shade-room .tile small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg[data-layout=phone] .shades,.pg[data-layout=mini] .shades{grid-template-columns:1fr}
.pg[data-layout=mini] .shade-room .tiles{grid-auto-rows:96px}
.pg[data-swipe=updown] .tile.cover .fill{transform-origin:bottom;transform:scaleY(var(--v))}
.pg[data-layout][data-swipe=updown] .tile.cover:not(.unavail){touch-action:pan-x}
`;
