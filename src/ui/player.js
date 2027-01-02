// Speakers and TVs wherever they appear: the compact player row (Home, room panels), its volume controls,
// the picker for this display's Home players, and the media browser.
import {icon} from './icons.js';
import {esc, rowId} from './html.js';
import {MP, mediaProgress, volumeControl, volumePlayer, browseSources} from '../core/actions.js';
import {MAX_HOME_PLAYERS} from '../core/profiles.js';
import {homePlayers, playersOn} from '../core/players.js';
import {favFromBrowse, favFromSource, favFind} from '../core/mediafavs.js';

const closePlayerSheet = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
export const isOff = e => e.state === 'off' || e.state === 'standby';
export const devIcon = e => (e.deviceClass === 'tv' || /tv|shield|roku|canvas/i.test(`${e.id} ${e.name}`) ? 'tv' : 'speaker');   // also the Media tile's (GitHub #53)

/**
 * Volume for one player, from what the entity supports: a slider for players that report a level, −/+ for
 * those that can only step (an Android TV remote passes the keys on to the TV or sound bar), and mute.
 * `tapSet`: a plain tap on the slider sets the level (the Media page's big player); elsewhere it takes a sideways drag,
 * so scrolling a list past it never changes the volume. `labels`: −/+ as "Vol −" and "Vol +".
 * `m`: the model, so a player set to another's volume (a TV that plays through a sound bar) shows and changes that one, by name.
 */
export function volumeRow(shown, {tapSet = false, big = false, labels = false, m = null} = {}) {
  if (!shown.available || isOff(shown)) return '';
  const e = m ? volumePlayer(m, shown) : shown, {kind, mute} = volumeControl(e);
  const from = e === shown ? '' : `<small class="vfrom">${esc(e.name)}</small>`;
  if (!kind && !mute) return '';
  const id = esc(e.id), muted = e.muted, what = from ? `${esc(e.name)} volume` : 'Volume';
  const muteBtn = mute ? `<button class="iconbtn sm vmute ${muted ? 'on' : ''}" data-act="mute" data-id="${id}" aria-pressed="${muted}" aria-label="${muted ? 'Unmute' : 'Mute'} ${esc(e.name)}">${icon(muted ? 'volOff' : kind === 'level' && e.volume < .34 ? 'volLow' : 'vol')}</button>` : '';
  if (kind === 'level') {
    const v = muted ? 0 : e.volume;
    return `<div class="vrow ${big ? 'big' : ''}">${muteBtn || icon('volLow')}${from}<div class="hslider ${muted ? 'muted' : ''}" data-vol="${id}" ${tapSet ? 'data-tap="1"' : ''} style="--v:${v}" role="slider" aria-label="${what}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(e.volume * 100)}"><i></i></div><span class="num volpct">${muted ? 'Muted' : `${Math.round(e.volume * 100)}%`}</span></div>`;
  }
  if (kind === 'step' && labels) {
    const b = (v, text) => `<button class="chip" data-act="vol-step" data-id="${id}" data-v="${v}" aria-label="${what} ${v}">${text}</button>`;
    return `<div class="vrow step">${muteBtn}${from}${b('down', 'Vol −')}${b('up', 'Vol +')}</div>`;
  }
  if (kind === 'step') {
    return `<div class="vrow step ${big ? 'big' : ''}">${muteBtn}<button class="iconbtn sm" data-act="vol-step" data-id="${id}" data-v="down" aria-label="${what} down">${icon('minus')}</button>
      ${from && !muted ? from : `<span class="vlabel">${muted ? 'Muted' : 'Volume'}</span>`}<button class="iconbtn sm" data-act="vol-step" data-id="${id}" data-v="up" aria-label="${what} up">${icon('plus')}</button></div>`;
  }
  return `<div class="vrow">${muteBtn}${from}<span class="vlabel">${muted ? 'Muted' : ''}</span></div>`;
}

/** "Living Room · TV": the room, then the player, unless its name already says the room. */
export function mxWhere(m, e) {
  const r = m.rooms[e.room]?.name;
  return r && !e.name.toLowerCase().includes(r.toLowerCase()) ? `${r} · ${e.name}` : e.name;
}
/**
 * The volume, as the approved design draws it: its icon, the word, a thin slider and the level. It's the player chosen in Volume from
 * while that's on (volumePlayer), by name; a player that only steps gets − and +, one that only mutes gets its mute, and one with
 * neither gets nothing. `tap`: a tap on the slider sets the level (the large player); elsewhere it takes a sideways drag.
 */
