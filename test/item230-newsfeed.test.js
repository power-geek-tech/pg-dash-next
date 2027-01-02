// 5.0, item 230: PG News Feed, the calendar ticker grown into a household news crawl. On by default, with the ticker's calendars carried
// over once; headlines only through Home Assistant (the owner's choice, 2027-01-01); never on a phone or a Mini display.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderDeep} from './settings-pages.js';
import {ha as house} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {resolveLayout} from '../src/core/layout.js';
import {cleanFeed, feedDefault, feedItems, feedText, feedLink, feedKind, allFeeds, feedHeadlines, deviceNews, defaultWhen, feedShows, removedName, FEED_CATS, FEED_STALE_MS} from '../src/core/newsfeed.js';
import {feedCellInner, feedItemSheet, FEED_CSS} from '../src/ui/newsfeed.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {isLockedAct, isLockedHold} from '../src/core/lock.js';

const NOW = new Date(2026, 11, 30, 19, 42);   // a Wednesday evening
const at = (d, h, min = 0) => new Date(2026, 11, 30 + d, h, min);
const ev = (title, start, extra = {}) => ({key: `calendar.family|${title}|x`, title, start, end: new Date(+start + 3600e3), calendarId: 'calendar.family', color: '#3fae7a', ...extra});
const feed = (patch = {}) => ({...feedDefault(), ...patch});
const items = (f, src = {}) => feedItems(f, {now: NOW, use24: false, ...src});
const keys = list => list.map(x => x.key);

test('on for a new display, and an existing display gets it once, with the ticker’s own calendars; after that its choice stands', () => {
  const d = defaultProfile('d', 'kitchen');
  assert.equal(d.feed.on, true);
  assert.deepEqual(d.feed.devices, [], 'no devices until chosen');
  assert.deepEqual(d.feed.feeds, [], 'no feeds until chosen: nobody is subscribed to anything');
  const {feed: _none, ...older} = d;
  assert.deepEqual(normalizeProfile({...older, ticker: {on: true, cals: ['calendar.school']}}).feed.cals, ['calendar.school'], 'the ticker’s calendars come along');
  assert.equal(normalizeProfile({...older, ticker: {on: false, cals: null}}).feed.on, true, 'on even where the ticker was off');
  const off = normalizeProfile({...d, feed: {...d.feed, on: false}});
  assert.equal(normalizeProfile(structuredClone(off)).feed.on, false, 'turned off stays off');
  assert.deepEqual(normalizeProfile(structuredClone(off)), off, 'repeatable');
  assert.deepEqual(normalizeProfile({...older, ticker: {on: true, cals: ['calendar.school']}}).ticker, {on: true, cals: ['calendar.school']}, 'the ticker’s own setting is kept for an older version');
});

test('a damaged saved feed is cleaned, never trusted', () => {
  const f = cleanFeed({on: 'yes', speed: 'warp', cats: {rss: false, bogus: false}, cals: ['calendar.a', 'nope', 7], devices: [{id: 'light.a', when: 'sometimes'}, {id: 'light.a'}, {id: '<x>'}], feeds: ['event.news', 'bad id'], removed: ['ent:light.a', 'other:1', 5], battery: 900});
  assert.equal(f.on, true); assert.equal(f.speed, 'normal'); assert.equal(f.cats.rss, false); assert.equal(f.cats.time, true); assert.ok(!('bogus' in f.cats));
  assert.deepEqual(f.cals, ['calendar.a']); assert.deepEqual(f.devices, [{id: 'light.a', when: 'on'}]); assert.deepEqual(f.feeds, ['event.news']);
  assert.deepEqual(f.removed, ['ent:light.a']); assert.equal(f.battery, 50);
  assert.deepEqual(Object.keys(cleanFeed(null).cats), FEED_CATS);
});

