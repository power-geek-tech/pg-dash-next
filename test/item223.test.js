// Item 223: Settings → Home Page → Gray when the lights are off had a stray line on its left (the old .sub-row border) that its
// neighbours don't have, and the approved Settings design doesn't use.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

for (const f of ['settings.js', 'tiles.js']) {
  test(`Gray when the lights are off is a plain row in ${f}, like its neighbours`, () => {
    const src = readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
    const row = src.match(/<div class="([^"]*)"><div><b>Gray when the lights are off<\/b>/);
    assert.ok(row, 'the row is there');
    assert.doesNotMatch(row[1], /sub-row/);
  });
}
