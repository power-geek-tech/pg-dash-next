// Media Favorites (5.1 Media redesign): music, shows and apps saved from a player's media browser or its list of sources, shown on
// the Media page's shelf and played on players chosen each time. They're content, not devices: Home's favorites (favorites.js)
// are a separate list and never change here. Kept in the household data (profiles.js), so every display signed in as this Home
// Assistant user shares them, as Announcements' speaker sets are. No DOM.
//
// Nothing is guessed. A favorite only plays where PG Dash can tell it will:
//  - an item from a media browser keeps the integration it came from (platform), the exact copy it was browsed through (origin),
//    and its config entry. It plays on that copy, and on other players of the same integration and config entry only when that
//    integration's library is one library for all its players (LIBRARY_SHARED: Music Assistant, Sonos, Plex…). Anywhere else it
//    needs checking: PG Dash browses that player's own library and offers it only if the same item is there.
//  - an app or input (a source) plays where a player's own source list names it, and is opened with that player's exact name for it.
// Several players: one group when the integration groups them (so they play in step), otherwise each on its own, said so first.

import {MP} from './actions.js';

export const MFAV_MAX = 40;
/** Integrations whose library (and so an item's id) is the same for all of one config entry's players. */
export const LIBRARY_SHARED = new Set(['music_assistant', 'mass', 'sonos', 'plex', 'jellyfin', 'emby', 'squeezebox']);
const MX_LABELS = {music_assistant: 'Music Assistant', mass: 'Music Assistant', sonos: 'Sonos', plex: 'Plex', jellyfin: 'Jellyfin', emby: 'Emby', squeezebox: 'Squeezebox',
  androidtv_remote: 'Android TV Remote', androidtv: 'Android TV', pg_android_tv_ultimate: 'PG Android TV Ultimate', roku: 'Roku', apple_tv: 'Apple TV', cast: 'Cast', spotify: 'Spotify', kodi: 'Kodi', webostv: 'LG webOS', samsungtv: 'Samsung', braviatv: 'Sony Bravia', dlna_dmr: 'DLNA'};
export const platformLabel = p => MX_LABELS[p] || (p ? p.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase()) : 'its library');

const MX_APP_CLASSES = new Set(['app', 'apps']);
const MX_KIND = {playlist: 'Playlist', album: 'Album', artist: 'Artist', track: 'Song', music: 'Music', podcast: 'Podcast', channel: 'Station', url: 'Station',
  movie: 'Movie', episode: 'Episode', season: 'Season', tv_show: 'TV show', video: 'Video', app: 'TV app', apps: 'TV app', directory: 'Folder', image: 'Pictures'};
/** An app opens; everything else plays. */
export const favIsApp = f => f.kind === 'source' || MX_APP_CLASSES.has(f.mclass);
export const favVerb = f => (favIsApp(f) ? 'Open' : 'Play');
export const favKind = f => (f.kind === 'source' ? (/tv|hdmi|input|game|antenna|cable|av\b/i.test(f.source) ? 'Input' : 'TV app') : MX_KIND[f.mclass] || 'Media');
export const favTitle = f => f.name || f.title;