test('the example: time, weather, an open door, a chore, a live score and tomorrow’s dinner; alerts and live games first', () => {
  const list = items(feed(), {
    weather: {entity: {id: 'weather.home', state: 'partlycloudy', temperature: 48.4}, hi: 52, lo: 40}, weatherLabel: () => 'Partly cloudy', weatherIcon: () => 'cloudsun',
    issues: [{key: 'open:binary_sensor.front', severity: 'warn', title: 'Front door open', detail: 'Open for 6 min', entities: ['binary_sensor.front']}, {key: 'common-lights', severity: 'info', title: '2 lights on', entities: ['light.a']}],
    chores: [{person: {id: 'person.leo', short: 'Leo'}, rows: [{uid: 'u1', summary: 'Take out trash'}, {uid: 'u2', summary: 'Feed the cat', done: true}]}], choresList: 'todo.chores',
    games: [{id: 'sensor.panthers', state: 'IN', team: {name: 'Panthers', score: 24}, opp: {name: 'Falcons', score: 17}, clock: 'Q4'}], gameStatus: g => g.clock,
    events: [ev('Family dinner', at(1, 18))],
  });
  assert.deepEqual(list.map(x => x.kind), ['alert', 'live', 'time', 'weather', 'event', 'chore']);
  const by = k => list.find(x => x.kind === k);
  assert.equal(by('time').lead, '7:42 PM'); assert.match(by('time').text, /Wednesday, December 30/);
  assert.equal(by('weather').lead, '48°'); assert.equal(by('weather').text, 'Partly cloudy · H 52° L 40°');
  assert.equal(by('alert').lead, 'Front door open'); assert.deepEqual(by('alert').tap, {act: 'more', id: 'binary_sensor.front'});
  assert.equal(by('live').lead, 'Panthers 24, Falcons 17'); assert.equal(by('live').text, 'Q4'); assert.deepEqual(by('live').tap, {act: 'team-open', id: 'sensor.panthers'});
  assert.equal(by('chore').lead, 'Leo'); assert.equal(by('chore').text, 'Take out trash', 'done chores drop off'); assert.deepEqual(by('chore').tap, {act: 'fam-item', id: 'todo.chores', uid: 'u1'});
  assert.equal(by('event').lead, 'Tomorrow 6:00 PM'); assert.deepEqual(by('event').tap, {act: 'cal-event', v: 'calendar.family|Family dinner|x'});
  assert.ok(!list.some(x => x.lead === '2 lights on'), 'routine states don’t flood it');
  assert.equal(new Set(keys(list)).size, list.length, 'each item has its own key');
});

test('off categories aren’t read, and removal leaves out just what was removed; safety alarms always show', () => {
  const src = {issues: [{key: 'safety:binary_sensor.smoke', severity: 'bad', title: 'Smoke detected', detail: 'Hall', entities: ['binary_sensor.smoke']}, {key: 'garage:cover.garage', severity: 'warn', title: 'Garage open', entities: ['cover.garage']}],
    events: [ev('Swim', at(0, 20), {uid: 'swim', rid: '20261230'}), ev('Dentist', at(1, 9), {uid: 'den'})]};
  const none = Object.fromEntries(FEED_CATS.map(c => [c, false]));
  assert.deepEqual(items(feed({cats: none}), src).map(x => x.kind), ['safety']);
  assert.deepEqual(items(feed({on: false}), src), [], 'the feed off: nothing at all');
  const rm = items(feed({removed: ['ent:cover.garage', 'ent:binary_sensor.smoke', 'evs:calendar.family|swim']}), src);
  assert.ok(rm.some(x => x.kind === 'safety')); assert.ok(!rm.some(x => x.key === 'alert:garage:cover.garage'));
  assert.deepEqual(rm.filter(x => x.kind === 'event').map(x => x.text), ['Dentist'], 'every time a repeating event comes round');
  const swim = items(feed(), src).find(x => x.text === 'Swim'), dent = items(feed(), src).find(x => x.text === 'Dentist');
  assert.deepEqual(swim.hold, ['ev:calendar.family|Swim|x', 'evs:calendar.family|swim'], 'a repeating event: this one, or every time');
  assert.deepEqual(dent.hold, ['ev:calendar.family|Dentist|x'], 'a one-off: just it');
  assert.equal(removedName('evs:calendar.family|swim', {events: [ev('Swim', at(0, 20), {uid: 'swim'})]}).name, 'Swim');
});

test('chosen devices show only while they’re news, by a rule that fits them', () => {
  assert.equal(defaultWhen('lock.front'), 'unlocked'); assert.equal(defaultWhen('cover.garage'), 'open'); assert.equal(defaultWhen('light.den'), 'on');
  assert.equal(defaultWhen('sensor.phone_battery', {attributes: {device_class: 'battery'}}), 'low'); assert.equal(defaultWhen('sensor.temp'), 'always');
  assert.equal(deviceNews({state: 'on'}, 'on'), true); assert.equal(deviceNews({state: 'off'}, 'on'), false);
  assert.equal(deviceNews({state: 'unlocked'}, 'unlocked'), true); assert.equal(deviceNews({state: 'locked'}, 'unlocked'), false);
  assert.equal(deviceNews({state: '12'}, 'low', 20), true); assert.equal(deviceNews({state: '64'}, 'low', 20), false);
  for (const s of ['unavailable', 'unknown']) assert.equal(deviceNews({state: s}, 'always'), false, `${s} never shows`);
  const states = {'light.den': {state: 'on', attributes: {friendly_name: 'Den lamp'}}, 'lock.front': {state: 'locked', attributes: {}}};
  const list = items(feed({devices: [{id: 'light.den', when: 'on'}, {id: 'lock.front', when: 'unlocked'}, {id: 'light.gone', when: 'on'}]}), {states, readingText: s => s.state});
  assert.deepEqual(list.filter(x => x.kind === 'device').map(x => [x.lead, x.text]), [['Den lamp', 'On']]);
});

