// A person's panel, opened from their photo on Home: where they are, whether their phone is reporting, and a
// map centered on them. The map is Home Assistant's own map card, created only while the panel is open
// (index.js mounts it into the `.pmap` placeholder, which the DOM morph leaves alone).
import {icon} from './icons.js';
import {esc} from './html.js';
import {agoText, timeText} from '../core/time.js';
import {avatar} from './home.js';

const personClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const RING_TEXT = {home: 'Home', away: 'Away', offline: 'Phone offline', unknown: 'Status unknown'};

function sinceText(at, now, use24) {
  if (!at) return '';
  const d = new Date(at);
  return d.toDateString() === now.toDateString() ? `since ${timeText(d, use24)}` : `since ${d.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'})}`;
}

export function personSheet({m, now, use24, hassUrl}, id, mapState) {
  const x = m.people.find(q => q.id === id);
  if (!x) return `<div class="sheet-h"><div><h2>Not found</h2></div><span class="end">${personClose}</span></div>`;
  const ph = x.phone;
  const phoneLine = !ph.id ? 'No phone linked in Home Assistant'
    : ph.status === 'offline' ? ph.reason
    : ph.status === 'unknown' ? ph.reason
    : 'Reporting normally';
  const bits = [ph.battery != null ? `${Math.round(ph.battery)}%${ph.charging ? ' · charging' : ''}` : '', ph.seen ? `last update ${agoText(new Date(ph.seen), now)}` : ''].filter(Boolean).join(' · ');
  const placeLine = x.where ? `${x.where} ${sinceText(x.changed, now, use24)}`.trim() : 'Location unknown';
  const stale = ph.status === 'offline' && x.where ? ' · last known' : '';
  let map;
  if (!x.location) {
    map = `<div class="pmap-empty">${icon('pin')}<b>No location to show</b><span>${esc(x.name)}${x.where ? ` is ${x.state === 'home' ? 'home' : `at ${x.where}`}, but` : ''} Home Assistant has no GPS position for them${ph.id ? '' : ' (no phone or tracker is linked)'}.</span></div>`;
  } else if (mapState === 'failed') {
    map = `<div class="pmap-empty">${icon('pin')}<b>The map couldn’t load here</b><span>Open ${esc(x.name)} in Home Assistant to see the map.</span></div>`;
  } else {
    map = `<div class="pmap${ph.status === 'offline' ? ' last' : ''}" data-key="pmap-${esc(id)}" data-keep data-map="${esc(id)}"></div>`;
  }
  return `<div class="sheet-h">${avatar(x, hassUrl, null, 'big')}
      <div><h2>${esc(x.name)}</h2><span>${esc(placeLine)}${stale}</span></div><span class="end">${personClose}</span></div>
    <div class="pstatus">
      <div class="pchip ring-${x.ring}"><i></i><b>${ph.guess ? 'Phone may be off' : RING_TEXT[x.ring]}</b></div>
      <div class="pphone ${ph.status}"><span class="ic">${icon('phone')}</span><div><b>${esc(ph.name || 'Phone')}</b><span>${esc(phoneLine)}${bits ? ` · ${esc(bits)}` : ''}</span></div></div>
    </div>
    ${ph.id && ph.status !== 'offline' && !ph.shutdownSignal ? `<div class="phint">${icon('alert')}<span>PG Dash (Next) can’t tell when this phone is switched off. On Android, turn on the Companion app’s <b>Last update trigger</b> sensor (Settings → Companion app → Manage sensors).</span></div>` : ''}
    ${map}
    <div class="sheet-actions" style="justify-content:flex-start"><button class="btn" data-act="more" data-id="${esc(id)}">More in Home Assistant</button></div>`;
}
