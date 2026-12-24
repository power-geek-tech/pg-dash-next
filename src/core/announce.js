// Announcements (3.0), through the HA-nnounce integration (github.com/fabioscarparo/ha-nnounce): PG Dash draws its own page and talks to
// the interfaces HA-nnounce's own card uses: WS hannounce/info (speakers, defaults, quiet hours), hannounce/say (typed text, read out by
// Home Assistant's TTS), hannounce/replay, hannounce/subscribe, and POST /api/hannounce/announce (a recording, multipart). HA-nnounce does
// the work in Home Assistant (cleanup, chime, volume set and put back, quiet hours), so PG Dash keeps no audio and changes none of its options.
// Pure parts here; the page is src/ui/announce.js and the calls are in src/index.js (_annLoad, _annSay, _annRecord).

export const ANN_SET_MAX = 20;          // saved speaker sets in a household
export const ANN_SET_IDS = 100;         // speakers in one set
export const ANN_TEXT_MAX = 1000;       // HA-nnounce's MAX_MESSAGE_LENGTH
export const ANN_REPO = 'https://github.com/fabioscarparo/ha-nnounce';
export const ANN_HACS = 'https://my.home-assistant.io/redirect/hacs_repository/?owner=fabioscarparo&repository=ha-nnounce&category=integration';
const SPEAKER_ID = /^media_player\.\w+$/;

/** Is HA-nnounce installed and set up? Its service domain is there for every user; `info` then says whether its entry loaded. */
export const hasAnnounce = hass => !!hass?.services?.hannounce;

/**
 * What this browser can do: 'voice' (microphone and recording), or why not. A microphone is only offered in a secure context: HTTPS, or a
 * page served from the device itself, as the Kiosk Satellite app does.
 */
export function micSupport({secure, media, recorder}) {
  if (!secure) return 'insecure';
  if (!media || !recorder) return 'nomic';
  return 'voice';
}
export const MIC_WHY = {
  insecure: 'Voice needs Home Assistant over HTTPS. Typed messages work everywhere.',
  nomic: 'This browser can’t record here. Typed messages still work.',
  denied: 'The microphone isn’t allowed for this page. Allow it in the browser’s or app’s settings, then try again.',
};

/** The recording format to ask for: the first one the browser can make that HA-nnounce takes. */
export function recType(isSupported) {
  for (const [type, ext] of [['audio/webm;codecs=opus', 'webm'], ['audio/ogg;codecs=opus', 'ogg'], ['audio/mp4', 'm4a'], ['audio/webm', 'webm']]) {
    try { if (isSupported(type)) return {type, ext}; } catch { /* asked in a way this browser doesn't know */ }
  }
  return {type: '', ext: 'webm'};
}

/** hannounce/info in the shape PG Dash uses; null when it isn't a reply HA-nnounce would give (it changed: say so, don't guess). */
export function readInfo(r) {
  if (!r || !Array.isArray(r.speakers) || typeof r.defaults !== 'object') return null;
  const speakers = r.speakers.filter(s => SPEAKER_ID.test(s?.entity_id)).map(s => ({
    id: s.entity_id, name: String(s.name || s.entity_id), area: s.area || null, areaId: s.area_id || null, group: !!s.group,
    platform: s.platform || '', available: s.available !== false}));
  const d = r.defaults || {}, q = r.quiet || {};
  return {
    speakers,
    defaults: {volume: Number.isFinite(+d.volume) ? +d.volume : null, chime: d.chime || 'none', maxDuration: Math.max(5, Math.min(300, +d.max_duration || 60)), setVolume: d.set_volume !== false},
    chimes: Array.isArray(r.chimes) ? r.chimes.filter(c => typeof c === 'string') : [],
    quiet: {enabled: !!q.enabled, active: !!q.active, mode: q.mode || 'cap_volume', start: q.start || null, end: q.end || null},
    tts: !!r.tts?.available,
    ttsEngine: typeof r.tts?.engine === 'string' ? r.tts.engine : null,   // the engine HA-nnounce reads typed messages with (the house voice's)
    last: r.last?.id ? r.last : null,
  };
}

/** The same speaker can be listed twice (two integrations for one device): each one carries its platform then, so the choice is clear. */
export function speakerLabel(s, all) {
  const twice = all.some(x => x !== s && x.name.toLowerCase() === s.name.toLowerCase());
  return twice && s.platform ? `${s.name} · ${s.platform.replace(/_/g, ' ')}` : s.name;
}