test('headlines come from Home Assistant’s Feedreader and Feedparser only, as text, fresh, with safe links', () => {
  assert.equal(feedText('<p>Storm <b>warning</b> &amp; floods</p><script>alert(1)</script>'), 'Storm warning & floods');
  assert.equal(feedText('A &lt;b&gt; B &#8217; C &#x2014; D'), 'A B ’ C — D', 'an escaped tag is still not a tag');
  assert.equal(feedText('x'.repeat(300), 20).length, 20);
  assert.equal(feedLink('javascript:alert(1)'), null); assert.equal(feedLink('data:text/html,hi'), null); assert.equal(feedLink('https://news.example/a?b=1'), 'https://news.example/a?b=1');
  const reader = {state: new Date(+NOW - 3600e3).toISOString(), attributes: {event_types: ['feedreader'], event_type: 'feedreader', title: 'Local news &amp; weather', link: 'https://news.example/1', friendly_name: 'Example News'}};
  const parser = {state: '3', attributes: {friendly_name: 'Tech', entries: [{title: 'One', link: 'https://t.example/1', published: new Date(+NOW - 60e3).toISOString()}, {title: 'Old', link: 'https://t.example/0', published: new Date(+NOW - FEED_STALE_MS - 1).toISOString()}, {title: 'Two', link: 'javascript:x'}]}};
  assert.equal(feedKind('event.news', reader), 'feedreader'); assert.equal(feedKind('sensor.tech', parser), 'feedparser'); assert.equal(feedKind('event.doorbell', {attributes: {event_types: ['ring']}}), null);
  assert.deepEqual(allFeeds({'event.news': reader, 'sensor.tech': parser, 'light.x': {state: 'on', attributes: {}}}).map(x => x.id), ['event.news', 'sensor.tech']);
  assert.deepEqual(feedHeadlines('sensor.tech', parser, +NOW).map(h => [h.title, h.link]), [['One', 'https://t.example/1'], ['Two', null]], 'old ones drop; a bad link is no link');
  assert.deepEqual(feedHeadlines('event.news', {...reader, state: 'unavailable'}, +NOW), [], 'a dead feed shows nothing, and nothing else is affected');
  const states = {'event.news': reader, 'sensor.tech': parser};
  assert.deepEqual(items(feed(), {states}).filter(x => x.kind === 'rss'), [], 'nothing until a feed is chosen');
  const list = items(feed({feeds: ['event.news', 'sensor.tech']}), {states}).filter(x => x.kind === 'rss');
  assert.deepEqual(list.map(x => [x.lead, x.text]), [['Example News', 'Local news & weather'], ['Tech', 'One'], ['Tech', 'Two']]);
  assert.deepEqual(list[0].tap, {href: 'https://news.example/1'}); assert.equal(list[2].tap, null);
  const html = feedCellInner(list[0]);
  assert.match(html, /<a [^>]*href="https:\/\/news\.example\/1" target="_blank" rel="noopener noreferrer"/);
  assert.match(feedCellInner({...list[1], text: '<img src=x onerror=alert(1)>'}), /&lt;img src=x/, 'escaped as it’s drawn, too');
});

test('not on a phone or a Mini display, nor in Clock Mode or setup', () => {
  assert.equal(feedShows(resolveLayout({width: 1280, height: 800})), true);
  assert.equal(feedShows(resolveLayout({width: 800, height: 1280})), true, 'a portrait tablet');
  assert.equal(feedShows(resolveLayout({width: 390, height: 844})), false, 'a phone');
  assert.equal(feedShows({name: 'mini'}), false);
  assert.equal(feedShows({name: 'compact', tiny: true}), false);
  assert.match(FEED_CSS, /\.pg\[data-clock\] #ticker-root,\.pg\[data-setup\] #ticker-root\{display:none\}/);
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /f\?\.on && feedShows\(L\) && !this\._setup && !this\._lesson/);
});

