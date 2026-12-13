// PG Dash is in American English, with US dates, until it offers other languages (see ROADMAP.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const under = dir => fs.readdirSync(path.join(root, dir), {withFileTypes: true, recursive: true}).filter(f => f.isFile() && /\.(js|mjs|html|md|svg)$/.test(f.name))
  .map(f => path.relative(root, path.join(f.parentPath, f.name)));
const files = [...under('src'), ...under('demo'), ...under('docs'), 'README.md', 'CHANGELOG.md', 'ROADMAP.md'];
const BRITISH = /colou?r(?<!color)|\bgr[e]y(?!hound)|\bcentre|\bcentring|favourit|behaviour|neighbour|licence|catalogue|labelled|cancelled|travell|\b(recogn|organ|custom|normal|capital|summar|minim|maxim|synchron|initial|personal|priorit)is(e|ed|es|ing|ation)\b/i;

test('spelling is American', () => {
  for (const f of files) fs.readFileSync(path.join(root, f), 'utf8').split('\n').forEach((line, i) => assert.doesNotMatch(line, BRITISH, `${f}:${i + 1}`));
});

test('dates are written the US way, whatever region the device is set to', () => {
  for (const f of under('src')) assert.doesNotMatch(fs.readFileSync(path.join(root, f), 'utf8'), /toLocale(Date|Time)?String\((?!'en-US')/, f);
});
