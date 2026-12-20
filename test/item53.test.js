// Punch list 53: Import's Choose file asks for text files, so an Android picker offers Files and not only the camera.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {IMPORT_ACCEPT, exportFileName} from '../src/core/transfer.js';
import {importSheet} from '../src/ui/backup.js';

test('the picker asks for JSON and text, and the type a .json file may have none of', () => {
  const types = IMPORT_ACCEPT.split(',');
  for (const t of ['.json', 'application/json', 'text/plain', 'application/octet-stream']) assert.ok(types.includes(t), t);
  assert.ok(!types.some(t => t.startsWith('image') || t === '*/*'), 'nothing that sends a picker to the camera');
  assert.match(exportFileName({name: 'Kitchen'}), /\.json$/, 'an exported file matches');
  assert.match(readFileSync(new URL('../src/index.js', import.meta.url), 'utf8'), /input\.accept = IMPORT_ACCEPT/);
});

test('the import sheet points to Paste text for a device that can’t open the file', () => {
  assert.match(importSheet({}, {}), /choose <b>Paste text<\/b>/);
});