/**
 * HA-nnounce's speakers as this display shows them (3.0.0): a speaker hidden here with its hold menu (profile `hidden.ann`)
 * is gone from the page, its groups and what it sends to; a name given here (profile `aliases`) is used.
 */
export function annShown(info, p) {
  if (!info) return info;
  const hid = new Set((p.hidden || {}).ann || []), al = p.aliases || {};
  return {...info, speakers: info.speakers.filter(s => !hid.has(s.id)).map(s => (al[s.id] ? {...s, name: al[s.id]} : s))};
}

/**
 * Every media player Home Assistant has, not only the ones HA-nnounce offers (3.0.0): hannounce/say plays on any media player that
 * exists and is available, while HA-nnounce's own list leaves out TVs and integrations it doesn't know play audio. The extra ones
 * come after its own, in their room from the entity or its device, marked `extra`, so *Every speaker* keeps to HA-nnounce's list.
 * Players hidden or disabled in Home Assistant stay out, as everywhere else in PG Dash.
 */
export function withAllPlayers(info, states = {}, reg = {}) {
  if (!info) return info;
  const known = new Set(info.speakers.map(s => s.id)), ents = new Map((reg.entities || []).map(e => [e.entity_id, e]));
  const devs = new Map((reg.devices || []).map(d => [d.id, d])), areas = new Map((reg.areas || []).map(a => [a.area_id, a.name]));
  const extra = Object.keys(states).filter(id => SPEAKER_ID.test(id) && !known.has(id)).flatMap(id => {
    const e = ents.get(id), st = states[id];
    if (e?.hidden_by || e?.hidden || e?.disabled_by || e?.entity_category) return [];
    const areaId = e?.area_id || devs.get(e?.device_id)?.area_id || null;
    const members = st.attributes?.group_members;
    return [{id, name: String(st.attributes?.friendly_name || id.split('.')[1].replace(/_/g, ' ')), area: areaId ? areas.get(areaId) || null : null,
      areaId: areaId && areas.has(areaId) ? areaId : null, group: Array.isArray(members) && members.length > 1 && members[0] !== id,
      platform: e?.platform || '', available: st.state !== 'unavailable', extra: true}];
  });
  return extra.length ? {...info, speakers: [...info.speakers, ...extra]} : info;
}

/** The section a speaker is moved in: its room on the page (`ann:<area>`, or `ann:none`). */
export const annSection = areaId => `ann:${areaId || 'none'}`;

/** Areas with their speakers, by name, and the speakers with no area last. */
export function speakerAreas(speakers) {
  const by = new Map();
  for (const s of speakers) {
    const k = s.areaId || '';
    if (!by.has(k)) by.set(k, {id: k, name: s.area || 'No area', ids: []});
    by.get(k).ids.push(s.id);
  }
  return [...by.values()].sort((a, b) => (!a.id - !b.id) || a.name.localeCompare(b.name));
}

/** Saved speaker sets (household `announceSets`): [{id, name, ids}], names kept short, speakers unique. */
export function cleanSets(v) {
  if (!Array.isArray(v)) return [];
  const out = [], seen = new Set();
  for (const x of v) {
    const id = typeof x?.id === 'string' && /^[\w-]{1,40}$/.test(x.id) ? x.id : null, name = typeof x?.name === 'string' ? x.name.trim().slice(0, 40) : '';
    const ids = Array.isArray(x?.ids) ? [...new Set(x.ids.filter(i => typeof i === 'string' && SPEAKER_ID.test(i)))].slice(0, ANN_SET_IDS) : [];
    if (!id || !name || !ids.length || seen.has(id)) continue;
    seen.add(id); out.push({id, name, ids});
    if (out.length >= ANN_SET_MAX) break;
  }
  return out;
}

/** The last choice of speakers on a display (profile `announceLast`): {kind: all|area|set|pick, id?, ids?}, or null. */
export function cleanChoice(v) {
  if (!v || typeof v !== 'object') return null;
  if (v.kind === 'all') return {kind: 'all'};
  if ((v.kind === 'area' || v.kind === 'set') && typeof v.id === 'string' && v.id.length <= 60) return {kind: v.kind, id: v.id};
  if (v.kind === 'pick' && Array.isArray(v.ids)) { const ids = [...new Set(v.ids.filter(i => typeof i === 'string' && SPEAKER_ID.test(i)))].slice(0, ANN_SET_IDS); return ids.length ? {kind: 'pick', ids} : null; }
  return null;
}

