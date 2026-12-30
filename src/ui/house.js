// Around the house: the lines of the whole-house summary on Home. The card itself is statusCard in home.js.
import {icon} from './icons.js';
import {esc, entityIcon, menuIdLine} from './html.js';
import {floorRooms} from '../core/quick.js';
import {settingsLink} from './arrange.js';
import {hasService, canReachRoom} from '../core/profiles.js';
import {isHidden} from '../core/arrange.js';
import {playersOn} from '../core/players.js';
import {laundryBusy} from '../core/laundry.js';
import {timeText} from '../core/time.js';

/**
 * Around the house: one line each for the lights and what's playing. Lights opens the Lights on popup (3.0.6), Media its page.
 * Lines for pages this display doesn't show are left out.
 */
export function houseRows(ctx) {
  const {m, p} = ctx, rows = [];
  if (hasService(p, 'rooms')) {
    const on = lightsOn(m, p);
    const rooms = [...new Set(on.map(e => e.room))].map(r => m.rooms[r]?.name).filter(Boolean);
    const where = rooms.length > 2 ? `${rooms.slice(0, 2).join(', ')} +${rooms.length - 2}` : rooms.join(' and ');
    rows.push(houseRow('lights', 'bulb', on.length ? `${on.length} light${on.length === 1 ? '' : 's'} on` : 'All lights off', on.length ? where : 'Every room', on.length ? 'lit' : ''));
  }
  if (hasService(p, 'media')) {
    const playing = playersOn(p, m).map(id => m.entities[id]).filter(e => e.available && e.state === 'playing');
    const first = playing[0], room = first && m.rooms[first.room]?.name;
    rows.push(houseRow('media', 'music', first ? (first.title || first.app || 'Playing') : 'Nothing playing',
      first ? [room ? `${room} · ${first.name}` : first.name, playing.length > 1 ? `+${playing.length - 1} more` : ''].filter(Boolean).join(' · ') : 'Media Players', first ? 'lit' : ''));
  }
  // A washer or dryer that's running, paused, finished (until it's emptied or switched off) or showing an error (3.0.0).
  for (const a of (m.laundry || []).filter(x => laundryBusy(x) && (!x.room || canReachRoom(p, x.room)))) {
    const fmt = t => timeText(new Date(t), ctx.use24), room = m.rooms[a.room]?.name;
    rows.push(`<button class="ph-row ${a.phase === 'running' ? 'lit' : ''}" data-act="laundry-open" data-id="${esc(a.status)}" data-key="ph-row-laundry-${esc(a.id)}"><span class="ic">${icon(a.kind)}</span><span class="t"><b>${esc(a.name)} · ${esc(a.phase === 'finished' ? 'Finished' : a.label)}</b><small>${esc([a.phase === 'finished' ? (a.since ? `At ${fmt(a.since)}` : '') : a.endsAt ? `Done ${fmt(a.endsAt)}` : a.phase === 'error' ? 'Check the machine' : '', room].filter(Boolean).join(' · '))}</small></span><span class="go">${icon('chev')}</span></button>`);
  }
  return rows.length ? `<div class="ph-rows">${rows.join('')}</div>` : '';
}

export const houseRow = (page, ic, title, sub, cls) => `<button class="ph-row ${cls}" ${page === 'lights' ? 'data-act="lights-on"' : `data-act="nav" data-v="${page}"`} data-key="ph-row-${page}"><span class="ic">${icon(ic)}</span><span class="t"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="go">${icon('chev')}</span></button>`;

// ── Lights on (3.0.6): Around the house's lights line opens a popup of the lights that are on, room by room. A tap turns one
// off, and that's all it does; a hold offers to leave it out of the count (profile.lightsIgnored, Settings → Rooms → Lights).

/** The lights Around the house and the Lights on tile count: on, answering, in a room this display reaches, not a group, not hidden from
 * its room (a second copy of a lamp, GitHub #33: the Rooms page doesn't count those either), not left out. */
export function lightsOn(m, p, ignored = true) {
  const out = new Set(p.lightsIgnored || []);
  return Object.values(m.entities).filter(e => e.kind === 'light' && e.on && !e.members && e.room && e.available && canReachRoom(p, e.room) && !isHidden(p, `room:${e.room}`, e.id) && !(ignored && out.has(e.id)));
}

