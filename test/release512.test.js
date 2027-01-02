// 5.1.2: no native drag of artwork (a touch lockup on Android), Home's Device tiles → Small, and the screen saver's Now playing.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cleanSaver, saverPatch, nowPlayingLines, nowPlayingIds, defaultSaver, NOW_PLAYING_MAX} from '../src/core/saver.js';
import {artworkSheet} from '../src/ui/media.js';
import {CSS} from '../src/ui/styles.js';

const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('artwork and images never start a native drag; Home Assistant cards keep theirs', () => {
  assert.match(artworkSheet({picture: '/a.jpg', title: 'T'}, {hassUrl: u => u}), /<img class="art-big"[^>]*draggable="false"/);
  for (const m of src('ui/mediapage.js').matchAll(/<img [^>]*>/g)) assert.match(m[0], /draggable="false"/, m[0]);
  assert.match(CSS, /\.pg :is\(img,a\)\{-webkit-user-drag:none;-webkit-touch-callout:none\}/);
  assert.match(CSS, /\.pg \.ha-host :is\(img,a\)\{-webkit-user-drag:auto/);
  const index = src('index.js');
  assert.match(index, /addEventListener\('dragstart', ev => \{ if \(!ev\.target\.closest\?\.\('\.ha-host'\)\) ev\.preventDefault\(\); \}\)/);
  assert.match(index, /addEventListener\('pointercancel', \(\) => this\._cancel\(\)\)/, 'a drag that did start still ends the press');
});

test('Home’s Device tiles: Small is the room panel’s small tile in more columns; Auto and Large are as before', () => {
  const home = src('ui/home.js');
  assert.match(home, /\['compact', 'Small'\], \['standard', 'Large'\]/);
  assert.match(home, /ts === 'compact' \? ' dt-s ts-s'/);
  assert.match(CSS, /\.roomcard \.tiles\.ts-s\{grid-auto-rows:minmax\(68px,max-content\)!important;gap:8px;grid-template-columns:repeat\(auto-fill,minmax\(140px,1fr\)\)!important\}/);
  assert.match(CSS, /\.roomcard \.tiles\.ts-s \.tile\{height:auto;min-height:68px\}/);
});

test('Now playing: saved only once chosen, cleaned, toggled, and capped', () => {
  assert.equal('nowPlaying' in cleanSaver(defaultSaver()), false, 'a saver from before 5.1.2 reads back as it was');
  assert.deepEqual(nowPlayingIds(undefined), []);
  const s = cleanSaver({...defaultSaver(), nowPlaying: ['media_player.den_tv', 'light.lamp', 'media_player.den_tv', 7, 'media_player.Bad Id']});
  assert.deepEqual(s.nowPlaying, ['media_player.den_tv']);
  const two = saverPatch(s, 'np', {v: 'media_player.bedroom_sonos'});
  assert.deepEqual(two.nowPlaying, ['media_player.den_tv', 'media_player.bedroom_sonos'], 'any number, in the order chosen');
  const none = saverPatch(saverPatch(two, 'np', {v: 'media_player.den_tv'}), 'np', {v: 'media_player.bedroom_sonos'});
  assert.equal('nowPlaying' in none, false, 'none chosen: nothing saved');
  assert.deepEqual(saverPatch(s, 'np', {v: 'switch.x'}), s, 'only media players');
  const many = cleanSaver({nowPlaying: Array.from({length: 30}, (_, i) => `media_player.p${i}`)});
  assert.equal(many.nowPlaying.length, NOW_PLAYING_MAX);
  assert.equal(cleanSaver({...two, kind: 'pixel'}).nowPlaying.length, 2, 'other changes keep the players');
});

test('Now playing lines: each chosen player that plays, with graceful fallbacks, and nothing when none plays', () => {
  const st = (state, a = {}) => ({state, attributes: {friendly_name: 'Player', ...a}});
  const states = {
    'media_player.bedroom_sonos': st('playing', {friendly_name: 'Bedroom Sonos', media_title: 'Song', media_artist: 'Band'}),
    'media_player.bedroom_tv': st('playing', {friendly_name: 'Bedroom TV', app_name: 'Netflix'}),
    'media_player.den': st('playing', {friendly_name: 'Den'}),
    'media_player.radio': st('playing', {friendly_name: 'Radio', media_title: 'News', media_artist: 'news'}),
    'media_player.kitchen': st('paused', {media_title: 'Old'}),
    'media_player.off': st('off'), 'media_player.gone': st('unavailable'),
  };
  const ids = Object.keys(states).concat('media_player.missing');
  assert.deepEqual(nowPlayingLines(ids, states, (id, n) => `Room · ${n}`), [
    {id: 'media_player.bedroom_sonos', where: 'Room · Bedroom Sonos', title: 'Song', by: 'Band'},
    {id: 'media_player.bedroom_tv', where: 'Room · Bedroom TV', title: 'Netflix', by: ''},
    {id: 'media_player.den', where: 'Room · Den', title: 'Playing', by: ''},
    {id: 'media_player.radio', where: 'Room · Radio', title: 'News', by: ''},
  ]);
  assert.deepEqual(nowPlayingLines(['media_player.kitchen', 'media_player.off'], states), []);
  assert.deepEqual(nowPlayingLines([], states), []);
  assert.deepEqual(nowPlayingLines(['media_player.x'], undefined), []);
});

import {amLegacy} from '../src/ui/actionmenu.js';
test('an older menu’s list is tidied row by row; something that isn’t a row is never swallowed into the row before it', () => {
  const rows = '<div class="actions-list"><button class="gn" data-act="home-room-open"><span class="st"></span>Change<span>Room</span></button><button class="gn" data-act="home-arrange"><span class="st"></span>Move<span>On Home</span></button></div>';
  const tidy = amLegacy(rows);
  assert.match(tidy, /am-grp[^>]*>[^]*Change[^]*<\/div><\/div><div class="am-sec">[^]*Move/, 'Controls, then Organization');
  const mixed = '<div class="actions-list"><button class="gn" data-act="a"><span class="st"></span>A</button><div class="seg"><button data-act="b">B</button></div><button class="gn" data-act="c"><span class="st"></span>C</button></div>';
  assert.ok(amLegacy(mixed).startsWith(mixed), 'left as it was, its control and every row kept');
  assert.match(src('ui/home.js'), /\$\{id === 'room' \? roomTileSeg\(ctx\) : ''\}\n    <div class="actions-list">/, 'the room card’s Device tiles sit above its rows');
});