export function mxVolume(m, shown, {tap = false, label = true} = {}) {
  if (!shown.available || isOff(shown)) return '';
  const e = volumePlayer(m, shown), {kind, mute} = volumeControl(e), id = esc(e.id), other = e !== shown;
  if (!kind && !mute) return '';
  const what = other ? `${e.name} volume` : `${mxWhere(m, shown)} volume`;
  const word = label ? `<span class="mx-vw">${other ? esc(e.name) : 'Volume'}</span>` : '';
  const muteBtn = mute ? `<button class="mx-vi${e.muted ? ' on' : ''}" data-act="mute" data-id="${id}" aria-pressed="${!!e.muted}" aria-label="${e.muted ? 'Unmute' : 'Mute'} ${esc(e.name)}">${icon(e.muted ? 'volOff' : 'vol')}</button>` : `<span class="mx-vi" aria-hidden="true">${icon('vol')}</span>`;
  if (kind === 'level') {
    const v = e.muted ? 0 : e.volume;
    return `<div class="mx-vol">${muteBtn}${word}<div class="hslider mx-range${e.muted ? ' muted' : ''}" data-vol="${id}" ${tap ? 'data-tap="1"' : ''} style="--v:${v}" role="slider" tabindex="0" aria-label="${esc(what)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(e.volume * 100)}"><i></i></div><span class="mx-vp num">${e.muted ? 'Muted' : `${Math.round(e.volume * 100)}%`}</span></div>`;
  }
  if (kind === 'step') {
    const b = (v, ic) => `<button class="mx-step" data-act="vol-step" data-id="${id}" data-v="${v}" aria-label="${esc(what)} ${v}">${icon(ic)}</button>`;
    return `<div class="mx-vol step">${muteBtn}${word}${b('down', 'minus')}${b('up', 'plus')}${e.muted ? '<span class="mx-vp">Muted</span>' : ''}</div>`;
  }
  return `<div class="mx-vol step">${muteBtn}${word}<span class="mx-vp">${e.muted ? 'Muted' : 'Mute only'}</span></div>`;
}

/**
 * The compact player (Home, room panels), drawn as the Media page's Active players row (5.2): its artwork, where it is, what's on and its
 * state word, round buttons for power, Browse and transport, then the Media page's volume. The art and words open the full controls.
 * `hold`: attributes for press-and-hold (the shared menu); `cls`/`badge`/`grip`: arranging. `multi`: several together, so no Previous.
 */
export function playerRow(e, ctx, {hold = '', cls = '', badge = '', grip = '', multi = false, roomId = null} = {}) {
  const {hassUrl, m} = ctx, id = esc(e.id);
  const can = bit => !!(e.features & bit);
  const off = isOff(e), out = !e.available;
  // Where it is: "Kitchen · Sonos"; a player in this display's own room goes by its name alone.
  const where = roomId && e.room === roomId ? e.name : mxWhere(m, e);
  // The art and the words open this player's full controls; the buttons around them never do (see playerSheet() in media.js).
  const open = badge ? '' : ` data-act="player-open" data-id="${id}" role="button" tabindex="0" aria-label="${esc(where)}: all controls"`;
  const art = e.picture && !off && !out ? `<div class="art"${open} style="background-image:url('${esc(hassUrl(e.picture))}')"></div>` : `<div class="art ph"${open}>${icon(devIcon(e))}</div>`;
  const desc = out ? 'Isn’t responding' : off ? 'Nothing playing' : e.title || e.app || (e.state === 'playing' ? 'Playing' : 'Nothing playing');
  const word = out ? 'Isn’t responding' : e.state === 'playing' ? 'Playing' : e.state === 'buffering' ? 'Loading' : e.state === 'paused' ? 'Paused' : off ? 'Off' : 'Ready';
  const browse = !out && browseSources(e).length;
  const b = (attrs, ic, label, on = true) => `<button class="np-b" ${attrs} data-id="${id}" ${on ? '' : 'disabled'} aria-label="${label}">${icon(ic)}</button>`;
  const ctl = out ? '' : off
    ? (can(MP.on) ? b('data-act="mpower" data-v="on"', 'power', `Turn on ${esc(e.name)}`) : '')
    : `${multi ? '' : b('data-act="media" data-cmd="prev"', 'prev', 'Previous', can(MP.prev))}${b('data-act="media" data-cmd="toggle"', e.state === 'playing' ? 'pause' : 'play', e.state === 'playing' ? 'Pause' : 'Play', can(MP.pause) || can(MP.play))}${b('data-act="media" data-cmd="next"', 'next', 'Next', can(MP.next))}`;
  // Off only while it's on and Home Assistant can turn it off (a Sonos speaker can't, so it has none).
  const power = !out && !off && can(MP.off) ? `<button class="np-b np-power" data-act="mpower" data-id="${id}" data-v="off" aria-label="Turn off ${esc(e.name)}" title="Turn off">${icon('power')}</button>` : '';
  const tools = !badge && browse ? `<button class="np-b browse-btn" data-act="browse" data-id="${id}" aria-label="Browse media for ${esc(e.name)}" title="Browse media">${icon('library')}</button>` : '';
  const vol = badge ? '' : mxVolume(m, e, {label: false});
  return `<div class="np ${multi ? 'multi' : ''} ${off || out ? 'idle' : ''}${cls}" ${hold} data-key="np-${id}${badge ? '-mv' : ''}">${badge}${art}
    <div class="np-info" style="min-width:0"${open}><b>${esc(where)}</b><span class="np-desc">${esc(desc)}</span><span class="mx-st${e.state === 'playing' ? '' : ' dim'}">${e.state === 'playing' ? '● ' : ''}${esc(word)}</span></div>
    <div class="ctl">${badge ? grip : power + tools + ctl}</div>
    ${vol ? `<div class="np-foot">${vol}</div>` : ''}</div>`;
}