/**
 * The speakers a choice sends to: only ones HA-nnounce offers now and that are available. `missing` counts the ones a saved set or pick
 * names that HA-nnounce no longer lists (removed, or no longer allowed in its options), so the page can say so.
 */
export function choiceTargets(choice, speakers, sets) {
  const known = new Map(speakers.map(s => [s.id, s])), ok = id => known.get(id)?.available;
  let want = [];
  if (!choice) return {ids: [], missing: 0, name: ''};
  if (choice.kind === 'all') return {ids: speakers.filter(s => s.available && !s.group && !s.extra).map(s => s.id), missing: 0, name: 'Every speaker'};
  if (choice.kind === 'area') {
    const a = speakerAreas(speakers).find(x => x.id === choice.id);
    return {ids: (a?.ids || []).filter(ok), missing: 0, name: a?.name || ''};
  }
  const set = choice.kind === 'set' ? sets.find(x => x.id === choice.id) : null;
  want = set ? set.ids : choice.ids || [];
  return {ids: want.filter(ok), missing: want.filter(id => !known.has(id)).length, name: set?.name || (want.length === 1 ? known.get(want[0])?.name || '' : `${want.length} speakers`)};
}

/** HA-nnounce's error codes in plain words. */
export function annError(code, message) {
  const words = {
    quiet_hours: 'It’s quiet hours in HA-nnounce, so nothing was played.',
    no_targets: 'None of those speakers can play it right now.',
    no_voice: 'No voice was heard in the recording. Try again a little closer to the microphone.',
    too_large: 'The recording is too long.',
    no_audio: 'Nothing was recorded.',
    audio_error: 'HA-nnounce couldn’t process the recording.',
    tts_failed: 'Home Assistant couldn’t read the message out. Check its text-to-speech settings.',
    play_failed: 'The speakers didn’t start playing it.',
    not_set_up: 'HA-nnounce isn’t set up yet. Finish it in Settings → Devices & services in Home Assistant.',
    external_https_required: 'One of those speakers needs Home Assistant’s external HTTPS address.',
    unknown_command: 'HA-nnounce has changed. Update PG Dash, or HA-nnounce, and try again.',
    bad_request: 'HA-nnounce didn’t accept the message.',
  };
  return words[code] || (message ? `HA-nnounce: ${String(message).slice(0, 160)}` : 'The announcement didn’t go out.');
}

/** How a finished announcement reads: "Sent to Kitchen and 3 more". */
export function annSentLine(ids, speakers) {
  const names = ids.map(id => speakers.find(s => s.id === id)?.name || id.split('.')[1].replace(/_/g, ' '));
  if (!names.length) return 'Sent';
  return names.length === 1 ? `Sent to ${names[0]}` : names.length === 2 ? `Sent to ${names[0]} and ${names[1]}` : `Sent to ${names[0]} and ${names.length - 1} more`;
}

/** What the page shows for quiet hours, or ''. Voice can't be sent then; text can, with Send anyway. */
export function annQuietLine(q) {
  if (!q?.active) return '';
  return q.mode === 'skip' ? 'Quiet hours: some speakers are skipped' : 'Quiet hours: volume is turned down';
}

// Voices for typed messages (3.1.0). hannounce/say and the hannounce.announce action take a text-to-speech engine, a language and
// tts_options per message; a voice there wins over HA-nnounce's own (its options' house voice), which nothing here changes. The voices
// belong to each engine: Home Assistant lists them with tts/engine/list (engines and languages) and tts/engine/voices.
const ENGINE_ID = /^[\w.-]{1,80}$/, LANG = /^[A-Za-z]{2,3}([-_][A-Za-z0-9]{2,8})*$/;
export const VOICE_SAMPLE = 'This is how typed announcements will sound.';

