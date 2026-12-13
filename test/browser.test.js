import {test} from 'node:test';
import assert from 'node:assert/strict';
import {browserInfo} from '../src/core/browser.js';

const FIRE = 'Mozilla/5.0 (Linux; Android 17; KFTRWI Build/CP2A.260605.016; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/155.0.8059.39 Safari/537.36';
const OLD_WV = 'Mozilla/5.0 (Linux; Android 11; Tablet; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/111.0.5563.116 Safari/537.36';

test('Android WebView versions are read from the user agent or client hints', () => {
  assert.deepEqual(browserInfo(FIRE), {name: 'Android WebView', version: 155});
  assert.deepEqual(browserInfo('', {brands: [{brand: 'Android WebView', version: '138'}, {brand: 'Chromium', version: '138'}]}), {name: 'Android WebView', version: 138});
  assert.deepEqual(browserInfo(OLD_WV), {name: 'Android WebView', version: 111});
});

test('desktop browsers are named', () => {
  assert.deepEqual(browserInfo('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36'), {name: 'Chrome', version: 137});
  assert.equal(browserInfo('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36 Edg/150.0.0.0').name, 'Edge');
  assert.deepEqual(browserInfo('Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0'), {name: 'Firefox', version: 140});
  assert.deepEqual(browserInfo('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'), {name: 'Safari', version: 18});
});
