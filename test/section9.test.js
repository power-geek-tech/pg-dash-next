// Section 9: the voice assistant microphone on Home. It finds this display's Kiosk Satellite "VS Mute" switch,
// shows green when listening, red and slashed when muted, and unavailable (with what's needed) otherwise.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findMuteSwitch, micState, muteMicCalls, micLabel} from '../src/core/voice.js';
import {micButton} from '../src/ui/home.js';
import {micSheet} from '../src/ui/sheets.js';

const sw = (state, name = 'Wall Tablet VS Mute', stamp = '2026-03-02T15:00:00Z') => ({state, attributes: {friendly_name: name}, last_updated: stamp});
function tablet({mute = 'on', devName = 'Wall Tablet', userName = null, entityId = 'switch.wall_tablet_vs_mute'} = {}) {
  return {
    kiosk: true, kioskName: 'Wall Tablet', kioskChecked: true,
    devices: [{id: 'd1', name: userName || devName, rawName: devName}, {id: 'd2', name: 'Hall Display', rawName: 'Hall Display'}],
    entities: [{entity_id: entityId, device_id: 'd1', name: 'VS Mute'}, {entity_id: 'switch.wall_tablet_vs_chimes', device_id: 'd1', name: 'VS Chimes'},
      {entity_id: 'switch.hall_display_vs_mute', device_id: 'd2', name: 'VS Mute'}],
    states: {[entityId]: sw(mute), 'switch.wall_tablet_vs_chimes': sw('on'), 'switch.hall_display_vs_mute': sw('off', 'Hall Display VS Mute')},
  };
}

test('finds this display’s own mute switch by its Kiosk Satellite device, not another display’s', () => {
  assert.equal(findMuteSwitch(tablet()), 'switch.wall_tablet_vs_mute');
  // renamed in HA (name_by_user) or a renamed entity id still match through the device
  assert.equal(findMuteSwitch(tablet({userName: 'Bedroom Tablet'})), 'switch.wall_tablet_vs_mute');
  assert.equal(findMuteSwitch(tablet({entityId: 'switch.bedside_mic'})), 'switch.bedside_mic');
  // without registries: friendly name, then the default entity id
  const t = tablet();
  assert.equal(findMuteSwitch({kioskName: 'Wall Tablet', states: t.states}), 'switch.wall_tablet_vs_mute');
  assert.equal(findMuteSwitch({kioskName: 'Wall Tablet', states: {'switch.wall_tablet_vs_mute': {state: 'on', attributes: {}}}}), 'switch.wall_tablet_vs_mute');
  assert.equal(findMuteSwitch({...t, kioskName: 'Garage Tablet'}), null);
});

test('state follows the switch: on is muted, off is listening, anything else is unavailable', () => {
  assert.equal(micState(tablet({mute: 'on'})).status, 'muted');
  assert.equal(micState(tablet({mute: 'off'})).status, 'live');
  const down = micState(tablet({mute: 'unavailable'}));
  assert.equal(down.status, 'unavailable');
  assert.match(down.why, /isn't connected/);
  assert.equal(down.entity, 'switch.wall_tablet_vs_mute');
});

test('a change made outside PG Dash shows on the next state update', () => {
  const t = tablet({mute: 'off'});
  assert.equal(micState(t).status, 'live');
  t.states['switch.wall_tablet_vs_mute'] = sw('on', undefined, '2026-03-02T15:01:00Z');   // muted in HA or on the tablet
  assert.equal(micState(t).status, 'muted');
});

test('a tap shows at once, then HA’s state wins once it changes or the wait runs out', () => {
  const t = tablet({mute: 'off'}), stamp = t.states['switch.wall_tablet_vs_mute'].last_updated;
  assert.equal(micState({...t, pending: {muted: true, until: Date.now() + 5000, stamp}}).status, 'muted');
  assert.equal(micState({...t, pending: {muted: true, until: Date.now() - 1, stamp}}).status, 'live');   // never confirmed
  t.states['switch.wall_tablet_vs_mute'] = sw('off', undefined, '2026-03-02T15:00:03Z');                  // HA answered: still on
  assert.equal(micState({...t, pending: {muted: true, until: Date.now() + 5000, stamp}}).status, 'live');
  assert.deepEqual(muteMicCalls('switch.wall_tablet_vs_mute', true), [{domain: 'switch', service: 'turn_on', data: {entity_id: 'switch.wall_tablet_vs_mute'}}]);
  assert.deepEqual(muteMicCalls('switch.wall_tablet_vs_mute', false), [{domain: 'switch', service: 'turn_off', data: {entity_id: 'switch.wall_tablet_vs_mute'}}]);
});

test('a display without Kiosk Satellite has no button; one that can’t reach its switch says what’s needed', () => {
  assert.equal(micState({kiosk: false, states: {}}).status, 'none');
  assert.equal(micButton(micState({kiosk: false, states: {}})), '');
  assert.equal(micState({kiosk: true, kioskName: null, kioskChecked: false, states: {}}).status, 'none');   // still asking the app
  assert.match(micState({kiosk: true, kioskName: null, kioskChecked: true, states: {}}).fix, /reports its device name/);
  const none = micState({kiosk: true, kioskName: 'Garage Tablet', kioskChecked: true, devices: [], entities: [], states: {}});
  assert.equal(none.status, 'unavailable');
  assert.match(none.why, /no voice mute switch for “Garage Tablet”/);
  assert.match(none.fix, /ESPHome/);
  assert.match(none.fix, /VS Mute/);
});

test('the button: green mic, red slashed mic, gray slashed mic; its label says what a tap does', () => {
  const live = micButton(micState(tablet({mute: 'off'}))), muted = micButton(micState(tablet({mute: 'on'}))), na = micButton(micState({kiosk: true, kioskName: 'Garage Tablet', kioskChecked: true, states: {}}));
  assert.match(live, /class="iconbtn vmic mic-on"/);
  assert.match(live, /aria-label="Mute microphone"/);
  assert.match(muted, /class="iconbtn vmic mic-off"/);
  assert.match(muted, /aria-label="Unmute microphone"/);
  assert.match(na, /class="iconbtn vmic mic-na"/);
  assert.match(na, /aria-label="Microphone unavailable"/);
  assert.ok(muted.includes('m3 3 18 18') && na.includes('m3 3 18 18') && !live.includes('m3 3 18 18'), 'muted and unavailable are slashed');
  assert.equal(micLabel({status: 'live'}), 'Mute microphone');
});

test('the unavailable panel says why and what to do; once available it offers the toggle', () => {
  const na = micSheet(micState({kiosk: true, kioskName: 'Garage Tablet', kioskChecked: true, states: {}}));
  assert.match(na, /Microphone unavailable/);
  assert.match(na, /no voice mute switch/);
  assert.ok(!na.includes('data-act="mic"'));
  const ok = micSheet(micState(tablet({mute: 'on'})));
  assert.match(ok, /Microphone muted/);
  assert.match(ok, /data-act="mic">Unmute microphone/);
});
