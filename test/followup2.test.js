// Follow-up 2: the phone's back button keeps one history entry per open level.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {backDepth, backLevel, backStep} from '../src/core/phone.js';

test('back depth counts the page, each panel and each Browse folder', () => {
  const room = {type: 'room', room: 'kitchen'};
  assert.equal(backDepth({view: 'rooms'}), 1);
  assert.equal(backDepth({view: 'rooms', sheet: room}), 2);
  assert.equal(backDepth({view: 'rooms', sheet: {type: 'history', back: room}}), 3);
  assert.equal(backDepth({view: 'media', sheet: {type: 'browse', stack: []}}), 2);
  assert.equal(backDepth({view: 'media', sheet: {type: 'browse', stack: [{}, {}]}}), 4);
  assert.equal(backDepth({view: 'home', sheet: {type: 'browse', stack: [{}], back: {type: 'player'}}}), 3);
});

test('each back step lowers the depth by exactly one', () => {
  const room = {type: 'room', room: 'kitchen'};
  const states = [
    {view: 'rooms', sheet: {type: 'history', back: room}},
    {view: 'media', sheet: {type: 'browse', stack: [{}, {}]}},
    {view: 'home', arrange: 'shortcuts'},
  ];
  const apply = (st, step) => {
    if (step === 'browse-up') return {...st, sheet: {...st.sheet, stack: st.sheet.stack.slice(0, -1)}};
    if (step === 'close-sheet') return {...st, sheet: st.sheet.back || null};
    if (step === 'end-arrange') return {...st, arrange: null};
    return {view: 'home'};
  };
  for (let st of states) {
    for (let d = backDepth(st); d > 0; d--) {
      const next = apply(st, backStep(st));
      assert.equal(backDepth(next), d - 1, JSON.stringify(st));
      st = next;
    }
    assert.equal(backStep(st), null);
  }
});

test('back level is read from PG Dash entries, older builds and rewritten dialog entries', () => {
  assert.equal(backLevel(null), 0);
  assert.equal(backLevel({}), 0);
  assert.equal(backLevel({pgDashBack: 2}), 2);
  assert.equal(backLevel({pgDashBack: true}), 1);
  // Home Assistant's more-info dialog rewrites the entry below its own and keeps the old state, or not.
  assert.equal(backLevel({dialog: 'ha-more-info-dialog', open: false, oldState: {pgDashBack: 3}}), 3);
  assert.equal(backLevel({dialog: 'ha-more-info-dialog', open: false, oldState: null}), null);
  assert.equal(backLevel({dialog: 'ha-more-info-dialog', open: true}), null);
  // Home Assistant 2026.12: its dialog's own entry, and PG Dash's entry under it (level kept, marked opensDialog).
  assert.equal(backLevel({dialog: 'ha-more-info-dialog'}), null);
  assert.equal(backLevel({pgDashBack: 2, opensDialog: true}), 2);
});