/** The popup's lights: those on now, plus those that were on when it opened (`s.ids`), so a tile turned off stays where it was. */
export function lightsOnSheet({m, p}, s) {
  const out = new Set(p.lightsIgnored || []), now = lightsOn(m, p), ids = new Set([...(s.ids || []), ...now.map(e => e.id)]);
  const order = floorRooms(m).flatMap(([, , rs]) => rs), rank = r => { const i = order.indexOf(r); return i < 0 ? order.length : i; };
  const list = [...ids].map(id => m.entities[id]).filter(e => e?.kind === 'light' && !out.has(e.id))
    .sort((a, b) => rank(a.room) - rank(b.room) || (m.rooms[a.room]?.name || '').localeCompare(m.rooms[b.room]?.name || '') || a.name.localeCompare(b.name));
  const rooms = [...new Set(list.map(e => e.room))], left = lightsOn(m, p, false).filter(e => out.has(e.id)).length;
  const tile = e => { const lit = e.on && e.available; return `<button class="lon-t${lit ? ' on' : ''}" ${lit ? `data-act="lon-off" data-id="${esc(e.id)}"` : 'aria-disabled="true"'} data-hold="${esc(e.id)}" data-sec="lights-on" data-key="lon-${esc(e.id)}" aria-label="${esc(e.name)}: ${lit ? 'on, tap to turn off' : 'off'}"><span class="ic">${entityIcon(e)}</span><b>${esc(e.name)}</b><small>${lit ? 'On' : 'Off'}</small></button>`; };
  const n = now.length;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.18);color:var(--accent)">${icon('bulb')}</span><div><h2>Lights on</h2><span>${n ? `${n} on · tap one to turn it off` : 'All lights off'}</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    ${n ? `<button class="chip lon-all" data-act="lon-all-off">${icon('power')}All lights off</button>` : ''}
    ${list.length ? `<div class="lon">${rooms.map(r => `<h4 class="lon-h">${esc(m.rooms[r]?.name || 'Other')}</h4><div class="lon-grid">${list.filter(e => e.room === r).map(tile).join('')}</div>`).join('')}</div>` : '<div class="empty">Every light is off.</div>'}
    ${left ? `<p class="hint lon-left">${left} more on, not counted on Home ${settingsLink('rooms', 'Lights settings')}</p>` : ''}`;
}

/** Holding a light in the Lights on popup: its one choice. */
export function lightsOnMenu({m, p}, id) {
  const e = m.entities[id];
  if (!e) return '';
  const out = (p.lightsIgnored || []).includes(id);
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${entityIcon(e)}</span><div><h2>${esc(e.name)}</h2><span>${esc(m.rooms[e.room]?.name || 'Light')}</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="actions-list"><button class="gn" data-act="lon-exclude" data-id="${esc(id)}"><span class="st" style="background:var(--track)">${icon(out ? 'bulb' : 'eyeoff')}</span>${out ? 'Include in Home page monitor' : 'Exclude from Home page monitor'}<span>${out ? 'Counted again in Around the house' : 'Around the house stops counting it as on'}</span></button></div>${p.showIds ? menuIdLine(id) : ''}`;
}

/** Settings → Rooms → Lights' picker: every light, those left out of the count marked. */
export const lightMonPicker = p => ({title: 'Not counted on Home', note: `<b>${(p.lightsIgnored || []).length}</b> left out of Around the house’s lights on`, source: 'lightmon'});

// ── Locks & garage (3.1.0): Around the house's one line for locks that are unlocked and garage doors that are open, in place
// of a row for each. With one lock or garage door in the house the line is that device's button; with more it opens a popup
// like Lights on, where a tap locks or closes one and the top button does them all. A hold leaves one out (profile.secureIgnored).

/** What the line counts: Home's issues that lock or close (unlocked, open), less those left out. → entities. */
export function secureOn({m, p, issues}) {
  const out = new Set(p.secureIgnored || []);
  return (issues || []).filter(i => (i.action === 'lock' || i.action === 'close') && !out.has(i.entities[0])).map(i => m.entities[i.entities[0]]).filter(Boolean);
}

/** The locks and garage doors the house has, less those left out: one alone makes the line its button. */
export const secureWatched = ({m, p}) => { const out = new Set(p.secureIgnored || []); return Object.values(m.entities).filter(e => (e.kind === 'lock' || (e.kind === 'cover' && e.deviceClass === 'garage')) && !out.has(e.id)); };

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** "2 locks unlocked · 1 garage open". */
export function secureTitle(list) {
  const locks = list.filter(e => e.kind === 'lock').length, gar = list.length - locks;
  return [locks ? `${plural(locks, 'lock', 'locks')} unlocked` : '', gar ? `${plural(gar, 'garage', 'garages')} open` : ''].filter(Boolean).join(' · ');
}

