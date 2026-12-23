// 3.1.0, punch list 76: a voice for typed announcements, per display, and one per alarm. Sent with each message (hannounce/say's
// tts_entity, language and tts_options.voice); HA-nnounce's own house voice is never changed. The voices come from each engine.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cleanVoice, voiceData, readEngines, readVoices, pickLanguage, voiceSpot, voiceWord, readInfo} from '../src/core/announce.js';
import {cleanAlarm, alarmAutomation} from '../src/core/alarms.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {renderAnnounce, annVoiceSheet, annSettings} from '../src/ui/announce.js';

const V = {engine: 'tts.piper', language: 'en-GB', voice: 'en_GB-alba-medium', name: 'Alba'};
const INFO = readInfo({speakers: [{entity_id: 'media_player.kitchen', name: 'Kitchen', area: 'Kitchen', area_id: 'kitchen', available: true}],
  defaults: {volume: 60, chime: 'none', max_duration: 60}, chimes: ['none'], quiet: {}, tts: {available: true, engine: 'tts.cloud'}});
const ENGINES = readEngines({providers: [
  {engine_id: 'tts.cloud', supported_languages: ['en-US', 'en-GB', 'de-DE']},
  {engine_id: 'tts.piper', name: 'Piper', supported_languages: ['en-GB', 'en-US']},
  {engine_id: 'google_translate', name: 'Google Translate', supported_languages: ['en', 'de']},
  {engine_id: 'tts.old', supported_languages: ['en'], deprecated: true},
]}, {'tts.cloud': {attributes: {friendly_name: 'Home Assistant Cloud'}}});
const ctx = ({p = {}, ...over} = {}) => ({now: new Date(1e12), annInstalled: true, annCan: 'insecure', annSets: [], ann: {status: 'ready', info: INFO}, user: {is_admin: false}, hassLang: 'en', country: 'GB',
  annTts: {status: 'ready', engines: ENGINES, voices: {}}, annTargetN: 1, ...over, p: {...defaultProfile('x'), ...p}});

test('a voice is kept per display, starts as the house voice, and survives an update', () => {
  assert.equal(defaultProfile('x').announceVoice, null);
  assert.deepEqual(normalizeProfile({...defaultProfile('x'), announceVoice: V}).announceVoice, V);
  assert.equal(normalizeProfile({...defaultProfile('x'), announceVoice: {engine: 'bad id!', voice: 'x'}}).announceVoice, null);
  assert.equal(cleanVoice({engine: 'tts.piper'}), null);   // neither a language nor a voice: the house voice
  assert.deepEqual(cleanVoice({engine: 'google_translate', language: 'de'}), {engine: 'google_translate', language: 'de', voice: null, name: ''});
});

test('a message carries the voice; the house voice adds nothing, so HA-nnounce uses its own', () => {
  assert.deepEqual(voiceData(null), {});
  assert.deepEqual(voiceData(V), {tts_entity: 'tts.piper', language: 'en-GB', tts_options: {voice: 'en_GB-alba-medium'}});
  assert.deepEqual(voiceData({engine: 'google_translate', language: 'de'}), {tts_entity: 'google_translate', language: 'de'});
  assert.equal(voiceWord(null), 'House voice');
  assert.equal(voiceWord(V), 'Alba');
});

test('engines and voices as Home Assistant lists them; the language closest to the display', () => {
  assert.deepEqual(ENGINES.map(e => [e.id, e.name]), [['tts.cloud', 'Home Assistant Cloud'], ['tts.piper', 'Piper'], ['google_translate', 'Google Translate']]);
  assert.deepEqual(readVoices({voices: [{voice_id: 'a', name: 'Ann'}, {voice_id: ''}, {voice_id: 'b'}]}), [{id: 'a', name: 'Ann'}, {id: 'b', name: 'b'}]);
  assert.deepEqual(readVoices({voices: null}), []);
  assert.equal(pickLanguage(['en-US', 'en-GB'], 'en', 'GB'), 'en-GB');
  assert.equal(pickLanguage(['en-US', 'en-GB'], 'en-us'), 'en-US');
  assert.equal(pickLanguage(['de', 'en'], 'en-AU'), 'en');
  assert.equal(pickLanguage(['de-DE'], 'fr'), 'de-DE');
  assert.equal(pickLanguage(['en_GB', 'en_US'], 'en-US'), 'en_US');   // Piper's way
  assert.equal(pickLanguage(['en', 'en-us', 'en-uk'], 'en-US'), 'en-us');
  assert.equal(INFO.ttsEngine, 'tts.cloud');
  assert.deepEqual(voiceSpot(ENGINES, {}, 'tts.cloud', 'en', 'GB'), {eng: ENGINES[0], lang: 'en-GB', key: 'tts.cloud|en-GB'});
  assert.equal(voiceSpot(ENGINES, {engine: 'tts.piper', language: 'en-US'}, 'tts.cloud', 'en').key, 'tts.piper|en-US');
});

