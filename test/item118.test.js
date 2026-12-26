// 3.7.0, item 118 (from solacedesigns/pg-dash-next): a radio station's "Song - Artist" title split, album, label and year from the
// player's own attributes, and the artwork full screen on a tap.
import test from 'node:test';
import assert from 'node:assert/strict';
import {radioTrack, mediaRelease} from '../src/core/model.js';
import {artworkSheet} from '../src/ui/media.js';

test('a radio title splits into song and artist, the station kept', () => {
  assert.deepEqual(radioTrack({media_content_type: 'radio', media_title: 'Heroes - David Bowie', media_artist: 'KEXP'}),
    {title: 'Heroes', artist: 'David Bowie', station: 'KEXP'});
  assert.deepEqual(radioTrack({media_content_id: 'library://radio/12', media_title: 'Song – Band', media_artist: ''}), {title: 'Song', artist: 'Band', station: null});
  assert.deepEqual(radioTrack({media_content_type: 'music', media_title: 'Heroes - David Bowie'}), {}, 'not radio');
  assert.deepEqual(radioTrack({media_content_type: 'radio', media_title: 'Jay-Z', media_artist: 'KEXP'}), {}, 'a hyphen without spaces stays');
  assert.deepEqual(radioTrack({media_content_type: 'radio', media_title: 'KEXP', media_artist: 'KEXP'}), {}, 'just the station');
});

test('release details come only from the attributes', () => {
  assert.equal(mediaRelease({}), null);
  assert.deepEqual(mediaRelease({media_album_name: ' Low ', media_record_label: '[no label]', media_release_date: '1977-01-14'}), {album: 'Low', label: '', year: '1977'});
  assert.deepEqual(mediaRelease({media_label: 'RCA', media_album_year: 1977}), {album: '', label: 'RCA', year: '1977'});
  assert.equal(mediaRelease({media_release_date: 'soon'}), null);
});

test('the artwork popup escapes what it shows', () => {
  const html = artworkSheet({picture: '/api/x?a=1', title: '<b>', artist: 'A&B'}, {hassUrl: u => u});
  assert.match(html, /class="art-big" src="\/api\/x\?a=1"/);
  assert.match(html, /&lt;b&gt;/); assert.match(html, /A&amp;B/);
  assert.match(html, /data-act="close-sheet"/);
});