/** The line itself, or '' when nothing's unlocked or open. One device in the house: the line locks or closes it at a tap. */
export function secureLine(ctx) {
  const list = secureOn(ctx);
  if (!list.length) return '';
  const one = secureWatched(ctx).length === 1 && list.length === 1 ? list[0] : null;
  const names = list.map(e => e.fullName || e.name), sub = one ? (one.kind === 'lock' ? 'Tap to lock' : 'Tap to close') : `${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}`;
  const act = one ? `data-act="${one.kind === 'lock' ? 'lock' : 'garage-close'}" data-id="${esc(one.id)}"` : 'data-act="secure-on"';
  return `<button class="ph-row warn" ${act} data-key="ph-row-secure"><span class="ic">${icon(list.some(e => e.kind === 'lock') ? 'unlock' : 'garage')}</span><span class="t"><b>${esc(one ? `${one.fullName || one.name} ${one.kind === 'lock' ? 'unlocked' : 'open'}` : secureTitle(list)).split(' · ').map(x => x.replace(/ /g, '&nbsp;')).join(' · ')}</b><small>${esc(sub)}</small></span><span class="go">${icon(one ? (one.kind === 'lock' ? 'lock' : 'down') : 'chev')}</span></button>`;
}

/** The popup: what's unlocked or open now, plus what was when it opened (`s.ids`), so a door just locked stays in its place. */
export function secureOnSheet(ctx, s) {
  const {m, p} = ctx, out = new Set(p.secureIgnored || []), now = secureOn(ctx), ids = [...new Set([...(s.ids || []), ...now.map(e => e.id)])];
  const list = ids.map(id => m.entities[id]).filter(e => e && !out.has(e.id)).sort((a, b) => (a.fullName || a.name).localeCompare(b.fullName || b.name));
  const todo = new Set(now.map(e => e.id)), locks = list.filter(e => e.kind === 'lock'), gars = list.filter(e => e.kind !== 'lock');
  const tile = e => {
    const lock = e.kind === 'lock', go = todo.has(e.id), busy = ['locking', 'closing'].includes(e.state);
    const word = busy ? (lock ? 'Locking…' : 'Closing…') : !e.available ? 'Offline' : lock ? (e.locked ? 'Locked' : e.state === 'open' ? 'Open' : 'Unlocked') : e.state === 'closed' ? 'Closed' : 'Open';
    return `<button class="lon-t son-t${go ? ' on' : ''}" ${go && !busy ? `data-act="${lock ? 'lock' : 'garage-close'}" data-id="${esc(e.id)}"` : 'aria-disabled="true"'} data-hold="${esc(e.id)}" data-sec="secure-on" data-key="son-${esc(e.id)}" aria-label="${esc(e.fullName || e.name)}: ${word}${go && !busy ? `, tap to ${lock ? 'lock' : 'close'}` : ''}"><span class="ic">${icon(lock ? (go ? 'unlock' : 'lock') : 'garage')}</span><b>${esc(e.fullName || e.name)}</b><small>${word}</small></button>`;
  };
  const n = now.length, allLock = now.every(e => e.kind === 'lock'), allClose = now.every(e => e.kind !== 'lock');
  const allLabel = allLock ? (n === 1 ? 'Lock it' : 'Lock all') : allClose ? (n === 1 ? 'Close it' : 'Close all') : 'Lock and close everything';
  const grid = (title, xs) => (xs.length ? `${locks.length && gars.length ? `<h4 class="lon-h">${title}</h4>` : ''}<div class="lon-grid">${xs.map(tile).join('')}</div>` : '');
  return `<div class="sheet-h"><span class="iconbtn" style="background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)">${icon('shield')}</span><div><h2>Locks &amp; garage</h2><span>${n ? `${esc(secureTitle(now))} · tap one to ${allLock ? 'lock' : allClose ? 'close' : 'lock or close'} it` : 'Everything here is locked and closed'}</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    ${n ? `<button class="chip lon-all" data-act="son-all">${icon(allClose ? 'garage' : 'lock')}${allLabel}</button>` : ''}
    ${list.length ? `<div class="lon">${grid('Locks', locks)}${grid('Garage doors', gars)}</div>` : '<div class="empty">Everything is locked and closed.</div>'}
    <p class="hint lon-left">Hold one to leave it out of Home ${settingsLink('security', 'Security settings')}</p>`;
}

/** Holding a lock or garage door in that popup: its history, and leaving it out of Home's line. */
export function secureOnMenu({m, p}, id) {
  const e = m.entities[id];
  if (!e) return '';
  const out = (p.secureIgnored || []).includes(id), lock = e.kind === 'lock';
  const row = (attrs, ic, label, sub) => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${label}<span>${sub}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(lock ? 'lock' : 'garage')}</span><div><h2>${esc(e.fullName || e.name)}</h2><span>${lock ? 'Lock' : 'Garage door'}</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="actions-list">${row(`data-act="state-history" data-id="${esc(id)}"`, 'clock', 'History', 'When it was locked, opened and by whom')}
    ${row(`data-act="son-exclude" data-id="${esc(id)}"`, out ? 'shield' : 'eyeoff', out ? 'Include in Home page monitor' : 'Exclude from Home page monitor', out ? 'Around the house counts it again' : `Around the house stops saying when it’s ${lock ? 'unlocked' : 'open'}`)}</div>
    ${p.showIds ? menuIdLine(id) : ''}`;
}