/** What can give another player its volume: every one with a slider, −/+ or mute, this room's first. The one chosen stays listed while it's offline. */
export function volumeChoices(m, e) {
  const can = x => { const c = volumeControl(x); return c.kind || c.mute; }, there = x => (x.room === e.room ? 0 : 1);
  return [...m.players, ...m.offlinePlayers].map(id => m.entities[id]).filter(x => x && x.id !== e.id && (x.id === e.volumeFrom || (x.available && can(x))))
    .sort((a, b) => there(a) - there(b) || roomed(m, a).localeCompare(roomed(m, b)));
}
/** Whose volume a player's card shows on this display: its own, or another's, such as the sound bar a TV plays through. */
export function volumeFromSheet(m, e, ids = false) {
  const {kind} = volumeControl(e), list = volumeChoices(m, e), here = list.filter(x => x.room === e.room), rest = list.filter(x => x.room !== e.room);
  const row = (id, ic, name, sub, on) => `<button class="pick ${on ? 'sel' : ''}" data-act="volume-from" data-id="${esc(e.id)}" data-v="${esc(id)}" data-key="vf-${esc(id || 'own')}" aria-pressed="${on}"><span class="ic">${icon(ic)}</span><span class="t"><b>${esc(name)}</b><small>${esc(sub)}</small></span>${rowId(id || e.id, ids)}<span class="st">${on ? icon('check') : ''}</span></button>`;
  const how = x => (!x.available ? 'Offline' : volumeControl(x).kind === 'level' ? `Slider · ${Math.round(x.volume * 100)}% now` : volumeControl(x).kind === 'step' ? 'Up and down only' : 'Mute only');
  const rows = xs => xs.map(x => row(x.id, devIcon(x), roomed(m, x), how(x), x.id === e.volumeFrom)).join('');
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('vol')}</span><div><h2>Volume from</h2><span>${esc(e.name)} · on this display only</span></div><span class="end">${closePlayerSheet}</span></div>
    <p class="set-note">For a TV that plays through a sound bar or speaker: its card shows and changes that one’s volume. While that one is off, the card goes back to its own.</p>
    <div class="players-pick">${row('', devIcon(e), 'Its own', kind === 'level' ? 'Slider' : kind === 'step' ? 'Up and down only' : 'It has no volume of its own', !e.volumeFrom)}
      ${here.length ? `<div class="sect-t">In ${esc(m.rooms[e.room]?.name || 'no room')}</div>${rows(here)}` : ''}${rest.length ? `<div class="sect-t">Elsewhere</div>${rows(rest)}` : ''}</div>`;
}

/** Choosing a player's input or app, or its sound mode: every one it offers, with the current one marked. */
export function mediaPickSheet(e, kind, favs = null) {
  // 5.1: a player that's off still lists its sources when one of its copies reports them (a Roku does), so its apps can be starred.
  const off = kind === 'source' && !e.ctl?.[kind] && (e.copies || []).find(x => x.available && x.inputs?.length > 1 && x.features & MP.source);
  const c = e.ctl?.[kind] || (off ? {id: off.id, list: off.inputs, now: null} : null);
  if (!c) return '';
  // Media Favorites (5.1): ☆ beside each source, an app or input to keep on the Media page's shelf (not while the interface is locked).
  const star = n => { if (kind !== 'source' || !favs) return ''; const on = !!favFind(favs.list, favFromSource(n, e, {list: favs.list})); return `<button class="iconbtn sm mx-star${on ? ' on' : ''}" data-act="mx-fav-src" data-id="${esc(e.id)}" data-v="${esc(n)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(n)} ${on ? 'from' : 'to'} Media Favorites" data-tip="${on ? 'Remove from Media Favorites' : 'Add to Media Favorites'}">${icon(on ? 'star' : 'staroff')}</button>`; };
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(kind === 'sound' ? 'speaker' : 'input')}</span><div><h2>${kind === 'sound' ? 'Sound mode' : 'Source'}</h2><span>${esc(e.name)}${off ? ' · off now' : ''}</span></div><span class="end">${closePlayerSheet}</span></div>
    ${favs && kind === 'source' ? '<p class="hint">☆ keeps an app or input on the Media page’s favorites.</p>' : ''}
    <div class="mpick">${c.list.map(n => `<div class="mx-srow"><button class="pick ${n === c.now ? 'sel' : ''}" data-act="media-pick" data-id="${esc(e.id)}" data-k="${kind}" data-v="${esc(n)}" aria-pressed="${n === c.now}"><span style="min-width:0;flex:1"><b>${esc(n)}</b></span><span class="st">${n === c.now ? icon('check') : ''}</span></button>${star(n)}</div>`).join('')}</div>`;
}

