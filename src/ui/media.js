// Media: the chosen speaker or TV large, with transport, volume and power; every player in a list beside it.
import {icon} from './icons.js';
import {esc} from './html.js';
import {mediaProgress, MP, browseSources} from '../core/actions.js';
import {volumeRow, isOff} from './player.js';
import {arranged} from '../core/arrange.js';
import {canShowPlayer} from '../core/profiles.js';
import {itemBits, sectionAttr, settingsLink} from './arrange.js';

const ACTIVITY = {playing: 0, paused: 1, on: 2, idle: 2, buffering: 0, standby: 3, off: 4};
const mmss = s => (s == null ? '' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`);

/**
 * Players in list order. Until this display has its own order: playing, paused, on, then off, by name.
 * Once arranged, the saved order holds (so the list doesn't jump around when something starts playing).
 */
export function playerOrder(m, p) {
  const natural = m.players.map(id => m.entities[id]).filter(e => e && (!p || canShowPlayer(p, m, e)))
    .sort((a, b) => ((ACTIVITY[a.state] ?? 2) - (ACTIVITY[b.state] ?? 2)) || a.name.localeCompare(b.name)).map(e => e.id);
  return (p ? arranged(p, 'players', natural) : natural).map(id => m.entities[id]);
}

/** The player to show large: the one picked, else something playing in this display's room, else anything playing. */
export function pickPlayer(m, selected, roomId, p) {
  if (selected && m.entities[selected]) return m.entities[selected];
  const list = playerOrder(m, p);
  return list.find(e => e.room === roomId && e.state === 'playing') || list.find(e => e.state === 'playing')
    || list.find(e => e.room === roomId && !isOff(e)) || list[0] || null;
}

function artOf(e, hassUrl, cls = 'art') {
  if (e.picture) return `<div class="${cls}" style="background-image:url('${esc(hassUrl(e.picture))}')"></div>`;
  return `<div class="${cls} ph">${icon(e.deviceClass === 'tv' ? 'tv' : 'speaker')}</div>`;
}

function bigPlayer(e, {hassUrl, now, m}) {
  const room = m.rooms[e.room]?.name;
  const head = `<div class="eyebrow">${esc([room, e.name].filter(Boolean).join(' · '))}</div>`;
  if (!e.available) return `${head}<div class="bp-empty">${icon('alert')}<div>${esc(e.name)} isn't responding</div></div>`;
  if (isOff(e)) return `${head}<div class="bp-empty">${icon(e.deviceClass === 'tv' ? 'tv' : 'speaker')}<div>${esc(e.name)} is off</div>
    ${e.features & MP.on ? `<button class="btn primary" data-act="mpower" data-id="${esc(e.id)}" data-v="on">${icon('power')}Turn on</button>` : ''}</div>`;
  const prog = mediaProgress(e, now);
  const pos = prog != null ? prog * e.duration : null;
  const can = bit => !!(e.features & bit);
  return `${e.picture ? `<div class="bg" style="background-image:url('${esc(hassUrl(e.picture))}')"></div>` : ''}${head}
    <div class="bp-top">${artOf(e, hassUrl)}
      <div class="meta"><div class="eyebrow" style="color:var(--accent)">${e.state === 'playing' ? 'Now playing' : e.state === 'paused' ? 'Paused' : 'On'}</div>
        <h2>${esc(e.title || e.app || (e.state === 'playing' ? 'Playing' : 'Nothing playing'))}</h2><div class="artist">${esc(e.title ? e.artist || '' : '')}</div>
        <div class="groups">${e.features & MP.off ? `<button class="chip ghost" data-act="mpower" data-id="${esc(e.id)}" data-v="off">${icon('power')}Turn off</button>` : ''}${browseSources(e).length ? `<button class="chip ghost" data-act="browse" data-id="${esc(e.id)}">${icon('library')}Browse</button>` : ''}<button class="chip ghost" data-act="more" data-id="${esc(e.id)}">More</button></div></div></div>
    ${prog != null ? `<div class="scrub num"><span>${mmss(pos)}</span><div class="prog"><i style="--p:${(prog * 100).toFixed(1)}%"></i></div><span>${mmss(e.duration)}</span></div>` : '<div class="scrub-gap"></div>'}
    <div class="transport">
      <button class="iconbtn" data-act="media" data-cmd="prev" data-id="${esc(e.id)}" ${can(MP.prev) ? '' : 'disabled'}>${icon('prev')}</button>
      <button class="playbtn" data-act="media" data-cmd="toggle" data-id="${esc(e.id)}" ${can(MP.pause) || can(MP.play) ? '' : 'disabled'}>${icon(e.state === 'playing' ? 'pause' : 'play')}</button>
      <button class="iconbtn" data-act="media" data-cmd="next" data-id="${esc(e.id)}" ${can(MP.next) ? '' : 'disabled'}>${icon('next')}</button></div>
    <div class="vol">${volumeRow(e, {tapSet: true, big: true})}</div>`;
}

export function renderMedia(ctx) {
  const {m, p, selPlayer, hassUrl} = ctx;
  const list = playerOrder(m, p);
  if (!list.length) return `<div class="view" data-key="media"><div class="page-h"><h1>Media</h1></div><div class="empty">${m.players.length ? `No speakers or TVs are on for this display, or their rooms are off. ${settingsLink('show', 'Pages &amp; Rooms')}` : 'No speakers or TVs found in Home Assistant.'}</div></div>`;
  const sel = pickPlayer(m, selPlayer, p.room, p);
  const playing = list.filter(e => e.state === 'playing').length, on = list.filter(e => !isOff(e)).length;
  return `<div class="view" data-key="media"><div class="page-h"><h1>Media</h1><span class="sub">${playing} playing · ${on} on · ${list.length} speakers &amp; TVs${m.offlinePlayers.length ? ` · ${m.offlinePlayers.length} offline` : ''}</span></div>
  <div class="media">
    <section class="card bigplayer" data-key="bp-${esc(sel.id)}">${bigPlayer(sel, ctx)}</section>
    <section class="card scroll" data-key="players"><div class="card-h"><h3>Speakers &amp; TVs</h3></div><div class="players" ${sectionAttr('players')}>
      ${list.map(e => { const b = itemBits(ctx, 'players', e.id, {grip: true}); return `<button class="player ${e.id === sel.id ? 'picked' : ''}${b.cls}" ${b.on ? '' : `data-act="sel-player" data-id="${esc(e.id)}"`} ${b.attrs} data-key="pl-${esc(e.id)}${b.on ? '-mv' : ''}">${b.badge}
        ${isOff(e) ? `<div class="art off">${icon(e.deviceClass === 'tv' ? 'tv' : 'speaker')}</div>` : artOf(e, hassUrl)}
        <div style="min-width:0"><b>${esc(e.name)}</b><span>${e.state === 'playing' ? '<span class="eq"><i></i><i></i><i></i></span>' : ''}${esc([m.rooms[e.room]?.name, ...(isOff(e) ? ['Off'] : [e.title || e.app || (e.state === 'playing' ? 'Playing' : 'On'), e.title ? e.artist : '', e.state === 'paused' ? 'Paused' : ''])].filter(Boolean).join(' · '))}</span></div>
        ${b.on ? b.grip : !isOff(e) && e.features & (MP.pause | MP.play) ? `<span class="iconbtn sm" data-act="media" data-cmd="toggle" data-id="${esc(e.id)}" role="button">${icon(e.state === 'playing' ? 'pause' : 'play')}</span>` : ''}</button>`; }).join('')}
    </div></section>
  </div></div>`;
}
