import test from 'node:test';
import assert from 'node:assert/strict';
import {readShow, bellText, venueOnHold} from '../src/core/wrestling.js';

const base = {id: '1', name: 'Fight Night #12', date: '2027-01-08', start: '2027-01-09T01:00:00Z', time_confirmed: true, kind: 'weekly'};
const g = sh => ({state: 'PRE', at: sh.at, allDay: sh.allDay, show: sh});
const now = new Date('2027-01-07T12:00:00Z');

test('Wrestling Tracker 0.5.1: a postponed show keeps its day, drops its old times and says Postponed', () => {
  const sh = readShow({...base, postponed: true, broadcast_start: '2027-01-09T01:00:00Z'});
  assert.equal(sh.bellAt, null); assert.equal(sh.airs, false); assert.equal(sh.allDay, true);
  assert.equal(venueOnHold(sh), true); assert.equal(bellText(g(sh), now), 'Postponed');
});

test('a cancelled or postponed venue: no countdown to the old bell, unless the broadcast has its own time', () => {
  const sh = readShow({...base, venue_status: 'cancelled'});
  assert.equal(venueOnHold(sh), true); assert.equal(bellText(g(sh), now), 'Venue canceled');
  const tv = readShow({...base, venue_status: 'postponed', broadcast_start: '2027-01-09T01:00:00Z'});
  assert.match(bellText(g(tv), now), /^Airs /);
  const moved = readShow({...base, venue_status: 'rescheduled'});
  assert.equal(venueOnHold(moved), false); assert.match(bellText(g(moved), now), /^Bell /);
});