/** A chosen voice: {engine, language, voice, name}, or null for the house voice. `voice` is null for an engine with no voices to pick. */
export function cleanVoice(v) {
  if (!v || typeof v !== 'object' || typeof v.engine !== 'string' || !ENGINE_ID.test(v.engine)) return null;
  const language = typeof v.language === 'string' && LANG.test(v.language) ? v.language : null;
  const voice = typeof v.voice === 'string' && v.voice.length && v.voice.length <= 200 ? v.voice : null;
  if (!language && !voice) return null;
  return {engine: v.engine, language, voice, name: typeof v.name === 'string' ? v.name.slice(0, 80) : ''};
}

/** What a message carries for a voice: nothing for the house voice. */
export function voiceData(v) {
  const c = cleanVoice(v);
  if (!c) return {};
  return {tts_entity: c.engine, ...(c.language ? {language: c.language} : {}), ...(c.voice ? {tts_options: {voice: c.voice}} : {})};
}

/** tts/engine/list as [{id, name, languages}]: deprecated ones left out; a name from its entity, or the engine's own, or its id. */
export function readEngines(r, states = {}) {
  const list = Array.isArray(r?.providers) ? r.providers : [];
  return list.filter(e => typeof e?.engine_id === 'string' && ENGINE_ID.test(e.engine_id) && !e.deprecated).map(e => ({
    id: e.engine_id,
    name: String(states[e.engine_id]?.attributes?.friendly_name || e.name || e.engine_id.replace(/^tts\./, '').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())),
    languages: (Array.isArray(e.supported_languages) ? e.supported_languages : []).filter(l => typeof l === 'string' && LANG.test(l)),
  }));
}
/** tts/engine/voices as [{id, name}]; [] when the engine has none to choose. */
export const readVoices = r => (Array.isArray(r?.voices) ? r.voices.filter(v => typeof v?.voice_id === 'string' && v.voice_id).map(v => ({id: v.voice_id, name: String(v.name || v.voice_id)})) : []);

/** The engine's language closest to the display's: the same one, then the same language for its country, then any of that language. */
export function pickLanguage(langs, want, country = '') {
  if (!langs?.length) return null;
  const norm = l => l.toLowerCase().replace('_', '-'), w = norm(want || 'en'), base = w.split('-')[0], cc = (country || '').toLowerCase();
  return langs.find(l => norm(l) === w) || (cc && langs.find(l => norm(l) === `${base}-${cc}`)) || langs.find(l => norm(l).split('-')[0] === base) || langs[0];
}

/** A voice in words: "House voice", or the engine's voice name. */
export const voiceWord = v => (cleanVoice(v) ? v.name || v.voice || v.language : 'House voice');

/** Where the voice popup is: the engine shown (the one asked for, else the house one, else the first) and its language. */
export function voiceSpot(engines, s, house, want, country) {
  const eng = engines.find(e => e.id === s.engine) || engines.find(e => e.id === house) || engines[0] || null;
  if (!eng) return {eng: null, lang: null, key: ''};
  const lang = s.language && eng.languages.includes(s.language) ? s.language : pickLanguage(eng.languages, want, country);
  return {eng, lang, key: `${eng.id}|${lang || ''}`};
}

/**
 * Starting fresh (3.3.0): after this many minutes with nobody touching the display (profile `announceClear`, 0 = never), the speakers ticked
 * on the page are cleared, or set back to this display's default group (profile `announceDefault`, a household group's id).
 * New and existing displays start at 15 minutes (asked for, 2026-12-24).
 */
export const ANN_CLEAR_CHOICES = [0, 5, 15, 30, 60];
export const ANN_CLEAR_DEFAULT = 15;
export const cleanAnnClear = v => (v != null && ANN_CLEAR_CHOICES.includes(+v) ? +v : ANN_CLEAR_DEFAULT);
export const annClearLabel = m => (!m ? 'Never' : m === 60 ? '1 hour' : `${m} min`);

/**
 * What the page's speakers go back to once the display has been left alone: the default group's speakers (without the ones hidden here),
 * or nothing. `undefined` when they're already that, so nothing is saved. A default group that was deleted counts as none.
 */
export function annIdleChoice(last, def, sets, hidden = []) {
  const g = def ? sets.find(x => x.id === def) : null, ids = g ? g.ids.filter(x => !hidden.includes(x)) : [];
  const want = ids.length ? {kind: 'pick', ids} : null;
  if (!want) return last ? null : undefined;
  const now = last?.kind === 'pick' ? last.ids : null;
  return now && now.length === ids.length && ids.every(x => now.includes(x)) ? undefined : want;
}
