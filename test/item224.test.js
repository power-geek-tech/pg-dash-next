// Item 224: an open ⓘ kept its 5px after the name (the row's gap had come between them) and its note starts the reference's distance
// under the row (the row's padding, then 6px), in the shared Settings styles, for rows and drill-down rows alike.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css = readFileSync(new URL('../src/ui/settings-styles.js', import.meta.url), 'utf8');

test('the ⓘ allows for the row gap, so it stays 5px after its name', () => {
  assert.match(css, /:has\(>\.pgs-help:not\(\[hidden\]\)\)>\.pgs-i\{margin-left:calc\(5px - var\(--pgs-cgap,10px\)\)/);
  assert.match(css, /\.pgs-nav\.has-i>\.pgs-i\{[^}]*margin-left:calc\(5px - var\(--pgs-cgap,10px\)\)/);
});

test('an open note starts after the row padding plus 6px', () => {
  assert.equal((css.match(/margin:calc\(var\(--pgs-rpad,10px\) \+ 6px\) 0 3px/g) || []).length, 2);
});

test('the compact layout gives its own gap and padding', () => {
  assert.match(css, /column-gap:7px;--pgs-cgap:7px;--pgs-rpad:12px/);
});