const roomed = (m, e) => { const r = m.rooms[e.room]?.name; return r && !e.name.toLowerCase().includes(r.toLowerCase()) ? `${r} · ${e.name}` : e.name; };
/** "With Kitchen +1": who a player is playing together with. */
export function groupNote(m, e) {
  const rest = (e.group || []).filter(id => id !== e.id).map(id => m.entities[id]);
  return rest.length ? `With ${m.rooms[rest[0].room]?.name || rest[0].name}${rest.length > 1 ? ` +${rest.length - 1}` : ''}` : '';
}
/** Choosing which speakers play together with `e`: those in the group are marked and have their own volume. `list` is what can join. */
export function groupSheet(m, e, list, ids = false) {
  const inIt = x => e.group.includes(x.id), all = [...list].sort((a, b) => inIt(b) - inIt(a) || roomed(m, a).localeCompare(roomed(m, b)));
  const note = x => (inIt(x) ? 'Playing together' : x.state === 'playing' ? `Playing ${x.title || x.app || 'something else'}` : x.state === 'paused' ? 'Paused' : isOff(x) ? 'Off' : 'Ready');
  const row = (x, self) => { const on = self || inIt(x); return `<div ${self ? '' : `role="button" tabindex="0" data-act="group-toggle" data-id="${esc(e.id)}" data-v="${esc(x.id)}" aria-pressed="${on}"`} class="pick gpick${on ? ' sel' : ''}${self ? ' self' : ''}" data-key="gp-${esc(x.id)}"><span class="ic">${icon(devIcon(x))}</span><span class="t"><b>${esc(roomed(m, x))}</b><small>${esc(self ? 'This player' : note(x))}</small></span><span class="st">${on ? icon('check') : ''}</span>${rowId(x.id, ids)}${on ? volumeRow(x, {labels: true}) : ''}</div>`; };
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon('group')}</span><div><h2>Play together</h2><span>${e.group.length ? `${e.group.length} speakers` : 'Tap speakers to add them'}</span></div><span class="end">${e.group.length ? `<button class="chip" data-act="group-clear" data-id="${esc(e.id)}">Ungroup</button>` : ''}${closePlayerSheet}</span></div>
    <div class="mpick">${row(e, true)}${all.map(x => row(x)).join('')}</div>`;
}

/** "+ Add a speaker or TV" for Home: a full row when there are none yet (otherwise the Media heading's "+ Add"). */
export function addPlayerButton(count) {
  if (!count) return `<button class="np-add first" data-act="home-add" data-hold="addbox.media" data-key="np-add">${icon('plus')}<span><b>Add a speaker or TV</b><small>Show its controls on this display’s Home</small></span></button>`;
  return '';
}
/** The slim heading over Home's players, with "+ Add" while there's room for another. */
export function homeMediaHeading(count) {
  if (!count) return '';
  return `<div class="hm-h"><span>Media</span>${count < MAX_HOME_PLAYERS ? `<button class="chip ghost" data-act="home-add" aria-label="Add a speaker or TV">${icon('plus')}Add</button>` : ''}</div>`;
}

/**
 * Choosing Home players. mode 'add': tap to add or remove (stays open); mode 'change': tap to swap `replace`
 * for the one tapped. This room's players first, then the rest by room.
 */
export function playerPickerSheet(ctx, s) {
  const {m, p} = ctx, {ids: chosen, auto} = homePlayers(ctx), change = s.mode === 'change', home = m.rooms[p.room]?.name;
  const all = playersOn(p, m).map(id => m.entities[id]);
  const roomOrder = [p.room, ...m.floors.flatMap(f => f.rooms), ...m.unassignedRooms];
  const groups = [];
  for (const r of [...new Set(roomOrder)]) {
    const list = all.filter(e => e.room === r);
    if (list.length) groups.push([r === p.room ? `In ${m.rooms[r]?.name || 'this room'}` : m.rooms[r]?.name || 'Other', list]);
  }
  const loose = all.filter(e => !e.room || !m.rooms[e.room]);
  if (loose.length) groups.push(['No room', loose]);
  const full = !change && chosen.length >= MAX_HOME_PLAYERS;
  const replacing = change && m.entities[s.replace];
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(change ? 'swap' : 'plus')}</span>
      <div><h2>${change ? 'Change media player' : 'Media on Home'}</h2><span>${replacing ? `Instead of ${esc(replacing.name)}` : home ? `For ${esc(home)} · ${auto && ctx.layout?.name !== 'phone' ? 'automatic' : `<b>${chosen.length}</b> of ${MAX_HOME_PLAYERS}`}` : `<b>${chosen.length}</b> of ${MAX_HOME_PLAYERS} on this display`}</span></div>
      <span class="end">${change ? closePlayerSheet : `<button class="btn primary" data-act="close-sheet" style="height:44px">Done</button>`}</span></div>
    <div class="picker players-pick">${groups.map(([title, list]) => `<div class="sect-t">${esc(title)}</div>${list.map(e => {
      const on = change ? e.id === s.replace : chosen.includes(e.id);
      const state = !e.available ? 'Offline' : isOff(e) ? 'Off' : e.state === 'playing' ? `Playing${e.title ? ` · ${e.title}` : ''}` : e.state === 'paused' ? 'Paused' : 'On';
      return `<button class="pick ${on ? 'sel' : ''}" data-act="pick-player" data-id="${esc(e.id)}" ${!on && full ? 'disabled' : ''}><span class="ic">${icon(devIcon(e))}</span><span style="min-width:0"><b>${esc(e.name)}</b><small>${esc(state)}</small></span>${rowId(e.id, p.showIds)}<span class="st">${on ? icon('check') : ''}</span></button>`;
    }).join('')}`).join('')}</div>
    ${full ? `<p class="hint">Home shows up to ${MAX_HOME_PLAYERS}. Remove one to add another.</p>` : ''}
    ${change ? '' : `<div class="pick-foot">${auto || !home || ctx.layout?.name === 'phone' ? '' : `<button class="chip" data-act="home-auto">${icon('sparkle')}Back to automatic</button>`}<button class="chip ghost" data-act="set-open" data-v="media">${icon('settings')}Missing one? Choose which show in Settings</button></div>`}`;
}