test('the crawl: transform only through one animation, no CSS keyframe loop, no per-frame script; it stops when it should', () => {
  const ui = readFileSync(new URL('../src/ui/newsfeed.js', import.meta.url), 'utf8');
  assert.match(ui, /this\.run\.animate\(\[\{transform: 'translateX\(0px\)'\}/);
  assert.doesNotMatch(ui, /requestAnimationFrame/);
  assert.doesNotMatch(FEED_CSS, /@keyframes tkrun/);
  assert.match(FEED_CSS, /@keyframes tkin\{from\{opacity:0\}to\{opacity:1\}\}/);
  assert.match(ui, /\(this\.mode === 'scroll' && pg\.dataset\.motion !== 'on'\) \|\| pg\.hasAttribute\('data-sheet'\) \|\| pg\.hasAttribute\('data-clock'\)/, 'stepping isn’t held by its own stillness');
  assert.match(ui, /document\.hidden/);
  assert.match(ui, /this\.anim\.currentTime = \(pos - w\) \/ this\.speed \* 1000/, 'a cell leaving steps the track back by its own width');
});

test('holding an item: Remove from dashboard, and hiding its kind; a safety alarm leaves only by its own sensor (257); all of it waits for the interface lock', () => {
  const list = items(feed(), {events: [ev('Swim', at(0, 20), {uid: 'swim', rid: 'r'})], issues: [{key: 'safety:binary_sensor.co', severity: 'bad', title: 'Carbon monoxide detected', detail: 'Basement', entities: ['binary_sensor.co']}]});
  const e = list.find(x => x.kind === 'event');
  const sheet = feedItemSheet({feedItems: list}, e.key);
  assert.match(sheet, /data-act="feed-remove" data-v="ev:calendar\.family\|Swim\|x"/);
  assert.match(sheet, /Remove every time it repeats/);
  assert.match(sheet, /data-act="feed-cat-off" data-v="calendar"/);
  assert.match(sheet, /nothing changes in Home Assistant/);
  const safety = feedItemSheet({feedItems: list}, list.find(x => x.kind === 'safety').key);
  assert.doesNotMatch(safety, /feed-cat-off/, 'never its whole kind');
  assert.match(safety, /data-act="feed-remove" data-v="safe:binary_sensor\.co"/, '257: only this sensor, by its own key');
  assert.equal(feedItemSheet({feedItems: list}, 'gone'), '');
  assert.ok(isLockedHold(`feed:${e.key}`));
  for (const a of ['feed-remove', 'feed-cat-off', 'feed-set', 'feed-cat', 'feed-cals', 'feed-cal', 'feed-dev', 'feed-dev-add', 'feed-dev-when', 'feed-rss', 'feed-restore', 'feed-restore-all']) assert.ok(isLockedAct(a), a);
});

test('Settings → Layout & Pages → News Feed: its switch, speed, each kind, and pages for calendars, devices, feeds and what’s removed', () => {
  const ha = {...house, states: {...house.states, 'calendar.family': {state: 'off', attributes: {friendly_name: 'Family'}}, 'event.news': {state: '2026-12-30T10:00:00Z', attributes: {event_types: ['feedreader'], friendly_name: 'Example News'}}}};
  const m = buildModel(ha), prof = patch => normalizeProfile({...defaultProfile('d', 'kitchen'), ...patch});
  const set = (p, layout = resolveLayout({width: 1280, height: 800})) => renderDeep({m, p, section: 'navigation', layout, household: {hidden: []}, states: ha.states, synced: true, version: '9.9.9'});
  const on = set(prof({}));
  assert.match(on, /data-act="set-sub" data-v="feed"/);
  assert.match(on, /data-act="feed-set" data-k="on" data-v="false"[^>]*aria-checked="true"/);
  for (const c of FEED_CATS) assert.match(on, new RegExp(`data-act="feed-cat" data-k="${c}"`), c);
  assert.match(on, /data-act="feed-set" data-k="speed"/);
  assert.match(on, /data-act="feed-rss" data-v="event\.news"[^>]*aria-checked="false"/, 'a feed Home Assistant reads, not chosen');
  assert.match(on, /feedreader/i);
  const rssRow = name => on.match(new RegExp(`<b>${name}</b>[\\s\\S]*?</div></div>`))?.[0] || '';
  assert.match(rssRow('Feedreader'), /^<b>Feedreader<\/b><span>Built into Home Assistant/, 'set up: no Not set up');
  assert.match(rssRow('Feedreader'), /href="https:\/\/www\.home-assistant\.io\/integrations\/feedreader\/"[\s\S]*Documentation[\s\S]*config_flow_start\/\?domain=feedreader"[\s\S]*Add to Home Assistant/);
  assert.match(rssRow('Feedparser'), /Not installed · From HACS[\s\S]*href="https:\/\/github\.com\/custom-components\/feedparser"[\s\S]*owner=custom-components&amp;repository=feedparser&amp;category=integration/);
  assert.doesNotMatch(on, /feed-callout/, 'a feed is there: no callout');
  const bare = renderDeep({m: buildModel(house), p: prof({}), section: 'navigation', layout: resolveLayout({width: 1280, height: 800}), household: {hidden: []}, states: house.states, synced: true, version: '9.9.9'});
  assert.match(bare, /class="pgs-callout" data-key="feed-callout"/);
  assert.match(bare, /<b>Feedreader<\/b><span>Not set up · /);
  assert.match(on, /data-act="feed-dev-add"/);
  assert.match(on, /Nothing removed/);
  const rm = set(prof({feed: {...feedDefault(), removed: ['chore:take out trash']}}));
  assert.match(rm, /data-act="feed-restore" data-v="chore:take out trash"/);
  assert.match(set(prof({}), resolveLayout({width: 390, height: 844})), /On · not on this display/);
  assert.match(set(prof({feed: {...feedDefault(), on: false}})), /data-act="feed-set" data-k="on" data-v="true"/);
});

test('it exports, and an import keeps only the calendars, devices and feeds this house has', () => {
  const p = normalizeProfile({...defaultProfile('d', 'kitchen'), feed: {...feedDefault(), cals: ['calendar.school'], devices: [{id: 'light.den', when: 'on'}, {id: 'lock.front', when: 'unlocked'}], feeds: ['event.news', 'sensor.gone']}});
  const file = readSettings(exportSettings(p)).file;
  assert.deepEqual(file.settings.feed.feeds, ['event.news', 'sensor.gone']);
  const has = {area: () => true, entity: id => !['calendar.school', 'lock.front', 'sensor.gone'].includes(id)};
  const got = planImport(file, normalizeProfile(defaultProfile('x', 'kitchen')), has).profile.feed;
  assert.equal(got.cals, null, 'none of its calendars here: Same as Home');
  assert.deepEqual(got.devices, [{id: 'light.den', when: 'on'}]); assert.deepEqual(got.feeds, ['event.news']);
});

test('on by default in 5.0, for new displays and existing ones, whatever the ticker was; a display that turns it off stays off', () => {
  assert.equal(defaultProfile('new').feed.on, true, 'a new display');
  for (const preset of ['house', 'bedroom', 'kid', 'guest']) assert.equal(normalizeProfile({...defaultProfile('p'), preset}).feed.on, true, preset);
  const old = {...defaultProfile('old')}; delete old.feed;   // saved by 4.x: no feed key at all
  assert.equal(normalizeProfile({...old, ticker: {on: false}}).feed.on, true, 'the ticker was off');
  assert.equal(normalizeProfile({...old, ticker: {on: true, cals: ['calendar.family']}}).feed.on, true, 'the ticker was on');
  assert.deepEqual(normalizeProfile({...old, ticker: {on: true, cals: ['calendar.family']}}).feed.cals, ['calendar.family'], 'its calendars carried over');
  assert.equal(normalizeProfile(old).feed.on, true, 'no ticker saved either');
  assert.equal(normalizeProfile({...old, feed: 'junk'}).feed.on, true, 'an unreadable value');
  assert.equal(normalizeProfile({...old, feed: {on: false}}).feed.on, false, 'a choice made in 5.0 stands');
  assert.equal(normalizeProfile(normalizeProfile({...old, feed: {on: false}})).feed.on, false, 'and keeps standing');
  // a 4.x backup restored on 5.0 has no feed: the display keeps its own, on
  const j = JSON.parse(exportSettings(old, {version: '4.0.4'})); for (const g of Object.values(j)) if (g && typeof g === 'object') delete g.feed;
  assert.doesNotMatch(JSON.stringify(j), /"feed"/, 'a file as 4.x wrote it: no feed');
  const file = readSettings(JSON.stringify(j)).file;
  const plan = planImport(file, defaultProfile('here'), {area: () => true, entity: () => true});
  assert.equal(normalizeProfile(plan.profile).feed.on, true, 'a 4.x backup restored');
  const off = planImport(readSettings(exportSettings(normalizeProfile({...old, feed: {on: false}}))).file, defaultProfile('here'), {area: () => true, entity: () => true});
  assert.equal(normalizeProfile(off.profile).feed.on, false, 'a 5.0 backup with it off restores off');
});
