import {test} from 'node:test';
import assert from 'node:assert/strict';
import {supportCard, githubCard, KOFI_URL, PATREON_URL} from '../src/ui/settings.js';

test('About ends with a Support card linking Ko-fi and Patreon in a new tab', () => {
  const h = supportCard();
  assert.equal(KOFI_URL, 'https://ko-fi.com/powergeektech');
  assert.equal(PATREON_URL, 'https://www.patreon.com/c/powergeektech');
  for (const url of [KOFI_URL, PATREON_URL]) assert.match(h, new RegExp(`href="${url}" target="_blank" rel="noopener"`));
  const gh = githubCard();
  assert.match(gh, /Power Geek Tech<\/h3>[\s\S]*powergeektech\.net[\s\S]*PG Dash on GitHub/);
  const words = gh.replace(/<[^>]*>/g, '');   // 3.11.0: phones drop “Open on” and “a” (spans)
  assert.ok(words.indexOf('Open on GitHub') < words.indexOf('Report a bug') && words.indexOf('Report a bug') < words.indexOf('Other Apps'), 'three buttons, in order');
  assert.match(gh, /href="https:\/\/github\.com\/power-geek-tech" target="_blank" rel="noopener"[^>]*>.*Other Apps/);
});