const mxTxt = (v, n = 200) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);
const mxIsPlayer = v => typeof v === 'string' && /^media_player\.[\w]+$/.test(v);
/** Artwork kept for good: an address on the web or the home network, or one of Home Assistant's own paths, never with a signature or token in it (those expire; HA paths are signed when shown). */
export function keepArt(url) {
  const u = mxTxt(url, 1000);
  if (!u || /[?&](authSig|token|access_token)=/.test(u)) return null;
  return /^https?:\/\/[^\s'"()<>]+$/.test(u) || /^\/(local|api\/image\/serve|media)\/[^\s'"()<>]*$/.test(u) ? u : null;
}

/** The saved list, cleaned: bad entries dropped, duplicates (the same item from the same place) kept once. */
export function cleanFavs(list) {
  const out = [], keys = new Set();
  for (const f of Array.isArray(list) ? list : []) {
    const kind = f?.kind === 'source' ? 'source' : f?.kind === 'media' ? 'media' : null, id = mxTxt(f?.id, 40), title = mxTxt(f?.title);
    if (!kind || !id || !title || !/^[\w-]+$/.test(id)) continue;
    const base = {id, kind, title, name: mxTxt(f.name, 60), art: keepArt(f.art), thumb: keepArt(f.thumb), platform: mxTxt(f.platform, 60), origin: mxIsPlayer(f.origin) ? f.origin : null,
      last: Array.isArray(f.last) ? [...new Set(f.last.filter(mxIsPlayer))].slice(0, 12) : []};
    const fav = kind === 'source' ? {...base, source: mxTxt(f.source, 120)} : {...base, cid: mxTxt(f.cid, 2000), ctype: mxTxt(f.ctype, 120), mclass: mxTxt(f.mclass, 40), entry: mxTxt(f.entry, 80)};
    if (kind === 'source' ? !fav.source : !fav.cid || !fav.ctype || !fav.platform || !fav.origin) continue;
    const k = favKey(fav);
    if (keys.has(k)) continue;
    keys.add(k); out.push(fav);
    if (out.length >= MFAV_MAX) break;
  }
  return out;
}

/** What makes two favorites the same: the same item from the same library, or the same app or input by name. */
export const favKey = f => (f.kind === 'source' ? `s|${f.source.toLowerCase()}` : `m|${f.platform}|${LIBRARY_SHARED.has(f.platform) && f.entry ? f.entry : f.origin}|${f.cid}`);

const mxNewId = (now, list) => { let n = now.toString(36); while (list.some(f => f.id === n)) n += 'x'; return n; };

/** A browsed item as a favorite: `via` is the copy it was browsed through ({id, platform, entry}). Null for one that can't play. */
export function favFromBrowse(item, via, {now = Date.now(), list = []} = {}) {
  if (!item?.can_play || !item.media_content_id || !item.media_content_type || !via?.id || !via.platform) return null;
  return {id: mxNewId(now, list), kind: 'media', title: mxTxt(item.title) || 'Untitled', name: null, art: null, thumb: keepArt(item.thumbnail), platform: via.platform, origin: via.id,
    entry: via.entry || null, cid: String(item.media_content_id), ctype: String(item.media_content_type), mclass: mxTxt(item.media_class, 40), last: [via.id]};
}
/** An app or input from a player's source list as a favorite. */
export function favFromSource(name, e, {now = Date.now(), list = []} = {}) {
  const source = mxTxt(name, 120);
  return source ? {id: mxNewId(now, list), kind: 'source', title: source, name: null, art: null, thumb: null, platform: e?.platform || null, origin: e?.id || null, source, last: e?.id ? [e.id] : []} : null;
}

/** Whether `fav` (by favKey) is saved, and the saved one. */
export const favFind = (list, fav) => (fav ? (list || []).find(x => favKey(x) === favKey(fav)) || null : null);

/** The list with `fav` added (at the end) or, when it's there already, taken out: {list, on, full}. */
export function favToggle(list, fav) {
  const now = cleanFavs(list), had = favFind(now, fav);
  if (had) return {list: now.filter(x => x !== had), on: false, full: false};
  if (now.length >= MFAV_MAX) return {list: now, on: false, full: true};
  return {list: [...now, fav], on: true, full: false};
}
export const favRemove = (list, id) => cleanFavs(list).filter(f => f.id !== id);
export const favRename = (list, id, name) => cleanFavs(list).map(f => (f.id === id ? {...f, name: mxTxt(name, 60) && mxTxt(name, 60) !== f.title ? mxTxt(name, 60) : null} : f));
export const favSetArt = (list, id, url) => cleanFavs(list).map(f => (f.id === id ? {...f, art: keepArt(url)} : f));
export const favRemember = (list, id, ids) => cleanFavs(list).map(f => (f.id === id ? {...f, last: [...new Set(ids)].slice(0, 12)} : f));
/** One place earlier (-1) or later (+1) on the shelf. */
export function favMove(list, id, by) {
  const now = cleanFavs(list), i = now.findIndex(f => f.id === id), j = i + by;
  if (i < 0 || j < 0 || j >= now.length) return now;
  const next = [...now];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

// ── Where a favorite can play ──────────────────────────────────────────────────────────

const mxCopies = e => (e?.copies?.length ? e.copies : e ? [{id: e.id, platform: e.platform, features: e.features, available: e.available, entry: e.entry, inputs: e.inputs}] : []);
const mxBrowsePlay = c => c.available && (c.features & MP.playMedia);

/**
 * Each player, and whether `fav` can play there: {e, status: 'ok' | 'check' | 'no', copy (the entity it's sent to), value (a
 * source's exact name), why}. 'check' means the same integration with its own library: browse it to be sure (checkedIn()).
 * `checked` holds what those lookups found (copy id → true or false).
 */
export function favTargets(fav, players, checked = {}) {
  return players.filter(Boolean).map(e => {
    if (!e.available) return {e, status: 'no', why: 'Isn’t responding'};
    if (fav.kind === 'source') {
      const want = fav.source.toLowerCase();
      for (const c of mxCopies(e)) {
        const name = (c.inputs || []).find(n => n.toLowerCase() === want);
        if (c.available && name && c.features & MP.source) return {e, status: 'ok', copy: c.id, value: name, why: `${name} is in its list of sources`};
      }
      return {e, status: 'no', why: ['off', 'standby'].includes(e.state) ? `${fav.source} isn’t in its source list (it may list more once it’s on)` : `${fav.source} isn’t in its source list`};
    }
    const same = mxCopies(e).filter(c => c.platform === fav.platform && mxBrowsePlay(c));
    if (!same.length) return {e, status: 'no', why: `Can’t play ${platformLabel(fav.platform)} items`};
    const origin = same.find(c => c.id === fav.origin);
    if (origin) return {e, status: 'ok', copy: origin.id, why: 'Where it was saved'};
    const shared = LIBRARY_SHARED.has(fav.platform) && fav.entry && same.find(c => c.entry === fav.entry);
    if (shared) return {e, status: 'ok', copy: shared.id, why: `Same ${platformLabel(fav.platform)} library`};
    const looked = same.find(c => checked[c.id] === true);
    if (looked) return {e, status: 'ok', copy: looked.id, why: `Found in its ${platformLabel(fav.platform)} library`};
    const todo = same.find(c => checked[c.id] == null && c.features & MP.browse);
    if (todo) return {e, status: 'check', copy: todo.id, why: 'Checking its library…'};
    return {e, status: 'no', why: `Not in its ${platformLabel(fav.platform)} library`};
  });
}

/** Does a browse result (a folder and its items) hold this favorite's item? One level, as a player's own library shows it. */
export function checkedIn(fav, node) {
  const has = x => x && x.can_play && String(x.media_content_id) === fav.cid;
  return has(node) || (node?.children || []).some(has);
}

/**
 * What to send, as steps run one after another so a failure can be told apart: [{ids (the players it's for), calls, what}].
 * `picks`: favTargets() entries with status 'ok', in the order chosen. An off player that can turn on is turned on first.
 * Media for more than one player: one group where every player's copy groups through the favorite's integration (joined to the
 * first, then played once on it); otherwise each plays on its own. A player already in a chosen player's group isn't sent it twice.
 */
export function favPlan(fav, picks, m) {
  const on = t => (['off', 'standby'].includes(t.e.state) && t.e.features & MP.on ? [{domain: 'media_player', service: 'turn_on', data: {entity_id: t.e.id}}] : []);
  if (fav.kind === 'source') return {together: false, steps: picks.map(t => ({ids: [t.e.id], what: t.e.name, calls: [...on(t), {domain: 'media_player', service: 'select_source', data: {entity_id: t.copy, source: t.value}}]}))};
  const play = copy => ({domain: 'media_player', service: 'play_media', data: {entity_id: copy, media_content_id: fav.cid, media_content_type: fav.ctype}});
  // Skip one already playing together with an earlier pick: the group gets it through its leader.
  const own = [], covered = [];
  for (const t of picks) (own.some(o => (o.e.group || []).includes(t.e.id)) ? covered : own).push(t);
  const copyOf = t => mxCopies(t.e).find(c => c.id === t.copy);
  const groupable = own.length > 1 && own.every(t => copyOf(t)?.features & MP.group);
  if (groupable) {
    const [lead, ...rest] = own;
    // Each player is turned on by a step of its own, so one that fails is left out of the group (`join` lists who it joins, by id)
    // and the rest still play. The leader's play reaches everyone who joined.
    return {together: true, covered: covered.map(t => t.e.id), steps: [
      ...own.filter(t => on(t).length).map(t => ({ids: [t.e.id], prep: true, calls: on(t)})),
      {ids: rest.map(t => t.e.id), join: rest.map(t => ({id: t.e.id, copy: t.copy})), calls: [{domain: 'media_player', service: 'join', data: {entity_id: lead.copy, group_members: rest.map(t => t.copy)}}]},
      {ids: own.map(t => t.e.id), lead: lead.e.id, calls: [play(lead.copy)]}]};
  }
  return {together: false, covered: covered.map(t => t.e.id), steps: own.map(t => ({ids: [t.e.id], what: t.e.name, calls: [...on(t), play(t.copy)]}))};
}

/**
 * Sends a plan's steps in order, one service call at a time. A player that failed an earlier step is left out of the join, and
 * the leader's play then reaches only those that joined. `send(domain, service, data)` is Home Assistant's callService.
 * Returns [{ok, ids, error}], one for each step sent.
 */
export async function favRun(plan, send) {
  const failed = new Set(), out = [];
  for (const step of plan.steps) {
    let calls = step.calls, ids = step.ids;
    if (step.join) {
      const keep = step.join.filter(j => !failed.has(j.id));
      if (!keep.length) continue;
      ids = keep.map(j => j.id);
      calls = [{...calls[0], data: {...calls[0].data, group_members: keep.map(j => j.copy)}}];
    }
    if (step.lead) {
      if (failed.has(step.lead)) { out.push({ok: false, ids: step.ids.filter(id => !failed.has(id)), error: 'its group leader couldn’t start'}); continue; }
      ids = step.ids.filter(id => !failed.has(id));
    }
    try { for (const c of calls) await send(c.domain, c.service, c.data); out.push({ok: true, ids}); }
    catch (err) { for (const id of ids) failed.add(id); out.push({ok: false, ids, error: err?.message || String(err?.code || err || 'Home Assistant said no')}); }
  }
  return out;
}

/** The result's words: "Playing on Kitchen and Office" or "Opened on 1 of 2 · Bedroom TV: it said no". */
export function favResult(fav, results, nameOf) {
  const ok = [...new Set(results.filter(r => r.ok).flatMap(r => r.ids))], bad = results.filter(r => !r.ok);
  const badIds = new Set(bad.flatMap(r => r.ids)), done = ok.filter(id => !badIds.has(id)), all = [...new Set(results.flatMap(r => r.ids))];
  const list = ids => { const n = ids.map(nameOf); return n.length <= 2 ? n.join(' and ') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; };
  const verb = favIsApp(fav) ? 'Opened' : 'Playing';
  if (!bad.length) return {ok: true, text: `${verb} ${favTitle(fav)} on ${list(done)}`};
  if (!done.length) return {ok: false, text: `Couldn’t ${favVerb(fav).toLowerCase()} ${favTitle(fav)} · ${bad[0].error || 'Home Assistant said no'}`};
  return {ok: false, partial: true, text: `${verb} on ${done.length} of ${all.length} · ${list([...badIds])}: ${bad[0].error || 'Home Assistant said no'}`};
}
