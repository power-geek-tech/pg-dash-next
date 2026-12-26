// 3.7.4: a phone's Speakers & TVs card, hidden, is offered again once it has players; a phone's shortcuts past six go in pages that swipe.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {hidePatch, HOME_CARDS} from '../src/core/arrange.js';
import {hasCard, shortcutsCard, PHONE_SC_PAGE} from '../src/ui/home.js';

const s = (state, attributes = {}) => ({state, attributes});
const states = {'media_player.den_speaker': s('idle', {friendly_name: 'Den Speaker', supported_features: 1 | 16384})};
for (let i = 1; i <= 14; i++) states[`scene.mood_${i}`] = s('2026-12-20T09:00:00Z', {friendly_name: `Mood ${i}`});
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(states).map(entity_id => ({entity_id, area_id: 'den'})), states});
const prof = (p = {}) => normalizeProfile({...defaultProfile('d'), room: null, ...p});
const ctx = (p, name = 'phone') => ({m, p, layout: {name}, now: new Date(2026, 11, 20, 9, 0), use24: false, arrange: null, events: [], states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, timers: []});

test('a phone counts its Speakers & TVs card by its players, hidden or not, so Add a card can offer it again', () => {
  const chosen = prof({roomPlayers: {'': ['media_player.den_speaker']}});
  const hidden = {...chosen, ...hidePatch(chosen, HOME_CARDS, 'card.media', true)};
  assert.equal(hasCard(ctx(chosen), 'media'), true);
  assert.equal(hasCard(ctx(hidden), 'media'), true);
  assert.equal(hasCard(ctx(prof()), 'media'), false);   // none chosen: nothing to show
});

test('a phone shows its shortcuts six to a page, with a dot for each page', () => {
  const ids = Object.keys(states).filter(id => id.startsWith('scene.'));
  const html = shortcutsCard(ctx(prof({shortcuts: ids})));
  assert.equal(PHONE_SC_PAGE, 6);
  assert.equal((html.match(/class="shortcuts sc-page"/g) || []).length, 3);
  assert.equal((html.match(/class="sc-dot"/g) || []).length, 3);
  assert.match(html, /data-act="sc-page" data-v="0" aria-label="Page 1 of 3" aria-current="true"/);
  assert.equal((html.split('sc-page"')[1].match(/data-act="run"/g) || []).length, 6);
  assert.match(shortcutsCard({...ctx(prof({shortcuts: ids})), scPage: 2}), /data-v="2" aria-label="Page 3 of 3" aria-current/);
});

test('six or fewer shortcuts, a tablet, or arranging: one grid, no pages', () => {
  const ids = Object.keys(states).filter(id => id.startsWith('scene.'));
  assert.doesNotMatch(shortcutsCard(ctx(prof({shortcuts: ids.slice(0, 6)}))), /sc-pages/);
  assert.doesNotMatch(shortcutsCard(ctx(prof({shortcuts: ids}), 'portrait')), /sc-pages/);
  assert.doesNotMatch(shortcutsCard({...ctx(prof({shortcuts: ids})), arrange: 'shortcuts'}), /sc-pages/);
});
