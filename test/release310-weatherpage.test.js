// 3.1.0, item 80: Weather gets a page of its own, Home's weather popup is the basics with Show More, and the dock shows the temperature.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultProfile, normalizeProfile, enabledPages, PAGES, SERVICES, PRESETS} from '../src/core/profiles.js';
import {weatherSheet, renderWeather, wxChart} from '../src/ui/weather.js';
import {PAGE_TILES} from '../src/core/cardreg.js';

const now = new Date(2026, 11, 23, 9);
const hourly = Array.from({length: 30}, (_, i) => ({datetime: new Date(+now + i * 3600e3).toISOString(), temperature: 30 + (i % 8), condition: 'cloudy', precipitation_probability: i > 4 && i < 9 ? 40 : 0}));
const daily = Array.from({length: 8}, (_, i) => ({datetime: new Date(+now + i * 864e5).toISOString(), temperature: 40 + i, templow: 28 + i, condition: 'rainy'}));
const states = {'weather.home': {state: 'cloudy', attributes: {friendly_name: 'Home', temperature: 34, humidity: 71, wind_speed: 9, wind_bearing: 300, wind_speed_unit: 'mph', supported_features: 3}}};
const ctx = (services, more = {}) => ({states, now, use24: false, forecast: {hourly, daily}, p: {...defaultProfile('d'), services}, weather: {entity: {id: 'weather.home', temperature: 34}}, ...more});

test('Weather is a page of its own, after Climate, with the cloud-and-sun icon and a tile', () => {
  assert.ok(SERVICES.includes('weather'));
  const keys = PAGES.map(([k]) => k);
  assert.equal(keys.indexOf('weather'), keys.indexOf('climate') + 1);
  assert.deepEqual(PAGES.find(([k]) => k === 'weather'), ['weather', 'Weather', 'cloudsun']);
  assert.equal(PAGE_TILES.weather, 'weather');
  assert.ok(defaultProfile('d').services.includes('weather'), 'on for new displays');
  assert.ok(PRESETS.kid.services.includes('weather') && !PRESETS.guest.services.includes('weather'));
});

test('updating: on once for displays that show Climate, off for those that don’t, and a later Off stands', () => {
  const old = services => normalizeProfile({...defaultProfile('d'), navV: 5, services});
  assert.ok(old(['climate', 'media']).services.includes('weather'));
  assert.ok(!old(['media']).services.includes('weather'), 'no Climate, no Weather');
  const turnedOff = normalizeProfile({...old(['climate']), services: ['climate']});
  assert.ok(!turnedOff.services.includes('weather'), 'switched off after updating: stays off');
  assert.equal(old(['climate']).navV, 6);
});

test('a saved page order gets Weather right after Climate, not last; other pages it lacks still go last', () => {
  const p = normalizeProfile({...defaultProfile('d'), navV: 5, pageOrder: ['home', 'media', 'climate', 'rooms', 'security', 'calendar', 'tasks', 'alerts', 'vehicles', 'covers', 'sports', 'announce']});
  assert.deepEqual(p.pageOrder.slice(0, 5), ['home', 'media', 'climate', 'weather', 'rooms']);
  assert.deepEqual(enabledPages(p).map(([k]) => k).slice(0, 4), ['home', 'media', 'climate', 'weather']);
  const part = normalizeProfile({...defaultProfile('d'), pageOrder: ['security', 'home']});
  assert.deepEqual(part.pageOrder.slice(0, 3), ['security', 'home', 'rooms']);
});

test('with the page on, the popup is the basics: 12 hours, 3 days, wind and humidity, and Show More', () => {
  const html = weatherSheet(ctx([...SERVICES]), 'weather.home');
  assert.match(html, /data-act="nav" data-v="weather"[^>]*>.*Show More/);
  assert.match(html, /Next 12 hours/);
  assert.match(html, /Next 3 days/);
  assert.equal((html.match(/class="hr[ "]/g) || []).length, 12);
  assert.match(html, /Wind 9 mph NW · Humidity 71%/);
  assert.doesNotMatch(html, /class="wstats"/, 'the stat tiles are on the page');
  assert.doesNotMatch(html, /More in Home Assistant/);
});

test('with the page off on this display, the popup is the full forecast it always was, without Show More', () => {
  const html = weatherSheet(ctx(['climate']), 'weather.home');
  assert.doesNotMatch(html, /Show More/);
  assert.match(html, /class="wstats"/);
  assert.match(html, /Next 24 hours/);
  assert.match(html, /Next 7 days/);
  assert.match(html, /More in Home Assistant/);
});

test('the page: now with the stat tiles, the chart, the hours and the days; empty without a weather service', () => {
  const html = renderWeather(ctx([...SERVICES]));
  for (const re of [/data-key="weather"/, /<h1>Weather<\/h1>/, /class="wxbig"/, /class="wstats"/, /class="wchart"/, /Next 24 hours/, /Next 7 days/, /More in Home Assistant/]) assert.match(html, re);
  assert.match(renderWeather({...ctx([...SERVICES]), weather: null}), /No weather service is chosen/);
  const noForecast = renderWeather({...ctx([...SERVICES]), states: {'weather.home': {...states['weather.home'], attributes: {...states['weather.home'].attributes, supported_features: 0}}}});
  assert.match(noForecast, /This weather source has no forecast/);
  assert.doesNotMatch(noForecast, /wchart/);
});

test('the chart: rain bars only where there is a chance of rain, the warmest and coolest marked, nothing moving', () => {
  const hourName = (d, i) => (i ? `${d.getHours()}` : 'Now');
  const c = wxChart(hourly.slice(0, 24), hourName);
  assert.equal((c.match(/<rect /g) || []).length, 4);
  assert.match(c, /Chance of rain/);
  assert.match(c, /class="wcm hi num"[^>]*>37°/);
  assert.match(c, /class="wcm lo num"[^>]*>30°/);
  assert.doesNotMatch(c, /animate|@keyframes/);
  const dry = wxChart(hourly.slice(0, 24).map(h => ({...h, precipitation_probability: 0})), hourName);
  assert.doesNotMatch(dry, /<rect |Chance of rain/);
  assert.equal(wxChart([{temperature: 30}], hourName), '', 'one hour is no chart');
});

test('the dock button shows the outside temperature, or the icon without one; Flat’s page colors include Weather', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /v === 'weather' && outside \? `<span class="pill wx-temp num">\$\{outside\}<\/span>`/);
  assert.match(src, /outside = Number\.isFinite\(wxT\)/);
  assert.match(src, /k !== 'weather' \|\| this\._model\?\.weather\?\.length > 0/, 'only while Home Assistant has weather');
  const flat = readFileSync(new URL('../src/ui/flat-styles.js', import.meta.url), 'utf8');
  assert.match(flat, /navbtn\[data-v=weather\]\{--k:var\(--k-weather\)\}/);
});
