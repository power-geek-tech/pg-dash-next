// Settings → Media's popups: every media player Home Assistant has (to add or remove), and which entity a speaker or TV is.
import {icon} from './icons.js';
import {esc} from './html.js';
import {playersOn} from '../core/players.js';
import {floorRooms} from '../core/quick.js';
import {roomIcon} from './rooms.js';
import {volumeChoices} from './player.js';
import {itemName} from './arrange.js';
import {arranged} from '../core/arrange.js';

const INTEGRATIONS = {androidtv_remote: 'Android TV Remote', androidtv: 'Android TV (ADB)', androidtv_ha_bridge: 'Android TV HA Bridge', cast: 'Google Cast', music_assistant: 'Music Assistant', mass: 'Music Assistant',
  braviatv: 'Sony Bravia TV', samsungtv: 'Samsung TV', webostv: 'LG webOS TV', apple_tv: 'Apple TV', dlna_dmr: 'DLNA', unifiprotect: 'UniFi Protect', denonavr: 'Denon AVR', homekit_controller: 'HomeKit', smartthings: 'SmartThings'};
const integrationName = k => (k ? INTEGRATIONS[k] || k.split('_').map(w => w[0]?.toUpperCase() + w.slice(1)).join(' ') : '');
const tvLike = x => /tv|shield|roku|chromecast|bravia/i.test(`${x.id} ${x.name} ${x.platform}`);
const closeIt = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;

/** The player a copy is shown as, when that's another one. */
const foldedInto = (m, id) => { const k = m.playerOf[id]; return k && k !== id ? m.entities[k] : null; };
const nameIn = (m, e) => { const r = m.rooms[e.room]?.name; return r && !e.name.toLowerCase().includes(r.toLowerCase()) ? `${r} ${e.name}` : e.name; };

