// 3.1.1: the efficiency audit. Work done on every redraw is done once for each set of states, dates share their formatters,
// and a removed card lets go of its microphone, sound and screen saver video.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {usDate} from '../src/core/time.js';
import {dateIn} from '../src/core/schedule.js';
import {pgDashUpdate} from '../src/core/selfupdate.js';
import {allTeams, sportsSources} from '../src/core/sports.js';
import {wrestlingTeams, wrestlingStatus} from '../src/core/wrestling.js';
import {timerList} from '../src/core/timers.js';
import {alarmPlaces} from '../src/core/alarms.js';
import {displayName} from '../src/core/names.js';

const INDEX = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');

test('usDate writes every date exactly as toLocaleDateString did, with each set of options the pages use', () => {
  const OPTS = [{weekday: 'short'}, {weekday: 'long'}, {month: 'short'}, {month: 'long'}, {month: 'short', day: 'numeric'}, {month: 'long', day: 'numeric'},
    {month: 'long', year: 'numeric'}, {weekday: 'short', month: 'numeric', day: 'numeric'}, {weekday: 'short', month: 'short', day: 'numeric'},
    {weekday: 'long', month: 'long', day: 'numeric'}, {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'}, {month: 'short', day: 'numeric', year: 'numeric'}];
  const TIME = [{hour: 'numeric', minute: '2-digit', hour12: true}, {hour: 'numeric', minute: '2-digit', hour12: false}, {hour: 'numeric', minute: '2-digit', hourCycle: 'h23'}, {hour: 'numeric', minute: '2-digit', hourCycle: 'h12'}];
  const BOTH = [{weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true}];
  for (let i = 0; i < 60; i++) {
    const d = new Date(2026, 0, 1 + i * 7, (i * 5) % 24, (i * 13) % 60);
    for (const o of OPTS) assert.equal(usDate(d, o), d.toLocaleDateString('en-US', o));
    for (const o of TIME) assert.equal(usDate(d, o), d.toLocaleTimeString('en-US', o));
    for (const o of BOTH) assert.equal(usDate(d, o), d.toLocaleString('en-US', o));
  }
  assert.equal(usDate(new Date('nope'), {weekday: 'short'}), 'Invalid Date');   // as before, not an error
  assert.equal(usDate(new Date(2026, 11, 23), {weekday: 'long'}), 'Wednesday');
});

test('dateIn still reads the day in the house’s time zone, and the browser’s own for an unknown one', () => {
  const at = new Date(Date.UTC(2026, 11, 24, 3, 0));   // 3 AM UTC on the 24th is still the 23rd in Los Angeles
  assert.deepEqual(dateIn(at, 'America/Los_Angeles'), {y: 2026, m: 12, d: 23});
  assert.deepEqual(dateIn(at, 'America/Los_Angeles'), {y: 2026, m: 12, d: 23});   // the kept formatter
  assert.deepEqual(dateIn(at, 'Asia/Tokyo'), {y: 2026, m: 12, d: 24});
  assert.deepEqual(dateIn(at, 'Not/AZone'), {y: at.getFullYear(), m: at.getMonth() + 1, d: at.getDate()});
});

/** A large home: thousands of entities that are none of these. */
function bigStates(extra = {}) {
  const st = {};
  for (let i = 0; i < 4000; i++) st[`sensor.extra_${i}`] = {entity_id: `sensor.extra_${i}`, state: '1', attributes: {friendly_name: `Extra ${i}`}};
  return {...st, ...extra};
}

test('whole-house lookups are made once for each set of states, and again for new ones', () => {
  const upd = {state: 'on', attributes: {title: 'PG Dash (Next)', installed_version: '3.1.0', latest_version: '3.1.1'}};
  const team = {state: 'PRE', attributes: {team_abbr: 'HER', opponent_abbr: 'OTT', league: 'DFL', team_name: 'Herons'}};
  const a = bigStates({'update.pg_dash_next_update': upd, 'sensor.herons': team, 'timer.kitchen': {state: 'active', attributes: {finishes_at: '2026-12-23T12:00:00Z', duration: '0:05:00'}},
    'assist_satellite.kitchen': {state: 'idle', attributes: {friendly_name: 'Kitchen Assist satellite', supported_features: 1}}});
  assert.equal(pgDashUpdate(a)[0], 'update.pg_dash_next_update');
  assert.equal(pgDashUpdate(a), pgDashUpdate(a));   // the same answer, not looked for again
  assert.deepEqual(allTeams(a).map(g => g.id), ['sensor.herons']);
  assert.deepEqual(sportsSources(a), {teams: true, wrestling: false});
  assert.deepEqual(timerList(a).map(t => t.id), ['timer.kitchen']);
  assert.deepEqual(alarmPlaces({states: a}).sats.map(s => s.name), ['Kitchen']);
  // Home Assistant's next update is a new object: what changed in it shows.
  const b = {...a, 'timer.kitchen': {state: 'idle', attributes: {}}, 'update.pg_dash_next_update': {...upd, state: 'off'}};
  delete b['sensor.herons'];
  assert.equal(pgDashUpdate(b)[1].state, 'off');
  assert.deepEqual(allTeams(b), []);
  assert.deepEqual(sportsSources(b), {teams: false, wrestling: false});
  assert.deepEqual(timerList(b), []);
  // Settings that switch a source off still work on the kept list; nothing breaks without states.
  assert.deepEqual(allTeams(a, {sportsTeamTracker: false}), []);
  assert.equal(pgDashUpdate(undefined), null);
  assert.deepEqual(allTeams(undefined), []);
  assert.deepEqual(wrestlingTeams(undefined), []);
  assert.equal(wrestlingStatus(undefined), null);
});

test('display names are kept, and still follow the room, the registry name and an alias', () => {
  const n = {friendly: 'Kitchen Kitchen Island Light', area: 'Kitchen'};
  assert.equal(displayName(n), 'Island Light');
  assert.equal(displayName(n), 'Island Light');
  assert.equal(displayName({...n, area: 'Office'}), 'Kitchen Island Light');
  assert.equal(displayName({...n, entityName: 'Pendant'}), 'Pendant');
  assert.equal(displayName({...n, override: 'Over the sink'}), 'Over the sink');
});

test('a removed card stops an alarm recording and a sound, and frees the screen saver’s video', () => {
  const gone = INDEX.slice(INDEX.indexOf('  disconnectedCallback() {'), INDEX.indexOf('  /** The live subscriptions'));
  assert.match(gone, /this\._alarmRecStop\(false\)/);
  assert.match(gone, /this\._alarmAudio\?\.pause\(\)/);
  assert.match(gone, /URL\.revokeObjectURL\(this\._svVideo\.url\)/);
  // Leaving Custom (or clearing its video) stops the decoder and frees the copy in memory too.
  const vid = INDEX.slice(INDEX.indexOf('  _clockVideo(root, id'), INDEX.indexOf('  _clockVideo(root, id') + 900);
  assert.match(vid, /if \(!id\) \{[\s\S]*v\.removeAttribute\('src'\); v\.load\(\)[\s\S]*URL\.revokeObjectURL\(this\._svVideo\.url\)[\s\S]*this\._svVideo = null/);
});

test('theme files: only the one on screen and the one before it stay in memory', async () => {
  const {createThemeFiles} = await import('../src/core/themefile.js');
  const V = '3.1.1', fetch = async url => ({ok: true, json: async () => ({id: url.match(/theme-(\w+)\.json/)[1], version: V, css: `.x{color:red}`})});
  const f = createThemeFiles({fetch, scriptUrl: 'https://ha.local/hacsfiles/pg-dash-next/pg-dash-next.js', version: V});
  const show = async id => { f.keep(id); f.load(id); await new Promise(r => setTimeout(r, 0)); };
  for (const id of ['winter', 'beach', 'lodge', 'kaiju']) await show(id);   // tried four
  assert.deepEqual(['winter', 'beach', 'lodge', 'kaiju'].map(id => f.state(id)), [undefined, undefined, 'ready', 'ready']);
  await show('lodge');   // back to the one before: still there, nothing fetched
  assert.equal(f.state('lodge'), 'ready');
  await show('winter');   // one that went comes back
  assert.equal(f.state('winter'), 'ready');
  assert.equal(f.state('kaiju'), undefined);
});

test('the bundle loses its comments, indentation and blank lines, and nothing else', async () => {
  const {leanCode} = await import('../scripts/lean.mjs');
  const src = [
    '// a comment',
    '/**',
    ' * a block',
    ' */',
    'let a = 6 / 2 / 1;   // division',
    '  const re = /\\/\\*[^*/]*\\*\\//g, s = "it\'s // not a comment", t = \'/* nor this */\';',
    'const css = `.x{color:red}   /* kept: it is the stylesheet */',
    '    .y{margin:0}',
    '',
    '  ${[1, 2].map(n => `<i>${n / 2}</i>`).join(\'\')}`;',
    'function f(x) {',
    '',
    '  return /^a/.test(x) ? x.split(/,/) : (x) / 2;',
    '}',
    'const o = {a: 1}, b = a++ / 2;   /* one line */ const c = typeof /x/;',
  ].join('\n');
  const lean = leanCode(src);
  assert.equal(lean, [
    'let a = 6 / 2 / 1;',
    'const re = /\\/\\*[^*/]*\\*\\//g, s = "it\'s // not a comment", t = \'/* nor this */\';',
    'const css = `.x{color:red}   /* kept: it is the stylesheet */',
    '    .y{margin:0}',
    '',
    '  ${[1, 2].map(n => `<i>${n / 2}</i>`).join(\'\')}`;',
    'function f(x) {',
    'return /^a/.test(x) ? x.split(/,/) : (x) / 2;',
    '}',
    'const o = {a: 1}, b = a++ / 2; const c = typeof /x/;',
  ].join('\n'));
  // The same code: what it computes doesn't change.
  const run = code => new Function(`${code}; return [a, re.source, s, t, css, f('a,b'), f(8), b, c];`)();
  assert.deepEqual(run(lean), run(src));
});
