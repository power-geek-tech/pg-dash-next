// Quick Setup on screen: the presets, the review of what a display will show, and its card in Settings. Used at the end of a new
// display's setup and from Settings. Nothing is saved until Finish (or Save).
import {icon} from './icons.js';
import {esc} from './html.js';
import {itemName} from './arrange.js';
import {PAGES, PRESETS, hasService, startPage, pageEntry} from '../core/profiles.js';
import {floorRooms, roomHasPlayers, roomOn, quickGroups, quickShortcuts} from '../core/quick.js';

const PRESET_INFO = {
  house: ['home', () => 'Every page and every room'],
  bedroom: ['bed', room => `Every page and every room, with ${room ? `${room}’s` : 'the room’s'} own shortcuts`],
  kid: ['bear', (room, media) => `Climate, ${media ? 'Media, ' : ''}Calendar and Tasks, for ${room || 'the Home room'} only`],
  guest: ['sofa', room => `Media, for ${room || 'the Home room'} only`],
};
export const pageName = (k, p) => pageEntry(k, p)[1];

/** The four presets as cards. `current` is the one this display started from, when Settings asks. */
export function presetChoices(s, m, roomId, current = null) {
  const room = m.rooms[roomId]?.name;
  return `<div class="dchoices presets">${Object.entries(PRESETS).map(([k, {label}]) => `<button class="dchoice" data-act="setup-pick" data-v="${k}" aria-pressed="${s.preset === k}">
    ${icon(PRESET_INFO[k][0])}<b>${esc(label)}</b><small>${esc(PRESET_INFO[k][1](room, roomHasPlayers(m, roomId)))}</small>${current === k ? '<i class="tag">Current</i>' : ''}</button>`).join('')}</div>`;
}

const toggle = (kind, id, on, label, {sec = '', ic = ''} = {}) => `<button class="chip qt" data-act="quick-tap" data-k="${kind}" data-id="${esc(id)}"${sec ? ` data-sec="${esc(sec)}"` : ''} aria-pressed="${on}" data-key="q-${esc(sec || kind)}-${esc(id)}">${ic ? icon(ic) : ''}<span>${esc(label)}</span>${icon(on ? 'check' : 'plus')}</button>`;
const allButton = (kind, id, items) => `<button class="chip ghost qall" data-act="quick-tap" data-k="${kind}" data-id="${esc(id)}">${items.every(Boolean) ? 'Turn all off' : 'Turn all on'}</button>`;
const heading = (title, sub, end = '') => `<div class="q-h"><h2>${title}</h2><span>${esc(sub)}</span>${end}</div>`;

/** The review: pages, rooms, then devices by room and kind. Groups open one tap at a time, so a big house stays a short list. */
export function quickReview(s, m) {
  const p = s.draft, start = startPage(p), pages = PAGES.filter(([k]) => k !== 'home');
  const off = start !== p.defaultPage ? `<div class="q-note">${icon('alert')}<span>${pageName(p.defaultPage, p)} is this display’s Default Page. While it’s off, ${pageName(start, p)} opens instead.</span></div>` : '';
  const rooms = Object.keys(m.rooms), roomStates = rooms.map(id => roomOn(p, m, id)), using = ['rooms', 'climate', 'media'].filter(k => hasService(p, k)).map(k => pageName(k, p));
  const roomNote = !using.length ? 'Rooms, Climate and Media are off, so these don’t show anywhere yet.'
    : `Shown on ${using.length > 1 ? `${using.slice(0, -1).join(', ')} and ${using[using.length - 1]}` : using[0]}. ${p.rooms === 'all' ? 'Rooms you add to Home Assistant later show up too.' : 'Rooms you add to Home Assistant later stay off.'}`;
  const groups = quickGroups(p, m), shortcuts = quickShortcuts(p, m, s.offered);
  if (shortcuts.length) groups.push({key: 'shortcuts', title: 'Shortcuts on Home', items: shortcuts});
  const open = s.open || [];
  const label = i => {
    if (i.sec === 'calendars') return m.calendars.find(c => c.id === i.id)?.name || i.id;
    const name = itemName(m, i.id), room = i.sec === 'players' && m.rooms[m.entities[i.id]?.room]?.name;
    return room && !name.toLowerCase().includes(room.toLowerCase()) ? `${room} · ${name}` : name;
  };
  // Settings' Devices row (Adjust) shows only these; setup's review shows them after pages and rooms.
  const devices = () => `${heading('Devices', s.quick === 'adjust' ? 'On the pages and rooms this display shows' : 'On the pages and rooms above')}
    ${groups.map(g => {
      const on = g.items.map(i => i.on), shown = open.includes(g.key);
      return `<div class="q-group" data-key="qg-${esc(g.key)}"><button class="page-row" data-act="quick-open" data-v="${esc(g.key)}" aria-expanded="${shown}"><b>${esc(g.title)}</b><small>${on.filter(Boolean).length} of ${on.length} on</small>${icon(shown ? 'up' : 'down')}</button>
        ${shown ? `<div class="q-items"><div class="pickrooms">${g.items.map(i => toggle('item', i.id, i.on, label(i), {sec: i.sec})).join('')}</div>${g.items.length > 3 && g.key !== 'shortcuts' ? allButton('group', g.key, on) : ''}</div>` : ''}</div>`;
    }).join('')}`;
  if (s.quick === 'adjust') return `<div class="quick">${groups.length ? devices() : '<div class="empty">No devices on the pages and rooms this display shows.</div>'}</div>`;
  return `<div class="quick">
    ${heading('Pages', 'Home and Settings always show')}
    <div class="pickrooms">${pages.map(([k, n, ic]) => toggle('page', k, hasService(p, k), n, {ic})).join('')}</div>${off}
    ${rooms.length ? `${heading('Rooms', `${roomStates.filter(Boolean).length} of ${rooms.length}`, allButton('rooms', '', roomStates))}
    <div class="q-sub">${roomNote}</div>
    ${floorRooms(m).map(([fid, name, rs]) => `<div data-key="qf-${esc(fid)}"><div class="floor-t">${esc(name)}</div><div class="pickrooms">${rs.map(id => (id === p.room && roomOn(p, m, id)
      ? `<span class="chip qt own" data-key="q-room-${esc(id)}-home">${icon('home')}<span>${esc(m.rooms[id].name)}</span><small>Home room</small></span>` : toggle('room', id, roomOn(p, m, id), m.rooms[id].name))).join('')}</div></div>`).join('')}` : ''}
    ${groups.length ? devices() : ''}
  </div>`;
}

/** Settings: which preset this display started from, with the same review one tap away. */
export function quickCard(m, p) {
  const devices = quickGroups(p, m).flatMap(g => g.items);
  return `<section class="card" data-key="quick-card">
        <div class="card-h"><h3>Quick Setup</h3><span class="sub">The devices on the pages and rooms above, and the preset this display started from</span></div>
        <div class="set-row inline"><div><b>Devices</b><span>${devices.filter(i => i.on).length} of ${devices.length} on · lights, thermostats, cameras and more</span></div><button class="chip" data-act="quick-adjust">Adjust</button></div>
        <div class="set-row inline"><div><b>Preset</b><span>${p.preset ? `Started from ${esc(PRESETS[p.preset].label)}` : 'None chosen'} · you review the changes before they apply</span></div><button class="chip" data-act="quick-preset">${p.preset ? 'Change' : 'Choose'}</button></div>
      </section>`;
}