/** Every media player in Home Assistant, by room, the Home room first. A tap adds or removes one; the search matches names, entity IDs, rooms and integrations. */
export function addPlayersSheet(ctx, s) {
  const {m, p} = ctx, on = playersOn(p, m).length;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('plus')}</span><div><h2>Add speakers &amp; TVs</h2><span><b>${on}</b> of ${m.mediaAll.length} in Home Assistant are on this display</span></div><span class="end"><button class="btn primary" data-act="close-sheet" style="height:44px">Done</button></span></div>
    <div class="picker-top"><label class="search">${icon('search')}<input data-player-search type="search" placeholder="Name, room or entity ID" aria-label="Search" value="${esc(s.q || '')}"></label></div>
    <div class="players-pick all" data-player-list>${addPlayersList(ctx, s.q)}</div>`;
}

export function addPlayersList({m, p}, query) {
  const words = (query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const all = m.mediaAll.filter(x => { const t = `${x.name} ${x.id} ${m.rooms[x.room]?.name || ''} ${integrationName(x.platform)}`.toLowerCase(); return words.every(w => t.includes(w)); });
  if (!all.length) return `<div class="empty">${m.mediaAll.length ? 'Nothing matches.' : 'Home Assistant has no media players yet.'}</div>`;
  const used = new Set(playersOn(p, m));   // one that's offline and wasn't added by hand isn't: adding it keeps it listed
  const row = x => {
    const on = used.has(x.id), into = foldedInto(m, x.id);
    const note = [x.available ? '' : 'Offline', into ? `Part of ${nameIn(m, into)}` : '', x.hidden ? 'Hidden in Home Assistant' : '', integrationName(x.platform)].filter(Boolean).join(' · ');
    return `<button class="pick ${on ? 'sel' : ''}" data-act="player-add" data-id="${esc(x.id)}" data-v="${!on}" data-key="pa-${esc(x.id)}" aria-pressed="${on}"><span class="ic">${icon(tvLike(x) ? 'tv' : 'speaker')}</span><span class="t"><b>${esc(x.name)}</b><small>${esc(note)}</small><small class="eid">${esc(x.id)}</small></span><span class="st">${on ? icon('check') : ''}</span></button>`;
  };
  const rooms = [p.room, ...floorRooms(m).flatMap(([, , rs]) => rs)].filter((r, i, a) => m.rooms[r] && a.indexOf(r) === i);
  const groups = [...rooms.map(r => [m.rooms[r].name, all.filter(x => x.room === r)]), ['No room', all.filter(x => !m.rooms[x.room])]].filter(([, list]) => list.length);
  return groups.map(([title, list]) => `<div class="sect-t">${esc(title)}</div>${[...list].sort((a, b) => b.available - a.available).map(row).join('')}`).join('');
}

/** Held in Settings → Media: the exact entity behind a speaker or TV, and the copies of it PG Dash shows as the same one. */
export function playerInfoSheet({m, p}, id) {
  const x = m.mediaAll.find(a => a.id === id), e = m.entities[id];
  if (!x) return '';
  const copies = m.mediaAll.filter(a => a.id !== id && m.playerOf[a.id] === id), added = (p.mediaAdded || []).includes(id), main = e?.copyOf && m.entities[e.copyOf];
  const line = a => `<div class="eid-row"><code>${esc(a.id)}</code><small>${esc([integrationName(a.platform), a.available ? '' : 'Offline'].filter(Boolean).join(' · '))}</small></div>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(tvLike(x) ? 'tv' : 'speaker')}</span><div><h2>${esc(e?.name || x.name)}</h2><span>${esc(m.rooms[e?.room || x.room]?.name || 'No room')}</span></div><span class="end">${closeIt}</span></div>
    <div class="player-info"><div class="sect-t">Entity ID</div><div class="eid-main">${line(x)}</div>
    ${copies.length ? `<div class="sect-t">Also part of this player</div><p class="set-note">Home Assistant has this device more than once, so PG Dash shows it as one. To give a copy its own place, turn it on in the full list.</p>${copies.map(line).join('')}` : ''}
    ${main ? `<p class="set-note">Added by hand. Without that, it’s part of ${esc(nameIn(m, main))}.</p>` : ''}</div>
    <div class="actions-list">
      ${!p.locked && e?.kind === 'media' && volumeChoices(m, e).length ? `<button class="gn" data-act="volume-from-open" data-id="${esc(id)}"><span class="st" style="background:var(--track)">${icon('vol')}</span>Volume from<span>${esc(e.volumeFrom ? m.entities[e.volumeFrom].name : 'Its own')}</span></button>` : ''}
      ${copies.length ? `<button class="gn" data-act="player-add-open"><span class="st" style="background:var(--track)">${icon('plus')}</span>Open the full list<span>Every media player</span></button>` : ''}
      ${added ? `<button class="gn" data-act="player-add" data-id="${esc(id)}" data-v="false"><span class="st" style="background:var(--track)">${icon('minus')}</span>Remove from this list<span>Add it again any time</span></button>` : ''}
      <button class="gn" data-act="more" data-id="${esc(id)}"><span class="st" style="background:var(--track)">${icon('settings')}</span>More settings<span>Home Assistant</span></button>
    </div>`;
}

/** Held on Home's room card: which room this display's Home is for. */
export function homeRoomSheet({m, p}) {
  const row = (id, name, sub) => `<button class="pick ${id === (p.room || '') ? 'sel' : ''}" data-act="home-room" data-v="${esc(id)}" data-key="hr-${esc(id)}" aria-pressed="${id === (p.room || '')}"><span class="ic">${icon(id ? roomIcon(name) : 'grid')}</span><span class="t"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="st">${id === (p.room || '') ? icon('check') : ''}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('home')}</span><div><h2>Home room</h2><span>Lights, fans, scenes, speakers and TVs follow it</span></div><span class="end">${closeIt}</span></div>
    <div class="players-pick">${floorRooms(m).map(([, name, rs]) => `<div class="sect-t">${esc(name)}</div>${rs.map(r => row(r, m.rooms[r].name)).join('')}`).join('')}<div class="sect-t">No single room</div>${row('', 'Custom (no single room)', 'Pick devices from any room')}</div>`;
}

/** Change device on a camera: every camera, the one in this spot marked, each saying what choosing it does. */
export function cameraPickSheet({m, p}, from) {
  const shown = new Set(arranged(p, 'cameras', m.cameras)), cur = m.entities[from];
  const sub = id => (id === from ? 'In this spot now' : !m.entities[id].available ? 'Offline' : shown.has(id) ? `In another spot · swaps places with ${itemName(m, from)}` : 'Not shown · takes this spot');
  const row = id => `<button class="pick ${id === from ? 'sel' : ''}" data-act="cam-swap" data-id="${esc(from)}" data-v="${esc(id)}" data-key="cs-${esc(id)}" aria-pressed="${id === from}" ${id !== from && !m.entities[id].available ? 'disabled' : ''}><span class="ic">${icon('camera')}</span><span class="t"><b>${esc(itemName(m, id))}</b><small>${esc(sub(id))}</small></span><span class="st">${id === from ? icon('check') : ''}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('swap')}</span><div><h2>Change camera</h2><span>In ${esc(itemName(m, from))}’s spot on Security</span></div><span class="end">${closeIt}</span></div>
    <div class="players-pick">${m.cameras.filter(id => m.entities[id]).map(row).join('')}</div>
    <p class="hint">Choosing a camera that isn’t shown hides ${esc(cur ? itemName(m, from) : 'the one here')} on this display; show it again in Settings → Hidden Items. Home Assistant isn’t changed.</p>`;
}

/** Which camera Home shows (2.42.0): the first Security shows, or any one of them. */
export function homeCamSheet({m, p}) {
  const cur = p.homeCamera && m.entities[p.homeCamera] ? p.homeCamera : null, first = arranged(p, 'cameras', m.cameras.filter(id => m.entities[id]?.available))[0];
  const row = (v, name, sub, sel, off) => `<button class="pick ${sel ? 'sel' : ''}" data-act="home-cam-pick" data-v="${esc(v)}" data-key="hcp-${esc(v || 'auto')}" aria-pressed="${sel}" ${off ? 'disabled' : ''}><span class="ic">${icon('camera')}</span><span class="t"><b>${esc(name)}</b><small>${esc(sub)}</small></span><span class="st">${sel ? icon('check') : ''}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('camera')}</span><div><h2>Camera on Home</h2><span>On this display</span></div><span class="end">${closeIt}</span></div>
    <div class="players-pick">${row('', 'The main view on Security', first ? `${itemName(m, first)} now · follows Make main view` : 'No camera is shown there', !cur, !first)}${m.cameras.filter(id => m.entities[id]).map(id => row(id, itemName(m, id), m.entities[id].available ? (m.rooms[m.entities[id].room]?.name || 'Camera') : 'Offline', cur === id, false)).join('')}</div>
    <p class="hint">Live view or a snapshot is each camera’s own setting, the same here and on Security.</p>`;
}
