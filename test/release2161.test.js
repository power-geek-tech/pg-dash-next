// 2.16.1 (item 7C): the build writes a probe JSON beside the main file, to test what the Marketplace installs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('dist has the theme probe for this version', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const probe = JSON.parse(fs.readFileSync(new URL('../dist/pg-dash-theme-probe.json', import.meta.url), 'utf8'));
  assert.deepEqual(probe, {probe: true, version: pkg.version});
});