test('the page offers the voice with a typed message only; Settings shows it and leaves the house voice to HA-nnounce', () => {
  const text = renderAnnounce(ctx({p: {announceVoice: V, announceLast: {kind: 'pick', ids: ['media_player.kitchen']}}}));
  assert.match(text, /data-act="ann-voice"[^>]*>.*Alba/);
  assert.match(renderAnnounce(ctx()), /data-act="ann-voice"[^>]*>.*House voice/);
  const voice = renderAnnounce(ctx({annCan: 'voice', p: {announceMode: 'voice'}}));
  assert.doesNotMatch(voice, /data-act="ann-voice"/);
  const set = annSettings(ctx(), {setCard: (t, b) => `<h3>${t}</h3>${b}`, pageCard: () => '', setRow: (l, v) => `<b>${l}</b>${v}`});
  assert.match(set, /Voice for typed messages.*House voice/);
  assert.match(set, /Read out by Home Assistant Cloud, in the house voice set in its options/);
  assert.match(set, /An administrator changes these/);
});

test('the popup: house voice, engines, languages, voices with a play button; an engine with no voices', () => {
  const s = {type: 'ann-voice', engine: 'tts.piper', language: 'en-GB'};
  const loading = annVoiceSheet(ctx(), s);
  assert.match(loading, /House voice/);
  assert.match(loading, /Asking Piper for its voices/);
  const ready = annVoiceSheet(ctx({p: {announceVoice: V}, annTts: {status: 'ready', engines: ENGINES, voices: {'tts.piper|en-GB': [{id: 'en_GB-alba-medium', name: 'Alba'}, {id: 'b', name: 'Bob'}]}}}), s);
  assert.match(ready, /class="ann-prow ann-vrow sel"><button class="ann-pmain" data-act="ann-voice-pick" data-engine="tts.piper" data-lang="en-GB" data-voice="en_GB-alba-medium"/);
  assert.match(ready, /data-act="ann-voice-test"/);
  assert.match(ready, /data-ann-vlang/);
  assert.match(ready, /isn’t changed here/);
  const gt = annVoiceSheet(ctx({annTts: {status: 'ready', engines: ENGINES, voices: {'google_translate|en': []}}}), {type: 'ann-voice', engine: 'google_translate'});
  assert.match(gt, /no voices to choose from, so it can’t be picked here/);
  assert.doesNotMatch(gt, /data-engine="google_translate"/);
  const none = annVoiceSheet(ctx({annTargetN: 0}), s);
  assert.match(none, /Tick a speaker on the page to hear a voice/);
});

test('an alarm keeps its own voice, and its automation reads it out in that voice', () => {
  const base = {id: 'a1', time: '06:30', speakers: ['media_player.kitchen']};
  assert.equal(cleanAlarm(base).voice, null);
  const a = cleanAlarm({...base, voice: V});
  assert.deepEqual(a.voice, V);
  const find = x => { let hit; JSON.stringify(alarmAutomation(x), (k, v) => { if (v?.action === 'hannounce.announce') hit = v; return v; }); return hit; };
  const ring = find(a);
  assert.deepEqual(ring.data, {message: 'It’s 6:30 AM.', tts_entity: 'tts.piper', language: 'en-GB', tts_options: {voice: 'en_GB-alba-medium'}});
  assert.deepEqual(find(cleanAlarm(base)).data, {message: 'It’s 6:30 AM.'});
});
