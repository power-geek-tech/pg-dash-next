// Around the house: the lines of the whole-house summary on Home. The card itself is statusCard in home.js.
import {icon} from './icons.js';
import {esc} from './html.js';
import {hasService, canReachRoom} from '../core/profiles.js';
import {playersOn} from '../core/players.js';
import {laundryBusy} from '../core/laundry.js';
import {timeText} from '../core/time.js';

/**
 * Around the house: one line each for the lights and what's playing, each opening its page (Rooms, Media).
 * Lines for pages this display doesn't show are left out.
 */
export function houseRows(ctx) {
  const {m, p} = ctx, rows = [];
  if (hasService(p, 'rooms')) {
    const on = Object.values(m.entities).filter(e => e.kind === 'light' && e.on && !e.members && e.room && e.available && canReachRoom(p, e.room));
    const rooms = [...new Set(on.map(e => e.room))].map(r => m.rooms[r]?.name).filter(Boolean);
    const where = rooms.length > 2 ? `${rooms.slice(0, 2).join(', ')} +${rooms.length - 2}` : rooms.join(' and ');
    rows.push(houseRow('rooms', 'bulb', on.length ? `${on.length} light${on.length === 1 ? '' : 's'} on` : 'All lights off', on.length ? where : 'Every room', on.length ? 'lit' : ''));
  }
  if (hasService(p, 'media')) {
    const playing = playersOn(p, m).map(id => m.entities[id]).filter(e => e.available && e.state === 'playing');
    const first = playing[0], room = first && m.rooms[first.room]?.name;
    rows.push(houseRow('media', 'music', first ? (first.title || first.app || 'Playing') : 'Nothing playing',
      first ? [room ? `${room} · ${first.name}` : first.name, playing.length > 1 ? `+${playing.length - 1} more` : ''].filter(Boolean).join(' · ') : 'Speakers and TVs', first ? 'lit' : ''));
  }
  // A washer or dryer that's running, paused, finished (until it's emptied or switched off) or showing an error (3.0.0).
  for (const a of (m.laundry || []).filter(x => laundryBusy(x) && (!x.room || canReachRoom(p, x.room)))) {
    const fmt = t => timeText(new Date(t), ctx.use24), room = m.rooms[a.room]?.name;
    rows.push(`<button class="ph-row ${a.phase === 'running' ? 'lit' : ''}" data-act="laundry-open" data-id="${esc(a.status)}" data-key="ph-row-laundry-${esc(a.id)}"><span class="ic">${icon(a.kind)}</span><span class="t"><b>${esc(a.name)} · ${esc(a.phase === 'finished' ? 'Finished' : a.label)}</b><small>${esc([a.phase === 'finished' ? (a.since ? `At ${fmt(a.since)}` : '') : a.endsAt ? `Done ${fmt(a.endsAt)}` : a.phase === 'error' ? 'Check the machine' : '', room].filter(Boolean).join(' · '))}</small></span><span class="go">${icon('chev')}</span></button>`);
  }
  return rows.length ? `<div class="ph-rows">${rows.join('')}</div>` : '';
}

export const houseRow = (page, ic, title, sub, cls) => `<button class="ph-row ${cls}" data-act="nav" data-v="${page}" data-key="ph-row-${page}"><span class="ic">${icon(ic)}</span><span class="t"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="go">${icon('chev')}</span></button>`;
