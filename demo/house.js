// A fictional household for the demo page and the README screenshots: the Riveras' two-floor house.
// Everything here is made up. It has the same shape as a real Home Assistant (states plus the area, floor,
// device and entity registries), so PG Dash builds its rooms exactly as it would on a real install.

const SVG = s => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
// Album art drawn here, so the demo needs no image files or network.
const cover = (from, to, shapes) => SVG(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/>${shapes}</svg>`);
const ART = {
  sunday: cover('#f6a35b', '#b8436d', '<circle cx="210" cy="95" r="48" fill="#ffd98e" opacity=".9"/><path d="M0 210 Q75 160 150 205 T300 190 V300 H0Z" fill="#6b2a55" opacity=".85"/><path d="M0 240 Q90 205 170 240 T300 230 V300 H0Z" fill="#3d1a3c"/>'),
  harbor: cover('#7fd1c7', '#1f6f8b', '<g fill="none" stroke="#eafaf6" stroke-width="7" opacity=".85"><path d="M0 190q38-26 75 0t75 0 75 0 75 0"/><path d="M0 222q38-26 75 0t75 0 75 0 75 0" opacity=".6"/><path d="M0 254q38-26 75 0t75 0 75 0 75 0" opacity=".35"/></g><path d="M150 60V160M150 66L206 148H150ZM150 84L112 148H150Z" fill="#fff4da" stroke="#14495c" stroke-width="5"/>'),
  paper: cover('#f2e3c6', '#e08a5b', '<g opacity=".92"><circle cx="112" cy="130" r="62" fill="#2d4a53"/><circle cx="188" cy="130" r="62" fill="#d1495b" style="mix-blend-mode:multiply"/><circle cx="150" cy="192" r="62" fill="#edae49" style="mix-blend-mode:multiply"/></g>'),
  jazz: cover('#2b1d3a', '#7a2f4b', '<g fill="#f3b562"><rect x="60" y="150" width="22" height="90"/><rect x="98" y="90" width="22" height="150"/><rect x="136" y="126" width="22" height="114"/><rect x="174" y="66" width="22" height="174"/><rect x="212" y="138" width="22" height="102"/></g>'),
  kites: cover('#8ec5f4', '#f7c6d9', '<path d="M92 60L142 118 92 196 42 118Z" fill="#f25f5c"/><path d="M204 96L244 142 204 206 164 142Z" fill="#ffe066"/><path d="M92 196q22 34-6 72M204 206q-20 30 8 62" fill="none" stroke="#50514f" stroke-width="4"/>'),
  night: cover('#1b2a5a', '#4a6fb5', '<circle cx="90" cy="90" r="34" fill="#e9eefb"/><g fill="#fff" opacity=".8"><circle cx="200" cy="60" r="2"/><circle cx="240" cy="120" r="1.6"/><circle cx="160" cy="140" r="1.4"/><circle cx="260" cy="40" r="1.8"/></g><path d="M0 230 L60 170 L110 215 L170 150 L240 220 L300 180 V300 H0Z" fill="#0f1733"/>'),
  show: cover('#17434c', '#0c2229', '<path d="M0 226L70 150 120 196 190 112 300 220V300H0Z" fill="#3fe0b0" opacity=".28"/><circle cx="150" cy="140" r="78" fill="none" stroke="#3fe0b0" stroke-width="11"/><path d="M130 106L186 140 130 174Z" fill="#3fe0b0"/>'),
};
const track = (title, artist, art, length, release) => ({title, artist, art: ART[art], length, ...release});
// Album, label and year, as Music Assistant sends them (item 118): made up.
const TIDE = {album: 'Low Tide Hours', label: 'Seawall Records', year: 2019};
// What each speaker and TV plays, in order: made-up titles and artists. Next and Previous step through these.
export const QUEUES = {
  show: [track('The Long Weekend', 'Season 2 · Episode 4', 'show', 2640), track('The Long Weekend', 'Season 2 · Episode 5', 'show', 2580), track('The Long Weekend', 'Season 2 · Episode 6', 'show', 2710)],
  morning: [track('Sunday Morning Light', 'Marlow & the Tidepools', 'sunday', 214, TIDE), track('Harbor Lights', 'Marlow & the Tidepools', 'harbor', 187, TIDE), track('Paper Lanterns', 'June Okafor-Bell', 'paper', 241)],
  jazz: [track('Corner Table', 'The Ellery Vance Four', 'jazz', 326), track('Slow Elevator', 'The Ellery Vance Four', 'jazz', 284)],
  kids: [track('Kite Song', 'The Mitten Parade', 'kites', 142), track('Seven Silly Socks', 'The Mitten Parade', 'kites', 128)],
  sleep: [track('Rain on the Roof', 'Sleep Sounds', 'night', 3600), track('Night Train', 'Sleep Sounds', 'night', 3600)],
};
/** The library the media browser shows. Every item plays one of the queues above. */
export const LIBRARY = [['show', 'The Long Weekend', 'tv_show'], ['morning', 'Morning Mix', 'playlist'], ['jazz', 'Dinner Jazz', 'playlist'], ['kids', 'Kids Songs', 'playlist'], ['sleep', 'Sleep Sounds', 'playlist']]
  .map(([id, title, cls]) => ({id, title, cls, art: QUEUES[id][0].art}));
// The cameras' pictures: the demo's own photos of the porch, the garage and the backyard (demo/photos/CREDITS.md), still, as a
// camera's snapshot is; PG Dash draws its LIVE badge over the ones on live view (Home Assistant's camera URLs take a ?t= cache-buster).
const CAM = Object.fromEntries([['porch', 'front-yard'], ['driveway', 'garage'], ['backyard', 'backyard']].map(([k, f]) => [k, new URL(`./photos/${f}.webp`, import.meta.url).href]));

export const FLOORS = [{floor_id: 'ground', name: 'First Floor', level: 1}, {floor_id: 'upstairs', name: 'Second Floor', level: 2}];
export const AREAS = [
  ['living_room', 'Living Room', 'ground'], ['kitchen', 'Kitchen', 'ground'], ['dining_room', 'Dining Room', 'ground'],
  ['entry', 'Entry', 'ground'], ['office', 'Office', 'ground'], ['garage', 'Garage', 'ground'],
  ['primary_bedroom', 'Primary Bedroom', 'upstairs'], ['mias_room', "Mia's Room", 'upstairs'], ['leos_room', "Leo's Room", 'upstairs'],
  ['bathroom', 'Bathroom', 'upstairs'], ['front_yard', 'Front Yard', null], ['backyard', 'Backyard', null],
].map(([area_id, name, floor_id]) => ({area_id, name, floor_id, aliases: [], icon: null, picture: null}));
// Photos for a few rooms, as Home Assistant's area settings would give them: their cameras' pictures.
for (const [area, k] of [['garage', 'driveway'], ['front_yard', 'porch'], ['backyard', 'backyard']]) AREAS.find(a => a.area_id === area).picture = CAM[k];

/** The demo's Home Assistant states and registries at `now` (a Date). */
/** `cams`: how many cameras (3 drawn ones; more repeat the drawings, as a property with many cameras has). */
export function demoHouse(now = new Date(), {cams = 3} = {}) {
  const t = +now;
  const iso = ms => new Date(t + ms).toISOString();
  const states = {}, entities = [], devices = [];
  const add = (id, state, attributes = {}, reg = {}) => {
    states[id] = {entity_id: id, state, attributes, last_changed: reg.changed ? iso(reg.changed) : iso(-3600e3), last_updated: iso(-60e3)};
    entities.push({ei: id, ai: reg.area || undefined, di: reg.device || undefined, pl: reg.platform || undefined, ec: reg.category});
  };
  const W = 'color_temp', B = 'brightness', HS = 'hs';
  const light = (id, name, area, on, {pct = 80, modes = [B], kelvin = 2700, hs = null, ...rest} = {}) => add(`light.${id}`, on ? 'on' : 'off', {
    friendly_name: name, supported_color_modes: modes, color_mode: on ? (hs ? HS : modes.includes(W) ? W : modes[0]) : null,
    brightness: on && !modes.includes('onoff') ? Math.round(pct * 2.55) : null, ...(modes.includes(W) ? {color_temp_kelvin: on && !hs ? kelvin : null, min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500} : {}),
    ...(hs && on ? {hs_color: hs} : {}), ...rest}, {area});

  // Lights and fans
  light('living_room_ceiling', 'Living Room Ceiling', 'living_room', true, {pct: 70, modes: [W]});
  light('living_room_floor_lamp', 'Living Room Floor Lamp', 'living_room', true, {pct: 55, modes: [W, HS], hs: [28, 70]});
  light('living_room_accent', 'Living Room Accent Strip', 'living_room', true, {pct: 40, modes: [W, HS], hs: [262, 65], effect_list: ['Solid', 'Aurora', 'Candle', 'Rainbow'], effect: 'Solid'});
  light('living_room_reading_lamp', 'Living Room Reading Lamp', 'living_room', false, {modes: [B]});
  light('kitchen_pendants', 'Kitchen Pendants', 'kitchen', true, {pct: 90, modes: [W], kelvin: 3000});
  light('kitchen_under_cabinet', 'Kitchen Under Cabinet', 'kitchen', true, {pct: 60});
  light('kitchen_ceiling', 'Kitchen Ceiling', 'kitchen', false, {modes: [W]});
  light('dining_room_chandelier', 'Dining Room Chandelier', 'dining_room', false);
  light('entry_light', 'Entry Light', 'entry', true, {pct: 50});
  light('office_desk_lamp', 'Office Desk Lamp', 'office', false, {modes: [W]});
  light('office_ceiling', 'Office Ceiling', 'office', false);
  light('garage_light', 'Garage Light', 'garage', false, {modes: ['onoff']});
  light('primary_bedroom_ceiling', 'Primary Bedroom Ceiling', 'primary_bedroom', false, {modes: [W]});
  light('primary_bedroom_bedside_lamps', 'Primary Bedroom Bedside Lamps', 'primary_bedroom', true, {pct: 30, modes: [W, HS], kelvin: 2200});
  light('primary_bedroom_closet', 'Primary Bedroom Closet', 'primary_bedroom', false, {modes: ['onoff']});
  light('mias_room_lamp', "Mia's Room Lamp", 'mias_room', true, {pct: 45, modes: [W, HS], hs: [290, 55]});
  light('mias_room_ceiling', "Mia's Room Ceiling", 'mias_room', false);
  light('leos_room_ceiling', "Leo's Room Ceiling", 'leos_room', false);
  light('leos_room_night_light', "Leo's Room Night Light", 'leos_room', false, {modes: [W, HS]});
  light('bathroom_vanity', 'Bathroom Vanity', 'bathroom', false, {modes: [W]});
  light('porch_light', 'Porch Light', 'front_yard', true, {pct: 100, modes: ['onoff']});
  light('backyard_string_lights', 'Backyard String Lights', 'backyard', true, {pct: 65});
  add('fan.primary_bedroom_fan', 'on', {friendly_name: 'Primary Bedroom Ceiling Fan', supported_features: 1 | 16 | 32, percentage: 67, percentage_step: 33.33}, {area: 'primary_bedroom'});
  add('fan.living_room_fan', 'off', {friendly_name: 'Living Room Ceiling Fan', supported_features: 1 | 4 | 16 | 32, percentage: 0, percentage_step: 25, direction: 'forward'}, {area: 'living_room'});
  add('fan.office_fan', 'off', {friendly_name: 'Office Tower Fan', supported_features: 1 | 2 | 8 | 16 | 32, percentage: 0, percentage_step: 10, preset_modes: ['Normal', 'Sleep', 'Breeze'], oscillating: false}, {area: 'office'});

  // Scenes and scripts (shortcuts)
  for (const [id, name, area] of [['scene.living_room_movie_night', 'Living Room Movie Night', 'living_room'], ['scene.living_room_bright', 'Living Room Bright', 'living_room'],
    ['scene.dining_room_dinner', 'Dining Room Dinner', 'dining_room'], ['scene.primary_bedroom_relax', 'Primary Bedroom Relax', 'primary_bedroom']])
    add(id, 'unknown', {friendly_name: name}, {area});
  const scripts = [['good_night', 'Good Night', 'mdi:weather-night'], ['leaving_home', 'Leaving Home', 'mdi:exit-run'], ['movie_time', 'Movie Time', 'mdi:movie-open'],
    ['wake_up', 'Wake Up', 'mdi:weather-sunset-up'], ['kids_bedtime', 'Kids Bedtime', 'mdi:sleep'], ['dinner_is_ready', 'Dinner Is Ready', 'mdi:silverware-fork-knife']];
  for (const [id, name, icon] of scripts) add(`script.${id}`, 'off', {friendly_name: name, icon});
  // Helpers: each can be a Tiles Home card (3.0)
  add('input_number.bedtime_volume', '30', {friendly_name: 'Bedtime Volume', min: 0, max: 100, step: 5, unit_of_measurement: '%', mode: 'slider', icon: 'mdi:volume-medium'});
  add('input_select.house_mode', 'Home', {friendly_name: 'House Mode', options: ['Home', 'Away', 'Night', 'Vacation'], icon: 'mdi:home-switch'});
  add('counter.dog_walks', '2', {friendly_name: 'Dog Walks Today', minimum: 0, maximum: null, step: 1, initial: 0, icon: 'mdi:dog-side'});
  add('input_datetime.wake_up_time', '06:45:00', {friendly_name: 'Wake Up Time', has_date: false, has_time: true});
  add('input_text.welcome_message', 'Welcome home!', {friendly_name: 'Welcome Message', min: 0, max: 40, mode: 'text', pattern: ''});
  add('input_text.gate_code', '4321', {friendly_name: 'Gate Code', min: 4, max: 8, mode: 'password', pattern: '[0-9]+'});   // 4.1.0: a password helper never shows
  add('input_datetime.next_trip', '2027-01-15 08:30:00', {friendly_name: 'Next Trip', has_date: true, has_time: true});
  add('input_button.ring_dinner_bell', 'unknown', {friendly_name: 'Ring Dinner Bell', icon: 'mdi:bell-ring'});
  // Automations: only a Tiles Home card shows them, to switch one on or off (3.0)
  add('automation.porch_lights_at_sunset', 'on', {friendly_name: 'Porch Lights at Sunset', icon: 'mdi:weather-sunset-down'});
  add('automation.vacation_mode', 'off', {friendly_name: 'Vacation Mode'});
  add('input_boolean.guest_mode', 'off', {friendly_name: 'Guest Mode', icon: 'mdi:account-group'});
  add('input_text.wall_tablet_page', '', {friendly_name: 'Wall Tablet Page'});   // Settings → Layout & Default Page → Follow a helper
  add('input_select.house_theme', 'Automatic', {friendly_name: 'House Theme', options: ['Automatic', 'Flat', 'Studio', 'Starship', 'Synthwave']});   // Settings → Appearance → Theme schedule

  // Switches and shades; Patio Heater has no room yet, for Settings → Find a Device
  // A smart plug: the switch takes its room from the plug, which also reports its power (a diagnostic entity, so not shown).
  devices.push({id: 'dev_coffee_plug', name: 'Coffee Maker Plug', area_id: 'kitchen', manufacturer: 'Demo', model: 'Smart Plug', created_at: t / 1000 - 2 * 86400});
  add('switch.coffee_maker', 'on', {friendly_name: 'Coffee Maker', device_class: 'outlet'}, {device: 'dev_coffee_plug'});
  // 3.7.1: a fridge's ice maker, which All off leaves alone unless it's put back (the appliance rule in core/actions.js)
  devices.push({id: 'dev_fridge', name: 'Refrigerator', area_id: 'kitchen', manufacturer: 'Demo', model: 'Fridge', created_at: t / 1000 - 9 * 86400});
  add('switch.refrigerator_ice_maker', 'on', {friendly_name: 'Refrigerator Ice Maker'}, {device: 'dev_fridge'});
  // An LG ThinQ-style washer and dryer in the Garage (3.0.0, GitHub issue 13): a Power switch that reads Off, a Current
  // status and a Remaining time. The washer is rinsing with 38 minutes left; the dryer finished 52 minutes ago.
  // Item 164 (GitHub #56): a dehumidifier with a tank sensor in the Garage, and a robot vacuum whose battery is a sensor of its own (Home Assistant 2025.8+).
  devices.push({id: 'dev_dehum', name: 'Garage Dehumidifier', area_id: 'garage', manufacturer: 'Midea', model: 'MAD50S1QWT', created_at: t / 1000 - 30 * 86400});
  add('humidifier.garage_dehumidifier', 'on', {friendly_name: 'Garage Dehumidifier', device_class: 'dehumidifier', supported_features: 1, humidity: 50, current_humidity: 58,
    min_humidity: 35, max_humidity: 85, target_humidity_step: 5, mode: 'smart', available_modes: ['smart', 'continuous', 'boost', 'comfort'], action: 'drying'}, {device: 'dev_dehum', platform: 'midea_ac_lan'});
  add('binary_sensor.garage_dehumidifier_tank_full', 'off', {friendly_name: 'Garage Dehumidifier Tank full', device_class: 'problem'}, {device: 'dev_dehum', platform: 'midea_ac_lan', category: 'diagnostic'});
  devices.push({id: 'dev_vac', name: 'Robot Vacuum', area_id: 'kitchen', manufacturer: 'Roborock', model: 'S8', created_at: t / 1000 - 60 * 86400});
  add('vacuum.robot_vacuum', 'docked', {friendly_name: 'Robot Vacuum', supported_features: 4 | 8 | 16 | 32 | 512 | 4096 | 8192, fan_speed: 'balanced', fan_speed_list: ['quiet', 'balanced', 'turbo', 'max']}, {device: 'dev_vac', platform: 'roborock'});
  add('sensor.robot_vacuum_battery', '100', {friendly_name: 'Robot Vacuum Battery', device_class: 'battery', unit_of_measurement: '%'}, {device: 'dev_vac', platform: 'roborock', category: 'diagnostic'});
  devices.push({id: 'dev_washer', name: 'Washer', area_id: 'garage', manufacturer: 'LG', model: 'WM4000HWA', created_at: t / 1000 - 9 * 86400});
  add('switch.washer_power', 'off', {friendly_name: 'Washer Power'}, {device: 'dev_washer', platform: 'lg_thinq'});
  add('sensor.washer_current_status', 'rinsing', {friendly_name: 'Washer Current status', device_class: 'enum'}, {device: 'dev_washer', platform: 'lg_thinq', changed: -6e5});
  add('sensor.washer_remaining_time', '38', {friendly_name: 'Washer Remaining time', device_class: 'duration', unit_of_measurement: 'min'}, {device: 'dev_washer', platform: 'lg_thinq'});
  states['sensor.washer_remaining_time'].last_updated = iso(0);
  devices.push({id: 'dev_dryer', name: 'Dryer', area_id: 'garage', manufacturer: 'LG', model: 'DLEX4000W'});
  add('switch.dryer_power', 'off', {friendly_name: 'Dryer Power'}, {device: 'dev_dryer', platform: 'lg_thinq'});
  add('sensor.dryer_current_status', 'end', {friendly_name: 'Dryer Current status', device_class: 'enum'}, {device: 'dev_dryer', platform: 'lg_thinq', changed: -52 * 6e4});
  add('sensor.dryer_remaining_time', '0', {friendly_name: 'Dryer Remaining time', device_class: 'duration', unit_of_measurement: 'min'}, {device: 'dev_dryer', platform: 'lg_thinq'});
  // A Whirlpool-style washer its owner named Big Load (GitHub #16): no Power switch and no washer in its name, found by its State's
  // cycle choices. It's idle with its door open, and its End time says when the last load finished.
  devices.push({id: 'dev_big_load', name: 'Big Load', area_id: 'garage', manufacturer: 'Whirlpool'});
  add('sensor.big_load_state', 'standby', {friendly_name: 'Big Load State', device_class: 'enum', options: ['standby', 'setting', 'running_maincycle', 'cycle_washing', 'cycle_rinsing', 'cycle_spinning', 'complete', 'door_open', 'pause']}, {device: 'dev_big_load', platform: 'whirlpool', changed: -3 * 3600e3});
  add('sensor.big_load_end_time', iso(-3 * 3600e3), {friendly_name: 'Big Load End time', device_class: 'timestamp'}, {device: 'dev_big_load', platform: 'whirlpool'});
  add('binary_sensor.big_load_door', 'on', {friendly_name: 'Big Load Door', device_class: 'door'}, {device: 'dev_big_load', platform: 'whirlpool'});
  // The house's meter and solar panels, for Home's Energy card (named in the Energy dashboard's settings, mock-ha.js).
  add('sensor.house_grid_power', '1420', {friendly_name: 'Grid Power', device_class: 'power', unit_of_measurement: 'W', state_class: 'measurement'});
  add('sensor.solar_power', '0.86', {friendly_name: 'Solar Power', device_class: 'power', unit_of_measurement: 'kW', state_class: 'measurement'});
  add('sensor.coffee_maker_plug_power', '4.2', {friendly_name: 'Coffee Maker Plug Power', device_class: 'power', unit_of_measurement: 'W', state_class: 'measurement'}, {device: 'dev_coffee_plug', category: 1});
  // Three made-up teams followed with the TeamTracker integration, for Home's Sports card: one playing now, one tomorrow, one just played.
  // Each has a made-up crest in demo/logos/, given as TeamTracker gives a logo: a web address. Names are short, as TeamTracker's are.
  const logo = abbr => new URL(`./logos/${abbr.toLowerCase()}.svg`, import.meta.url).href;
  const tt = (abbr, name, color, opp, oppName, oppColor, more) => ({sport: 'football', league: 'DFL', team_abbr: abbr, team_name: name.split(' ').pop(), team_colors: [color, '#ffffff'], team_logo: logo(abbr),
    opponent_abbr: opp, opponent_name: oppName.split(' ').pop(), opponent_colors: [oppColor, '#ffffff'], opponent_logo: logo(opp), team_homeaway: 'home', ...more});
  // The Sports page (2.48.0) shows the rest of what TeamTracker gives: records, the stadium, the last play, who has the ball and the odds.
  add('sensor.herons', 'IN', {friendly_name: 'Herons', ...tt('HER', 'Harbor Herons', '#1f6feb', 'MOO', 'Maple Moose', '#8a5a2b', {team_score: '21', opponent_score: '17', clock: 'Q3 · 8:42', quarter: 3, tv_network: 'DTV', date: new Date(+now - 90 * 6e4).toISOString(),
    team_id: '11', opponent_id: '22', possession: '11', down_distance_text: '2nd & 7 at MOO 34', last_play: 'Quinn Harper pass short right to Ada Brooks for 12 yards to the MOO 34.', team_win_probability: 0.64, opponent_win_probability: 0.36,
    team_timeouts: 2, opponent_timeouts: 3, team_record: '9-4', opponent_record: '7-6', venue: 'Lighthouse Field', location: 'Harbor City'})});
  add('sensor.comets', 'PRE', {friendly_name: 'Comets', ...tt('COM', 'Valley Comets', '#d9480f', 'OWL', 'Ridge Owls', '#5f3dc4', {team_homeaway: 'away', tv_network: 'DTV 2', date: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 19, 30).toISOString(),
    team_record: '10-3', opponent_record: '8-5', venue: 'Owl Hollow Stadium', location: 'Ridgeview', odds: 'COM -3.5', overunder: 44.5})});
  add('sensor.otters', 'POST', {friendly_name: 'Otters', ...tt('OTT', 'Bay Otters', '#0b7285', 'FOX', 'Pine Foxes', '#c92a2a', {team_score: '24', opponent_score: '27', team_winner: false, opponent_winner: true, date: new Date(+now - 864e5).toISOString(),
    team_record: '5-8', opponent_record: '6-7', venue: 'Tidewater Park', location: 'Bayside'})});
  add('sensor.lynx', 'PRE', {friendly_name: 'Lynx', ...tt('LYN', 'Summit Lynx', '#2b8a3e', 'GUL', 'Coast Gulls', '#495057', {sport: 'basketball', league: 'DBA', tv_network: 'DTV Sports/Summit 5/StreamPlus', date: new Date(+now + 3 * 36e5 + 20 * 6e4).toISOString(),
    team_record: '18-9', opponent_record: '15-12', venue: 'Summit Arena', location: 'Pinecrest', odds: 'LYN -6.0', overunder: 221.5})});
  // A made-up wrestling promotion followed with the Wrestling Tracker integration (2.49.0), its sensors as that integration's
  // DATA_CONTRACT.md gives them: found by `wrestling_events_schema`, never by name. Tonight's show has no bell time yet; the
  // big one has artwork, a made-up poster in demo/logos/.
  const day = d => { const x = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const at = (d, h) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h).toISOString();
  const show = (id, name, kind, d, h, more = {}) => ({id, promotion: 'trw', promotion_name: 'TRW', name, kind, series: name.includes(' #') ? name.split(' #')[0] : null, start: h == null ? null : at(d, h), start_local: h == null ? null : at(d, h),
    end_estimated: h == null ? null : at(d, h + 2), date: day(d), venue_date: day(d), time_confirmed: h != null, all_day: h == null, live_estimated: false, venue: 'Ridgeway Hall', city: 'Harbor City',
    country: null, location: 'Ridgeway Hall, Harbor City', image: null, image_medium: null, thumb: null, poster: null, promotion_logo: logo('trw'), url: null, postponed: false,
    card_available: false, card_hidden_spoiler: false, card: null, matches: [], match_count: 0, notes: [], ...more});
  const vs = (title, a, b) => ({title, participants: [a, b], text: `${a} vs. ${b}`});
  // 3.0.0: Thunder Hour has its own logo and accent (show_key), and Night Raid's next episode is only in next_by_show, past the capped list.
  const thunder = {show_key: 'trw_thunder_hour', show_accent: '#f59e0b', show_logo: new URL('./logos/trw-thunder.svg', import.meta.url).href};
  const nightRaid = show('t4', 'Night Raid #44', 'weekly', 9, 21, {show_key: 'trw_night_raid', show_accent: '#22d3ee', venue: 'The Foundry'});
  const trwShows = [
    show('t1', 'Thunder Hour #212', 'weekly', 0, null, {...thunder, matches: [vs('TRW Heritage Title Match', 'Rook Calloway (c)', 'Juno Vance'), vs(null, 'The Night Shift (Bo & Lee)', 'Kade Marlow & Otto Finch'),
      vs('Street Fight', 'Mara Quill', 'Dottie Rae'), vs(null, 'Silas Hart', 'Tomas Reyes')], match_count: 4}),
    show('t2', 'Thunder Hour #213', 'weekly', 7, 20, {...thunder, notes: ['TRW returns to Ridgeway Hall with a New Year’s card. Matches to be announced on Thunder Hour.']}),
    show('t3', 'Iron Crown 2027', 'special', 12, 19, {venue: 'Harbor City Arena', image: new URL('./logos/trw-crown.svg', import.meta.url).href, image_medium: new URL('./logos/trw-crown.svg', import.meta.url).href,
      matches: [vs('TRW World Title Match', 'Ezra Stone (c)', 'Rook Calloway'), vs('Ladder Match', 'Juno Vance', 'Mara Quill')], match_count: 2})];
  const wr = (role, extra) => ({wrestling_events_schema: 1, role, scope: 'trw', promotion: 'trw', spoiler_protection: true, data_stale: false, last_success: now.toISOString(),
    attribution: 'Made-up shows for the demo', ...extra});
  add('sensor.wrestling_trw_next_show', trwShows[0].name, {friendly_name: 'Wrestling TRW Next show', show: trwShows[0], ...wr('next_show')});
  add('sensor.wrestling_trw_upcoming_shows', String(trwShows.length), {friendly_name: 'Wrestling TRW Upcoming shows', shows: trwShows, next_by_show: {trw_night_raid: nightRaid}, listed: 3, total: 4, unit_of_measurement: 'shows', ...wr('upcoming_shows')});
  add('sensor.wrestling_events_data_status', 'ok', {friendly_name: 'Wrestling Tracker Data status', last_error: null, ...wr('status', {scope: 'all', promotion: null})});
  add('switch.office_printer', 'off', {friendly_name: 'Office Printer', device_class: 'outlet'}, {area: 'office'});
  add('switch.patio_heater', 'off', {friendly_name: 'Patio Heater', device_class: 'outlet'});
  add('cover.living_room_shades', 'open', {friendly_name: 'Living Room Shades', device_class: 'shade', supported_features: 15, current_position: 60}, {area: 'living_room'});
  add('cover.office_blinds', 'closed', {friendly_name: 'Office Blinds', device_class: 'blind', supported_features: 255, current_position: 0, current_tilt_position: 0}, {area: 'office'});
  add('cover.patio_shutter', 'open', {friendly_name: 'Patio Shutter', device_class: 'shutter', supported_features: 15, current_position: 40}, {area: 'living_room'});   // item 183
  add('cover.bedroom_shutter', 'closed', {friendly_name: 'Bedroom Shutter', device_class: 'shutter', supported_features: 15, current_position: 0}, {area: 'primary_bedroom'});
  add('lawn_mower.backyard_mower', 'docked', {friendly_name: 'Backyard Mower', supported_features: 0}, {area: 'backyard'});   // a kind PG Dash has no controls for (Find a Device says so); was a vacuum until item 164

  // Climate and room sensors
  add('climate.downstairs', 'heat_cool', {friendly_name: 'Downstairs', hvac_modes: ['off', 'heat', 'cool', 'heat_cool'], current_temperature: 69, target_temp_low: 70, target_temp_high: 75,
    hvac_action: 'heating', fan_mode: 'auto', fan_modes: ['auto', 'on'], current_humidity: 41, target_temp_step: 1, min_temp: 45, max_temp: 92, supported_features: 1 | 2 | 8 | 128 | 256}, {area: 'living_room'});
  add('climate.upstairs', 'heat', {friendly_name: 'Upstairs', hvac_modes: ['off', 'heat', 'cool', 'heat_cool'], current_temperature: 68, temperature: 67,
    hvac_action: 'idle', fan_mode: 'auto', fan_modes: ['auto', 'on'], current_humidity: 44, target_temp_step: 1, min_temp: 45, max_temp: 92, supported_features: 1 | 2 | 8 | 128 | 256}, {area: 'primary_bedroom'});
  const temps = {living_room: [69, 41], kitchen: [71, 43], dining_room: [69, 42], entry: [67, 45], office: [68, 40], garage: [55, 50],
    primary_bedroom: [68, 44], mias_room: [69, 46], leos_room: [67, 47], bathroom: [71, 58]};
  for (const [area, [tc, h]] of Object.entries(temps)) {
    const label = AREAS.find(a => a.area_id === area).name;
    add(`sensor.${area}_temperature`, String(tc), {friendly_name: `${label} Temperature`, device_class: 'temperature', unit_of_measurement: '°F', state_class: 'measurement'}, {area});
    add(`sensor.${area}_humidity`, String(h), {friendly_name: `${label} Humidity`, device_class: 'humidity', unit_of_measurement: '%', state_class: 'measurement'}, {area});
  }

  add('sensor.garage_freezer_temperature', '1', {friendly_name: 'Garage Freezer Temperature', device_class: 'temperature', unit_of_measurement: '°F', state_class: 'measurement'}, {area: 'garage'});
  add('sensor.office_air_quality', '612', {friendly_name: 'Office CO2', device_class: 'carbon_dioxide', unit_of_measurement: 'ppm', state_class: 'measurement'}, {area: 'office'});

  // Speakers and TVs
  const MP = 1 | 2 | 4 | 8 | 16 | 32 | 128 | 256 | 512 | 1024 | 2048 | 4096 | 16384 | 32768 | 131072 | 262144, GROUP = 524288;
  const playing = (queue, position, volume) => { const q = QUEUES[queue][0];
    return {media_title: q.title, media_artist: q.artist, media_album_name: q.album || null, media_record_label: q.label || null, media_release_year: q.year || null, entity_picture: q.art, media_duration: q.length, media_position: position, media_position_updated_at: iso(0), volume_level: volume, is_volume_muted: false}; };
  devices.push({id: 'dev_lr_tv', name: 'Living Room TV', area_id: 'living_room', manufacturer: 'Apple', model: 'Apple TV 4K'});   // with its remote (3.1.0, GitHub #10)
  add('media_player.living_room_tv', 'playing', {friendly_name: 'Living Room TV', device_class: 'tv', supported_features: MP, app_name: 'Streaming', source: 'Streaming', source_list: ['Streaming', 'Game console', 'Live TV'], shuffle: false, repeat: 'off', ...playing('show', 1210, 0.32)}, {area: 'living_room', device: 'dev_lr_tv', platform: 'apple_tv'});
  add('remote.living_room_tv', 'on', {friendly_name: 'Living Room TV', supported_features: 4}, {area: 'living_room', device: 'dev_lr_tv', platform: 'apple_tv'});
  add('media_player.kitchen_speaker', 'playing', {friendly_name: 'Kitchen Speaker', device_class: 'speaker', supported_features: MP | GROUP, group_members: ['media_player.kitchen_speaker'], shuffle: true, repeat: 'all', ...playing('morning', 62, 0.24)}, {area: 'kitchen', platform: 'sonos'});
  add('media_player.primary_bedroom_speaker', 'paused', {friendly_name: 'Primary Bedroom Speaker', device_class: 'speaker', supported_features: MP | GROUP, group_members: ['media_player.primary_bedroom_speaker'], ...playing('sleep', 400, 0.15)}, {area: 'primary_bedroom', platform: 'sonos'});
  add('media_player.office_speaker', 'off', {friendly_name: 'Office Speaker', device_class: 'speaker', supported_features: MP | GROUP, group_members: ['media_player.office_speaker']}, {area: 'office', platform: 'sonos'});
  add('media_player.mias_room_speaker', 'idle', {friendly_name: "Mia's Room Speaker", device_class: 'speaker', supported_features: MP | GROUP, group_members: ['media_player.mias_room_speaker'], volume_level: 0.2, is_volume_muted: false}, {area: 'mias_room', platform: 'sonos'});

  // Security: locks, garage, doors, windows, cameras, safety sensors
  devices.push({id: 'dev_back_lock', name: 'Back Door Lock', area_id: 'kitchen', manufacturer: 'Demo', model: 'Smart Lock'});
  add('lock.front_door', 'locked', {friendly_name: 'Front Door'}, {area: 'entry'});
  add('lock.back_door', 'locked', {friendly_name: 'Back Door'}, {area: 'kitchen', device: 'dev_back_lock'});
  add('sensor.back_door_lock_battery', '9', {friendly_name: 'Back Door Lock Battery', device_class: 'battery', unit_of_measurement: '%'}, {area: 'kitchen', device: 'dev_back_lock'});
  add('alarm_control_panel.house_alarm', 'disarmed', {friendly_name: 'House Alarm', supported_features: 3, code_arm_required: false}, {area: 'entry'});
  add('cover.garage_door', 'closed', {friendly_name: 'Garage Door', device_class: 'garage', supported_features: 3}, {area: 'garage'});
  for (const [id, name, area, open] of [['front_door', 'Front Door', 'entry', false], ['back_door', 'Back Door', 'kitchen', false], ['patio_door', 'Patio Door', 'dining_room', true],
    ['garage_entry_door', 'Garage Entry Door', 'garage', false], ['mias_room_door', "Mia's Room Door", 'mias_room', false], ['leos_room_door', "Leo's Room Door", 'leos_room', true]])
    add(`binary_sensor.${id}`, open ? 'on' : 'off', {friendly_name: name, device_class: 'door'}, {area, changed: open ? -18 * 60e3 : -5 * 3600e3});
  add('binary_sensor.living_room_window', 'off', {friendly_name: 'Living Room Window', device_class: 'window'}, {area: 'living_room'});
  add('binary_sensor.kitchen_window', 'off', {friendly_name: 'Kitchen Window', device_class: 'window'}, {area: 'kitchen'});
  add('camera.front_porch', 'idle', {friendly_name: 'Front Porch', entity_picture: CAM.porch}, {area: 'front_yard', device: 'dev_doorbell'});
  add('event.front_doorbell', 'unknown', {friendly_name: 'Front Doorbell', device_class: 'doorbell', event_types: ['ring'], event_type: null}, {area: 'front_yard', device: 'dev_doorbell'});   // item 178
  add('camera.driveway', 'idle', {friendly_name: 'Driveway', entity_picture: CAM.driveway}, {area: 'front_yard'});
  add('camera.backyard', 'idle', {friendly_name: 'Backyard', entity_picture: CAM.backyard}, {area: 'backyard', platform: 'unifiprotect', device: 'dev_backyard_ptz'});
  // The backyard camera turns (PTZ, through UniFi Protect): its patrols and person tracking, as Protect gives them to Home Assistant.
  devices.push({id: 'dev_doorbell', name: 'Front Doorbell', area_id: 'front_yard', manufacturer: 'Ubiquiti', model: 'G4 Doorbell'});   // item 178
  devices.push({id: 'dev_backyard_ptz', name: 'Backyard', area_id: 'backyard', manufacturer: 'Ubiquiti', model: 'G5 PTZ'});
  add('select.backyard_ptz_patrol', 'stop', {friendly_name: 'Backyard PTZ patrol', options: ['stop', 'Yard sweep', 'Fence line']}, {area: 'backyard', platform: 'unifiprotect', device: 'dev_backyard_ptz', category: 0});
  add('switch.backyard_tracking_person', 'off', {friendly_name: 'Backyard Tracking: person'}, {area: 'backyard', platform: 'unifiprotect', device: 'dev_backyard_ptz', category: 0});
  const SPOTS = ['Side Gate', 'Garage Door', 'Patio', 'Shed', 'Pool', 'Mailbox', 'Back Gate', 'Barn', 'Workshop', 'Dock', 'Orchard', 'Carport', 'Trail'];
  for (let i = 3; i < Math.min(cams, 16); i++) add(`camera.extra_${i - 2}`, 'idle', {friendly_name: SPOTS[i - 3], entity_picture: [CAM.porch, CAM.driveway, CAM.backyard][i % 3]}, {area: i % 2 ? 'backyard' : 'front_yard'});
  add('binary_sensor.hallway_smoke', 'off', {friendly_name: 'Upstairs Hallway Smoke', device_class: 'smoke'}, {area: 'primary_bedroom'});
  add('binary_sensor.kitchen_leak', 'off', {friendly_name: 'Kitchen Sink Leak', device_class: 'moisture'}, {area: 'kitchen'});
  add('binary_sensor.living_room_motion', 'off', {friendly_name: 'Living Room Motion', device_class: 'motion'}, {area: 'living_room'});   // room activity (item 122)
  add('binary_sensor.living_room_co', 'off', {friendly_name: 'Living Room CO', device_class: 'carbon_monoxide'}, {area: 'living_room'});

  // People and their phones (the photo rings: green home, blue away)
  for (const [id, name, where, battery] of [['sam', 'Sam Rivera', 'home', 78], ['alex', 'Alex Rivera', 'Work', 54], ['mia', 'Mia Rivera', 'home', 91], ['leo', 'Leo Rivera', 'School', 63]]) {
    // Each phone is a device from the Home Assistant app (Ring device finds its notify service through it): Alex has an iPhone.
    devices.push({id: `dev_${id}s_phone`, name: `${name.split(' ')[0]}'s Phone`, area_id: null, manufacturer: id === 'alex' ? 'Apple' : 'Google', model: id === 'alex' ? 'iPhone15,2' : 'Pixel 8'});
    add(`device_tracker.${id}s_phone`, where === 'home' ? 'home' : 'not_home', {friendly_name: `${name.split(' ')[0]}'s Phone`, source_type: 'gps', battery_level: battery}, {platform: 'mobile_app', device: `dev_${id}s_phone`});
    add(`sensor.${id}s_phone_battery_level`, String(battery), {friendly_name: `${name.split(' ')[0]}'s Phone Battery`, device_class: 'battery', unit_of_measurement: '%'});
    add(`sensor.${id}s_phone_last_update_trigger`, 'Periodic', {friendly_name: `${name.split(' ')[0]}'s Phone Last update trigger`});
    // 0°, 0° is open ocean: a position is only needed for the panel to ask for a map, which the demo draws itself.
    add(`person.${id}`, where, {friendly_name: name, latitude: 0, longitude: 0, device_trackers: [`device_tracker.${id}s_phone`, ...(id === 'mia' ? ['device_tracker.mias_tablet'] : [])], source: `device_tracker.${id}s_phone`, user_id: `user_${id}`});
  }
  // Mia also has a tablet with the app, so Ring device asks which.
  devices.push({id: 'dev_mias_tablet', name: 'Mia’s Tablet', area_id: null, manufacturer: 'Samsung', model: 'Galaxy Tab A9'});
  add('device_tracker.mias_tablet', 'home', {friendly_name: 'Mia’s Tablet', source_type: 'gps'}, {platform: 'mobile_app', device: 'dev_mias_tablet'});
  add('zone.work', '1', {friendly_name: 'Work'});
  // Timer helpers: one running (the laundry), one ready to start from PG Dash.
  add('timer.laundry', 'active', {friendly_name: 'Laundry', duration: '0:45:00', remaining: '0:45:00', finishes_at: iso(23 * 60e3), editable: true});
  add('timer.kitchen', 'idle', {friendly_name: 'Kitchen Timer', duration: '0:10:00', remaining: '0:10:00', editable: true});
  add('zone.school', '1', {friendly_name: 'School'});
  add('sensor.sams_phone_next_alarm', iso(21 * 3600e3), {friendly_name: "Sam's Phone Next alarm", device_class: 'timestamp'}, {area: 'primary_bedroom'});

  // Two cars, from made-up makers: a gas SUV at home, and an EV charging at work. Neither is in a room, as a car usually isn't.
  devices.push({id: 'dev_car_suv', name: 'Family SUV', area_id: null, manufacturer: 'Northwind', model: 'Trailmaster LX'});
  devices.push({id: 'dev_car_ev', name: 'Commuter', area_id: null, manufacturer: 'Voltaro', model: 'Arc EV'});
  const suv = {device: 'dev_car_suv', platform: 'demo_car'}, ev = {device: 'dev_car_ev', platform: 'demo_car'};
  add('lock.family_suv_doors', 'locked', {friendly_name: 'Family SUV Doors'}, suv);
  add('sensor.family_suv_fuel_level', '72', {friendly_name: 'Family SUV Fuel level', unit_of_measurement: '%'}, suv);
  add('sensor.family_suv_range', '348', {friendly_name: 'Family SUV Range', device_class: 'distance', unit_of_measurement: 'mi'}, suv);
  add('sensor.family_suv_odometer', '36421', {friendly_name: 'Family SUV Odometer', device_class: 'distance', unit_of_measurement: 'mi'}, suv);
  add('sensor.family_suv_oil_life', '64', {friendly_name: 'Family SUV Oil life', unit_of_measurement: '%'}, suv);
  for (const [k, v] of [['front_left', 35], ['front_right', 35], ['rear_left', 34], ['rear_right', 33]])
    add(`sensor.family_suv_tire_${k}`, String(v), {friendly_name: `Family SUV Tire ${k.replace('_', ' ')}`, device_class: 'pressure', unit_of_measurement: 'psi'}, suv);
  add('binary_sensor.family_suv_tailgate', 'off', {friendly_name: 'Family SUV Tailgate', device_class: 'door'}, suv);
  add('button.family_suv_remote_start', 'unknown', {friendly_name: 'Family SUV Remote start'}, suv);
  // Remote start's status, Stop and Extend, as some integrations give them: the demo's car starts a moment after Start (mock-ha.js).
  add('sensor.family_suv_remote_start_status', 'Inactive', {friendly_name: 'Family SUV Remote start status'}, suv);
  add('button.family_suv_remote_stop', 'unknown', {friendly_name: 'Family SUV Remote stop'}, suv);
  add('button.family_suv_extend_remote_start', 'unknown', {friendly_name: 'Family SUV Extend remote start'}, suv);
  add('device_tracker.family_suv', 'home', {friendly_name: 'Family SUV', source_type: 'gps', latitude: 40.7128, longitude: -74.006, gps_accuracy: 12}, suv);
  // What a real integration adds besides: readings people like, and things nobody looks at day to day.
  add('sensor.family_suv_outside_temperature', '54', {friendly_name: 'Family SUV Outside temperature', device_class: 'temperature', unit_of_measurement: '°F'}, suv);
  add('sensor.family_suv_12v_battery', '12.6', {friendly_name: 'Family SUV 12V battery', device_class: 'voltage', unit_of_measurement: 'V'}, suv);
  add('sensor.family_suv_firmware_version', '24.3.1', {friendly_name: 'Family SUV Firmware version'}, suv);
  add('update.family_suv_software', 'off', {friendly_name: 'Family SUV Software update'}, suv);
  add('button.family_suv_refresh', 'unknown', {friendly_name: 'Family SUV Force refresh'}, suv);
  add('button.family_suv_horn', 'unknown', {friendly_name: 'Family SUV Horn and lights'}, suv);
  add('lock.commuter_doors', 'locked', {friendly_name: 'Commuter Doors'}, ev);
  add('sensor.commuter_battery', '81', {friendly_name: 'Commuter Battery', device_class: 'battery', unit_of_measurement: '%'}, ev);
  add('sensor.commuter_ev_range', '212', {friendly_name: 'Commuter EV range', device_class: 'distance', unit_of_measurement: 'mi'}, ev);
  add('sensor.commuter_odometer', '12903', {friendly_name: 'Commuter Odometer', device_class: 'distance', unit_of_measurement: 'mi'}, ev);
  add('sensor.commuter_charging_power', '7.2', {friendly_name: 'Commuter Charging power', device_class: 'power', unit_of_measurement: 'kW'}, ev);
  add('binary_sensor.commuter_charging', 'on', {friendly_name: 'Commuter Charging', device_class: 'battery_charging'}, ev);
  add('binary_sensor.commuter_plugged_in', 'on', {friendly_name: 'Commuter Plugged in', device_class: 'plug'}, ev);
  add('binary_sensor.commuter_frunk', 'off', {friendly_name: 'Commuter Frunk', device_class: 'door'}, ev);
  add('climate.commuter_climate', 'off', {friendly_name: 'Commuter Climate', hvac_modes: ['off', 'heat_cool'], current_temperature: 58, temperature: 70, min_temp: 60, max_temp: 85, supported_features: 1}, ev);
  add('device_tracker.commuter', 'work', {friendly_name: 'Commuter', source_type: 'gps', latitude: 40.7484, longitude: -73.9857, gps_accuracy: 8}, ev);
  add('switch.commuter_front_defrost', 'off', {friendly_name: 'Commuter Front defrost'}, ev);
  add('switch.commuter_seat_heater_driver', 'off', {friendly_name: 'Commuter Seat heater driver'}, ev);
  add('switch.commuter_steering_wheel_heater', 'off', {friendly_name: 'Commuter Steering wheel heater'}, ev);
  add('sensor.commuter_outside_temperature', '52', {friendly_name: 'Commuter Outside temperature', device_class: 'temperature', unit_of_measurement: '°F'}, ev);
  add('sensor.commuter_last_update', iso(-6 * 60e3), {friendly_name: 'Commuter Last update', device_class: 'timestamp'}, ev);
  add('number.commuter_charge_limit', '80', {friendly_name: 'Commuter Charge limit', unit_of_measurement: '%'}, ev);
  add('button.commuter_wake_up', 'unknown', {friendly_name: 'Commuter Wake up'}, ev);

  // Weather, sun, calendars, to-do lists
  add('weather.home', 'partlycloudy', {friendly_name: 'Home', temperature: 61, temperature_unit: '°F', humidity: 52, pressure: 30.1, pressure_unit: 'inHg', wind_speed: 8, wind_speed_unit: 'mph',
    wind_bearing: 225, dew_point: 43, uv_index: 4, cloud_coverage: 40, supported_features: 3});
  add('sun.sun', 'above_horizon', {friendly_name: 'Sun', next_setting: iso(9 * 3600e3), next_rising: iso(22 * 3600e3)});
  add('calendar.family', 'off', {friendly_name: 'Family', supported_features: 7});   // takes new events, changes and deletes (3.1.0); School is read only
  add('calendar.school', 'off', {friendly_name: 'School'});
  add('todo.groceries', '4', {friendly_name: 'Groceries', supported_features: 127});
  add('todo.chores', '3', {friendly_name: 'Chores', supported_features: 127});
  // A news feed as Home Assistant's Feedparser gives it (the News Feed's headlines, 5.0): made-up stories, no links (the demo holds no outside address).
  add('sensor.town_news', '3', {friendly_name: 'Maple Falls News', entries: [
    {title: 'Riverside trail reopens after bridge repairs', published: iso(-2 * 3600e3)},
    {title: 'Library extends weekend hours through spring', published: iso(-5 * 3600e3)},
    {title: 'Farmers market moves indoors for the winter', published: iso(-9 * 3600e3)}]});

  return {
    states,
    areas: AREAS, floors: FLOORS, devices,
    display: {entities: entities.map(e => Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined))), entity_categories: {0: 'config', 1: 'diagnostic'}},
  };
}

