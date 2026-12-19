// 2.24.0: Auto mode follows Home Assistant's sun (sun.sun): light from sunrise, dark from sunset.
import test from 'node:test';
import assert from 'node:assert/strict';
import {modeNow} from '../src/core/schedule.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {buildModel} from '../src/core/model.js';
import {renderSettings} from '../src/ui/settings.js';

const sun = state => ({'sun.sun': {state, attributes: {}}});

test('Auto: light while the sun is up, dark once it sets, whatever Home Assistant’s own mode says', () => {
  assert.equal(modeNow('auto', sun('above_horizon'), false), 'light');
  assert.equal(modeNow('auto', sun('above_horizon'), true), 'light');
  assert.equal(modeNow('auto', sun('below_horizon'), false), 'dark');
  assert.equal(modeNow('auto', sun('below_horizon'), undefined), 'dark');
});

test('without sun.sun, or while it’s unknown, Auto follows Home Assistant’s dark mode as before', () => {
  for (const states of [{}, sun('unavailable'), undefined]) {
    assert.equal(modeNow('auto', states, false), 'light');
    assert.equal(modeNow('auto', states, true), 'dark');
    assert.equal(modeNow('auto', states, undefined), 'dark');
  }
});

test('Dark and Light stay as chosen, sun or not', () => {
  assert.equal(modeNow('dark', sun('above_horizon'), false), 'dark');
  assert.equal(modeNow('light', sun('below_horizon'), true), 'light');
});

test('Settings → Appearance says what Auto does here', () => {
  const m = buildModel({areas: [], entities: [], states: {}});
  const look = states => renderSettings({m, p: normalizeProfile({...defaultProfile('d'), skin: 'flat', theme: 'auto'}), now: new Date(), use24: false, section: 'look', layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: [], bday: [], themeFile: () => 'ready'});
  assert.match(look(sun('above_horizon')), /light from sunrise and dark from sunset/);
  assert.match(look({}), /follows Home Assistant’s dark mode/);
});

test('a new display starts on Auto, so it follows the sun from the first day', () => {
  assert.equal(defaultProfile('d').theme, 'auto');
  assert.equal(normalizeProfile({...defaultProfile('d'), theme: 'nonsense'}).theme, 'auto');
});