// ── Media browser ────────────────────────────────────────────────────────

const CLASS_ICON = {album: 'music', artist: 'music', track: 'music', playlist: 'music', music: 'music', podcast: 'radio', channel: 'radio',
  app: 'apps', apps: 'apps', movie: 'film', episode: 'film', season: 'film', tv_show: 'film', video: 'film', image: 'grid', directory: 'folder', url: 'radio'};
export const BROWSE_LIMIT = 150;

/**
 * The browser: the player's libraries as tabs (when it has more than one), the folder path, then the folder's
 * items. Tapping a folder opens it; tapping something playable plays it on the player. Items that are both
 * (an album, a playlist) open on tap and play from their ▶ button.
 */
export function browseSheet(ctx, s) {
  const {m, hassUrl} = ctx, e = m.entities[s.id];
  if (!e) return '';
  const sources = browseSources(e);
  const node = s.node, kids = node?.children || [];
  const crumbs = s.stack.map(x => x.title).filter(Boolean);
  const title = (s.stack.length ? s.stack[s.stack.length - 1].title : node?.title) || 'Browse';
  const thumb = c => {
    const t = s.thumbs?.[c.thumbnail] || (c.thumbnail && !c.thumbnail.startsWith('/') ? c.thumbnail : null);
    return t ? `<span class="bt" style="background-image:url('${esc(hassUrl(t))}')"></span>` : `<span class="bt ph">${icon(CLASS_ICON[c.media_class] || (c.can_expand ? 'folder' : 'music'))}</span>`;
  };
  // Media Favorites (5.1): ☆ on anything that plays, kept with the library it came from (the copy browsed through); a hold or a
  // right-click opens the item's own menu (Add to Media Favorites, Play). Not while the interface is locked.
  const via = (e.copies || []).find(x => x.id === s.via) || {id: s.via, platform: e.platform, entry: e.entry};
  const favs = ctx.p?.locked ? null : ctx.mediaFavs || [];
  const star = (c, i) => { if (!favs || !c.can_play) return ''; const on = !!favFind(favs, favFromBrowse(c, via, {list: favs})); return `<button class="iconbtn sm mx-star${on ? ' on' : ''}" data-act="mx-fav-star" data-v="${i}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(c.title || 'this')} ${on ? 'from' : 'to'} Media Favorites" data-tip="${on ? 'Remove from Media Favorites' : 'Add to Media Favorites'}">${icon(on ? 'star' : 'staroff')}</button>`; };
  const items = kids.slice(0, BROWSE_LIMIT).map((c, i) => {
    const both = c.can_expand && c.can_play;
    const act = c.can_expand ? 'bopen' : c.can_play ? 'bplay' : '';
    const hold = favs && c.can_play ? ` data-hold="mbrowse:${i}" data-sec="mbrowse"` : '';
    return `<div class="bitem ${act ? '' : 'dim'}" data-key="bi-${i}-${esc(c.media_content_id || c.title)}"${hold}>
      <button class="bmain" ${act ? `data-act="${act}" data-v="${i}"` : 'disabled'}>${thumb(c)}<span class="bx"><b>${esc(c.title || 'Untitled')}</b><small>${esc((c.media_class || '').replace(/_/g, ' '))}</small></span>${c.can_expand && !both ? `<span class="go">${icon('chev')}</span>` : ''}</button>
      ${both ? `<button class="iconbtn sm bplay" data-act="bplay" data-v="${i}" aria-label="Play ${esc(c.title || '')}">${icon('play')}</button>` : ''}${star(c, i)}</div>`;
  }).join('');
  const body = s.loading ? '<div class="empty">Loading…</div>'
    : s.error ? `<div class="empty">${esc(s.error)}</div>`
    : !kids.length ? `<div class="empty">${!s.stack.length && /^Apps$/.test(sources.find(x => x.id === s.via)?.label || '') ? 'No apps listed yet. In Home Assistant, open this TV’s Android TV Remote integration, choose Configure, and add the apps you use; they’ll appear here to launch.' : 'Nothing here.'}</div>`
    : `<div class="blist">${items}</div>${kids.length > BROWSE_LIMIT ? `<p class="hint">Showing the first ${BROWSE_LIMIT} of ${kids.length}.</p>` : ''}`;
  const here = node && node.can_play && s.stack.length ? `<button class="chip accent" data-act="bplay" data-v="-1">${icon('play')}Play all</button>` : '';
  return `<div class="sheet-h">${s.stack.length ? `<button class="iconbtn" data-act="bback" aria-label="Back">${icon('back')}</button>` : `<span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('library')}</span>`}
      <div style="min-width:0"><h2>${esc(title)}</h2><span>${esc(crumbs.length > 1 ? crumbs.slice(0, -1).join(' › ') + ' · ' : '')}Plays on ${esc(e.name)}</span></div><span class="end" style="display:flex;gap:8px">${here}${closePlayerSheet}</span></div>
    ${sources.length > 1 ? `<div class="seg bsrc" role="tablist">${sources.map(x => `<button data-act="bsource" data-v="${esc(x.id)}" role="tab" aria-pressed="${x.id === s.via}">${esc(x.label)}</button>`).join('')}</div>` : ''}
    <div class="bbody">${body}</div>`;
}