/** The demo's calendar events for a calendar between two dates (Home Assistant's REST shape). */
export function demoEvents(calendarId, now = new Date()) {
  const day = (d, h = 0, m = 0) => { const x = new Date(now); x.setDate(x.getDate() + d); x.setHours(h, m, 0, 0); return x; };
  const timed = (summary, start, hours, location, description) => ({summary, location, description, start: {dateTime: start.toISOString()}, end: {dateTime: new Date(+start + hours * 3600e3).toISOString()}});
  const allDay = (summary, d, days = 1) => ({summary, start: {date: ymd(day(d))}, end: {date: ymd(day(d + days))}});
  if (calendarId === 'calendar.family') return [
    timed('Piano recital', day(-6, 17, 0), 1.5, 'Community Hall'), timed('Farmers market', day(-3, 9, 30), 1.5),
    timed('Soccer practice', day(0, 16, 30), 1.5, 'Riverside Park', 'Bring shin guards and a water bottle. Field 3.'), timed('Dinner with the Parks', day(1, 18, 30), 2, 'Their place'),
    timed('Dentist: Leo', day(2, 9, 0), 1, 'Smile Dental', 'Checkup and cleaning.'), timed('Book club', day(3, 19, 0), 2), allDay('Grandma visiting', 5, 2),
    ...[7, 14].map(d => ({...timed('Swim lessons', day(d, 10, 0), 1, 'Community Pool'), uid: 'demo-swim', recurrence_id: ymd(day(d)).replace(/-/g, ''), rrule: 'FREQ=WEEKLY'})), timed('Movie night', day(9, 19, 30), 2.5)];
  if (calendarId === 'calendar.school') return [allDay('Picture day', 1), allDay('Early dismissal', 4), timed('Science fair', day(11, 18, 0), 2, 'School gym'), allDay('School holiday', 16, 5)];
  return [];
}
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const DEMO_TODO = {
  // [name, done, due in days, description]: the Family page (3.1.0) reads who did what from the description.
  'todo.groceries': [['Milk', false, null, 'Added by Mia'], ['Eggs', false, null, 'Leo: the brown ones\nAdded by Leo'], ['Coffee beans', false, null, 'Added by Sam'], ['Avocados'], ['Pasta', true, null, 'Added by Alex · Done by Sam']],
  'todo.chores': [['Take out recycling', false, 0, 'For Leo'], ['Feed the cat', true, 0, 'For Mia\nDone by Mia'], ['Unload the dishwasher', false, 0, 'For Mia'], ['Vacuum the stairs', false, -1, 'For Leo'], ['Water the plants', false, 1], ['Wipe the counters', false, 0]],
};
