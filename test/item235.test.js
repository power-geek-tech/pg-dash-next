// Item 235: `laundry-open` was handled twice in _act(), so Home's washer and dryer rows and chips (which pass the status
// sensor) opened Settings' laundry picker with the wrong id. Settings and Find a Device now use `laundry-edit` (the
// appliance's setup sheet); `laundry-open` is Home's alone and opens the status in Home Assistant.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('each laundry action is handled exactly once', () => {
  const idx = src('index.js');
  for (const a of ['laundry-open', 'laundry-edit', 'laundry-add', 'laundry-set', 'laundry-reset'])
    assert.equal(idx.split(`case '${a}':`).length - 1, 1, a);
  assert.match(idx, /case 'laundry-open': return this\._moreInfo\(id\)/);
  assert.match(idx, /case 'laundry-edit': this\._sheet = \{type: 'laundry'/);
});

test('Settings and Find a Device open the setup sheet; Home opens the status', () => {
  assert.match(src('ui/settings.js'), /data-act="laundry-edit"/);
  assert.match(src('ui/finder.js'), /data-act="laundry-edit"/);
  assert.doesNotMatch(src('ui/settings.js') + src('ui/finder.js'), /laundry-open/);
  assert.match(src('ui/house.js'), /data-act="laundry-open" data-id="\$\{esc\(a\.status\)\}"/);
  assert.match(src('ui/timers.js'), /data-act="laundry-open"/);
  assert.match(src('core/watching.js'), /open: 'laundry-open'/);
});
