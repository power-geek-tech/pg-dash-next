// PG Dash (Next) custom card: `type: custom:pg-dash-next`, meant for a panel view on a wall display or a phone.
// Home is this display's own room; Rooms, Climate, Media, Security, Calendar and Tasks are the same on every display.
import {buildModel} from './core/model.js';
import {loadRegistries} from './core/hass.js';
import {changeUrgency, changeWait, unlistedIds, CHANGE_NOW, REGISTRY_EVENTS, REGISTRY_SETTLE_MS, REGISTRY_FALLBACK_MS} from './core/churn.js';
import {findIssues} from './core/issues.js';
import {findHealth, splitIgnored} from './core/health.js';
import {micState, muteMicCalls} from './core/voice.js';
import {motionState} from './core/motion.js';
import {resolveLayout} from './core/layout.js';
import {createProfileStore, CLIMATE_SC_MAX, cachedProfile, startLook, defaultProfile, hasService, togglePage, enabledPages, orderedPages, startPage, namedPage, MOVING_SKINS, MODE_SKINS, SKINS, dockOf, dockOrder, syncedDevices} from './core/profiles.js';
import {coverStopCalls, coverPositionCalls, coverTiltCalls, tapCalls, brightnessCalls, kelvinCalls, fanSpeedCalls, roomOffCalls, fixCalls, mediaCalls, setpointCalls, bumpSetpoint, dragSetpoint, hvacModeCalls,
  fanModeCalls, lockCalls, coverCalls, sensitiveAction, alarmNeedsCode, volumeCalls, powerCalls, todoToggleCalls, todoAddCalls, todoClearCalls,
  fanPresetCalls, fanOscillateCalls, fanDirectionCalls, colorCalls, effectCalls, presetCalls, volumeStepCalls, muteCalls, playMediaCalls,
  browseSources, shuffleCalls, repeatCalls, nextRepeat, seekCalls, stopCalls, mediaPickCalls, pauseAllCalls} from './core/actions.js';
import {phaseOf, isEvening, eventTimes} from './core/time.js';
import {CSS} from './ui/styles.js';
import {icon} from './ui/icons.js';
import {esc, morph, hsToRgb, setData} from './ui/html.js';
import {homeKind, homeArrangement, keepHidden} from './core/homelayout.js';
import {createAttention, newAttention, seenAll} from './core/attention.js';
import {groupable, joinCalls, unjoinCalls} from './core/groups.js';
import {renderHome, homeCardSheet, addBoxSheet, sourceSheet, homeCardName, colorFor, speedLabel, roomDeviceIds, hasCard, showsCard, homeCamId} from './ui/home.js';
import {energyParts, energySeries, ENERGY_HOURS, ENERGY_REFRESH} from './core/energy.js';
import {lightSheet, fanSheet, coverSheet, roomSheet, alertsSheet, pickerSheet, pickerList, menuSheet, confirmSheet, micSheet, cameraSheet, ptzAddSheet} from './ui/sheets.js';
import {ptzPresetCalls, ptzPatrolCalls, ptzTrackCalls, presetProblem} from './core/ptz.js';
import {camStatus, probeStream} from './core/camstatus.js';
import {arrangeBar, hiddenSheet, itemName, sectionLabel} from './ui/arrange.js';
import {arranged, hidePatch, orderPatch, cameraSwapPatch, HOME_CARDS} from './core/arrange.js';
import {renderSettings, settingsSplit, SETTINGS_PAGES, SKIN_INFO, LAYOUT_NAMES} from './ui/settings.js';
import {resetSheet, exportSheet, importSheet} from './ui/backup.js';
import {exportSettings, exportFileName, readSettings, planImport, EXPORT_MAX_BYTES, IMPORT_ACCEPT} from './core/transfer.js';
import {scriptUrlOf, freshenScript} from './core/refresh.js';
import {offerBoard} from './ui/firstrun.js';
import {installedVersion, pgDashResources, healPlan, healUrls, HEAL_KEY, compareVersions, updateOffer, updateStatus, pgDashRepo} from './core/selfupdate.js';
import {updateAskSheet, updateNotesSheet} from './ui/update.js';
import {renderSetup} from './ui/setup.js';
import {startLesson, lessonBack, lessonNext, lessonTap, lessonAt, lessonSlide, lessonColor, lessonText, renderLesson} from './ui/lesson.js';
import {roomOf, homeSpace, spaceNamePatch, spaceTogglePatch} from './core/spaces.js';
import {spaceAddSheet, spaceAddList, spaceNameSheet} from './ui/spaces.js';
import {findList, foundSheet, pickRoomSheet, roomSensorSheet, contactSheet, moveInfo} from './ui/finder.js';
import {displayUnits, shows24, weatherIn, convertTemp, shownClimate} from './core/units.js';
import {isLockedAct, isLockedHold} from './core/lock.js';
import {CONTACT_WORDS} from './core/finder.js';
import {canSuggest, usageMessages, countUses} from './core/usage.js';
import {hasDevice, detectDevice, screenPixels, uiScale, densityFor, startSetup, startQuick, deviceMark, syncChoices, leftovers, leftoversFor, deviceLabel, isConfigured, setupPick, setupMove, setupSteps, setupDone, setupPatch} from './core/device.js';
import {quickPatch, quickTap, withDraft, shownRooms} from './core/quick.js';
import {renderRooms} from './ui/rooms.js';
import {renderClimate, dial, dialFrame, dialValue, climatePicker} from './ui/climate.js';
import {renderMedia, pickPlayer, playerOrder, mmss, playerSheet} from './ui/media.js';
import {renderSecurity, liveCameraCard} from './ui/security.js';
import {renderCalendar, monthGrid, calDaySheet, calEventSheet} from './ui/calendar.js';
import {renderTasks} from './ui/tasks.js';
import {renderVehicles, carDetailsSheet, carMenuSheet, carRowMenuSheet, carPartMenuSheet, carMapSheet, carClimateSheet, carTiresSheet, carHistorySheet} from './ui/vehicles.js';
import {renderCovers, shadeRooms} from './ui/covers.js';
import {homePlayers, homePlayersPatch, addPlayer} from './core/players.js';
import {addPlayersSheet, addPlayersList, playerInfoSheet, homeRoomSheet, cameraPickSheet, homeCamSheet} from './ui/playerlist.js';
import {playerPickerSheet, mediaPickSheet, groupSheet, browseSheet, volumeFromSheet, BROWSE_LIMIT} from './ui/player.js';
import {browserInfo} from './core/browser.js';
import {weatherSheet} from './ui/weather.js';
import {personSheet} from './ui/person.js';
import {renderAlerts, issueMenuSheet, ignoredSheet, haPageSheet} from './ui/alerts.js';
import {renderPhoneHome, moreSheet} from './ui/phone.js';
import {pageBlocks, canAdjust, arrangePage, pageMenuSheet} from './ui/pages.js';
import {pageName} from './ui/quick.js';
import {pageLayoutPatch} from './core/pagelayout.js';
import {clockDue, holdsNative, windowStart, shiftRange, shiftAt, clockActions, clockTap, tapCloses, CLOCK_MAX_ACTIONS, BLUR_SHARE, BLUR_WIDTH, burnInParts, photoShiftAt, PHOTO_SHIFT_MS} from './core/clock.js';
import {createBacklight} from './core/backlight.js';
import {clockFace, clockControls, clockPicker, clockActionItems} from './ui/clock.js';
import {phoneNav, navIndicator, backStep, backDepth, backLevel} from './core/phone.js';
import {vehicleDevices} from './core/vehicles.js';
import {renderSports, teamSheet, teamMenuSheet} from './ui/sports.js';
import {allTeams} from './core/sports.js';
import {carDetailRows, carSections, carCardPatch} from './core/cars.js';
import {defaultSensor, roomSensors, hiddenRoomSensors, historyMessage, parseHistory, downsample, rangeHours, pointAt} from './core/history.js';
import {historySheet, readoutText} from './ui/history.js';
import {stateKind, stateHistoryMessage, logbookMessage, parseStateRows, whoDid} from './core/statehistory.js';
import {stateHistorySheet} from './ui/statehistory.js';
import {timerList, helperCalls, helperStart, leftText, timerTarget} from './core/timers.js';
import {timerSheet} from './ui/timers.js';
import {createScene} from './ui/synthwave-scene.js';
import {createSky} from './ui/skyscape.js';
import {createThemeFiles, FILE_SKINS, OVER_FLAT_SKINS, themeFull} from './core/themefile.js';
import {shownSkin, holdFor, newRule, editRule, shiftRule, normalizeSchedule, defaultRules, modeNow} from './core/schedule.js';
import {birthdaysNow, normalizeBirthdays, newBirthday, editBirthday, namesText, PREVIEW_MS} from './core/birthday.js';
import {bdDecor, bdConfetti} from './ui/birthday.js';

const SCRIPT_URL = scriptUrlOf(new Error().stack);   // where this build came from, for Refresh Dashboard
// Settings that change how the house is read, so the model is built again when one is saved.
const MODEL_SETTINGS = ['hidden', 'vehicleKinds', 'volumeFrom', 'mediaAdded', 'aliases', 'placed', 'roomSensors', 'contactKinds', 'inside', 'unitTemp', 'tempStep', 'ptzPresets'];
const HOLD_MS = 480;
const PRESS_MS = 180;   // a finger down this long is holding, not tapping: what's under it starts to sink in
const IDLE_CHECK_MS = 5000;          // how often to check whether it's time to return to the default page (profile.idleHome seconds after the last tap)
const CLOCK_CONTROLS_MS = 6000;      // Clock Mode's buttons stay this long after a tap
const HOLD_AGAIN_MS = 20000;         // how often a hold on Kiosk Satellite's screensaver is renewed
const VIEWS = {alerts: renderAlerts, rooms: renderRooms, climate: renderClimate, media: renderMedia, security: renderSecurity, calendar: renderCalendar, tasks: renderTasks, vehicles: renderVehicles, sports: renderSports, covers: renderCovers};
const REFRESH_MS = 1000;
const HEALTH_MS = 30000;             // device health is re-read at least this often (so a grace period can run out)…
const HEALTH_MIN_MS = 5000;          // …and at most this often while Home Assistant's states keep changing
/** Copies text where the clipboard API isn't offered too (pages on plain http). */
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* the older way */ }
  const t = document.createElement('textarea');
  t.value = text;
  t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(t);
  t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* not allowed */ }
  t.remove();
  return ok;
}
const clamp01 = v => Math.min(1, Math.max(0, v));
/** The nearest ancestor that actually scrolls (a long list, the page, a sheet). */
function scrollerOf(el) {
  for (let n = el.parentElement; n; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY;
    if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 2) return n;
  }
  return null;
}

/** Everything above the card that has scrolled (Home Assistant's page and its containers), across shadow roots. */
function outerScrolled(el) {
  const out = [];
  for (let n = el.parentNode || el.host; n; n = n.parentNode || n.host) if (n.nodeType === 1 && n.scrollTop > 0) out.push(n);
  const d = document.scrollingElement;
  if (d && d.scrollTop > 0 && !out.includes(d)) out.push(d);
  return out;
}

/**
 * Clock Mode's blurred photo, made once at about the screen's size so the blur is only what was asked for: the canvas's own
 * blur where it has one, else shrunk by the radius and smoothed back up. `share`: the radius as a share of the width.
 */
async function blurPhoto(src, share) {
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const W = Math.min(BLUR_WIDTH, img.naturalWidth || BLUR_WIDTH), H = Math.max(1, Math.round(W * img.naturalHeight / img.naturalWidth)), px = Math.max(1, Math.round(W * share));
    const can = (w, h) => Object.assign(document.createElement('canvas'), {width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h))});
    const out = can(W, H), g = out.getContext('2d');
    g.filter = `blur(${px}px)`;
    if (g.filter === `blur(${px}px)`) g.drawImage(img, -px * 2, -px * 2, W + px * 4, H + px * 4);   // the canvas blur fades the edges: draw a little larger
    else {   // no canvas blur (older Safari): halve it down to about the radius and smooth it back up
      let cur = img, w = W, h = H;
      const n = Math.max(1, Math.round(Math.log2(px * 1.2)));
      for (let i = 0; i < n; i++) { const c = can(w /= 2, h /= 2); c.getContext('2d').drawImage(cur, 0, 0, c.width, c.height); cur = c; }
      for (let i = 0; i < n - 1; i++) { const c = can(w *= 2, h *= 2), cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high'; cg.drawImage(cur, 0, 0, c.width, c.height); cur = c; }
      g.imageSmoothingQuality = 'high';
      g.drawImage(cur, 0, 0, W, H);
    }
    return out.toDataURL('image/jpeg', 0.85);
  } catch { return null; }
}

class PgDash extends HTMLElement {
  static version = PG_DASH_VERSION;

  constructor() {
    super();
    this._view = 'home';
    this._section = null;        // the open Settings section (SETTINGS_PAGES), or null for the overview
    this._arrange = null;        // the section being rearranged (wiggling), if any
    this._browser = browserInfo(navigator.userAgent, navigator.userAgentData);
    this._sheet = null;
    this._setup = null;          // the device setup questions, while they're showing (see core/device.js)
    this._lesson = null;         // the tutorial, while it's showing (see ui/lesson.js)
    this._detectHw();
    this._opt = new Map();       // optimistic state: entity id → {patch, until, stamp}
    this._events = [];
    this._wx = {daily: null, hourly: null};
    this._hist = new Map();        // sensor history: "<sensor>|<span>" → {status, at, start, end, points}
    this._synced = true;
    const now = new Date();
    this._cal = {month: new Date(now.getFullYear(), now.getMonth(), 1), day: null, events: [], loading: false};
    this._todo = {};               // to-do list id → items, kept live by subscriptions
    this._todoSubs = new Map();
    this._sendLater = new Map();   // thermostat id → pending setpoint send
    this._lastTouch = Date.now();
    this._light = createBacklight({kiosk: () => window.kioskSatellite, saverActive: () => !!this._nativeSaver});
    this._clock = null;          // Clock Mode while it's open: {scheduled, tapped, openedAt, revealAt}
    this._wokeAt = Date.now();   // when the display last came back: loaded, shown again, or woken from Kiosk Satellite's screensaver
  }

  /** What this device looks like (device.js), for the setup tags and About. Run again when Kiosk Satellite names the model. */
  _detectHw(model = this._hwModel || '') {
    this._hwModel = model;
    const o = screen.orientation, wide = screen.width > screen.height;
    this._hw = detectDevice({ua: navigator.userAgent, touchPoints: navigator.maxTouchPoints,
      width: screen.width, height: screen.height, ratio: window.devicePixelRatio || 1, 
      landscape: !!o && /^landscape/.test(o.type) === wide && wide === (o.angle % 180 === 0),   // ignored when the browser contradicts itself
      kiosk: !!window.kioskSatellite, model});
  }

  setConfig(config) { this._config = {exclude: [], names: {}, common_rooms: [], ...config}; }
  getCardSize() { return 12; }

  set hass(hass) {
    const first = !this._hass, before = this._hass?.states;
    this._hass = hass;
    if (this._mapCard) this._mapCard.hass = hass;   // the open person panel's map follows them
    if (first) this._init();
    else if (this._model) this._followPageHelper(before);
    if (!first && this._model) this._schedule(this._pendingLevel === CHANGE_NOW ? CHANGE_NOW
      : changeUrgency(before, hass.states, {unlisted: this._unlisted || new Set(), shown: id => this._shows(id)}));
  }
  get hass() { return this._hass; }
  /** Does the model keep this entity anywhere (a device, a reading, a door, a car's part), or has this display chosen it? */
  _shows(id) {
    const m = this._model, p = this._profile;
    return !!(m.entities[id] || m.sensors?.[id] || m.readings?.[id] || m.contacts?.[id] || m.vehicles?.[id]
      || Object.hasOwn(p.placed || {}, id) || p.inside === id || p.alarm === id || JSON.stringify(p.roomSensors || {}).includes(`"${id}"`));
  }

  connectedCallback() {
    window.__pgDashCardSeen = true;   // the first-run setup offer stays away where the card is already in use
    if (!this.shadowRoot) {
      // the first paint is already this display's theme (from the profile this browser kept), and nothing moves until the first render
      this._skinNames ||= Object.fromEntries(Object.entries(SKIN_INFO).map(([k, v]) => [k, v[0]]));
      let dark = true; try { dark = !window.matchMedia?.('(prefers-color-scheme: light)')?.matches; } catch { /* no matchMedia */ }
      const look = startLook(cachedProfile(), {states: this._hass?.states, tz: this._hass?.config?.time_zone, names: this._skinNames, prefersDark: dark});
      this.attachShadow({mode: 'open'}).innerHTML = `<style>${CSS}</style>
        <div class="pg" data-skin="${esc(look.skin)}" data-theme="${look.theme}" data-accent="${esc(look.accent)}" data-tint="${look.tint}" data-palette="${look.palette}" data-phase="${look.phase}" data-motion="still">
          <div class="ambient"><div class="base"></div><div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div><div class="grain"></div><div class="th-wall"></div><div class="th-fx th-a"></div><div class="th-fx th-b"></div><div class="th-fx th-c"></div><div class="th-fx th-i"></div><div class="th-fx th-j"></div><div class="th-fx th-k"></div><div class="th-fx th-l"></div><div class="th-fx th-m"></div><div class="th-fx th-n"></div><div class="th-fx th-o"></div><div class="th-fx th-p"></div><div class="th-fx th-q"></div></div><div class="th-front"><div class="th-fx th-d"></div><div class="th-fx th-e"></div><div class="th-fx th-f"></div><div class="th-fx th-g"></div><div class="th-fx th-h"></div></div><style id="theme-file"></style>
          <div class="ui"><div class="app"><nav class="rail"></nav><main><div id="view"><div class="empty" style="padding:30px">Reading your home…</div></div><div id="bday-root"></div></main></div>
          <div id="sheet-root"></div><div id="arrange-root"></div><div id="clock-root"></div><div id="toasts"></div></div>
        </div>`;
      this._bindEvents();
    }
    this._onResize = () => this._layout();
    this._ro = new ResizeObserver(this._onResize);
    this._ro.observe(this);
    addEventListener('resize', this._onResize);
    // Kiosk Satellite says when its screensaver ends: start again from the default page, as the idle return would have.
    this._onSaverStop = () => { this._nativeSaver = false; this._wokeAt = Date.now(); this._idleCheck(true); this._syncNative(true); this._syncScene(); this._syncSkies(); };
    this._onSaverStart = () => { this._nativeSaver = true; };
    this._onKsTimers = ev => { this._ksTimers = ev.detail || null; this._render(); };   // Kiosk Satellite's timers changed
    addEventListener('kiosksatellite:screensaverstop', this._onSaverStop);
    addEventListener('kiosksatellite:screensaverstart', this._onSaverStart);
    addEventListener('kiosksatellite:timers', this._onKsTimers);
    // Taps anywhere count as use, including in Home Assistant's own dialogs over the dashboard.
    this._onTouch = () => { this._lastTouch = this._touchedAt = Date.now(); };
    for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, this._onTouch, {capture: true, passive: true});
    this._onKey = ev => { if (this._clock) { if (ev.key === 'Escape') this._closeClock(); else this._revealClock(); } };
    addEventListener('keydown', this._onKey);
    this._onVisible = () => { if (!document.hidden) this._wokeAt = Date.now(); else this._flushSetpoints(); };
    document.addEventListener('visibilitychange', this._onVisible);
    this._onLeave = () => { this._flushSetpoints(); this._light.leave(); this._holdNative(false); };
    addEventListener('pagehide', this._onLeave);
    // Phones: the on-screen keyboard and the browser's toolbars change the visible height without always resizing the window.
    window.visualViewport?.addEventListener('resize', this._onResize);
    this._onPop = ev => this._onPopState(ev);
    addEventListener('popstate', this._onPop);
    if (this._model) { this._startTimers(); this._watch(); this._render(); }
  }

  disconnectedCallback() {
    this._flushSetpoints();
    this._ro?.disconnect();
    this._scene?.remove(); this._scene = null;
    for (const s of this._skies || []) s.remove();
    this._skies = [];
    if (this._camWatch) { clearInterval(this._camWatch.timer); this._camWatch = null; }
    removeEventListener('resize', this._onResize);
    removeEventListener('kiosksatellite:screensaverstop', this._onSaverStop);
    removeEventListener('kiosksatellite:screensaverstart', this._onSaverStart);
    removeEventListener('kiosksatellite:timers', this._onKsTimers);
    for (const t of ['pointerdown', 'keydown', 'wheel']) removeEventListener(t, this._onTouch, {capture: true});
    removeEventListener('keydown', this._onKey);
    document.removeEventListener('visibilitychange', this._onVisible);
    removeEventListener('pagehide', this._onLeave);
    this._endClock();
    this._holdNative(false);
    window.visualViewport?.removeEventListener('resize', this._onResize);
    removeEventListener('popstate', this._onPop);
    this._have = undefined;   // entries left behind are adopted (and taken away) when the card connects again
    this._stopTimers();
    this._unwatch();
  }

  /** The live subscriptions: forecasts, to-do lists and registry changes. Started again when the card comes back. */
  _watch() {
    this._subscribeWeather();
    this._syncTodoSubs();
    this._watchRegistries();
    this._followProfile();
  }
  /** Stops everything that would keep a removed card working (and kept in memory): a removed card draws nothing. */
  _unwatch() {
    clearTimeout(this._pending); this._pending = null; this._pendingLevel = null;
    clearTimeout(this._regTimer); this._regTimer = null;
    for (const u of this._unsubWx || []) if (typeof u === 'function') u();
    this._unsubWx = null; this._wxId = null;
    for (const unsub of this._todoSubs.values()) unsub.then(u => u?.());
    this._todoSubs.clear();
    for (const p of this._regSubs || []) p.then(u => u?.());
    this._regSubs = null;
    this._unsubProfile?.then(u => u?.());
    this._unsubProfile = null;
    this._hass?.connection?.removeEventListener?.('ready', this._onReady);
  }
  /** Reads the registries again when Home Assistant says they changed, once the burst is over; and after a reconnect, which may have missed some. */
  _watchRegistries() {
    if (this._regSubs || !this._hass?.connection?.subscribeEvents) return;
    const later = () => { clearTimeout(this._regTimer); this._regTimer = setTimeout(() => { this._regTimer = null; this._reloadRegistries(); }, REGISTRY_SETTLE_MS); };
    this._regPoll = false;
    this._regSubs = REGISTRY_EVENTS.map(type => this._hass.connection.subscribeEvents(later, type).catch(() => { this._regPoll = true; return null; }));
    this._onReady = later;
    this._hass.connection.addEventListener?.('ready', this._onReady);
  }

  // ── data ──────────────────────────────────────────────────────────────

  async _init() {
    try {
      this._store = createProfileStore({connection: this._hass.connection});
      const [registries] = await Promise.all([loadRegistries(this._hass.connection), this._store.load()]);
      this._registries = registries;
      this._regAt = Date.now();
      this._unlisted = unlistedIds(registries.entities);
      this._profile = this._store.current();
      this._markSeen();
      this._followProfile();   // changes saved on other devices synced with this display
      // Under Kiosk Satellite, learn this tablet's name so the Home page can find its own alarm sensor.
      // Its name also finds this display's voice mute switch (the Home microphone button).
      const info = window.kioskSatellite?.getDeviceInfo?.();
      if (info) info.then(d => { this._kioskName = d?.name || null; this._detectHw([d?.model, d?.device].filter(Boolean).join(' ')); this._kioskChecked = true; this._render(); }, () => { this._kioskChecked = true; this._render(); });
      else this._kioskChecked = true;
      // The page can load underneath Kiosk Satellite's screensaver; its start event has already passed then.
      window.kioskSatellite?.getKioskState?.().then(s => { this._nativeSaver = !!s?.screensaver?.active; }, () => {});
      this._loadKsTimers();
      this._light.set(null);   // a reload while Clock Mode had the screen dimmed: its own brightness back
      this._view = this._askedPage() || startPage(this._profile);   // this display's default page, unless an automation or the address asks for another
      this._refresh();
      this._startTimers();
      if (this._view === 'calendar') this._loadMonth();
      this._loadEvents();
      this._watchRegistries();
      this._loadRepairs();
      this._versionCheck(true);
    } catch (err) {
      this.shadowRoot.getElementById('view').innerHTML = `<div class="empty" style="padding:30px">PG Dash (Next) couldn't read Home Assistant: ${esc(err?.message || err)}</div>`;
    }
  }

  _startTimers() {
    this._stopTimers();
    this._timers = [
      setInterval(() => (this._stale ? this._refresh() : this._render()), 15000),   // clock, media progress, and readings nobody sees
      setInterval(() => this._tickTimers(), 1000),                  // timer countdowns
      setInterval(() => { if (this._view === 'security' || (this._view === 'home' && this.shadowRoot.querySelector('.hcam'))) { this._camTick = Math.floor(Date.now() / 10000); this._render(); } }, 10000),
      setInterval(() => { this._idleCheck(); this._clockCheck(); this._versionCheck(); if (hasDevice(this._profile)) this._store.touch(); }, IDLE_CHECK_MS),   // touch: at most every 12 hours
      setInterval(() => { this._loadEvents(); if (this._view === 'calendar') this._loadMonth(); }, 15 * 60000),
      setInterval(() => { if (this._regPoll || !this._regSubs || Date.now() - this._regAt >= REGISTRY_FALLBACK_MS) this._reloadRegistries(); }, 30 * 60000),   // no registry events: new rooms and devices the old way
      setInterval(() => this._loadRepairs(), 10 * 60000),          // Home Assistant's repairs (admins)
    ];
  }
  /** Kiosk Satellite's own timers (voice timers too), on a kiosk only. Its 'kiosksatellite:timers' event keeps them current. */
  _loadKsTimers() {
    try { window.kioskSatellite?.getTimers?.()?.then?.(r => { this._ksTimers = r || null; this._render(); }, () => {}); } catch { /* an older Kiosk Satellite: no timers */ }
  }
  /** Each running timer's digits, once a second, without drawing the page again. */
  _tickTimers() {
    const now = Date.now();
    for (const el of this.shadowRoot?.querySelectorAll('[data-end]:not(.hchart)') || []) { const t = leftText(Math.max(0, Math.ceil((+el.dataset.end - now) / 1000))); if (el.textContent !== t) el.textContent = t; }   // a history graph's span has a data-end too: not a timer
  }
  _stopTimers() { (this._timers || []).forEach(clearInterval); this._timers = []; }

  async _reloadRegistries() {
    try { this._registries = await loadRegistries(this._hass.connection); this._regAt = Date.now(); this._unlisted = unlistedIds(this._registries.entities); this._refresh(); } catch { /* keep the last good copy */ }
  }

  /** A rebuild for a change of this urgency (core/churn.js): at most once a second, sensor readings within 5 s, unseen ones at the next redraw. */
  _schedule(level = CHANGE_NOW) {
    const wait = changeWait(level, Date.now() - (this._lastRefresh || 0), REFRESH_MS);
    if (wait === null) { this._stale = true; return; }
    if (this._pending && this._pendingLevel <= level) return;   // one at least as soon is on its way
    clearTimeout(this._pending);
    this._pendingLevel = level;
    this._pending = setTimeout(() => { this._pending = null; this._pendingLevel = null; this._refresh(); }, wait);
  }

  _refresh() {
    this._lastRefresh = Date.now();
    this._stale = false;
    const {exclude} = this._config;
    const names = {...this._config.names, ...this._profile.aliases};   // this display's aliases win
    const m = buildModel({states: this._hass.states, ...this._registries}, {exclude, names, addPlayers: this._profile.mediaAdded, placed: this._profile.placed, roomSensors: this._profile.roomSensors,
      contactKinds: this._profile.contactKinds, vehicleKinds: this._profile.vehicleKinds, volumeFrom: this._profile.volumeFrom, hiddenSensors: hiddenRoomSensors(this._profile), keep: [this._profile.inside], units: this._units(), ptzPresets: this._profile.ptzPresets, carPhotos: this._store.household().carPhotos, calColors: this._store.household().calColors});
    if (this._store.household().hidden.length && !this._migrating) this._migrateHidden(m);
    const now = Date.now();
    for (const [id, o] of this._opt) {
      const confirmed = this._hass.states[id]?.last_updated !== o.stamp;
      if (o.until < now || confirmed || !m.entities[id]) this._opt.delete(id);
      else Object.assign(m.entities[id], o.patch);
    }
    for (const [id, o] of this._sendLater) if (m.entities[id]) Object.assign(m.entities[id], o.patch);   // setpoints still being tapped
    this._model = m;
    // Calendar colors can change on another display (household calColors): events already loaded take the new ones.
    const calCol = Object.fromEntries(m.calendars.map(c => [c.id, c.color]));
    for (const e of [...(this._events || []), ...(this._cal?.events || [])]) if (calCol[e.calendarId]) e.color = calCol[e.calendarId];
    if (this.isConnected) { if (m.weather.length) this._subscribeWeather(); this._syncTodoSubs(); }   // a removed card subscribes to nothing
    this._render();
  }

  /** The units this display shows (Settings → This Device → Regional formats). */
  _units() { return displayUnits(this._profile, this._hass.config); }

  /** What Find a Device looks through. The lookup by entity id is kept until the registries reload. */
  _finder() {
    if (this._regMap?.of !== this._registries) this._regMap = {of: this._registries, map: new Map((this._registries.entities || []).map(e => [e.entity_id, e]))};
    return {m: this._model, p: this._profile, states: this._hass.states, registry: this._regMap.map, devices: this._registries.devices || [], areas: this._registries.areas || [], exclude: this._config.exclude || []};
  }

  /**
   * How often what isn't on this display was used in the past week, for Find a Device. Asked when the page opens, then kept for ten
   * minutes (one after a failure). Only reads Home Assistant's history.
   */
  async _loadUsage() {
    const had = this._usage, now = Date.now();
    if (had && (had.status === 'loading' || now - had.at < (had.status === 'ok' ? 600e3 : 60e3))) return;
    this._usage = {...(had?.status === 'ok' ? had : {status: 'loading'}), at: now};   // an older answer stays up while a newer one is fetched
    let next;
    try {
      const find = this._finder(), ids = Object.keys(find.states).filter(id => canSuggest(find, id)), uses = new Map();
      for (const msg of usageMessages(ids, now)) for (const [id, rows] of Object.entries(await this._hass.connection.sendMessagePromise(msg) || {})) uses.set(id, countUses(id, rows));
      next = {status: 'ok', at: Date.now(), uses};
    } catch { next = {status: 'error', at: Date.now()}; }   // no recorder, say: the page lists what isn't on this display instead
    this._usage = next;
    if (this._view === 'settings' && this._section === 'find') this._render();
  }

  /** Where Home's Outside (`weather`) or Inside (`inside`) tile gets its reading on this display; empty is automatic. */
  async _setSource(k, v) {
    const saved = this._save({[k]: v || null});
    if (k === 'weather') this._subscribeWeather();
    this._render();
    return saved;
  }

  async _subscribeWeather() {
    // This display's own choice, then the card's, then the best forecast there is. A choice Home Assistant no longer has is passed over.
    const all = this._model?.weather || [], mine = all.find(w => w.id === this._profile?.weather)?.id;
    const id = mine || this._config.weather || all.find(w => w.forecast)?.id || all[0]?.id;
    if (!id || id === this._wxId) return;
    this._wxId = id;
    const kept = this._wx?.id === id ? this._wx : null;   // the same forecast again (the card came back): keep showing it meanwhile
    const wx = this._wx = {id, daily: kept?.daily || null, hourly: kept?.hourly || null}, stop = subs => (subs || []).forEach(u => typeof u === 'function' && u());
    stop(this._unsubWx);
    this._unsubWx = null;
    const sub = type => this._hass.connection.subscribeMessage(ev => { wx[type] = ev.forecast; this._render(); },
      {type: 'weather/subscribe_forecast', forecast_type: type, entity_id: id}).catch(() => null);
    const subs = await Promise.all([sub('daily'), sub('hourly')]);
    if (this._wx === wx && this._wxId === id && this.isConnected) this._unsubWx = subs; else stop(subs);   // another was chosen meanwhile, or the card was removed
  }

  async _loadEvents() {
    const start = new Date(), end = new Date(Date.now() + 7 * 864e5);
    this._loadBdayEvents();
    this._events = await this._fetchEvents(start, end);
    this._render();
  }

  /** The birthdays calendar's events from yesterday to tomorrow (core/birthday.js reads today's all-day ones), shown on Home or not. */
  async _loadBdayEvents() {
    const id = this._profile?.birthdays?.calendar;
    if (!id || !this._hass?.callApi) { this._bdayEvents = []; return; }
    const q = `start=${encodeURIComponent(new Date(Date.now() - 864e5).toISOString())}&end=${encodeURIComponent(new Date(Date.now() + 864e5).toISOString())}`;
    this._bdayEvents = await this._hass.callApi('GET', `calendars/${id}?${q}`).then(evs => evs.map(e => ({...eventTimes(e), title: e.summary || '', description: e.description || '', calendarId: id}))).catch(() => []);
    this._render();
  }

  /** Who is being celebrated now on this display (core/birthday.js), with each person's name and picture. */
  _bday(now, m, p) {
    const states = this._hass.states, people = Object.fromEntries((m.people || []).map(x => [x.id, {name: x.name.split(' ')[0], picture: states[x.id]?.attributes?.entity_picture || null}]));
    return birthdaysNow(p.birthdays, {now, tz: this._hass.config?.time_zone, people, events: this._bdayEvents || [], preview: (this._bdayPreview || 0) > Date.now()});
  }

  /**
   * The birthday overlay over the page area (ui/birthday.js), redrawn only when its size changes, and a confetti burst when Home
   * opens or the display wakes, at most every two minutes and only while things move.
   */
  _renderBday(ctx) {
    const root = this.shadowRoot.getElementById('bday-root'), on = ctx.bday.length > 0 && !this._setup && !this._lesson && !this._arrange;
    const main = root.parentElement, L = this._layoutInfo, key = on ? [L.name, L.tiny, main.clientWidth].join() : '';
    if (key !== this._bdayKey) { this._bdayKey = key; root.innerHTML = on ? `<div class="bd-decor">${bdDecor(L, main.clientWidth)}</div>` : ''; }
    const home = this._view === 'home', woke = this._wokeAt > (this._burstAt || 0), opened = home && this._bdayView !== 'home';
    this._bdayView = this._view;
    if (on && (opened || (home && woke)) && ctx.motion.mode === 'on' && !this._sheet && Date.now() - (this._burstAt || 0) > 120000) {
      this._burstAt = Date.now();
      root.querySelector('.bd-burst')?.remove();
      root.insertAdjacentHTML('beforeend', bdConfetti(main.clientHeight));
      const burst = root.lastElementChild;
      setTimeout(() => burst.remove(), 4500);
    }
  }

  /** Settings → Show it now: the overlay for a minute, as if today were the first person's birthday, with its confetti. */
  _bdayShow() {
    this._bdayPreview = Date.now() + PREVIEW_MS; this._burstAt = 0; this._bdayView = null;
    clearTimeout(this._bdayTimer);
    this._bdayTimer = setTimeout(() => this._render(), PREVIEW_MS + 50);
    this._render();
    const root = this.shadowRoot.getElementById('bday-root');
    if (this._motion().mode === 'on' && root.firstChild) { this._burstAt = Date.now(); root.insertAdjacentHTML('beforeend', bdConfetti(root.parentElement.clientHeight)); const b = root.lastElementChild; setTimeout(() => b.remove(), 4500); }
  }

  /** A typed name's photo, through Home Assistant's image upload (as person and area pictures use); its address is kept, not the picture. */
  async _bdayPhoto(id, file) {
    if (!file) return;
    try {
      const body = new FormData(); body.append('file', file);
      const r = await this._hass.fetchWithAuth('/api/image/upload', {method: 'POST', body});
      if (!r.ok) throw new Error(String(r.status));
      const {id: img} = await r.json();
      this._save({birthdays: editBirthday(this._profile.birthdays, id, 'photo', `/api/image/serve/${img}/512x512`)});
    } catch (err) {
      this._toast(String(err?.message) === '401' || String(err?.message) === '403' ? 'Only an administrator can upload photos to Home Assistant' : 'The photo didn’t upload · Home Assistant didn’t take it', 'alert');
    }
  }

  /** A car's photo, for one whose integration has none (or a better one): uploaded to Home Assistant, its address kept for every display. */
  async _carPhoto(device, file) {
    if (!file) return;
    if (this._profile.locked) return this._toast('Interface lock is on · turn it off in Settings to change this', 'lock', null, 4000);
    try {
      const body = new FormData(); body.append('file', file);
      const r = await this._hass.fetchWithAuth('/api/image/upload', {method: 'POST', body});
      if (!r.ok) throw new Error(String(r.status));
      const {id: img} = await r.json();
      await this._store.setCarPhoto(device, `/api/image/serve/${img}/512x512`);
      this._refresh();
      this._toast('Photo saved for every display', 'check');
    } catch (err) {
      this._toast(String(err?.message) === '401' || String(err?.message) === '403' ? 'Only an administrator can upload photos to Home Assistant' : 'The photo didn’t upload · Home Assistant didn’t take it', 'alert');
    }
  }

  /**
   * Flat's background photo, from this device: made at most 1920 pixels across first, so a weak tablet doesn't decode a
   * full-size camera picture, then uploaded to Home Assistant. Only its address is kept, on this display. `forClock`: Clock
   * Mode's photo instead (issue 2).
   */
  async _flatPhoto(file, forClock = false) {
    if (!file) return;
    if (this._profile.locked) return this._toast('Interface lock is on · turn it off in Settings to change this', 'lock', null, 4000);
    try {
      let blob = file;
      try {
        const bmp = await createImageBitmap(file), k = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
        const c = Object.assign(document.createElement('canvas'), {width: Math.round(bmp.width * k), height: Math.round(bmp.height * k)});
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        bmp.close?.();
        blob = await new Promise(ok => c.toBlob(b => ok(b || file), 'image/jpeg', 0.85));
      } catch { /* an older browser: the picture as it is */ }
      const body = new FormData(); body.append('file', blob, 'pg-dash-background.jpg');
      const r = await this._hass.fetchWithAuth('/api/image/upload', {method: 'POST', body});
      if (!r.ok) throw new Error(String(r.status));
      const {id: img} = await r.json();
      const photo = `/api/image/serve/${img}/original`;
      await this._save(forClock ? {clock: {...this._profile.clock, photo}} : {flatPhoto: photo});
      this._toast('Background photo set', 'check');
    } catch (err) {
      this._toast(String(err?.message) === '401' || String(err?.message) === '403' ? 'Only an administrator can upload photos to Home Assistant' : 'The photo didn’t upload · Home Assistant didn’t take it', 'alert');
    }
  }

  async _fetchEvents(start, end) {
    const off = this._profile?.calendarsOff || [];   // calendars this display leaves out (Settings → Calendar)
    const cals = (this._config.calendars || this._model?.calendars.map(c => c.id) || []).filter(id => !off.includes(id)).slice(0, 12);
    if (!cals.length || !this._hass.callApi) return [];
    const q = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
    const name = id => this._hass.states[id]?.attributes?.friendly_name || id;
    const lists = await Promise.all(cals.map(id => this._hass.callApi('GET', `calendars/${id}?${q}`).then(evs => evs.map(e => ({
      ...eventTimes(e), key: `${id}|${e.uid || e.summary}|${JSON.stringify(e.start)}`, title: e.summary || 'Busy', where: e.location || '', description: e.description || '',
      calendar: name(id), calendarId: id, color: this._model?.calendars.find(c => c.id === id)?.color || colorFor(id),
    }))).catch(() => [])));
    return lists.flat().filter(e => e.start).sort((a, b) => a.start - b.start);
  }

  /** Events for the 6-week grid of the month the Calendar page shows. */
  async _loadMonth() {
    const month = this._cal.month, grid = monthGrid(month);
    const end = new Date(grid[41].getFullYear(), grid[41].getMonth(), grid[41].getDate() + 1);
    this._cal = {...this._cal, loading: true};
    const events = await this._fetchEvents(grid[0], end);
    if (this._cal.month !== month) return;   // the month changed while loading
    this._cal = {...this._cal, events, loading: false};
    this._render();
  }

  /** Keeps one live subscription per to-do list (items arrive and change without polling). */
  _syncTodoSubs() {
    const want = new Set(this._model.todos);
    for (const [id, unsub] of this._todoSubs) if (!want.has(id)) { unsub.then(u => u?.()); this._todoSubs.delete(id); delete this._todo[id]; }
    for (const id of want) {
      if (this._todoSubs.has(id)) continue;
      this._todoSubs.set(id, this._hass.connection.subscribeMessage(ev => { this._todo = {...this._todo, [id]: ev.items || []}; this._render(); },
        {type: 'todo/item/subscribe', entity_id: id}).catch(() => { this._todo = {...this._todo, [id]: []}; return null; }));
    }
  }

  /** Back to this display's default page once nobody has touched the display for this profile's idle time (or right away when the screensaver ends). */
  _idleCheck(now = false) {
    const secs = this._profile?.idleHome;
    if (!secs || this._drag || this._lesson || (!now && Date.now() - this._lastTouch < secs * 1000)) return;
    // Settings stays put so a half-made change isn't lost; any other page, an open panel or arranging ends.
    const base = startPage(this._profile), away = this._view !== base && this._view !== 'settings';
    // Calendar starts again from today: someone may have browsed to another month, or the month has changed since.
    const {month, day} = this._cal, today = new Date();
    const calOff = base === 'calendar' && this._view !== 'settings' && (!!day || month.getMonth() !== today.getMonth() || month.getFullYear() !== today.getFullYear());
    if (!away && !calOff && !this._arrange && !(this._sheet && this._view === base)) return;
    if (calOff) this._cal = {...this._cal, month: new Date(today.getFullYear(), today.getMonth(), 1), day: null, events: []};
    if (away || calOff) { this._scrolls = {}; return this._go(base); }   // from the top, as at startup
    if (this._view === base) this._sheet = null;
    this._arrange = null; this._html = null;
    this._render();
  }

  /**
   * The page asked for as the dashboard opens (punch list 54): the page helper's, when it changed in the last minute (an
   * automation just set it, and the display was reloading or waking), else the address's `?page=`. Null for the default page.
   */
  _askedPage() {
    const h = this._profile?.pageHelper && this._hass?.states?.[this._profile.pageHelper];
    if (h && Date.now() - Date.parse(h.last_changed) < 60e3 && namedPage(h.state, this._profile)) return namedPage(h.state, this._profile);
    let q = null; try { q = new URLSearchParams(window.location?.search || '').get('page'); } catch { /* no address */ }
    return namedPage(q, this._profile);
  }

  /**
   * Follow a helper (Settings → Layout & Default Page): when this display's page helper changes to a page's key or name, that
   * page opens, as if someone had tapped it. Clock Mode closes. Only a change counts, so people can still leave the page, and
   * Return to Default Page brings the display back as usual. Not while setting up or in the tutorial.
   */
  _followPageHelper(before) {
    const id = this._profile?.pageHelper, now = id && this._hass.states[id];
    if (!now || now.state === before?.[id]?.state || this._setup || this._lesson) return;
    const page = namedPage(now.state, this._profile);
    if (!page) return;
    this._closeClock();
    this._lastTouch = Date.now();   // Return to Default Page counts from now
    if (page !== this._view || this._sheet || this._arrange) this._go(page);
  }

  /** Notes the device this display is open on, once it's set up, so the same device at another address can find it (deviceMark). */
  _markSeen() {
    const mark = deviceMark(), p = this._profile;
    if (!mark || !hasDevice(p) || p.seen === mark) return;
    this._profile = {...p, seen: mark};
    this._store.save(this._profile);   // nothing to draw: it only matters on the next first run elsewhere
  }

  /**
   * Setup's Sync with another: this browser becomes one of display `id`'s devices, with its own device answers (`device`), and
   * shares the rest. The profile made for it a moment ago goes, unless something was set on it since. The tutorial follows.
   */
  async _linkTo(id, device, fromSettings = false, drop = []) {
    const fresh = this._profile, name = this._store.all()[id]?.name;
    // From Settings, this device's own settings are kept on it first, so Stop syncing can bring them back.
    if (!(await this._store.link(id, {...device, seen: deviceMark(), learned: fromSettings && !!fresh?.learned}, fromSettings && isConfigured(fresh) ? fresh : null))) return this._toast('That display is gone · choose another', 'alert');
    this._profile = this._store.current();
    this._setSetup(null);
    // The display it was goes: nothing else shows it (Settings offers this only to a display no other device syncs with).
    if (fresh?.id !== id && (!isConfigured(fresh) || fromSettings)) await this._store.remove(fresh.id);
    // Sync with another's last question (issue 12): this device's old displays go too, when asked.
    for (const old of drop) if (old !== id) await this._store.forget(old);   // one removed above is already gone
    this._view = fromSettings ? 'home' : startPage(this._profile);
    this._html = null;
    this._toast(`Synced with the ${name || this._profile.name}`, 'check');
    this._refresh();
  }

  /**
   * For Sync with another's last question (issue 12): displays saved for this device before, and on a new one a half-finished
   * display of its own. From Settings (`edit`) this device's own display isn't asked about: Stop syncing brings it back.
   */
  _leftovers(edit = false) {
    const p = this._profile, mine = leftovers(this._store.all(), p.id, deviceMark());
    return !edit && isConfigured(p) ? [{id: p.id, name: p.name, words: 'Not finished', at: +p.updatedAt || null}, ...mine] : mine;
  }

  /** Stops syncing this device: it keeps a copy of the settings it shows, as a display of its own. */
  async _unlink() {
    const back = !!this._store.beforeSync(), p = await this._store.unlink();
    if (!p) return;
    this._profile = p;
    this._toast(back ? 'This device’s own settings are back' : 'This device has its own settings now', 'check');
    this._refresh();
  }

  /** For Settings: is this a synced device, and what are the display's other devices? */
  _syncInfo() {
    const bid = this._store.browserId(), raw = this._store.all()[this._profile.id], linked = this._store.linked();
    const others = syncedDevices(raw, bid).map(e => e.name || e.deviceName || deviceLabel(e.os ? e : raw) || 'Device');
    return {linked, others: linked ? [raw.name || deviceLabel(raw) || 'Device', ...others] : others, can: !linked && !others.length && syncChoices(this._store.all(), this._profile.id, deviceMark()).length > 0};
  }

  /** Another device synced with this display saved a change: show it here too. */
  _fromElsewhere(p) {
    const was = this._profile;
    if (!p || !was || p.id !== was.id || +p.updatedAt <= +was.updatedAt) return;
    this._profile = p;
    if (p.unitTemp !== was.unitTemp) this._hist.clear();
    this._healthCache = null;
    if (MODEL_SETTINGS.some(k => JSON.stringify(p[k]) !== JSON.stringify(was[k]))) this._refresh(); else this._render();
  }
  _followProfile() {
    if (!this._store || this._unsubProfile) return;
    this._unsubProfile = this._store.subscribe(p => this._fromElsewhere(p)) || null;
  }

  // ── Clock Mode (core/clock.js, ui/clock.js) ───────────────────────────
  // It lies over the dashboard and leaves it as it was: the idle return still takes the page underneath back to the
  // default page, so closing Clock Mode lands wherever the display would have been without it.

  /** Opens Clock Mode. `tapped`: someone asked for it, so its buttons (and the way out) show at once. */
  _openClock({tapped = false} = {}) {
    if (this._clock || !this._model) return;
    this._flushSetpoints();
    if (!tapped && history.state?.dialog && history.state.open !== false) history.back();   // a Home Assistant dialog left open would sit on top: Back closes it
    this._clock = {tapped, openedAt: Date.now(), scheduled: !!windowStart(this._profile.clock)};
    this.shadowRoot.getElementById('clock-root').innerHTML = '<div class="clockm" role="dialog" aria-label="Clock Mode"><div class="ck-photo"></div><div class="ck-bday"></div><div class="ck-stage"><div class="ck-block"></div></div><div class="ck-ctl"></div></div>';
    this._lightClock();   // before the native screensaver is stopped: while it shows, it reports its own brightness
    this._syncNative(true);
    this._render();
    if (tapped) this._revealClock();
    this._clockTick();
  }

  /** Closes Clock Mode. By hand (the default), the schedule then leaves the display alone until it's been idle a while. */
  _closeClock(byHand = true) {
    if (!this._clock) return;
    if (byHand) { this._clockClosedAt = this._heldAt = Date.now(); this._lastTouch = Date.now(); }   // _heldAt: a double tap on Exit doesn't reach the dashboard
    this._endClock();
    this._syncNative();
    this._render();
  }

  /** Takes the clock off the screen and stops everything it had running. */
  _endClock() {
    clearTimeout(this._clockTimer);
    clearTimeout(this._revealTimer);
    if (this._clock) this._light.set(null);
    this._clock = null;
    this.shadowRoot.getElementById('clock-root').innerHTML = '';
    this.shadowRoot.querySelector('.pg').removeAttribute('data-clock');
  }

  /** On each minute: the time, and (with burn-in reduction on) the next position. The only timer Clock Mode keeps. */
  _clockTick() {
    clearTimeout(this._clockTimer);
    if (!this._clock) return;
    this._clockTimer = setTimeout(() => { this._render(); this._clockTick(); }, 60000 - Date.now() % 60000 + 30);
  }

  /** Is it a time for little light: the night, or Clock Mode's scheduled hours? */
  _darkHours(now = new Date()) { return phaseOf(now.getHours()) === 'night' || !!windowStart(this._profile.clock, now); }

  /** The backlight for Clock Mode (Kiosk Satellite only): lowest, and brighter while the buttons show. */
  _lightClock() {
    if (this._clock && this._profile.clock.dim) this._light.set(!this._clock.revealAt ? 'low' : this._darkHours() ? 'night' : 'full');
  }

  _revealClock() {
    const c = this._clock;
    if (!c) return;
    if (!c.revealAt) c.revealAt = Date.now();
    c.tapped = true;
    this.shadowRoot.querySelector('.clockm').classList.add('reveal');
    clearTimeout(this._revealTimer);
    this._revealTimer = setTimeout(() => { c.revealAt = 0; this.shadowRoot.querySelector('.clockm')?.classList.remove('reveal'); this._lightClock(); }, CLOCK_CONTROLS_MS);
    this._lightClock();
    this._syncBack();
  }

  /** Opens Clock Mode when its schedule or screensaver time says so, and closes it when the schedule ends. */
  _clockCheck() {
    if (!this._profile || !this._model) return;
    const clock = this._profile.clock, now = new Date();
    this._syncNative();
    if (this._clock) {
      if (windowStart(clock, now)) this._clock.scheduled = true;
      else if (this._clock.scheduled) { this._clock.scheduled = false; if (!clock.idle) this._closeClock(false); }   // as the screensaver, it stays
      return;
    }
    if (document.hidden || this._drag || this._g || this._setup || this._lesson || this._sheet?.type === 'hapage') return;   // a Home Assistant page in a panel doesn't report its taps
    if (clockDue(clock, {now, quietMs: now - Math.max(this._lastTouch, this._wokeAt), closedAt: this._clockClosedAt || 0})) this._openClock();
  }

  /**
   * One screensaver at a time on Kiosk Satellite: its own waits while Clock Mode is showing or in charge (holdsNative),
   * and runs as usual otherwise. If its own is already up it's left alone, unless Clock Mode is opening (`take`).
   */
  _syncNative(take = false) {
    const want = !!this._profile && holdsNative(this._profile.clock, {open: !!this._clock});
    if (want && this._nativeSaver && !take) return;
    // Renewed now and then: a voice assistant's page code pauses and releases it too, which would end this hold.
    if (want !== !!this._heldNativeAt || (want && Date.now() - this._heldNativeAt > HOLD_AGAIN_MS) || (want && take)) this._holdNative(want);
  }
  _holdNative(hold) {
    if (!hold && !this._heldNativeAt) return;
    this._heldNativeAt = hold ? Date.now() : 0;
    try { window.kioskSatellite?.pauseScreensaver?.(hold)?.catch?.(() => {}); } catch { /* an older Kiosk Satellite: its own screensaver shows on top */ }
  }

  _renderClock(ctx) {
    const root = this.shadowRoot.querySelector('.clockm'), block = root.querySelector('.ck-block'), {width, height} = this._layoutInfo;
    this.shadowRoot.querySelector('.pg').toggleAttribute('data-clock', true);
    root.style.setProperty('--cw', `${width / 100}px`);
    root.style.setProperty('--ch', `${height / 100}px`);
    root.classList.toggle('dim', this._darkHours(ctx.now) && !(ctx.p.clock.dim && window.kioskSatellite?.setBrightness));   // with the backlight down, full-strength text stays readable
    this._clockPhoto(root, ctx.p.clock, ctx.hassUrl);
    const face = clockFace(ctx), controls = clockControls(ctx), c = this._clock;
    const hb = ctx.bday.length ? `Happy Birthday, ${namesText(ctx.bday)}` : '', hbEl = root.querySelector('.ck-bday');   // top center, while a birthday is on
    if (hbEl.textContent !== hb) hbEl.textContent = hb;
    const parts = burnInParts(ctx.p.clock), ph = root.querySelector('.ck-photo');
    const [px, py] = parts.photo ? photoShiftAt(Math.floor((Date.now() - c.openedAt) / PHOTO_SHIFT_MS)) : [0, 0];
    const pt = `translate(${px}px,${py}px)`;
    if (ph.style.transform !== pt) ph.style.transform = pt;   // a jump of a few pixels, no glide
    const step = parts.text ? Math.floor((Date.now() - c.openedAt) / 60000 + .5) : 0;
    const at = [step, width, height, face.length].join();
    if (face !== c.face) { morph(block, face); c.face = face; }
    if (controls !== c.controls) { morph(root.querySelector('.ck-ctl'), controls); c.controls = controls; }
    if (at === c.at) return;   // moved already for this minute, size and content
    c.at = at;
    const area = block.parentElement, [x, y] = shiftAt(step, shiftRange({width: area.clientWidth, height: area.clientHeight}, {width: block.offsetWidth, height: block.offsetHeight}));
    block.style.transform = `translate(${x}px,${y}px)`;
  }

  /**
   * Clock Mode's own photo (issue 2), as it is or blurred. The blurred copy is drawn once per photo on a small canvas and
   * kept, so a weak tablet never runs a blur filter over the whole screen; until it's ready the screen stays black.
   */
  _clockPhoto(root, {photo, photoLook}, hassUrl) {
    const src = photo ? hassUrl(photo) : null;
    const px = BLUR_SHARE[photoLook], key = `${src}|${px}`;
    const url = src && px ? (this._blurred?.key === key ? this._blurred.url : null) : src;
    if (src && px && this._blurred?.key !== key) {
      this._blurred = {key, url: null};
      blurPhoto(src, px).then(out => { if (this._blurred?.key !== key) return; this._blurred.url = out || src; if (this._clock) this._render(); });
    }
    if (root._photoUrl === (url || '')) return;
    root._photoUrl = url || '';
    root.toggleAttribute('data-photo', !!url);
    if (url) root.style.setProperty('--ck-photo', `url("${url}")`); else root.style.removeProperty('--ck-photo');
  }

  /**
   * Earlier builds hid devices on every display ("Hide from PG Dash"). Hiding is now per display and per
   * section, so each of those moves to this display's section where the device lives; then the old list is cleared.
   */
  async _migrateHidden(m) {
    this._migrating = true;
    const old = this._store.household().hidden;
    let p = this._profile;
    for (const id of old) {
      const e = m.entities[id];
      const sec = !e ? null : (e.kind === 'light' || e.kind === 'fan') && e.room ? `room:${e.room}` : e.kind === 'media' ? 'players'
        : e.kind === 'lock' || e.kind === 'cover' ? 'locks' : e.kind === 'camera' ? 'cameras' : e.kind === 'opening' ? (e.where === 'inside' ? 'doors-in' : 'doors-out') : null;
      if (sec) p = {...p, ...hidePatch(p, sec, id, true)};
    }
    await this._save({hidden: p.hidden});
    for (const id of old) await this._store.setHidden(id, false);
    this._migrating = false;
    this._refresh();
  }

  /**
   * Loads the open history panel's sensor and span from Home Assistant's recorder. A result (or a failure) is kept
   * for a minute, so switching back and forth is instant; Try again asks at once.
   */
  async _loadHistory(force = false) {
    const s = this._sheet;
    if (s?.type !== 'history' || !s.id) return;
    const key = `${s.id}|${s.range}`, have = this._hist.get(key), now = Date.now();
    if (!force && have && now - have.at < 60e3) return;   // loading, or loaded (or failed) within the last minute
    const hours = rangeHours(s.range), start = now - hours * 36e5;
    this._hist.set(key, {status: 'loading', at: now});
    let entry;
    try {
      const res = await this._hass.connection.sendMessagePromise(historyMessage(s.id, hours, now));
      // The first state can predate the span (it's the state at its start): pin it to the start.
      const from = this._model.sensors[s.id]?.from, to = this._units().temp;   // Home Assistant's history is in the sensor's own unit
      const pts = parseHistory(res, s.id).map(p => [Math.max(start, p[0]), from ? convertTemp(p[1], from, to) : p[1]]);
      entry = {status: 'ok', at: Date.now(), start, end: now, points: downsample(pts, 240)};
    } catch (err) {
      entry = {status: 'error', at: Date.now()};
    }
    this._hist.set(key, entry);
    if (this._hist.size > 12) this._hist.delete(this._hist.keys().next().value);
    if (this._sheet?.type === 'history') this._render();
  }

  /**
   * Loads the open state history popup (a lock, garage door, door, window or safety sensor): its states for the span, and
   * the logbook for who made each change. Kept for a minute like sensor history; without the logbook it still shows.
   */
  async _loadStateHistory(force = false) {
    const s = this._sheet;
    if (s?.type !== 'state-history' || !s.id) return;
    const key = `st|${s.id}|${s.range}`, have = this._hist.get(key), now = Date.now();
    if (!force && have && now - have.at < 60e3) return;
    const hours = rangeHours(s.range), start = now - hours * 36e5, ask = msg => this._hass.connection.sendMessagePromise(msg);
    this._hist.set(key, {status: 'loading', at: now});
    let entry;
    try {
      const lock = this._model.entities[s.id]?.kind === 'lock';
      const [res, log] = await Promise.all([ask(stateHistoryMessage(s.id, hours, now, lock)), ask(logbookMessage(s.id, hours, now)).catch(() => null)]);
      // Home Assistant users → their person's name, for "by Sam".
      const people = Object.fromEntries(Object.values(this._hass.states).filter(x => x.entity_id.startsWith('person.') && x.attributes?.user_id).map(x => [x.attributes.user_id, x.attributes.friendly_name || x.entity_id]));
      entry = {status: 'ok', at: Date.now(), start, end: now, rows: whoDid(parseStateRows(res, s.id, start), log, people)};
    } catch (err) {
      entry = {status: 'error', at: Date.now()};
    }
    this._hist.set(key, entry);
    if (this._hist.size > 12) this._hist.delete(this._hist.keys().next().value);
    if (this._sheet?.type === 'state-history') this._render();
  }

  /**
   * Loads a car reading's history for its popup: a number as points for the graph, anything else as its changes. Kept for a minute,
   * like a room sensor's.
   */
  async _loadCarHistory(force = false) {
    const s = this._sheet;
    if (s?.type !== 'car-hist' || !s.id) return;
    const key = `car|${s.id}|${s.range}`, have = this._hist.get(key), now = Date.now();
    if (!force && have && now - have.at < 60e3) return;
    const hours = rangeHours(s.range), start = now - hours * 36e5, cur = this._hass.states[s.id];
    const numeric = s.id.startsWith('sensor.') && Number.isFinite(parseFloat(cur?.state)) && String(parseFloat(cur.state)) === String(cur.state).trim();
    this._hist.set(key, {status: 'loading', at: now});
    let entry;
    try {
      if (numeric) {
        const res = await this._hass.connection.sendMessagePromise(historyMessage(s.id, hours, now));
        entry = {status: 'ok', at: Date.now(), start, end: now, points: downsample(parseHistory(res, s.id).map(p => [Math.max(start, p[0]), p[1]]), 240)};
      } else {
        const res = await this._hass.connection.sendMessagePromise(stateHistoryMessage(s.id, hours, now, s.id.startsWith('lock.')));
        entry = {status: 'ok', at: Date.now(), start, end: now, rows: parseStateRows(res, s.id, start)};
      }
    } catch (err) {
      entry = {status: 'error', at: Date.now()};
    }
    this._hist.set(key, entry);
    if (this._hist.size > 12) this._hist.delete(this._hist.keys().next().value);
    if (this._sheet?.type === 'car-hist') this._render();
  }

  async _startTimer(sec) {
    const s = this._sheet, target = timerTarget(this._profile.timer, this._hass.states, !!(this._ksTimers?.canStart && window.kioskSatellite?.startTimer));
    if (!(sec > 0) || s?.type !== 'timer') return;
    const ks = target?.src === 'ks', name = this.shadowRoot.querySelector('[data-timer-name]')?.value.trim() || '';
    const helper = s.helper || target?.id;
    this._haptic();
    this._sheet = null; this._render();
    const words = `${leftText(sec)}${name ? ` · ${name}` : ''}`;
    if (ks) {
      const ok = await window.kioskSatellite.startTimer({hours: Math.floor(sec / 3600), minutes: Math.floor(sec / 60) % 60, seconds: sec % 60, name});
      return ok ? this._toast(`Timer started · ${words}`, 'clock') : this._toast("The timer didn't start · Home Assistant didn't answer", 'alert');
    }
    if (!helper) return this._toast('No timer helper to start', 'alert');
    this._call(helperStart(helper, sec));
    return this._toast(`Timer started · ${words}`, 'clock');
  }

  /** Pause, resume, one more minute, cancel or dismiss a timer, on the kiosk or its Home Assistant helper. */
  _timerCtl(id, src, action) {
    const t = timerList(this._hass.states, this._ksTimers).find(x => x.id === id && x.src === src);
    if (!t) return;
    this._haptic();
    if (src === 'ks') {
      const ks = window.kioskSatellite;
      if (action === 'add') { const left = Math.max(0, Math.ceil(((t.endsAt || 0) - Date.now()) / 1000)) || t.left || 0, sec = left + 60; return ks?.controlTimer?.(id, 'set', {hours: Math.floor(sec / 3600), minutes: Math.floor(sec / 60) % 60, seconds: sec % 60}); }
      return ks?.controlTimer?.(id, action);
    }
    const calls = helperCalls(id, action, t);
    if (calls) this._call(calls);
  }

  _haName(id) {
    if (this._model?.ptzItems?.[id]) return this._model.ptzItems[id].value;   // a PTZ position or patrol: its name in UniFi Protect
    if (id.startsWith('area.')) return (this._registries.areas || []).find(a => a.area_id === id.slice(5))?.name || id.slice(5);
    return this._hass.states[id]?.attributes?.friendly_name || id;
  }

  /** The shared press-and-hold menu for an item, as held in `section`. A light or fan held in a room opens its own panel. */
  _openMenu(id, section) {
    if (id.startsWith('issue:')) { this._sheet = {type: 'issue', key: id.slice(6)}; return this._render(); }   // an issue on the Alerts page
    if (id.startsWith('card.')) { this._sheet = {type: 'homecard', id: id.slice(5)}; return this._render(); }   // one of Home's own cards
    if (id.startsWith('player.')) { this._sheet = {type: 'player-info', id: id.slice(7)}; return this._render(); }   // a speaker or TV in Settings
    if (id.startsWith('tile.')) { this._sheet = {type: 'source', which: id.slice(5)}; return this._render(); }   // Outside or Inside on Home
    if (id.startsWith('page.')) { this._sheet = {type: 'page', page: id.slice(5)}; return this._render(); }   // an open part of a page
    if (id === 'addbox.media') { this._sheet = {type: 'addbox'}; return this._render(); }   // Home's Add a speaker or TV box
    if (/^car-card:/.test(section || '')) { this._sheet = {type: 'car-part', id, car: section.slice(9)}; return this._render(); }   // a part of a car's card
    if (/^car-(read|ctl):/.test(section || '')) { this._sheet = {type: 'car-row', id, car: section.slice(section.indexOf(':') + 1), sec: section, back: this._sheet?.type === 'car' ? this._sheet : null}; return this._render(); }   // a row in a car's Details
    if (section === 'teams') { this._sheet = {type: 'team-menu', id, back: this._sheet?.type === 'team' ? this._sheet : null}; return this._render(); }   // a team on the Sports page, or its Schedule row
    if (section === 'cars') { const dev = id.slice(4); this._sheet = {type: 'car-menu', id: dev, haName: (this._registries.devices || []).find(d => d.id === dev)?.name || ''}; return this._render(); }   // a car's card on Vehicles
    const e = this._model.entities[id];
    if (e?.kind === 'cover' && e.available && section?.startsWith('room:')) { this._sheet = {type: 'cover', id, section, back: this._sheet?.type === 'room' ? this._sheet : null}; return this._render(); }
    const back = this._sheet && ['room', 'history', 'camera'].includes(this._sheet.type) ? this._sheet : null;   // held inside a room or history panel: return there
    const panel = e && e.available && section && section.startsWith('room:') && (e.kind === 'light' || e.kind === 'fan');
    this._sheet = panel
      ? {type: e.kind, id, section, back}
      : {type: 'item', id, section: section || null, back, haName: this._haName(id)};
    this._render();
  }

  /**
   * Offline devices and low batteries (health.js). The scan walks every entity, so it isn't repeated on each render:
   * at most every 5 s while states change, at least every 30 s (a grace period running out), and at once when the
   * registries reload. Ignoring and restoring only filter this list, so they show at once.
   */
  _health(now) {
    const c = this._healthCache, age = c ? now - c.at : Infinity;
    const stale = !c || c.reg !== this._registries || age >= HEALTH_MS || (c.states !== this._hass.states && age >= HEALTH_MIN_MS);
    if (!stale) return c.list;
    this._tempSeen ||= new Map();
    const list = findHealth({states: this._hass.states, ...this._registries},
      {exclude: this._config.exclude, vehicleKinds: this._profile.vehicleKinds, now, repairs: [...(this._repairs || []), ...(this._selfIssues || [])], seen: this._tempSeen, temp: this._units().chosen, admin: !!this._hass.user?.is_admin});
    this._healthCache = {states: this._hass.states, reg: this._registries, at: now, list};
    return list;
  }

  /** What the bell and the Alerts page show: active smoke/CO/leak alarms, then device issues this display doesn't ignore. */
  _alerts(issues, now) {
    const all = this._health(now), {active} = splitIgnored(all, this._profile.ignored);
    const safety = issues.filter(i => i.key.startsWith('safety:'));
    return {all, active, safety, count: safety.length + active.length};
  }

  /**
   * Home Assistant's repairs (Settings → Repairs), with their titles in the user's language. Admins only: the API
   * refuses anyone else, and only admins can open the Repairs page. Read at start, every 10 minutes and when Alerts opens.
   */
  async _loadRepairs() {
    const conn = this._hass?.connection;
    if (!conn || !this._hass.user?.is_admin || this._repairsBusy) return;
    this._repairsBusy = true;
    try {
      const res = await conn.sendMessagePromise({type: 'repairs/list_issues'});
      const live = (res?.issues || []).filter(i => !i.ignored && !i.dismissed_version);
      const domains = [...new Set(live.map(i => i.domain))];
      const tr = domains.length ? (await conn.sendMessagePromise({type: 'frontend/get_translations', language: this._hass.language || 'en', category: 'issues', integration: domains}).catch(() => null))?.resources || {} : {};
      const fill = (t, ph) => String(t).replace(/\{(\w+)\}/g, (m, k) => (ph && ph[k] != null ? ph[k] : m));
      this._repairs = live.map(i => {
        const t = i.translation_key && tr[`component.${i.domain}.issues.${i.translation_key}.title`];
        return {domain: i.domain, issue_id: i.issue_id, severity: i.severity, created: i.created, title: t ? fill(t, i.translation_placeholders) : null};
      });
      this._healthCache = null;
      this._render();
    } catch { /* keep the last list */ } finally { this._repairsBusy = false; }
  }

  /**
   * Opens one of Home Assistant's own pages (Repairs, Backups) in a pop-up over PG Dash. Navigating the whole window
   * there would strand a kiosk: HA's back arrow goes to HA's settings, not back to the dashboard.
   */
  _haPage(path) {
    if (!path) return;
    this._sheet = {type: 'hapage', path};
    this._render();
  }

  /**
   * Opens a page. On a phone each page keeps its own scroll position while the app is open (back to Home lands
   * where you left it), and tapping the page you're on scrolls it to the top.
   */
  _go(view) {
    if (view !== this._view) this._flushSetpoints();
    const viewEl = this.shadowRoot.getElementById('view');
    const same = view === this._view && !this._sheet;
    this._scrolls ||= {};
    this._scrolls[this._view] = this._view === 'settings' ? 0 : viewEl.scrollTop;   // Settings starts at the top of its overview
    this._findQ = '';
    this._view = view; this._section = null; this._arrange = null; this._html = null; this._sheet = null;
    if (view === 'calendar') this._loadMonth();
    if (view === 'alerts') this._loadRepairs();
    if (view === 'media') this._selPlayer = null;
    this._render();
    const phone = this._layoutInfo?.name === 'phone';
    // On a phone, Home Assistant's own page can be dragged (from the dock, or past the end of a page), which slides the card under its
    // header and leaves it there: changing pages puts it back (issue 7).
    if (phone && !this._typing()) { const outer = outerScrolled(this); for (const n of outer) n.scrollTop = 0; if (outer.length) this._layout(); }
    if (same) viewEl.scrollTo?.({top: 0, behavior: this._motion().mode === 'on' ? 'smooth' : 'auto'});
    else viewEl.scrollTop = phone ? this._scrolls[view] || 0 : 0;
  }

  /**
   * Opens one of Settings' sections, or the overview again with null (where it was scrolled to). On a wide screen both stay in
   * view, so only the section changes. Keyboard and screen reader focus follows.
   */
  _openSection(id) {
    if (this._view !== 'settings') this._go('settings');
    const view = this.shadowRoot.getElementById('view'), was = this._section, tops = () => [view, view.firstElementChild];
    const split = settingsSplit(this._layoutInfo);
    if (id && !was) this._setTops = tops().map(x => x.scrollTop);
    this._section = SETTINGS_PAGES[id] ? id : null;
    this._thOpen = null;   // the theme list's groups fold as they first did
    this._sheet = null;
    this._render();
    if (split) return;
    tops().forEach((x, i) => { x.scrollTop = this._section ? 0 : this._setTops?.[i] || 0; });
    view.querySelector(this._section ? '.set-h h1' : `[data-act=set-open][data-v="${was}"]`)?.focus({preventScroll: true});
  }

  /**
   * The phone's back button (Android, the Companion app's back gesture, a browser's Back). PG Dash keeps one history
   * entry of its own for each level that's open (a page other than the default one, arranging, each panel, each Browse folder),
   * numbered 1, 2, … above the dashboard's own entry (backDepth, backLevel). Back consumes one and PG Dash steps back
   * one level; nothing is added in return. Entries are only added while something opens, i.e. during a tap: Chrome
   * (and the Android WebView) marks an entry as skippable when the page adds the next one without a tap, and back
   * then jumps past it, which is what the single re-added entry of 1.0 ran into. Closing something with a tap (✕,
   * Home in the bar) takes the extra entries away again, so no stray back steps are left. At Home with nothing open
   * there are none, and back belongs to Home Assistant or the browser. Entries are only added on the phone layout:
   * a wall display has no back button, and its kiosk app may not expect history entries.
   */
  _syncBack() {
    if (this._unguarding || this._stepping || this._keepGuard) return;
    if (this._have === undefined) {   // first render: adopt the entries a reload left behind, so they're taken away below
      const lv = backLevel(history.state);
      this._have = lv || 0;
    }
    const want = this._layoutInfo?.name === 'phone' ? backDepth({view: this._view, sheet: this._sheet, arrange: this._arrange, base: startPage(this._profile), clock: !!this._clock?.tapped, section: this._section}) + (this._setup?.edit ? (this._setup.quick ? setupSteps(this._setup).indexOf(this._setup.step) : 0) + 1 : this._lesson?.again ? 1 : 0) : 0;
    if (want > this._have) {
      // Drop Home Assistant's dialog bookkeeping from the copy: the new entry mustn't look like one of its dialogs, nor
      // like the entry under one (opensDialog, which makes Home Assistant close its top dialog on arrival).
      const {dialog, open, oldState, opensDialog, dialogData, pgDashBack, ...rest} = history.state && typeof history.state === 'object' ? history.state : {};
      try {
        for (let i = this._have + 1; i <= want; i++) { history.pushState({...rest, pgDashBack: i}, ''); this._have = i; }
      } catch { /* history not available */ }
    } else if (want < this._have && !(history.state && typeof history.state === 'object' && 'dialog' in history.state && history.state.open !== false)) {
      // Closed from PG Dash itself (a tap): take the extra entries away again. Not while one of Home Assistant's dialogs
      // (more-info) has its entry on top: going back now would close it. Once it closes, its entry is gone and this runs.
      this._unguarding = true;
      this._unguardTo = want;
      history.go(want - this._have);
    }
  }

  _onPopState(ev) {
    if (this._unguarding) {   // our own history.go() from _syncBack
      this._unguarding = false;
      this._have = this._unguardTo;
      return this._syncBack();
    }
    const st = ev.state;
    // Home Assistant's own dialogs (more-info) keep their state in history too. A back that closes one lands on the
    // entry it was opened over (Home Assistant marks it opensDialog and keeps PG Dash's level), which is no PG Dash
    // step: the level is unchanged. Arriving on a dialog's own entry (forward) isn't either. Older Home Assistant
    // releases rewrote the entry below as {dialog, open: false}, without the level.
    if (st && typeof st === 'object' && 'dialog' in st && (st.open !== false || backLevel(st) === null)) return st.open === false ? this._syncBack() : undefined;
    const lv = backLevel(st);
    if (lv >= this._have) { this._have = lv; return this._syncBack(); }   // forward, or nothing of ours was left
    const steps = this._have - lv;
    this._have = lv;
    this._lastTouch = Date.now();
    // Normally one step. More only if the browser skipped one of our entries: keep the levels in step with history.
    this._stepping = true;
    try { for (let i = 0; i < steps; i++) this._back(); } finally { this._stepping = false; }
    this._syncBack();
  }

  /** One step back (see backStep). */
  _back() {
    if (this._setup?.quick && setupMove(this._setup, -1).step !== this._setup.step) return this._setSetup(setupMove(this._setup, -1));   // the review: back to the presets
    if (this._setup?.edit) { this._setup = null; return this._render(); }   // changing the device from Settings: leave without saving
    if (this._lesson?.again) return this._setLesson(null);
    const step = backStep({view: this._view, sheet: this._sheet, arrange: this._arrange, base: startPage(this._profile), clock: !!this._clock, section: this._section});
    if (step === 'close-clock') return this._closeClock();
    if (step === 'browse-up') return this._act({dataset: {act: 'bback'}});
    if (step === 'close-sheet') {
      if (this._sheet?.type === 'hapage') { this._healthCache = null; this._loadRepairs(); }
      this._sheet = this._sheet.back || null;
    } else if (step === 'end-arrange') { this._arrange = null; this._html = null; }
    else if (step === 'settings') return this._openSection(null);
    else if (step === 'base') return this._go(startPage(this._profile));
    this._render();
  }

  // Alerts is a page this display can turn off (Settings → Pages & Rooms), but it sits apart: directly above Settings.
  // Vehicles is in the navigation only while Home Assistant has a car.
  _tabs() { return enabledPages(this._profile).filter(([k]) => (k !== 'vehicles' || this._model?.cars?.length) && (k !== 'covers' || this._model?.shades) && (k !== 'sports' || allTeams(this._hass?.states).length > 0)); }

  // ── rendering ─────────────────────────────────────────────────────────

  _use24() { return shows24(this._profile, this._haUse24()); }
  _haUse24() {
    const tf = this._hass.locale?.time_format;
    if (tf === '24') return true;
    if (tf === '12') return false;
    try { return !new Intl.DateTimeFormat(this._hass.locale?.language, {hour: 'numeric'}).resolvedOptions().hour12; } catch { return false; }
  }

  /**
   * Scrolling navigation (phones): keeps the current page's button in view when the page changes, and sizes the indicator from the scroll
   * position. A page out of view that needs attention marks the indicator's end on its side (data-flag).
   */
  _navScroll(rail) {
    const row = rail.querySelector('.navscroll') || rail, ind = rail.querySelector('.navind'), own = row === rail;   // elsewhere the dock itself scrolls (2.26.2)
    if (ind && !row._pgScroll) { row._pgScroll = true; row.addEventListener('scroll', () => this._navInd(row, ind), {passive: true}); }
    const cur = row.querySelector('[aria-current=page]');
    if (cur && this._navAt !== this._view) {
      this._navAt = this._view;
      const across = row.scrollWidth > row.clientWidth + 1, a = across ? cur.offsetLeft - (own ? 0 : row.offsetLeft) : cur.offsetTop - (own ? 0 : row.offsetTop), len = across ? cur.offsetWidth : cur.offsetHeight;
      const pos = across ? row.scrollLeft : row.scrollTop, size = across ? row.clientWidth : row.clientHeight;
      if (a < pos || a + len > pos + size) row.scrollTo({[across ? 'left' : 'top']: Math.max(0, a + len / 2 - size / 2)});
    }
    if (ind) this._navInd(row, ind);
  }

  _navInd(row, ind) {
    const across = row.scrollWidth > row.clientWidth + 1, down = row.scrollHeight > row.clientHeight + 1;
    const [pos, size, all] = across ? [row.scrollLeft, row.clientWidth, row.scrollWidth] : [row.scrollTop, row.clientHeight, row.scrollHeight];
    const view = navIndicator({pos, size, all, flagged: [...row.querySelectorAll('.navbtn')].filter(b => b.querySelector('.dot') || b.classList.contains('alerting')).map(b => (across ? [b.offsetLeft - row.offsetLeft, b.offsetWidth] : [b.offsetTop - row.offsetTop, b.offsetHeight]))});
    setData(ind, 'over', across || down ? '' : null);
    setData(ind, 'flag', view.flag);
    ind.style.setProperty('--a', view.start.toFixed(4));
    ind.style.setProperty('--w', view.width.toFixed(4));
  }

  /** This display's motion: its setting, the device's reduced-motion preference and the frame check's verdict. */
  _motion() {
    this._rmq ||= window.matchMedia?.('(prefers-reduced-motion: reduce)');
    return motionState({animations: this._profile.animations, reduced: !!this._rmq?.matches});
  }

  /** The Synthwave theme's drawn background: there only while that theme is on, and moving only while it can be seen. */
  _syncScene() {
    const on = this._profile && (this._skinWas ?? this._skinNow().skin) === 'synthwave';
    if (!on) { this._scene?.remove(); this._scene = null; return; }
    this._scene ||= createScene(this.shadowRoot.querySelector('.ambient'), () => this._skinWas === 'synthwave' && this._motion().mode === 'on' && !this._clock && !this._sheet && !this._nativeSaver);
    this._scene.sync();
  }

  /**
   * Enhanced animations: a painter for each sky on the page (Home's Outside tile, the forecast), made and let go as they come and go.
   * On Home a sky holds still under an open panel; in Clock Mode and under Kiosk Satellite's screensaver every sky does.
   */
  _syncSkies() {
    const here = [...this.shadowRoot.querySelectorAll('.wxsky')];
    this._skies = (this._skies || []).filter(s => here.includes(s.host) || s.remove());
    for (const host of here) if (!this._skies.some(s => s.host === host)) {
      const inPanel = !!host.closest('#sheet-root');
      this._skies.push(createSky(host, () => this._motion().mode === 'on' && !this._clock && !this._nativeSaver && (inPanel || !this._sheet), () => this._layoutInfo?.zoom));
    }
    for (const s of this._skies) s.sync();
  }

  /**
   * The theme showing now: the display's own, unless its theme schedule's helper or one of its rules says otherwise. The date is Home
   * Assistant's, so the 15-second redraw changes it soon after the house's midnight.
   */
  _skinNow() {
    const now = this._skinShown();
    return this._preview ? {skin: this._preview, by: 'preview', under: now} : now;
  }

  /** A theme picked in Settings. Picked while the schedule shows another theme, the pick shows until the schedule's choice changes. */
  _pickSkin(k) {
    this._endPreview(false);
    const hold = holdFor(this._skinShown(), k);
    if (hold) this._toast(`Showing ${SKIN_INFO[k][0]} · ${SKIN_INFO[hold.over][0]} comes back when your theme schedule changes`, 'brush', null, 6000);
    return this._save({skin: k, themeHold: hold});
  }

  /** Preview in the theme list: the theme shows for 10 seconds, on this display only, and nothing is saved unless Use it is tapped. */
  _previewSkin(k) {
    this._endPreview(false);
    this._preview = k;
    this._previewT = setTimeout(() => this._endPreview(), 10000);
    this._toast(`Previewing ${SKIN_INFO[k][0]} for 10 seconds`, 'brush', () => this._pickSkin(k), 10000, 'Use it');
    this._render();
  }

  _endPreview(render = true) {
    clearTimeout(this._previewT);
    if (!this._preview) return;
    this._preview = null;
    if (render) this._render();
  }

  /** The theme the display's settings show now, without a preview. */
  _skinShown() {
    this._skinNames ||= Object.fromEntries(Object.entries(SKIN_INFO).map(([k, v]) => [k, v[0]]));
    const now = shownSkin(this._profile, {tz: this._hass?.config?.time_zone, states: this._hass?.states, names: this._skinNames});
    // a pick that has lapsed (the schedule moved on, or was switched off) is forgotten, so the same rule next year isn't held
    if (this._profile.themeHold && now.by !== 'pick' && !this._holdClearing) { this._holdClearing = true; setTimeout(() => { this._holdClearing = false; if (this._profile.themeHold && this._skinShown().by !== 'pick') this._save({themeHold: null}); }, 0); }
    return now;
  }

  /**
   * A theme from its own file (core/themefile.js): loads it the first time it shows, and puts its styles in the page. Until it's ready,
   * or if it can't load, the display shows Flat, and a failure says so with Retry. Its settings ride on the card as data-t-<key>.
   */
  _syncThemeFile(pg, skin) {
    this._themeFiles ||= createThemeFiles({fetch: (...a) => fetch(...a), scriptUrl: SCRIPT_URL, version: PG_DASH_VERSION, onChange: id => {
      if (this._themeFiles.state(id) === 'failed' && this._skinNow().skin === id) this._toast(`The ${SKIN_INFO[id][0]} theme couldn’t load · showing Flat`, 'alert', () => this._themeFiles.retry(id), 15000, 'Retry');
      this._render();
    }});
    const file = FILE_SKINS.includes(skin);
    if (file) this._themeFiles.load(skin);
    const ready = file && this._themeFiles.state(skin) === 'ready', css = ready ? this._themeFiles.css(skin) : '';
    const style = this.shadowRoot.getElementById('theme-file');
    if (style.textContent !== css) style.textContent = css;
    setData(pg, 'season', ready || (!file && OVER_FLAT_SKINS.includes(skin)) ? skin : null);
    const opts = themeFull(skin), keys = new Set([...(this._themeOptKeys || []), ...Object.keys(opts)]);
    for (const k of keys) setData(pg, `t${k[0].toUpperCase()}${k.slice(1)}`, opts[k] ?? null);   // data-t-lights
    this._themeOptKeys = Object.keys(opts);
  }

  _ctx() {
    const now = new Date(), m = this._model, p = this._profile, use24 = this._use24(), units = this._units();
    const issues = findIssues(m, {commonRooms: this._config.common_rooms, evening: isEvening(now.getHours()), now: +now});
    const w = m.weather.find(x => x.id === this._wxId);
    const wa = w && this._hass.states[w.id]?.attributes, shown = list => (wa ? list?.map(f => weatherIn(f, units, wa)) : list), forecast = {daily: shown(this._wx.daily), hourly: shown(this._wx.hourly)};
    const day = forecast.daily?.[0];
    const hours = (forecast.hourly || []).slice(0, 5).map(h => {
      const d = new Date(h.datetime), hr = d.getHours();
      return {label: use24 ? `${hr}:00` : `${hr % 12 || 12}${hr < 12 ? 'a' : 'p'}`, condition: h.condition, temperature: h.temperature};
    });
    return {
      m, p, now, use24, arrange: this._arrange, user: this._hass.user || null, kiosk: !!window.kioskSatellite, kioskName: this._kioskName, events: this._calShown(this._events), states: this._hass.states,
      timers: p.timersOn === false ? [] : timerList(this._hass.states, this._ksTimers, +now), ksTimers: this._ksTimers || null,
      selPlayer: this._selPlayer, cal: this._cal.events.length ? {...this._cal, events: this._calShown(this._cal.events)} : this._cal, todo: this._todo, forecast, units, autoUse24: this._haUse24(), find: this._finder(), findQ: this._findQ, update: updateOffer(this._hass.states, p, !!this._hass.user?.is_admin), updateAny: updateOffer(this._hass.states, p, !!this._hass.user?.is_admin, true), updStatus: updateStatus(this._hass.states), updCheck: this._updCheck || null, admin: !!this._hass.user?.is_admin, usage: this._usage, camTick: this._camTick || Math.floor(Date.now() / 10000),
      weather: w ? {entity: w, hi: day?.temperature, lo: day?.templow, hours} : null,
      issues, alerts: this._alerts(issues, +now), devices: this._registries.devices || [],
      mic: micState({kiosk: !!window.kioskSatellite, kioskName: this._kioskName, kioskChecked: this._kioskChecked, devices: this._registries.devices, entities: this._registries.entities, states: this._hass.states, pending: this._micPending}),
      hassUrl: u => (this._hass.hassUrl ? this._hass.hassUrl(u) : u),
      layout: this._layoutInfo || this._resolve(this._screen()),
      motion: this._motion(), skinNow: this._skinNow(), thOpen: this._thOpen, themeFile: id => this._themeFiles?.state(id), bday: this._bday(now, m, p),
      energy: {rates: this._registries.energy || null, hist: this._energyHist || null},
      climateUi: {wait: new Set(this._sendLater.keys()), frame: this._dialDrag ? {id: this._dialDrag.id, ...this._dialDrag.frame} : null},
    };
  }

  /** The Energy card's graph: the last hours of its sensors, loaded at most every five minutes, and only while it's on Home. */
  async _syncEnergy(ctx) {
    if (!hasCard(ctx, 'energy') || !showsCard(ctx.p, 'energy')) return;
    const parts = energyParts(ctx.p, ctx.energy.rates, ctx.states), key = parts.map(r => r.id).join(), now = Date.now(), h = this._energyHist;
    if ((h?.key === key && now - h.at < ENERGY_REFRESH) || this._energyBusy === key) return;
    this._energyBusy = key;
    try {
      const res = await this._hass.connection.sendMessagePromise({...historyMessage(parts[0].id, ENERGY_HOURS, now), entity_ids: parts.map(r => r.id)});
      const hist = Object.fromEntries(parts.map(r => [r.id, parseHistory(res, r.id)]));
      this._energyHist = {key, at: Date.now(), points: energySeries(parts, hist, this._hass.states, now - ENERGY_HOURS * 36e5, now)};
    } catch {
      this._energyHist = {key, at: Date.now(), points: null};   // no graph; the number still shows, and it tries again in five minutes
    }
    this._energyBusy = null;
    this._render();
  }

  /** Should a collapsed Status card be open for now, because of something new? What this display has seen survives a reload. */
  _statusNews({issues, now}) {
    const KEY = 'pg-dash:status-seen', p = this._profile;
    if (p.statusOpen || !p.statusAuto) { if (this._attn) { this._attn = null; try { localStorage.removeItem(KEY); } catch { /* blocked */ } } return false; }
    if (!this._attn) { let seen = null; try { seen = JSON.parse(localStorage.getItem(KEY)); } catch { /* blocked or damaged */ } this._attn = createAttention(seen && typeof seen === 'object' && !Array.isArray(seen) ? seen : null); }
    const news = newAttention(this._attn, issues, +now).length > 0, keys = Object.keys(this._attn.seen).sort().join();
    if (keys !== this._attnSaved) { this._attnSaved = keys; try { localStorage.setItem(KEY, JSON.stringify(this._attn.seen)); } catch { /* blocked */ } }
    return news;
  }

  /** Events from the calendars this display shows (a calendar switched off disappears at once, before the refetch). */
  _calShown(events) {
    const off = this._profile?.calendarsOff || [];
    return off.length ? events.filter(e => !off.includes(e.calendarId)) : events;
  }

  _render() {
    if (!this._model || !this.shadowRoot) return;
    if (this._drag) { this._dirty = true; return; }
    if (this._view === 'settings' && this._section === 'find') this._loadUsage();
    const ctx = this._ctx(), pg = this.shadowRoot.querySelector('.pg'), p = this._profile;
    if (this._view === 'home') this._syncEnergy(ctx);
    if (this._statusNews({...ctx, issues: hasService(p, 'security') ? ctx.issues : []})) ctx.p = {...p, statusOpen: true};
    const skin = ctx.skinNow.skin;
    this._skinWas = skin;
    setData(pg, 'skin', OVER_FLAT_SKINS.includes(skin) ? 'flat' : skin);   // a seasonal or inspired theme is Flat underneath
    this._syncThemeFile(pg, skin);
    setData(pg, 'theme', !MODE_SKINS.includes(skin) ? 'dark' : modeNow(p.theme, this._hass.states, this._hass.themes?.darkMode));   // Auto: by the sun
    setData(pg, 'accent', p.accent);
    setData(pg, 'sliders', p.accentSliders ? 'accent' : 'bulb');
    setData(pg, 'palette', p.flatColor);
    // Flat's own background photo: only on Flat itself, not the themes drawn over it.
    const photo = skin === 'flat' && p.flatPhoto ? p.flatPhoto : null;
    setData(pg, 'photo', photo ? 'on' : null);
    if (photo !== this._photoWas) { this._photoWas = photo; if (photo) pg.style.setProperty('--photo', `url("${photo}")`); else pg.style.removeProperty('--photo'); }
    setData(pg, 'swipe', p.coverSwipe);   // how a shade's tile is dragged: 'across' or 'updown'   // Flat only: 'kind' colors each page and kind of device (flat-styles.js)
    setData(pg, 'tint', p.tint);            // the flat theme's background color ('auto' follows the time of day)
    setData(pg, 'motion', ctx.motion.mode);
    setData(pg, 'phase', phaseOf(ctx.now.getHours()));
    // The device profile, for styles that need to target one combination of system, type and size.
    for (const [k, v] of [['os', p.os], ['device', p.deviceType], ['size', p.deviceSize]]) setData(pg, k, v || null);
    this._layout();
    if (!this._setup && !hasDevice(p) && !this._setupLater) { this._detectHw(); this._setup = startSetup(p, {rooms: ctx.m.rooms, phone: this._layoutInfo.name === 'phone', others: syncChoices(this._store.all(), p.id, deviceMark(), this._store.browserId())}); this._setup.user = this._hass?.user?.name || null; this._setup.mine = this._leftovers(); }
    // A new display practices holding before its first use. One set up before the lesson existed has already learned (profiles.js).
    if (!this._setup && !this._lesson && !p.learned && hasDevice(p)) this._lesson = startLesson();
    pg.toggleAttribute('data-locked', p.locked);
    pg.toggleAttribute('data-setup', !!(this._setup || this._lesson));   // the questions take the whole screen: no navigation
    this._syncScene();
    if (this._clock) { this._syncSkies(); this._renderClock(ctx); return this._syncBack(); }   // nothing underneath is redrawn until it closes
    const phone = this._layoutInfo.name === 'phone';
    const tabs = this._tabs();
    if (this._view !== 'settings' && !tabs.some(([k]) => k === this._view)) this._view = startPage(p);
    const alerts = ctx.issues.filter(i => !i.key.startsWith('common')).length;
    // Moving the dock's icons (hold one): the pages wiggle and drag; the logo, Settings and More stay put and do nothing.
    const docking = this._arrange === 'dock';
    const done = '<button class="navbtn dock-done" data-act="arrange-done"><span class="pill">' + icon('check') + '</span>Done</button>';
    const nav = (v, label, ic) => docking && v === 'settings' ? done : `<button class="navbtn${docking && v !== 'settings' ? ' wiggle' : ''}" ${docking ? (v === 'settings' ? '' : `data-move="page.${v}"`) : `data-act="nav" data-v="${v}"`} ${this._view === v ? 'aria-current="page"' : ''}><span class="pill">${icon(ic)}</span>${label}${v === 'security' && alerts ? '<span class="dot"></span>' : ''}</button>`;
    // Last in the order, as it starts out, the bell sits directly above Settings. It has the usual color when all is well, red while anything needs attention.
    const n = ctx.alerts.count;
    const bell = `<button class="navbtn bell ${n ? 'alerting' : ''}${docking ? ' wiggle' : ''}" ${docking ? 'data-move="page.alerts"' : 'data-act="nav" data-v="alerts"'} ${this._view === 'alerts' ? 'aria-current="page"' : ''} aria-label="${n ? `Alerts: ${n} need${n === 1 ? 's' : ''} attention` : 'Alerts: all clear'}"><span class="pill">${icon('bell')}</span>Alerts</button>`;
    const item = t => (t[0] === 'alerts' ? bell : nav(...t)), bellLast = tabs[tabs.length - 1][0] === 'alerts';
    let rail = `<button class="logo" ${docking ? '' : 'data-act="clock"'} aria-label="Open Clock Mode" title="Clock Mode"><b>PG</b></button>${(bellLast ? tabs.slice(0, -1) : tabs).map(item).join('')}<div class="spacer"></div>${bellLast ? bell : ''}${nav('settings', 'Settings', 'settings')}`;
    if (phone) {
      // A phone's bar holds five: Home and the first pages, then More for the rest (Alerts and Settings included).
      const all = [...tabs, ['settings', 'Settings', 'settings']];
      const {bar, more} = p.navScroll ? {bar: all, more: []} : phoneNav(all);
      this._more = more;
      const inMore = more.some(([k]) => k === this._view);
      const flag = more.some(([k]) => (k === 'alerts' && n) || (k === 'security' && alerts));
      const moreBtn = more.length && docking ? done : more.length ? `<button class="navbtn more" ${docking ? '' : 'data-act="nav-more"'} ${inMore ? 'aria-current="page"' : ''} aria-label="More pages${flag ? ', something needs attention' : ''}" aria-expanded="${this._sheet?.type === 'more'}"><span class="pill">${icon('apps')}</span>More${flag ? '<span class="dot"></span>' : ''}</button>` : '';
      // Scrolling navigation: every button in one sliding row, and a thin bar in the rail's own padding that shows how much of it is in view.
      rail = p.navScroll ? `<div class="navscroll" data-section="dock">${bar.map(item).join('')}</div><i class="navind" aria-hidden="true"><b><s></s></b></i>` : bar.map(item).join('') + moreBtn;
    } else this._more = [];
    const railEl = this.shadowRoot.querySelector('.rail');
    railEl.dataset.section = 'dock';
    if (railEl._html !== rail) { morph(railEl, rail); railEl._html = rail; }
    setData(pg, 'navscroll', phone && p.navScroll ? '' : null);
    this._navScroll(railEl);
    const html = this._setup ? renderSetup(this._setup, {m: ctx.m, p, detected: this._hw}) : this._lesson ? renderLesson(this._lesson) : this._view === 'settings'
      ? renderSettings({...ctx, section: this._section, household: this._store.household(), synced: this._synced, sync: this._syncInfo(), version: PG_DASH_VERSION, browser: this._browser, detected: this._detected()})
      : this._arrange === `page:${this._view}` ? arrangePage(ctx, this._view) : VIEWS[this._view] ? VIEWS[this._view](ctx) : phone ? renderPhoneHome(ctx) : renderHome(ctx);
    if (html !== this._html) { morph(this.shadowRoot.getElementById('view'), html); this._html = html; }
    this._renderBday(ctx);
    this._renderSheet(ctx);
    this._mountCameraStreams();
    this._watchCamera();
    this._syncSkies();
    pg.toggleAttribute('data-sheet', !!this._sheet);   // the wallpaper pauses under an open panel (its blurred backdrop is costly to redraw)
    pg.toggleAttribute('data-arranging', !!this._arrange);   // lifts toasts above the arranging bar
    const bar = arrangeBar(ctx), barEl = this.shadowRoot.getElementById('arrange-root');
    if (barEl._html !== bar) { morph(barEl, bar); barEl._html = bar; }
    this._syncBack();
  }

  // HA's picture-entity card owns playback and releases its stream when the host is removed. (Its plain picture card
  // ignores camera_view and draws nothing, which left the snapshot showing: item 44.)
  _mountCameraStreams() {
    for (const host of this.shadowRoot.querySelectorAll('[data-camera-stream]')) {
      if (host.firstChild) { host.firstChild.hass = this._hass; continue; }
      if (host._loading || host._failed) continue;
      host._loading = true;
      const id = host.dataset.cameraStream;
      Promise.resolve().then(async () => {
        const helpers = window.loadCardHelpers ? await window.loadCardHelpers() : null;
        if (!helpers?.createCardElement) throw new Error('Home Assistant card helpers are not available');
        const card = await helpers.createCardElement(liveCameraCard(id));
        if (!host.isConnected) return;
        card.hass = this._hass;
        host.appendChild(card);
      }).catch(err => { host._failed = true; console.warn('PG Dash (Next): live camera unavailable', err); });
    }
  }

  /** The camera popup's badge, from the camera's state, this display's link and the frames its player shows (camstatus.js). */
  _camNow(m) {
    const w = this._camWatch, link = this._hass.connected !== false && navigator.onLine !== false;
    return camStatus(m.entities[this._sheet.id], link, w?.id === this._sheet.id ? w : {start: Date.now()}, Date.now());
  }

  // While the camera popup is open, look at its player once a second and redraw only when the badge would change.
  _watchCamera() {
    const s = this._sheet, w = this._camWatch;
    if (s?.type !== 'camera') { if (w) { clearInterval(w.timer); this._camWatch = null; } return; }
    if (w?.id === s.id) return;
    if (w) clearInterval(w.timer);
    const watch = this._camWatch = {id: s.id, start: Date.now(), frame: 0, failed: false, last: {}, key: null};
    watch.timer = setInterval(() => {
      const host = this.shadowRoot.querySelector('#sheet-root [data-camera-stream]');
      if (host) {
        const r = probeStream(host, watch.last);
        if (r.frame) { watch.frame = Date.now(); watch.failed = false; } else if (r.failed || host._failed) watch.failed = true;
      }
      const key = this._sheet?.type === 'camera' ? this._camNow(this._model).key : null;
      if (key !== watch.key) { watch.key = key; this._render(); }
    }, 1000);
  }

  _renderSheet(ctx) {
    const root = this.shadowRoot.getElementById('sheet-root'), s = this._sheet;
    if (!s) { if (root.firstChild) root.innerHTML = ''; this._sheetHtml = null; this._mapCard = null; return; }
    let html = '';
    if (s.type === 'light' || s.type === 'fan') {
      const e = ctx.m.entities[s.id];
      if (!e) { this._sheet = null; return this._renderSheet(ctx); }
      const inShortcuts = ctx.p.shortcuts.includes(s.id);
      const locked = ctx.p.locked, ids = ctx.p.showIds;
      html = s.type === 'fan' ? fanSheet(e, ctx.m, s.section, {inShortcuts, locked, ids}) : lightSheet(e, ctx.m, s.section, {tab: s.tab, inShortcuts, locked, ids});
    } else if (s.type === 'cover') {
      const e = ctx.m.entities[s.id];
      if (e?.kind !== 'cover') { this._sheet = s.back || null; return this._renderSheet(ctx); }
      html = coverSheet(e, ctx.m, s.section, {locked: ctx.p.locked, ids: ctx.p.showIds});
    } else if (s.type === 'found' || s.type === 'room-pick' || s.type === 'room-sensor' || s.type === 'contact') {
      html = s.type === 'found' ? foundSheet(ctx, s.id) : s.type === 'room-pick' ? pickRoomSheet({...ctx, admin: !!this._hass.user?.is_admin, move: s.ask ? this._moveInfo(s.id) : null}, s) : s.type === 'room-sensor' ? roomSensorSheet(ctx, s) : contactSheet(ctx, s.id);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone from Home Assistant while it was open
    } else if (s.type === 'room') html = roomSheet(ctx, s.room || ctx.p.room, s);
    else if (s.type === 'hidden') html = hiddenSheet(ctx, s.sections || s.section);
    else if (s.type === 'confirm') html = confirmSheet(s);
    else if (s.type === 'car' || s.type.startsWith('car-')) {
      // A car's popups: Details, its press-and-hold menu, the map, Climate, Tires and a reading's history. Gone from Home Assistant: back out.
      const draw = {car: carDetailsSheet, 'car-menu': carMenuSheet, 'car-row': carRowMenuSheet, 'car-part': carPartMenuSheet, 'car-map': carMapSheet, 'car-climate': carClimateSheet, 'car-tires': carTiresSheet}[s.type];
      html = s.type === 'car-hist' ? carHistorySheet(ctx, s, this._hist.get(`car|${s.id}|${s.range}`)) : draw ? draw(ctx, s) : '';
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'update-ask') { html = updateAskSheet(ctx); if (!html) { this._sheet = null; return this._renderSheet(ctx); } }
    else if (s.type === 'update-notes') html = updateNotesSheet(ctx, s);
    else if (s.type === 'reset') html = resetSheet(s);
    else if (s.type === 'export') html = exportSheet(s, {displays: this._store.all(), own: ctx.p.id, can: this._fileSupport()});
    else if (s.type === 'import') html = importSheet(s, {m: ctx.m, p: ctx.p, plan: s.file && this._importPlan(s), skins: SKIN_INFO, layouts: LAYOUT_NAMES});
    else if (s.type === 'camera') {
      html = cameraSheet(ctx, s.id, this._camNow(ctx.m), this._ptzMoving?.until > Date.now() ? this._ptzMoving.id : null);
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'ptz-add') {
      html = ptzAddSheet(ctx, s);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'mic') { if (ctx.mic.status === 'none') { this._sheet = null; return this._renderSheet(ctx); } html = micSheet(ctx.mic); }
    else if (s.type === 'alerts') html = alertsSheet(ctx.issues);
    else if (s.type === 'issue') {
      html = issueMenuSheet(ctx, s.key);
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }   // it cleared while the menu was open
    }
    else if (s.type === 'ignored') html = ignoredSheet(ctx);
    else if (s.type === 'more') {
      if (!this._more?.length) { this._sheet = null; return this._renderSheet(ctx); }   // no longer a phone, or everything fits
      html = moreSheet(ctx, this._more, this._view);
    }
    else if (s.type === 'hapage') html = haPageSheet(s);
    else if (s.type === 'picker' && s.target === 'climate') html = pickerSheet(ctx.m, ctx.p.climateShortcuts, s.group, s.q, climatePicker(ctx), ctx.p.showIds);
    else if (s.type === 'picker') html = s.target === 'clock' ? pickerSheet(ctx.m, clockActions(ctx.p.clock), s.group, s.q, clockPicker(ctx.m, ctx.p), ctx.p.showIds) : pickerSheet(ctx.m, ctx.p.shortcuts, s.group, s.q, null, ctx.p.showIds);
    else if (s.type === 'homecard') html = homeCardSheet(ctx, s.id);
    else if (s.type === 'addbox') html = addBoxSheet();
    else if (s.type === 'source') html = sourceSheet(ctx, s.which);
    else if (s.type === 'page') html = pageMenuSheet(ctx, s.page);
    else if (s.type === 'team' || s.type === 'team-menu') {   // the Sports page: a game's details, or a team's press-and-hold menu
      html = s.type === 'team' ? teamSheet(ctx, s.id, s) : teamMenuSheet(ctx, s);
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }   // TeamTracker's sensor went away while it was open
    }
    else if (s.type === 'group') {
      const e = ctx.m.entities[s.id];
      if (!e?.available) { this._sheet = null; return this._renderSheet(ctx); }
      html = groupSheet(ctx.m, e, groupable(ctx.m, e, playerOrder(ctx.m, ctx.p)), ctx.p.showIds);
    }
    else if (s.type === 'volume-from') {
      if (ctx.m.entities[s.id]?.kind !== 'media') { this._sheet = null; return this._renderSheet(ctx); }
      html = volumeFromSheet(ctx.m, ctx.m.entities[s.id], ctx.p.showIds);
    }
    else if (s.type === 'media-pick') {
      html = ctx.m.entities[s.id] ? mediaPickSheet(ctx.m.entities[s.id], s.kind) : '';
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }   // switched off while the list was open
    }
    else if (s.type === 'player') {
      const e = ctx.m.entities[s.id];
      if (e?.kind !== 'media') { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone from Home Assistant while it was open
      html = playerSheet(e, ctx);
    }
    else if (s.type === 'players') html = playerPickerSheet(ctx, s);
    else if (s.type === 'add-players') html = addPlayersSheet(ctx, s);
    else if (s.type === 'player-info') {
      html = playerInfoSheet(ctx, s.id);
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'home-room') html = homeRoomSheet(ctx);
    else if (s.type === 'space-add') html = spaceAddSheet(ctx, s);
    else if (s.type === 'space-name') html = spaceNameSheet(ctx);
    else if (s.type === 'home-cam') html = homeCamSheet(ctx);
    else if (s.type === 'cam-change') {
      if (!ctx.m.entities[s.id]) { this._sheet = null; return this._renderSheet(ctx); }
      html = cameraPickSheet(ctx, s.id);
    }
    else if (s.type === 'browse') {
      if (!ctx.m.entities[s.id]) { this._sheet = null; return this._renderSheet(ctx); }
      html = browseSheet(ctx, s);
    }
    else if (s.type === 'weather') html = weatherSheet(ctx, s.id);
    else if (s.type === 'person') {
      if (!ctx.m.people.some(x => x.id === s.id)) { this._sheet = null; return this._renderSheet(ctx); }
      html = personSheet(ctx, s.id, s.map);
    }
    else if (s.type === 'item') {
      if (!s.id.startsWith('area.') && !ctx.m.entities[s.id] && !ctx.m.sensors?.[s.id] && !ctx.m.readings?.[s.id] && !ctx.m.ptzItems?.[s.id]) { this._sheet = null; return this._renderSheet(ctx); }
      html = menuSheet(ctx, s);
    } else if (s.type === 'timer') html = timerSheet(ctx, s);
    else if (s.type === 'cal-day') html = calDaySheet(ctx, s);
    else if (s.type === 'cal-event') {
      html = calEventSheet(ctx, s);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone after a refresh
    }
    else if (s.type === 'state-history') {
      html = stateHistorySheet(ctx, s, this._hist.get(`st|${s.id}|${s.range}`));
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone from Home Assistant while it was open
    } else if (s.type === 'history') {
      if (!ctx.m.rooms[s.room]) { this._sheet = s.back || null; return this._renderSheet(ctx); }
      // The chosen sensor was just hidden (or removed): move to the first one still shown.
      const shown = roomSensors(ctx.m, s.room, ctx.p);
      if (shown.length && !shown.some(x => x.id === s.id)) { this._sheet = {...s, id: shown[0].id}; this._loadHistory(); return this._renderSheet(ctx); }
      html = historySheet(ctx, s, this._hist.get(`${s.id}|${s.range}`));
    }
    if (!root.querySelector('.sheet')) root.innerHTML = '<div class="scrim" data-act="close-sheet"></div><div class="sheet" role="dialog"></div>';
    const sheet = root.querySelector('.sheet');
    sheet.className = `sheet s-${s.type} ${s.type === 'room' ? 'room-sheet' : s.type === 'browse' ? 'browse-sheet' : s.type === 'weather' ? 'wx-sheet' : s.type === 'person' || s.type === 'car-map' ? 'person-sheet' : s.type === 'hapage' ? 'hapage-sheet' : s.type === 'mic' ? 'mic-sheet' : s.type === 'more' ? 'more-sheet' : s.type === 'history' || s.type === 'car-hist' ? 'hist-sheet' : ''}`;
    if (html !== this._sheetHtml) { morph(sheet, html); this._sheetHtml = html; }
    this._mountMap(sheet);
  }

  /**
   * The person panel's map: Home Assistant's own map card, loaded only when the panel opens and dropped when it
   * closes (the sheet's DOM goes, and Leaflet with it). Without HA's card helpers the panel says so instead.
   */
  async _mountMap(sheet) {
    const host = sheet.querySelector('.pmap[data-map]');
    if (!host) { this._mapCard = null; return; }
    if (host.firstChild || host._loading) return;
    host._loading = true;
    const id = host.dataset.map, dark = this.shadowRoot.querySelector('.pg').dataset.theme !== 'light';
    try {
      const helpers = window.loadCardHelpers ? await window.loadCardHelpers() : null;
      if (!helpers?.createCardElement) throw new Error('Home Assistant card helpers are not available');
      // The card keeps its own aspect ratio (it ignores the panel flag in recent HA), so give it the map area's.
      const box = host.getBoundingClientRect();
      const ratio = box.width > 0 && box.height > 0 ? `${Math.round(box.height / box.width * 100)}%` : '60%';
      const card = await helpers.createCardElement({type: 'map', entities: [{entity: id}], default_zoom: 15, hours_to_show: 0, theme_mode: dark ? 'dark' : 'light', aspect_ratio: ratio});
      if (!host.isConnected || !this._mapOpen(id)) return;
      card.hass = this._hass;
      host.appendChild(card);
      this._mapCard = card;
    } catch (err) {
      console.warn('PG Dash (Next): map unavailable', err);
      if (this._mapOpen(id)) { this._sheet = {...this._sheet, map: 'failed'}; this._render(); }
    }
  }

  /** Is the panel showing this entity's map still open: a person's, or a car's (by its tracker)? */
  _mapOpen(id) {
    const s = this._sheet;
    return (s?.type === 'person' && s.id === id) || (s?.type === 'car-map' && this._model.cars?.find(c => c.id === s.id)?.where === id);
  }

  /** The screen area the dashboard gets: the card's width × the viewport below its top edge. */
  _screen() {
    const r = this.getBoundingClientRect(), vv = window.visualViewport;
    // The visible height: on phones the keyboard (and some browsers' toolbars) cover part of the window. Ignored while pinch-zoomed.
    const vh = vv && Math.abs(vv.scale - 1) < 0.01 && vv.height > 0 ? Math.min(innerHeight, vv.height) : innerHeight;
    return {width: r.width || innerWidth, height: Math.max(0, vh - Math.max(0, r.top)) || vh, top: r.top};
  }

  /** What About reports as detected: the browser window, its pixel ratio and the system the browser names. */
  _detected() {
    const pc = this._hw.os === 'computer';
    return {...this._hw, screen: pc ? screenPixels(screen.width, screen.height, window.devicePixelRatio || 1) : null, width: innerWidth, height: innerHeight, ratio: Math.round((window.devicePixelRatio || 1) * 100) / 100};
  }

  /** Is someone typing in PG Dash (a rename, a search, a to-do)? The keyboard is open, so the height is temporary. */
  _typing() {
    const a = this.shadowRoot?.activeElement;
    return !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button'].includes(a.type)));
  }

  _resolve(scr) {
    const p = this._profile;
    return resolveLayout({...scr, layout: p.layout, zoom: p.zoom, deviceType: p.deviceType, scale: uiScale(p, scr, screen)});
  }

  _layout() {
    const pg = this.shadowRoot?.querySelector('.pg');
    if (!pg || !this._profile) return;
    const scr = this._screen();
    let L = this._resolve(scr);
    // The keyboard shrinking a phone's screen mustn't flip it to a landscape layout mid-word: keep the layout until it closes.
    if (this._layoutInfo && L.name !== this._layoutInfo.name && this._typing()) L = {...L, name: this._layoutInfo.name, tiny: this._layoutInfo.tiny};
    pg.toggleAttribute('data-edge-top', scr.top < 1);   // no Home Assistant header above: keep clear of the status bar and notch
    pg.style.setProperty('--pg-h', `${Math.round(scr.height)}px`);
    pg.style.setProperty('--z', L.zoom);
    setData(pg, 'layout', L.name);
    const dock = dockOf(this._profile, L.name, L.width > L.height);
    setData(pg, 'dock', dock);
    pg.toggleAttribute('data-bar', dock === 'top' || dock === 'bottom');   // the navigation lies flat; otherwise it's a column at one side
    pg.toggleAttribute('data-tiny', L.tiny);
    setData(pg, 'density', densityFor(this._profile, L));
    const changed = !this._layoutInfo || ['name', 'width', 'height', 'zoom'].some(k => this._layoutInfo[k] !== L[k]);
    this._layoutInfo = L;
    if (changed) { this._scene?.sync(); for (const s of this._skies || []) s.sync(); }
    if (changed && this._view === 'settings' && this._model && !this._inLayout) { this._inLayout = true; this._render(); this._inLayout = false; }
  }

  // ── actions ───────────────────────────────────────────────────────────

  /** Update now: update.install on PG Dash's update entity. Home Assistant's in_progress shows Installing…; item 14's reload does the rest. */
  async _installUpdate() {
    const u = updateOffer(this._hass.states, this._profile, !!this._hass.user?.is_admin, true);
    this._sheet = null;
    this._render();
    if (!u?.canInstall) return;
    this._toast(`Installing PG Dash ${u.version}…`, 'download');
    try { await this._hass.callService('update', 'install', {entity_id: u.id}); this._installedHere = u.version; }   // this display reloads as soon as it's in
    catch (err) { this._toast(`Home Assistant didn’t install it: ${err?.message || err}`, 'alert', null, 6000); }
  }

  /** What's new: Home Assistant's release notes for the update entity (update/release_notes). */
  async _loadUpdateNotes() {
    const u = updateOffer(this._hass.states, this._profile, !!this._hass.user?.is_admin, true);
    if (!u) return;
    this._sheet = {type: 'update-notes', version: u.version, url: u.url};
    this._render();
    let notes = null;
    if (u.hasNotes) try { notes = await this._hass.connection.sendMessagePromise({type: 'update/release_notes', entity_id: u.id}); } catch { /* shown as an error */ }
    if (this._sheet?.type !== 'update-notes') return;
    this._sheet = {...this._sheet, ...(typeof notes === 'string' && notes.trim() ? {notes} : {error: true})};
    this._render();
  }

  /**
   * Check for updates (Settings → About): what the Marketplace's own Refresh information does, `marketplace/repository/refresh` for
   * PG Dash's repository (or HACS's `hacs/…` twin), found by `…/repositories/list`. The update entity changes straight after. When
   * neither answers, homeassistant.update_entity, which only rereads what the integration already knows.
   */
  async _checkUpdate() {
    const u = updateStatus(this._hass.states);
    if (!u || this._updCheck?.busy) return;
    this._updCheck = {busy: true};
    this._render();
    const ws = msg => this._hass.connection.sendMessagePromise(msg);
    let failed = null, refreshed = false;
    for (const pre of ['marketplace', 'hacs']) {
      try {
        const repo = pgDashRepo(await ws({type: `${pre}/repositories/list`}));
        if (!repo) continue;
        await ws({type: `${pre}/repository/refresh`, repository: String(repo.id)});
        refreshed = true;
        break;
      } catch (err) { if (err?.code !== 'unknown_command') { failed = err?.message || String(err); break; } }
    }
    if (!refreshed && !failed) try { await this._hass.callService('homeassistant', 'update_entity', {entity_id: u.id}); } catch (err) { failed = err?.message || String(err); }
    if (!failed) await new Promise(r => setTimeout(r, 1500));
    this._updCheck = {at: Date.now(), failed};
    const now = updateStatus(this._hass.states);
    if (failed) this._toast(`Home Assistant couldn’t check: ${failed}`, 'alert', null, 6000);
    else if (now?.ready) this._toast(`PG Dash ${now.version} is ready`, 'download');
    else this._toast(`PG Dash is up to date (${now?.installed || u.installed})`);
    this._render();
  }

  async _call(calls) {
    await Promise.all(calls.map(c => this._hass.callService(c.domain, c.service, c.data)
      .catch(err => {
        this._toast(`Home Assistant said no: ${err?.message || err}`, 'alert', null, 5000);
        for (const id of [].concat(c.data?.entity_id || [])) this._opt.delete(id);   // show how it really is again, not how the tap would have left it
        this._schedule();
      })));
  }

  _optimistic(id, patch) {
    const e = this._model.entities[id];
    if (!e) return;
    this._opt.set(id, {patch, until: Date.now() + 5000, stamp: this._hass.states[id]?.last_updated});
    Object.assign(e, patch);
    this._render();
  }

  /** Shows a speaker group as it's about to be, until Home Assistant reports it. */
  _showGroup(ids, gone) {
    for (const id of gone) this._optimistic(id, {group: []});
    for (const id of ids) this._optimistic(id, {group: ids.length > 1 ? ids : []});
  }

  _toast(msg, ic = 'check', undo, ms, label = 'Undo') {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `${icon(ic)}<span>${esc(msg)}</span>${undo ? `<button>${esc(label)}</button>` : ''}`;
    this.shadowRoot.getElementById('toasts').append(t);
    const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 300); };
    if (undo) t.querySelector('button').onclick = () => { undo(); kill(); };
    setTimeout(kill, ms || (undo ? 4500 : 2600));
  }

  _haptic() { try { navigator.vibrate?.(8); } catch { /* not supported */ } }

  _moreInfo(id) {
    this._sheet = null;
    // Home Assistant's dialog adds its own history entry on top of ours: taking ours away now would close the dialog.
    this._keepGuard = true;
    this._render();
    this.dispatchEvent(new CustomEvent('hass-more-info', {detail: {entityId: id}, bubbles: true, composed: true}));
    this._keepGuard = false;
  }

  async _save(patch) {
    this._profile = {...this._profile, ...patch};
    if ('vehicleKinds' in patch) this._healthCache = null;
    if ('unitTemp' in patch) { this._hist.clear(); this._healthCache = null; }   // kept in the old unit
    if (MODEL_SETTINGS.some(k => k in patch)) this._refresh(); else this._render();
    const since = this._replaced, {profile, synced} = await this._store.save(this._profile);
    if (since !== this._replaced) return;   // reset or imported over while this was being saved: that's the newer one
    this._profile = profile;
    this._synced = synced;
    if (MODEL_SETTINGS.some(k => k in patch)) this._refresh(); else this._render();
  }

  _setAlias(id, name) {
    const haName = this._haName(id).trim();
    const aliases = {...this._profile.aliases};
    if (!name || name === haName) delete aliases[id]; else aliases[id] = name;
    this._sheet = this._sheet?.back || null;
    this._toast(aliases[id] ? `Renamed to “${aliases[id]}” on this display` : 'Using the Home Assistant name', 'check');
    return this._save({aliases});
  }

  /**
   * The Home microphone button: mutes or unmutes this display's voice assistant through its VS Mute switch. The
   * icon flips at once and HA's state confirms it; where PG Dash can't reach the switch, a panel says why.
   */
  _toggleMic() {
    const mic = this._ctx().mic;
    if (mic.status === 'none') return;
    if (mic.status === 'unavailable') { this._sheet = {type: 'mic'}; return this._render(); }
    const muted = mic.status === 'live';
    this._micPending = {muted, until: Date.now() + 5000, stamp: this._hass.states[mic.entity]?.last_updated};
    clearTimeout(this._micTimer);
    this._micTimer = setTimeout(() => { this._micPending = null; this._render(); }, 5100);   // HA's state, whatever it says
    this._call(muteMicCalls(mic.entity, muted));
    this._haptic();
    this._toast(muted ? 'Microphone muted · the voice assistant stops listening' : 'Microphone on · listening for the wake word', muted ? 'micoff' : 'mic');
    this._render();
  }

  /** Opens Kiosk Satellite's own alarm list (its documented ks:// link); elsewhere, the sensor's details. */
  _openAlarms(id) {
    if (window.kioskSatellite) { window.open('ks://alarms', '_blank'); return; }
    if (id) this._moreInfo(id);
  }

  _setColor(e, h, s) {
    if (!e) return;
    this._call(colorCalls(e, h, s));
    this._haptic();
    this._optimistic(e.id, {on: true, hs: [h, s], rgb: hsToRgb(h, s), kelvin: null, colorMode: 'hs'});
  }

  _toggle(e) {
    if (e.kind === 'cover' && !tapCalls(e).length) return this._openCover(e);   // nothing safe to do at a tap: its panel has the buttons
    const calls = tapCalls(e);
    if (!calls.length) return;
    if (e.kind === 'cover') { this._call(calls); this._haptic(); const s = calls[0].service; if (s !== 'stop_cover') this._optimistic(e.id, {state: s === 'open_cover' ? 'opening' : 'closing'}); return; }
    this._call(calls);
    if (['light', 'fan', 'switch', 'input_boolean'].includes(e.domain)) this._optimistic(e.id, {on: !e.on});
    this._haptic();
  }

  /** How far open, as dragged. It moves slowly, so it's shown on its way until Home Assistant says where it is. */
  _setCover(e, pct) {
    this._call(coverPositionCalls(e, pct));
    this._optimistic(e.id, {state: pct < (e.position ?? (e.state === 'closed' ? 0 : 100)) ? 'closing' : 'opening', position: pct});
  }

  _openCover(e) {
    this._haptic();
    this._sheet = {type: 'cover', id: e.id, section: e.room ? `room:${e.room}` : null, back: this._sheet?.type === 'room' ? this._sheet : null};
    this._render();
  }

  /** Changes a saved choice by hand, keyed in a map (`placed`, `roomSensors`, `contactKinds`); null goes back to automatic. `also`: other settings changed along with it. */
  _setChoice(k, key, v, note, also = {}) {
    const rest0 = Object.fromEntries(Object.keys(also).map(x => [x, this._profile[x]]));
    const before = this._profile[k], {[key]: _was, ...rest} = before;
    this._haptic();
    this._toast(note, 'check', () => this._save({[k]: before, ...rest0}));
    return this._save({...also, [k]: v == null ? rest : {...rest, [key]: v}});
  }

  /** What a move in Home Assistant would touch for this entity (see `moveInfo()`). */
  _moveInfo(id) { return moveInfo(id, this._registries.entities, this._registries.devices, this._hass.states); }

  /**
   * Moves an entity, or its whole device, to another area in Home Assistant itself (admins only, after asking). It then drops this display's
   * own room for it, so that doesn't hide the change. If Home Assistant refuses, nothing changes.
   */
  async _moveInHa(s, whole) {
    if (s?.type !== 'room-pick' || !s.ask || s.busy || !this._hass.user?.is_admin) return;
    const id = s.id, room = s.ask, info = this._moveInfo(id), send = msg => this._hass.connection.sendMessagePromise(msg);
    this._sheet = {...s, busy: true};
    this._render();
    try {
      if (whole && info.device) {
        await send({type: 'config/device_registry/update', device_id: info.device.id, area_id: room});
        if (info.own && info.own !== room) await send({type: 'config/entity_registry/update', entity_id: id, area_id: null});   // so it follows its device
      } else await send({type: 'config/entity_registry/update', entity_id: id, area_id: room});
    } catch (err) {
      if (this._sheet?.type === 'room-pick') this._sheet = {...this._sheet, busy: false};
      this._toast(`Home Assistant said no, so nothing moved: ${err?.message || err}`, 'alert', null, 5000);
      return this._render();
    }
    const hidden = this._profile.hidden[`room:${room}`]?.includes(id) ? hidePatch(this._profile, `room:${room}`, id, false) : {};
    const {[id]: _was, ...placed} = this._profile.placed;
    this._sheet = s.back?.type === 'item' ? null : s.back || null;
    this._haptic();
    this._toast(`${this._haName(id)} is in ${this._model.rooms[room]?.name || room} in Home Assistant`, 'check');
    await this._save({...hidden, placed});
    await this._reloadRegistries();
  }

  _setLesson(s) {
    const moved = s?.step !== this._lesson?.step;
    this._lesson = s;
    this._render();
    if (moved && s) { const page = this.shadowRoot.querySelector('.lesson'); if (page) { page.scrollTop = 0; page.querySelector('h1')?.focus({preventScroll: true}); } }
  }

  /** The Media page shows what's playing until a player is picked. Pausing or switching one off there keeps the one on screen, rather than jumping to another that's playing. */
  _keepPlayer() {
    if (this._view === 'media' && !this._selPlayer) this._selPlayer = pickPlayer(this._model, null, this._profile.room, this._profile)?.id || null;
  }

  /** The Home player picker: add or remove (mode 'add'), or swap one player for another (mode 'change'). */
  _pickPlayer(id) {
    const s = this._sheet, e = this._model.entities[id];
    if (!e || s?.type !== 'players') return;
    const now = homePlayers(this._ctx()).ids, undo = this._homePlayersUndo();
    if (s.mode === 'change') {
      // The new player takes the old one's place (if it was already on Home too, it just stays where it was).
      const next = now.includes(s.replace) ? now.map(x => (x === s.replace ? id : x)) : [...now, id];
      const old = this._model.entities[s.replace];
      this._sheet = null;
      if (id !== s.replace) this._toast(`${old ? `${old.name} → ` : ''}${e.name} on Home`, 'swap', undo);
      return this._save(homePlayersPatch(this._profile, next));
    }
    this._haptic();
    return this._save(homePlayersPatch(this._profile, now.includes(id) ? now.filter(x => x !== id) : [...now, id]));
  }
  /** Puts Home's players back as they are now: for the room they're in, whichever is the Home room by then. */
  _homePlayersUndo() {
    const {room, roomPlayers} = this._profile, before = roomPlayers[room || ''] || null;
    return () => this._save({roomPlayers: homePlayersPatch({room, roomPlayers: this._profile.roomPlayers}, before).roomPlayers});
  }

  /** Opens the media browser on a player, through its first library (more than one shows as tabs). */
  _openBrowse(id) {
    const e = this._model.entities[id], sources = browseSources(e);
    if (!sources.length) return this._toast(`${e?.name || 'This player'} can't browse media`, 'alert');
    const back = this._sheet?.type === 'room' ? this._sheet : null;
    this._sheet = {type: 'browse', id, via: sources[0].id, stack: [], node: null, thumbs: {}, back};
    return this._browseFetch();
  }

  /** Loads the browser's current folder (only while the browser is open; a newer request wins). */
  async _browseFetch() {
    const s = this._sheet, top = s.stack[s.stack.length - 1], req = this._breq = (this._breq || 0) + 1;
    this._sheet = {...s, loading: true, error: null, req};
    this._render();
    let node = null, error = null;
    try {
      node = await this._hass.connection.sendMessagePromise({type: 'media_player/browse_media', entity_id: s.via,
        ...(top ? {media_content_id: top.id, media_content_type: top.type} : {})});
    } catch (err) { error = `Couldn't open this: ${err?.message || err?.code || err}`; }
    if (this._sheet?.type !== 'browse' || this._sheet.req !== req) return;
    this._sheet = {...this._sheet, node, error, loading: false};
    this._render();
    // Thumbnails served by Home Assistant itself need a signed path (as its own media browser does).
    const kids = (node?.children || []).slice(0, BROWSE_LIMIT), have = this._sheet.thumbs || {};
    const paths = [...new Set(kids.map(c => c.thumbnail).filter(t => t && t.startsWith('/') && !have[t]))];
    if (!paths.length) return;
    const signed = await Promise.all(paths.map(t => (/[?&](token|authSig)=/.test(t) ? Promise.resolve([t, t])
      : this._hass.connection.sendMessagePromise({type: 'auth/sign_path', path: t, expires: 3600}).then(r => [t, r.path], () => null))));
    if (this._sheet?.type !== 'browse') return;
    this._sheet = {...this._sheet, thumbs: {...this._sheet.thumbs, ...Object.fromEntries(signed.filter(Boolean))}};
    this._render();
  }

  /** Shows a setup question (or closes setup, with null), from its top. */
  _setSetup(s) {
    const moved = s?.step !== this._setup?.step;
    this._setup = s = withDraft(s, this._profile, this._model);
    this._render();
    if (!moved) return;
    this._setupAt = Date.now();
    const view = this.shadowRoot.getElementById('view');
    view.scrollTop = 0;
    const page = view.querySelector('.setup');
    if (page) page.scrollTop = 0;
  }

  // ── refresh, backup and reset (Settings) ──────────────────────────────

  /**
   * Keeps this display on the PG Dash Home Assistant has installed (selfupdate.js). At start it reads the dashboard resources,
   * so two copies set up show in Alerts; on every idle check it compares this build with PG Dash's update entity and, when an
   * older copy is running, refreshes the stored copies and reloads once at a quiet moment.
   */
  async _versionCheck(start = false) {
    const installed = installedVersion(this._hass?.states);
    if (start) {
      let last = null;
      try { last = JSON.parse(localStorage.getItem(HEAL_KEY) || 'null'); } catch { /* none */ }
      if (last?.to && compareVersions(PG_DASH_VERSION, last.to) >= 0 && !last.shown) {
        localStorage.setItem(HEAL_KEY, JSON.stringify({...last, shown: true}));
        setTimeout(() => this._toast(`Updated to ${PG_DASH_VERSION}`, 'check', null, 4000), 1500);
      }
      try { this._resources = pgDashResources(await this._hass.connection.sendMessagePromise({type: 'lovelace/resources'})); } catch { this._resources = []; }
      if (this._resources.length > 1) console.warn('PG Dash (Next): set up more than once, so an older copy can load instead:', this._resources.map(r => r.url));
    }
    if (!this._resources || this._healing) return;
    if (installed === this._checkedFor && !start) return;
    let last = null;
    try { last = JSON.parse(localStorage.getItem(HEAL_KEY) || 'null'); } catch { /* none */ }
    const plan = healPlan({running: PG_DASH_VERSION, installed, resources: this._resources, last});
    const key = plan.issues.map(i => i.issue_id).join();
    if (key !== (this._selfIssues || []).map(i => i.issue_id).join()) { this._selfIssues = plan.issues; this._healthCache = null; this._render(); }
    if (!plan.reload) { this._checkedFor = installed; return; }
    // A quiet moment: just loaded and untouched, Clock Mode, or a minute since the last tap with no panel open. Never with a
    // thermostat change still waiting to be sent.
    // The display that pressed Install doesn't wait: someone is looking at it, waiting for the new version.
    const now = Date.now(), untouched = !this._touchedAt || now - this._touchedAt > 60000;
    const mine = !!this._installedHere && compareVersions(installed, this._installedHere) >= 0;
    if (this._sendLater.size || !(mine || this._clock || (untouched && !this._sheet))) return;
    if (mine) this._toast(`PG Dash ${installed} is installed. Reloading…`, 'refresh', null, 8000);
    this._healing = true;
    try { localStorage.setItem(HEAL_KEY, JSON.stringify({to: installed, at: now})); } catch { /* the gap check then can't hold: still reload once now */ }
    console.info(`PG Dash (Next): running ${PG_DASH_VERSION}, Home Assistant has ${installed}. Refreshing.`);
    let up = true;
    for (const url of healUrls(this._resources, SCRIPT_URL, location.origin)) {
      up = await freshenScript({url, origin: location.origin, fetch: (...a) => fetch(...a), caches: window.caches});
      if (!up) break;
    }
    this._healing = false;
    if (up) return location.reload();
    try { localStorage.removeItem(HEAL_KEY); } catch { /* none */ }   // Home Assistant didn't answer: try again later
  }

  async _refreshPage() {
    if (this._refreshing) return;
    this._refreshing = true;
    this._toast('Refreshing…', 'refresh', null, 8000);
    // Every copy PG Dash loads from, so a newer version Home Assistant has installed is the one that starts ("Updated to" says so).
    const installed = installedVersion(this._hass?.states);
    if (installed && compareVersions(PG_DASH_VERSION, installed) < 0) try { localStorage.setItem(HEAL_KEY, JSON.stringify({to: installed, at: Date.now()})); } catch { /* no toast then */ }
    let up = true;
    for (const url of healUrls(this._resources, SCRIPT_URL, location.origin)) {
      up = await freshenScript({url, origin: location.origin, fetch: (...a) => fetch(...a), caches: window.caches});
      if (!up) break;
    }
    this._refreshing = false;
    if (up) return location.reload();
    this._toast('Home Assistant isn’t answering, so the page was left as it is. Try again in a moment.', 'alert', null, 6000);
  }

  /**
   * Puts a whole new profile on this display: a factory reset or an import. Everything the page remembers about the old one goes
   * too. → false, with nothing changed, when it couldn't be saved.
   */
  async _replaceProfile(profile) {
    const {ok, profile: saved, synced} = await this._store.replace(profile);
    if (!ok) return false;
    this._replaced = (this._replaced || 0) + 1;
    clearTimeout(this._zoomSave);
    Object.assign(this, {_profile: saved, _synced: synced, _sheet: null, _arrange: null, _selPlayer: null, _setupLater: false, _lesson: null, _scrolls: {}, _html: null});
    this._refresh();
    this._loadEvents();
    this._syncNative();
    return true;
  }

  async _factoryReset() {
    if (this._sheet?.busy) return;
    this._sheet = {...this._sheet, busy: true};
    this._render();
    this._setup = null;
    const view = this._view;
    this._view = 'home';   // what setup opens onto, and no trace of Settings behind it
    if (this._store.linked()) {   // a synced device: the display it shared goes on as it was, and this one starts again
      const p = await this._store.unlink({fresh: true});
      if (p) { this._replaced = (this._replaced || 0) + 1; Object.assign(this, {_profile: p, _sheet: null, _arrange: null, _lesson: null, _html: null}); this._section = null; this._refresh(); return this._toast('Dashboard reset · set this device up again', 'check'); }
    }
    if (await this._replaceProfile(defaultProfile(this._profile.id))) { this._section = null; return this._toast('Dashboard reset · set this device up again', 'check'); }
    this._view = view;
    this._sheet = null;
    this._render();
    this._toast('The reset couldn’t be saved, so nothing changed', 'alert', null, 5000);
  }

  /** Can this browser save a file, or hand one to the share menu? Kiosk Satellite only downloads web addresses, not files a page makes. */
  _fileSupport() {
    let share = false;
    try { share = !!navigator.canShare?.({files: [new File(['{}'], 'a.json', {type: 'application/json'})]}); } catch { /* no */ }
    return {save: !window.kioskSatellite, share};
  }

  async _export(how) {
    const p = this._store.all()[this._sheet?.id] || this._profile, name = exportFileName(p);
    const text = exportSettings(p, {version: PG_DASH_VERSION}), type = 'application/json';
    if (how === 'share') {
      try { await navigator.share({files: [new File([text], name, {type})], title: name}); } catch (err) { if (err?.name !== 'AbortError') this._toast('Sharing isn’t available here. Save the file instead.', 'alert'); }
      return;
    }
    if (how === 'copy') {
      const ok = await copyText(text);
      return this._toast(ok ? 'Settings copied · paste them somewhere safe' : 'Couldn’t copy here', ok ? 'check' : 'alert');
    }
    const url = URL.createObjectURL(new Blob([text], {type})), a = document.createElement('a');
    Object.assign(a, {href: url, download: name});
    a.style.display = 'none';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60e3);   // the Companion app reads it after the tap
    this._toast(`Saving ${name}`, 'download', null, 4000);
  }

  /** Opens the device's file picker, for text files (IMPORT_ACCEPT says why these types). */
  _chooseFile() {
    this._filePick?.remove();
    const input = this._filePick = document.createElement('input');
    input.type = 'file';
    input.accept = IMPORT_ACCEPT;
    input.style.display = 'none';
    input.onchange = () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return;
      if (file.size > EXPORT_MAX_BYTES) return this._readImport('x'.repeat(EXPORT_MAX_BYTES + 1));
      const r = new FileReader();
      r.onload = () => this._readImport(String(r.result));
      r.onerror = () => this._importError('The file couldn’t be read.');
      r.readAsText(file);
    };
    this.shadowRoot.append(input);
    input.click();
  }

  _importError(error) { if (this._sheet?.type === 'import') { this._sheet = {...this._sheet, file: null, error}; this._render(); } }

  _readImport(text) {
    const {file, error} = readSettings(text);
    if (error) return this._importError(error);
    if (this._sheet?.type === 'import') { this._sheet = {type: 'import', file, fit: false}; this._render(); }
  }

  /** What the chosen file would make of this display. Its name comes along unless this display was given one of its own. */
  _importPlan(s) {
    const p = this._profile, m = this._model, {areas, devices, entities} = this._registries;
    const ids = new Set(entities.map(e => e.entity_id)), rooms = new Set(areas.map(a => a.area_id)), devs = new Set(devices.map(d => d.id));
    const given = p.name !== 'New display' && p.name !== `${m.rooms[p.room]?.name} display`;
    return planImport(s.file, p, {entity: id => !!this._hass.states[id] || ids.has(id), area: id => rooms.has(id), device: id => devs.has(id)}, {fit: !!s.fit, keepName: given});
  }

  async _import() {
    const s = this._sheet;
    if (!s?.file || s.busy) return;
    let ok = false;
    try {
      const {profile} = this._importPlan(s);
      this._sheet = {...s, busy: true};
      this._render();
      ok = await this._replaceProfile(profile);
    } catch (err) { console.warn('PG Dash (Next): import failed', err); }
    if (ok) return this._toast('Settings imported', 'check');
    this._sheet = {...s, busy: false};
    this._render();
    this._toast('The import couldn’t be saved. Your settings haven’t changed.', 'alert', null, 5000);
  }

  /** Unlocking, opening the garage, arming or disarming: asks first, unless this display has that switched off. */
  _sensitive(e, what, label) {
    if (!e) return;
    const s = sensitiveAction(e, what, label);
    if (this._profile.confirmSecurity) this._sheet = {type: 'confirm', ...s};
    else this._runSensitive(s);
    this._render();
  }

  _runSensitive(s) { this._call(s.calls); this._toast(s.done, 'check'); }

  async _act(el) {
    const a = el.dataset.act, id = el.dataset.id, m = this._model, e = id && m.entities[id];
    if (this._profile.locked && isLockedAct(a, el.dataset.k)) return this._toast('Interface lock is on · turn it off in Settings to change this', 'lock', null, 4000);
    switch (a) {
      case 'nav': return this._go(el.dataset.v);
      // The Dashboard Tutorial. Only its own state changes, until it's finished.
      case 'lesson-open': this._haptic(); return this._setLesson({...this._lesson, step: 'menu'});
      case 'lesson-pick': return this._setLesson({...this._lesson, picked: +el.dataset.v});
      case 'lesson-next': return this._setLesson(lessonNext(this._lesson));
      case 'lesson-dim': return this._setLesson(lessonSlide(this._lesson, 'lamp', 40));
      case 'lesson-brush': return this._setLesson({...this._lesson, brush: !this._lesson.brush});
      case 'lesson-color': this._haptic(); return this._setLesson(lessonColor(this._lesson, +el.dataset.v));
      case 'lesson-back': return this._setLesson(lessonBack(this._lesson) || this._lesson);
      case 'lesson-close': return this._setLesson(null);
      case 'lesson-skip':   // the same as finishing: the tutorial doesn't come back
      case 'lesson-done': {
        const first = !this._profile.learned;
        this._profile = {...this._profile, learned: true};   // before it closes, so it isn't shown again
        this._setLesson(null);
        return first ? this._save({learned: true}) : undefined;
      }
      case 'lesson-open-again': return this._setLesson(startLesson(true));
      case 'cover': {
        if (!e) return;
        const v = el.dataset.v;
        this._haptic();
        this._call(v === 'stop' ? coverStopCalls(e) : coverCalls(e, v === 'open'));
        return v === 'stop' ? undefined : this._optimistic(id, {state: v === 'open' ? 'opening' : 'closing'});
      }
      case 'cover-tilt': if (e) { this._haptic(); this._call(coverTiltCalls(e, el.dataset.v)); } return;
      // Find a Device, and what it and Settings can correct.
      case 'find-open': this._sheet = {type: 'found', id}; return this._render();
      case 'place-open': this._sheet = {type: 'room-pick', id, back: this._sheet}; return this._render();
      case 'place': {
        const room = el.dataset.room, hidden = this._profile.hidden[`room:${room}`]?.includes(id) ? hidePatch(this._profile, `room:${room}`, id, false) : null;
        if (this._sheet?.ha && this._hass.user?.is_admin) { this._sheet = {...this._sheet, ask: room}; return this._render(); }
        this._sheet = this._sheet?.back?.type === 'item' ? null : this._sheet?.back || null;   // from a press-and-hold menu, the move is the end of it
        if (hidden) await this._save(hidden);
        return this._setChoice('placed', id, room, `${this._haName(id)} is in ${m.rooms[room]?.name} on this display`);
      }
      case 'place-ha': if (this._sheet?.type === 'room-pick') { this._haptic(); this._sheet = {...this._sheet, ha: !this._sheet.ha}; } return this._render();
      case 'place-ha-cancel': if (this._sheet?.type === 'room-pick') this._sheet = {...this._sheet, ask: null}; return this._render();
      case 'place-ha-do': return this._moveInHa(this._sheet, el.dataset.v === 'device');
      case 'place-undo': return this._setChoice('placed', id, null, `${this._haName(id)} is back to automatic`);
      case 'reading-rooms': this._sheet = {type: 'room-pick', id, kind: el.dataset.k, back: this._sheet}; return this._render();
      case 'reading-open': this._sheet = {type: 'room-sensor', room: el.dataset.room, kind: el.dataset.k, back: this._sheet?.type === 'room-sensor' ? this._sheet.back : null}; return this._render();
      case 'reading-set': {
        const room = el.dataset.room, kind = el.dataset.k, name = m.rooms[room]?.name;
        if (this._sheet?.type === 'room-pick') this._sheet = this._sheet.back || null;
        const sec = `sensors:${room}`, hidden = this._profile.hidden[sec]?.includes(id);   // a hidden one that's chosen is shown again, so it counts
        return this._setChoice('roomSensors', `${room}|${kind}`, id || null, id ? `${name}’s ${kind} comes from ${this._haName(id)}` : `${name}’s ${kind} is automatic`, hidden ? hidePatch(this._profile, sec, id, false) : {});
      }
      case 'contact-open': this._sheet = {type: 'contact', id, back: ['found', 'item'].includes(this._sheet?.type) ? this._sheet.type === 'found' ? this._sheet : this._sheet.back : null}; return this._render();
      case 'contact-set': {
        const v = el.dataset.v || null, name = m.contacts.find(c => c.id === id)?.name || this._haName(id);
        return this._setChoice('contactKinds', id, v, v ? `${name}: ${CONTACT_WORDS[v][0].toLowerCase()}` : `${name} is automatic`);
      }
      case 'vehicle-set': {
        // Set by hand only when PG Dash would say otherwise by itself.
        const dev = (this._registries.entities || []).find(x => x.entity_id === id)?.device_id, v = el.dataset.v;
        if (!dev) return;
        const {[dev]: _was, ...rest} = this._profile.vehicleKinds, auto = vehicleDevices(this._hass.states, this._registries.entities, rest).has(dev) ? 'car' : 'house';
        return this._setChoice('vehicleKinds', dev, v === auto ? null : v, v === 'car' ? `${this._haName(id)} is part of a car: left out of the house` : `${this._haName(id)} is part of the house`);
      }
      case 'volume-from-open': this._sheet = {type: 'volume-from', id, back: this._sheet?.type === 'player' ? this._sheet : null}; return this._render();
      // A player's card on Home or in a room: its full controls. From a room's panel, closing it goes back to the room.
      case 'player-open': this._sheet = {type: 'player', id, back: this._sheet?.type === 'room' ? this._sheet : null}; return this._render();
      case 'volume-from': {
        const v = el.dataset.v, before = this._profile.volumeFrom, same = k => k === id || m.playerOf[k] === id;
        this._sheet = this._sheet?.back || null;
        if (!e) return this._render();
        this._haptic();
        this._toast(v ? `${e.name} shows the volume of ${m.entities[v]?.fullName || 'that player'}` : `${e.name} shows its own volume`, 'vol', () => this._save({volumeFrom: before}));
        return this._save({volumeFrom: {...Object.fromEntries(Object.entries(before).filter(([k]) => !same(k))), ...(v ? {[id]: v} : {})}});
      }
      case 'nav-more': this._sheet = this._sheet?.type === 'more' ? null : {type: 'more'}; return this._render();
      case 'confirm': {
        const s = this._sheet;
        this._sheet = null;
        if (s?.calls) this._runSensitive(s);
        return this._render();
      }
      case 'open-room': this._sheet = {type: 'room', room: el.dataset.room}; return this._render();
      case 'house-off': {
        const rooms = shownRooms(this._profile, m).flatMap(([, , rs]) => rs), all = rooms.map(r => roomOffCalls(m, r, roomDeviceIds({m, p: this._profile}, r))).filter(r => r.count);
        const ids = all.flatMap(r => r.calls).filter(c => c.domain === 'light').flatMap(c => [].concat(c.data.entity_id));
        if (!ids.length) return;
        this._call([{domain: 'light', service: 'turn_off', data: {entity_id: ids}}]);
        for (const id2 of ids) if (m.entities[id2]?.on) this._optimistic(id2, {on: false});
        const undo = all.flatMap(r => r.undo).filter(c => c.domain === 'light');
        return this._toast(`Turned off ${undo.length} light${undo.length === 1 ? '' : 's'}`, 'power', () => this._call(undo));
      }
      case 'bump': {
        if (!e) return;
        this._setpointLater(id, bumpSetpoint(e, el.dataset.w, +el.dataset.d));
        this._haptic();
        return this._render();
      }
      case 'climate-more': return this._save({climateOpen: !this._profile.climateOpen});
      case 'sec-fold': { const k = el.dataset.v, f = this._profile.secFold || []; this._haptic(); return this._save({secFold: f.includes(k) ? f.filter(x => x !== k) : [...f, k]}); }
      case 'hvac': this._call(hvacModeCalls(e, el.dataset.v)); return this._optimistic(id, {mode: el.dataset.v});
      case 'fanmode': this._call(fanModeCalls(e, el.dataset.v)); return this._optimistic(id, {fanMode: el.dataset.v});
      case 'sel-player': this._selPlayer = id; return this._render();
      case 'mpower': this._keepPlayer(); this._call(powerCalls(e, el.dataset.v === 'on')); return this._optimistic(id, {state: el.dataset.v === 'on' ? 'on' : 'off'});
      case 'lock': this._call(lockCalls(e, true)); this._toast(`Locking ${e.fullName}…`, 'lock'); return this._optimistic(id, {state: 'locking'});
      // Vehicles: a car's lock, start and climate aren't the house's, so they're read from the car (cars.js), not m.entities.
      case 'car-lock': this._call(lockCalls({id}, true)); this._toast(`Locking ${this._haName(id)}…`, 'lock'); return;
      case 'car-unlock': return this._sensitive({id, domain: 'lock', fullName: this._haName(id)}, 'unlock');
      case 'car-start': {
        const name = this._haName(id), on = id.startsWith('switch.') && this._hass.states[id]?.state === 'on';
        const calls = [{domain: id.split('.')[0], service: id.startsWith('button.') ? 'press' : on ? 'turn_off' : 'turn_on', data: {entity_id: id}}];
        if (on) { this._call(calls); return this._toast(`Stopping: ${name}`, 'power'); }
        const s = {title: `${name}?`, detail: 'Are you sure? The car will start where it’s parked.', ok: 'Start', ic: 'power', calls, done: 'Starting…'};
        if (this._profile.confirmSecurity) { this._sheet = {type: 'confirm', ...s}; return this._render(); }
        return this._runSensitive(s);
      }
      case 'car-climate': {
        const s = this._hass.states[id], modes = s?.attributes?.hvac_modes || [], on = s && !['off', 'unavailable', 'unknown'].includes(s.state);
        const mode = on ? 'off' : ['heat_cool', 'auto', 'cool', 'heat', 'fan_only'].find(md => modes.includes(md)) || modes.find(md => md !== 'off');
        if (!mode) return this._moreInfo(id);
        this._call([{domain: 'climate', service: 'set_hvac_mode', data: {entity_id: id, hvac_mode: mode}}]);
        return this._toast(on ? 'Turning the car’s climate off…' : 'Turning the car’s climate on…', 'thermo');
      }
      case 'car-details': this._sheet = {type: 'car', id: el.dataset.v}; return this._render();
      case 'car-all': case 'car-extra': { const k = el.dataset.act === 'car-all' ? 'all' : 'extra'; if (this._sheet?.type === 'car') this._sheet = {...this._sheet, [k]: !this._sheet[k]}; return this._render(); }
      // A car's popups open over the one they came from (Details, its menu, Climate), and close back to it.
      case 'car-hist': case 'car-map': case 'car-climate-open': case 'car-tires': {
        const type = {'car-hist': 'car-hist', 'car-map': 'car-map', 'car-climate-open': 'car-climate', 'car-tires': 'car-tires'}[el.dataset.act];
        const back = this._sheet?.type === 'car' || this._sheet?.type === 'car-climate' || this._sheet?.type === 'car-tires' ? this._sheet : null;
        this._sheet = type === 'car-hist' ? {type, id, range: '24h', back} : {type, id: el.dataset.v, back};
        if (type === 'car-hist') this._loadCarHistory();
        return this._render();
      }
      case 'ch-range': if (this._sheet?.type === 'car-hist') { this._sheet = {...this._sheet, range: el.dataset.v}; this._loadCarHistory(); } return this._render();
      case 'ch-retry': if (this._sheet?.type === 'car-hist') this._loadCarHistory(true); return this._render();
      case 'car-temp': {
        const c = this._hass.states[id], a = c?.attributes || {};
        if (a.temperature == null) return;
        const v = Math.max(a.min_temp ?? -Infinity, Math.min(a.max_temp ?? Infinity, Math.round((+a.temperature + +el.dataset.v) * 10) / 10));
        this._haptic();
        return this._call([{domain: 'climate', service: 'set_temperature', data: {entity_id: id, temperature: v}}]);
      }
      case 'car-mode': this._haptic(); return this._call([{domain: 'climate', service: 'set_hvac_mode', data: {entity_id: id, hvac_mode: el.dataset.v}}]);
      case 'car-toggle': this._haptic(); return this._call([{domain: id.split('.')[0], service: this._hass.states[id]?.state === 'on' ? 'turn_off' : 'turn_on', data: {entity_id: id}}]);
      case 'car-press': this._haptic(); this._call([{domain: 'button', service: 'press', data: {entity_id: id}}]); return this._toast(`${this._haName(id)}: sent`, 'check');
      case 'car-row-rename': if (this._sheet?.type === 'car-row') this._sheet = {...this._sheet, renaming: true}; return this._render();
      case 'car-fold': {   // a Details row behind Show more or More controls, or out from behind it; the default needs no entry
        const car = (m.cars || []).find(c => c.id === this._sheet?.car);
        if (!car) return;
        const st = this._hass.states, behind = el.getAttribute('aria-checked') === 'true', {[id]: _was, ...rest} = this._profile.carFold;
        const plain = carDetailRows(car, st, {...this._profile, carFold: rest}), back = (/^car-ctl:/.test(el.dataset.sec) ? plain.extra : plain.rest).includes(id);
        return this._save({carFold: back === !behind ? rest : {...rest, [id]: behind ? 'main' : 'more'}});
      }
      case 'car-card': {   // on a car's card, or in Details only
        const car = (m.cars || []).find(c => c.id === el.dataset.v);
        if (!car) return;
        const show = el.dataset.show ? el.dataset.show === '1' : el.getAttribute('aria-checked') !== 'true';
        if (!show && this._sheet?.type === 'car-part') { this._sheet = null; this._toast('Moved to Details', 'info', () => this._save(carCardPatch(car, this._profile, id, true))); }
        return this._save(carCardPatch(car, this._profile, id, show));
      }
      case 'car-menu': { const dev = el.dataset.v; this._sheet = {type: 'car-menu', id: dev, haName: (this._registries.devices || []).find(d => d.id === dev)?.name || ''}; return this._render(); }
      case 'car-hidden': { const car = (m.cars || []).find(c => c.id === el.dataset.v); if (!car) return; const sec = carSections(car); this._sheet = {type: 'hidden', sections: [sec.read, sec.ctl], back: this._sheet}; return this._render(); }
      case 'car-rename': if (this._sheet?.type === 'car-menu') this._sheet = {...this._sheet, renaming: true}; return this._render();
      case 'car-alias-save': case 'car-alias-reset': {
        const dev = el.dataset.v, key = `device:${dev}`, haName = (this._registries.devices || []).find(d => d.id === dev)?.name || '';
        const name = el.dataset.act === 'car-alias-save' ? this.shadowRoot.querySelector('[data-alias-input]')?.value.trim() : '';
        const aliases = {...this._profile.aliases};
        if (!name || name === haName) delete aliases[key]; else aliases[key] = name;
        this._sheet = null;
        this._toast(aliases[key] ? `Renamed to “${aliases[key]}” on this display` : 'Using the Home Assistant name', 'check');
        return this._save({aliases});
      }
      case 'car-hide': case 'car-show': {
        const dev = el.dataset.v, key = `car.${dev}`, hide = el.dataset.act === 'car-hide' || (el.dataset.act === 'car-show' && el.getAttribute('aria-checked') === 'true');
        const name = this._model.cars?.find(c => c.id === dev)?.name || 'Car';
        if (this._sheet?.type === 'car-menu') this._sheet = null;
        if (el.dataset.act === 'car-hide') this._toast(`${name} hidden from Vehicles`, 'eyeoff', () => this._save(hidePatch(this._profile, 'cars', key, false)));
        return this._save(hidePatch(this._profile, 'cars', key, hide));
      }
      case 'car-arrange': this._section = null; this._go('vehicles'); this._arrange = 'cars'; this._html = null; this._haptic(); return this._render();
      case 'car-stat': {
        const k = el.dataset.v, list = this._profile.carHide.includes(k) ? this._profile.carHide.filter(x => x !== k) : [...this._profile.carHide, k];
        return this._save({carHide: list});
      }
      case 'car-info': return this._moreInfo(id);
      case 'flat-photo-clear': { const was = this._profile.flatPhoto;
        await this._save({flatPhoto: null});
        return this._toast('Background cleared', 'check', was ? () => this._save({flatPhoto: was}) : null); }
      case 'car-photo-reset': { const dev = el.dataset.v, was = this._store.household().carPhotos?.[dev];
        await this._store.setCarPhoto(dev, null); this._refresh();
        return this._toast('Back to the car’s own picture', 'check', was ? async () => { await this._store.setCarPhoto(dev, was); this._refresh(); } : null); }
      case 'ask-unlock':
        return this._sensitive(e, 'unlock');
      case 'garage-close': this._call(coverCalls(e, false)); this._toast(`Closing ${e.fullName}…`, 'garage'); return this._optimistic(id, {state: 'closing'});
      case 'ask-garage-open':
        return this._sensitive(e, 'open');
      case 'ask-alarm': {
        const st = el.dataset.v, label = el.textContent.trim();
        if (!e || e.state === st) return;
        if (alarmNeedsCode(e, st)) return this._moreInfo(id);   // a code is typed in Home Assistant's own keypad
        return this._sensitive(e, st, label);
      }
      case 'cal-month': {
        const mo = this._cal.month;
        this._cal = {...this._cal, month: new Date(mo.getFullYear(), mo.getMonth() + +el.dataset.d, 1), day: null, events: []};
        this._render();
        return this._loadMonth();
      }
      case 'cal-today': {
        const n = new Date(), same = this._cal.month.getMonth() === n.getMonth() && this._cal.month.getFullYear() === n.getFullYear();
        this._cal = {...this._cal, month: new Date(n.getFullYear(), n.getMonth(), 1), day: null, ...(same ? {} : {events: []})};
        this._render();
        return same ? undefined : this._loadMonth();
      }
      case 'cal-day': this._sheet = {type: 'cal-day', day: el.dataset.v}; return this._render();
      case 'cal-event': this._sheet = {type: 'cal-event', key: el.dataset.v, back: this._sheet?.type === 'cal-day' ? this._sheet : null}; return this._render();
      case 'todo-tick': {
        const item = (this._todo[id] || []).find(i => i.uid === el.dataset.uid);
        if (!item) return;
        this._call(todoToggleCalls(id, item));
        this._todo = {...this._todo, [id]: this._todo[id].map(i => (i === item ? {...i, status: i.status === 'completed' ? 'needs_action' : 'completed'} : i))};
        this._haptic();
        return this._render();
      }
      case 'todo-clear': return this._call(todoClearCalls(id));
      case 'close-sheet':
        if (this._sheet?.type === 'hapage') { this._healthCache = null; this._loadRepairs(); }   // a repair or backup may have been dealt with
        this._sheet = this._sheet?.back || null; return this._render();
      case 'more': return this._moreInfo(id);
      // A PTZ camera (ptz.js): go to a position, start or stop a patrol, person tracking, and adding a position by its name.
      case 'ptz-go': case 'ptz-patrol': {
        const pz = m.ptzItems?.[id], cam = pz && m.entities[pz.cam];
        if (!cam?.ptz) return;
        this._haptic();
        if (this._sheet?.type === 'item') this._sheet = this._sheet.back || null;   // from its menu: back to the live view
        if (pz.kind === 'patrol') { this._toast(`Starting ${pz.name}`, 'rotate'); return this._call(ptzPatrolCalls(cam, pz.value)); }
        clearTimeout(this._ptzMoving?.timer);
        this._ptzMoving = {id, until: Date.now() + 4000, timer: setTimeout(() => this._render(), 4100)};
        this._toast(`Moving to ${pz.name}`, pz.home ? 'home' : 'pin');
        this._render();
        return this._call(ptzPresetCalls(cam, pz));
      }
      case 'ptz-stop': {
        if (!e?.ptz?.patrol.stop) return;
        this._haptic();
        if (this._sheet?.type === 'item') this._sheet = this._sheet.back || null;
        this._toast('Stopping the patrol', 'stop');
        return this._call(ptzPatrolCalls(e, e.ptz.patrol.stop));
      }
      case 'ptz-track': if (e?.ptz?.tracking) { this._haptic(); return this._call(ptzTrackCalls(e, !e.ptz.tracking.on)); } return;
      case 'ptz-add': this._sheet = {type: 'ptz-add', cam: id, back: this._sheet?.type === 'camera' ? this._sheet : null}; return this._render();
      case 'ptz-add-save': {
        const value = this.shadowRoot.querySelector('[data-ptz-input]')?.value.trim() || '', saved = this._profile.ptzPresets[id] || [];
        const error = presetProblem(saved, value);
        if (error) { this._sheet = {...this._sheet, value, error}; return this._render(); }
        this._sheet = this._sheet.back || {type: 'camera', id};
        this._toast(`${value} added · tap it to try it`, 'check');
        return this._save({ptzPresets: {...this._profile.ptzPresets, [id]: [...saved, value]}});
      }
      case 'cam-open': this._haptic(); this._sheet = {type: 'camera', id}; return this._render();
      case 'cam-retry': {   // start the player again: a fresh card, a fresh wait for its first frame
        const host = this.shadowRoot.querySelector('#sheet-root [data-camera-stream]');
        if (host) { host.replaceChildren(); host._failed = false; host._loading = false; }
        if (this._camWatch) { clearInterval(this._camWatch.timer); this._camWatch = null; }
        return this._render();
      }
      case 'toggle': return e && this._toggle(e);
      case 'run': {
        if (!e) return;
        this._toggle(e);
        if (e.domain !== 'input_boolean') this._toast(e.domain === 'scene' ? `${e.name} on` : `${e.name}`, 'sparkle');
        return;
      }
      case 'level': this._call(brightnessCalls(e, +el.dataset.v)); return this._optimistic(id, {on: true, brightness: +el.dataset.v});
      case 'kelvin': this._call(kelvinCalls(e, +el.dataset.k)); return this._optimistic(id, {on: true, kelvin: +el.dataset.k});
      case 'media': this._keepPlayer(); return this._call(mediaCalls(e, el.dataset.cmd));
      case 'media-shuffle': {
        const c = e?.ctl?.shuffle;
        if (!c) return;
        this._keepPlayer(); this._haptic(); this._call(shuffleCalls(e, !c.on));
        return this._optimistic(id, {ctl: {...e.ctl, shuffle: {...c, on: !c.on}}});
      }
      case 'media-repeat': {
        const c = e?.ctl?.repeat;
        if (!c) return;
        const mode = nextRepeat(c.mode);
        this._keepPlayer(); this._haptic(); this._call(repeatCalls(e, mode));
        return this._optimistic(id, {ctl: {...e.ctl, repeat: {...c, mode}}});
      }
      case 'media-stop': this._keepPlayer(); this._haptic(); return this._call(stopCalls(e));
      case 'group-open': this._keepPlayer(); this._sheet = {type: 'group', id, back: this._sheet?.type === 'player' ? this._sheet : null}; return this._render();
      case 'group-toggle': {
        const x = m.entities[el.dataset.v];
        if (!e || !x) return;
        const was = e.group, joined = was.includes(x.id), next = joined ? was.filter(y => y !== x.id) : [...(was.length ? was : [e.id]), x.id];
        const calls = joined ? unjoinCalls(x) : joinCalls(m, e, x);
        if (!calls.length) return;
        this._haptic(); this._call(calls);
        return this._showGroup(next, joined ? [x.id] : []);
      }
      case 'group-clear': {
        if (!e) return;
        // Whoever this display can reach leaves the player that started the group; with nobody to take out, this player leaves.
        const reach = playerOrder(m, this._profile).map(x => x.id), out = e.group.slice(1).filter(x => reach.includes(x)), who = out.length ? out : [e.id];
        this._haptic(); this._call(who.flatMap(x => unjoinCalls(m.entities[x])));
        return this._showGroup(e.group.filter(x => !who.includes(x)), who);
      }
      case 'media-pick-open': this._keepPlayer(); this._sheet = {type: 'media-pick', id, kind: el.dataset.k, back: this._sheet?.type === 'player' ? this._sheet : null}; return this._render();
      case 'media-pick': {
        const k = el.dataset.k, c = e?.ctl?.[k];
        this._sheet = this._sheet?.back || null;
        if (!c) return this._render();
        this._haptic(); this._call(mediaPickCalls(e, k, el.dataset.v));
        return this._optimistic(id, {ctl: {...e.ctl, [k]: {...c, now: el.dataset.v}}});
      }
      case 'vol-step': if (e) { this._call(volumeStepCalls(e, el.dataset.v === 'up')); this._haptic(); } return;
      case 'mute': if (e) { this._call(muteCalls(e, !e.muted)); this._haptic(); this._optimistic(id, {muted: !e.muted}); } return;
      case 'home-add': this._sheet = {type: 'players', mode: 'add'}; return this._render();
      case 'media-add-hide': this._sheet = null; this._toast('Hidden · show it again in Settings → Home Page', 'eyeoff', () => this._save({mediaAdd: true})); return this._save({mediaAdd: false});
      case 'home-change': this._sheet = {type: 'players', mode: 'change', replace: id}; return this._render();
      case 'pick-player': return this._pickPlayer(id);
      case 'home-auto': this._haptic(); this._toast('Home’s speakers and TVs are automatic again', 'check', this._homePlayersUndo()); return this._save(homePlayersPatch(this._profile, null));
      // The update notice (admins only): Update now asks once, What's new loads Home Assistant's notes, Later hides this version here.
      case 'update-ask': this._sheet = {type: 'update-ask'}; return this._render();
      case 'update-install': return this._installUpdate();
      case 'update-check': return this._checkUpdate();
      case 'update-notes': return this._loadUpdateNotes();
      case 'update-later': if (this._sheet?.type === 'update-notes') this._sheet = null; this._toast('The update notice is hidden until the next version', 'check', () => this._save({updateLater: this._profile.updateLater})); return this._save({updateLater: el.dataset.v || null});
      case 'home-room-open': this._sheet = {type: 'home-room'}; return this._render();
      // The Custom Home room: Add devices (search and kinds), taking one off, and its name.
      case 'space-add': this._sheet = {type: 'space-add', q: '', kind: 'all'}; return this._render();
      case 'space-kind': this._sheet = {...this._sheet, kind: el.dataset.v}; return this._render();
      case 'space-toggle': {
        if (!id) return;
        const had = (this._profile.spaces?.[0]?.items || []).includes(id), before = this._profile.spaces;
        this._haptic();
        if (this._sheet?.type === 'item') this._sheet = null;
        if (this._sheet?.type !== 'space-add') this._toast(had ? `${e?.name || 'It'} removed from this card` : `${e?.name || 'It'} added`, 'check', () => this._save({spaces: before}));
        return this._save(spaceTogglePatch(this._profile, id));
      }
      case 'space-rename': this._sheet = {type: 'space-name'}; return this._render();
      case 'space-name-save': {
        const v = this.shadowRoot.querySelector('[data-space-name]')?.value || '';
        this._sheet = null;
        return this._save(spaceNamePatch(this._profile, v));
      }
      case 'home-room': {
        const before = this._profile.room, room = el.dataset.v || null;
        this._haptic();
        // Custom with nothing in it yet asks for its name next; until it has a name or a device, Home looks as before.
        const fresh = !room && !homeSpace({m, p: {...this._profile, room: null}});
        this._sheet = fresh ? {type: 'space-name'} : null;
        if (room === before) return this._render();
        this._toast(room ? `Home room is now ${m.rooms[room]?.name}` : 'Home’s room card is Custom now', 'home', () => this._save({room: before}));
        return this._save({room});
      }
      // Settings → Media: the full list of Home Assistant's players, and adding or removing one from it or from its popup.
      case 'player-add-open': this._sheet = {type: 'add-players', q: ''}; return this._render();
      case 'player-add':
        this._haptic();
        if (this._sheet?.type === 'player-info') this._sheet = null;
        return this._save(addPlayer(this._profile, m, id, el.dataset.v === 'true'));
      case 'home-player-toggle': {
        if (!e) return;
        const before = homePlayers(this._ctx()).ids, had = before.includes(id);
        this._toast(had ? `${e.name} removed from Home` : `${e.name} added to Home`, 'check', this._homePlayersUndo());
        return this._save(homePlayersPatch(this._profile, had ? before.filter(x => x !== id) : [...before, id]));
      }
      case 'browse': return this._openBrowse(id);
      case 'bsource': this._sheet = {...this._sheet, via: el.dataset.v, stack: [], node: null}; return this._browseFetch();
      case 'bopen': {
        const s = this._sheet, c = s?.node?.children?.[+el.dataset.v];
        if (!c) return;
        this._sheet = {...s, stack: [...s.stack, {id: c.media_content_id, type: c.media_content_type, title: c.title, parent: s.node}]};
        return this._browseFetch();
      }
      case 'bback': {
        const s = this._sheet, top = s?.stack?.[s.stack.length - 1];
        if (!top) return;
        // The folder above was already loaded: straight back to it.
        this._sheet = {...s, stack: s.stack.slice(0, -1), node: top.parent, loading: false, error: null, req: ++this._breq};
        return this._render();
      }
      case 'bplay': {
        const s = this._sheet, i = +el.dataset.v, c = i < 0 ? s?.node : s?.node?.children?.[i];
        if (!c?.can_play) return;
        const player = m.entities[s.id];
        this._call(playMediaCalls(s.via, c));
        this._haptic();
        this._toast(`Playing “${c.title || 'media'}” on ${player?.name || 'the player'}`, 'play');
        this._sheet = s.back || null;
        return this._render();
      }
      // The Home weather row's outside half: the expanded forecast. A person's photo: their panel and map.
      case 'weather': this._sheet = {type: 'weather', id}; return this._render();
      case 'person': this._sheet = {type: 'person', id}; return this._render();
      case 'cal-color':   // Settings → Calendar: a color for every display ('' = automatic)
        await this._store.setCalColor(el.dataset.id, el.dataset.v || null);
        return this._refresh();
      case 'toggle-cal': {
        const off = new Set(this._profile.calendarsOff || []);
        if (off.has(el.dataset.v)) off.delete(el.dataset.v); else off.add(el.dataset.v);
        await this._save({calendarsOff: [...off]});
        this._loadEvents();
        if (this._cal.events.length || this._view === 'calendar') this._loadMonth();
        return;
      }
      case 'source': this._haptic(); this._sheet = null; return this._setSource(el.dataset.k, el.dataset.v);
      // Inside: the Climate page, or the thermostat's own controls on a display without Climate.
      case 'open-climate':
        if (!hasService(this._profile, 'climate')) return this._moreInfo(id);
        return this._go('climate');
      case 'shades-room': {   // the shades page: open or close every shade in a room this display shows
        const r = shadeRooms(this._ctx()).find(x => x.rid === el.dataset.room), open = el.dataset.v === 'open';
        const es = (r?.ids || []).map(x => m.entities[x]).filter(x => x?.available);
        if (!es.length) return;
        this._call([{domain: 'cover', service: open ? 'open_cover' : 'close_cover', data: {entity_id: es.map(x => x.id)}}]);
        for (const x of es) this._optimistic(x.id, {state: open ? 'opening' : 'closing'});
        return this._haptic();
      }
      case 'room-off': {
        const room = el.dataset.room || this._profile.room, shown = roomDeviceIds({m, p: this._profile}, room), R = roomOf({m, p: this._profile}, room);
        const r = roomOffCalls(m, room, shown, R);
        if (!r.count) return;
        this._call(r.calls);
        for (const id2 of shown) if (m.entities[id2]?.on && ['light', 'fan'].includes(m.entities[id2].kind)) this._optimistic(id2, {on: false});
        this._haptic();
        return this._toast(`Turned off ${r.count} in ${R.name}`, 'power', () => this._call(r.undo));
      }
      case 'room-sheet': this._sheet = {type: 'room', room: el.dataset.room || null}; return this._render();
      // A room's sensor history: from a Climate row (tap or hold menu) or a room panel's temperature or humidity.
      case 'sensor-history': {
        const room = el.dataset.room, cur = this._sheet;
        const back = cur?.type === 'room' ? cur : cur?.type === 'item' ? cur.back : null;
        this._sheet = {type: 'history', room, id: defaultSensor(m, room, el.dataset.kind || 'temperature', this._profile), range: '24h', back};
        this._loadHistory();
        return this._render();
      }
      // A Security row, tapped anywhere but its buttons: that device's history. Never locks, unlocks, opens or closes anything.
      case 'state-history': if (!stateKind(e)) return; this._sheet = {type: 'state-history', id, range: '24h', back: null}; this._loadStateHistory(); return this._render();
      case 'sh-range': if (this._sheet?.type === 'state-history') { this._sheet = {...this._sheet, range: el.dataset.v}; this._loadStateHistory(); } return this._render();
      case 'sh-retry': if (this._sheet?.type === 'state-history') this._loadStateHistory(true); return this._render();
      case 'hist-sensor': if (this._sheet?.type === 'history') { this._sheet = {...this._sheet, id}; this._loadHistory(); } return this._render();
      case 'hist-range': if (this._sheet?.type === 'history') { this._sheet = {...this._sheet, range: el.dataset.v}; this._loadHistory(); } return this._render();
      case 'hist-retry': if (this._sheet?.type === 'history') this._loadHistory(true); return this._render();
      case 'room-players': this._sheet = {...this._sheet, showPlayers: !this._sheet?.showPlayers}; return this._render();
      case 'room-offline': this._sheet = {...this._sheet, showOffline: !this._sheet?.showOffline}; return this._render();
      case 'alerts': this._sheet = {type: 'alerts'}; return this._render();
      case 'mic': return this._toggleMic();
      case 'ha-page': return this._haPage(el.dataset.path);
      case 'show-ignored': this._sheet = {type: 'ignored'}; return this._render();
      case 'ignore-issue': {
        const key = el.dataset.issue, i = this._ctx().alerts.all.find(x => x.key === key), before = this._profile.ignored;
        if (before.includes(key)) return;
        this._toast(`${i ? i.name : 'Issue'}: ${i?.type === 'battery' ? 'low battery' : 'offline'} ignored on this display`, 'belloff', () => this._save({ignored: before}));
        return this._save({ignored: [...before, key]});
      }
      case 'restore-issue': {
        const key = el.dataset.issue;
        this._haptic();
        return this._save({ignored: this._profile.ignored.filter(k => k !== key)});
      }
      case 'fix': {
        const issue = this._ctx().issues.find(i => i.key === el.dataset.issue);
        if (!issue) return;
        const calls = fixCalls(issue);
        if (!calls.length) return this._moreInfo(issue.entities[0]);
        this._call(calls);
        return this._toast(issue.action === 'lock' ? 'Locking…' : issue.action === 'close' ? 'Closing…' : 'Turning off…', 'check');
      }
      case 'sc-arrange': this._go('home'); this._arrange = 'shortcuts'; this._html = null; return this._render();
      case 'add-sc': this._sheet = {type: 'picker', group: 'Scripts', q: ''}; return this._render();
      case 'climate-sc-add': this._sheet = {type: 'picker', target: 'climate', group: 'Lights', q: ''}; return this._render();
      case 'climate-sc-arrange': this._go('climate'); this._arrange = 'climate-sc'; this._html = null; return this._render();
      case 'pgroup': this._sheet = {...this._sheet, group: el.dataset.g, q: ''}; return this._render();
      case 'pick': {
        if (this._sheet?.target === 'clock') {
          const acts = clockActionItems(this._ctx()).map(x => x.id), had = acts.includes(id);
          if (!had && acts.length >= CLOCK_MAX_ACTIONS) return this._toast(`Up to ${CLOCK_MAX_ACTIONS} quick actions · remove one first`, 'alert');
          return this._save({clock: {...this._profile.clock, actions: had ? acts.filter(x => x !== id) : [...acts, id]}});
        }
        if (this._sheet?.target === 'climate') {
          const list = this._profile.climateShortcuts.filter(x => this._model.entities[x]), had = list.includes(id);
          if (!had && list.length >= CLIMATE_SC_MAX) return this._toast(`Up to ${CLIMATE_SC_MAX} on the Climate page · remove one first`, 'alert');
          return this._save({climateShortcuts: had ? list.filter(x => x !== id) : [...list, id]});
        }
        const list = this._profile.shortcuts;
        return this._save({shortcuts: list.includes(id) ? list.filter(x => x !== id) : [...list, id]});
      }
      case 'rename': this._sheet = {type: 'item', id, section: this._sheet?.section || null, back: this._sheet?.back || null, haName: this._haName(id), renaming: true}; return this._render();
      case 'alias-save': return this._setAlias(id, this.shadowRoot.querySelector('[data-alias-input]')?.value.trim());
      case 'alias-reset': return this._setAlias(id, '');
      case 'move': {
        const sec = el.dataset.sec;
        this._sheet = this._sheet?.back || null;
        this._arrange = sec;
        this._html = null;
        this._haptic();
        return this._render();
      }
      case 'home-arrange':
        if (!homeKind(this._layoutInfo.name)) return;
        this._go('home');
        this._arrange = 'home-cards'; this._html = null;
        this._haptic();
        return this._render();
      case 'home-reset': {
        const kind = homeKind(this._layoutInfo.name), before = this._profile.homeLayout, {[kind]: _gone, ...homeLayout} = before;
        if (this._sheet?.type === 'page') this._sheet = null;
        this._toast('Home is back to the standard layout', 'check', () => this._save({homeLayout: before}));
        return this._save({homeLayout});
      }
      case 'page-arrange': {
        const page = el.dataset.v;
        if (!canAdjust(this._ctx(), page)) return;
        this._go(page);
        this._arrange = `page:${page}`; this._html = null;
        this._haptic();
        return this._render();
      }
      case 'page-reset': {
        const page = el.dataset.v, before = this._profile.pageLayouts;
        if (this._sheet?.type === 'page') this._sheet = null;
        this._toast(`${pageName(page, this._profile)} is back to the standard layout`, 'check', () => this._save({pageLayouts: before}));
        return this._save(pageLayoutPatch(this._profile, page, this._layoutInfo.name, null));
      }
      case 'arrange-done': this._arrange = null; this._html = null; return this._render();
      case 'alarms': return this._openAlarms(id);
      case 'hide-item': {
        const sec = el.dataset.sec, name = itemName(m, id, this._hass.states);
        this._sheet = this._sheet?.type === 'hidden' ? this._sheet : this._sheet?.back || null;
        if (sec === 'home-cards') {
          this._toast(`${homeCardName(this._ctx(), id.slice(5))} hidden from Home`, 'eyeoff', () => this._save(hidePatch(this._profile, sec, id, false)));
          return this._save(hidePatch(this._profile, sec, id, true));
        }
        if (sec === 'home-media') {
          const before = homePlayers(this._ctx()).ids, next = before.filter(x => x !== id);
          if (next.length < 2) this._arrange = null;
          this._toast(`${name} removed from Home`, 'check', this._homePlayersUndo());
          return this._save(homePlayersPatch(this._profile, next));
        }
        if (sec === 'climate-sc') {
          const before = this._profile.climateShortcuts, climateShortcuts = before.filter(x => x !== id);
          if (climateShortcuts.length < 2) this._arrange = null;
          this._toast(`${name} removed from Climate`, 'check', () => this._save({climateShortcuts: before}));
          return this._save({climateShortcuts});
        }
        const pz = m.ptzItems?.[id];
        if (pz?.kind === 'preset' && !pz.home) {   // a position added on this display: taken off the list (Home can only be hidden)
          const before = this._profile.ptzPresets, list = (before[pz.cam] || []).filter(n => n !== pz.value), ptzPresets = {...before};
          if (list.length) ptzPresets[pz.cam] = list; else delete ptzPresets[pz.cam];
          this._toast(`${name} removed`, 'check', () => this._save({ptzPresets: before}));
          return this._save({ptzPresets});
        }
        if (sec === 'shortcuts') {
          const before = this._profile.shortcuts, shortcuts = before.filter(x => x !== id);
          if (!shortcuts.length) this._arrange = null;
          this._toast(`${name} removed from shortcuts`, 'check', () => this._save({shortcuts: before}));
          return this._save({shortcuts});
        }
        this._toast(sec === 'players' ? `${name} is off on this display` : `${name} hidden from ${sectionLabel(m, sec)}`, 'eyeoff', () => this._save(hidePatch(this._profile, sec, id, false)));
        return this._save(hidePatch(this._profile, sec, id, true));
      }
      case 'unhide-item': return this._save(hidePatch(this._profile, el.dataset.sec, id, false));
      case 'show-hidden': this._sheet = {type: 'hidden', section: el.dataset.sec, back: ['history', 'camera'].includes(this._sheet?.type) ? this._sheet : null}; return this._render();
      case 'light-sheet': this._sheet = {type: 'light', id, section: null, back: this._sheet?.back || null}; return this._render();
      case 'color': {
        // The paintbrush: straight to the color controls. From a tile in a room panel, close back to that panel.
        if (!e) return;
        const back = this._sheet?.type === 'room' ? this._sheet : this._sheet?.back || null;
        const sec = el.closest('[data-sec]')?.dataset.sec || null;
        this._sheet = {type: 'light', id, section: sec && sec.startsWith('room:') ? sec : null, back, tab: 'color'};
        this._haptic();
        return this._render();
      }
      case 'ltab': this._sheet = {...this._sheet, tab: el.dataset.v}; return this._render();
      case 'hs': return this._setColor(e, +el.dataset.h, +el.dataset.s);
      case 'effect': this._call(effectCalls(e, el.dataset.v)); this._haptic(); return this._optimistic(id, {on: true, effect: el.dataset.v});
      case 'lpreset': {
        this._call(presetCalls(el.dataset.sel, el.dataset.v));
        this._haptic();
        if (e?.presetSelect) this._optimistic(id, {on: true, presetSelect: {...e.presetSelect, current: el.dataset.v}});
        return;
      }
      case 'fan-sheet': this._sheet = {type: 'fan', id, section: null, back: this._sheet?.back || null}; return this._render();
      case 'fan-speed': {
        const v = +el.dataset.v;
        this._call(fanSpeedCalls(e, v));
        this._haptic();
        return this._optimistic(id, v ? {on: true, preset: null, percentage: e.speeds ? Math.round(v * 100 / e.speeds) : e.percentage} : {on: false});
      }
      case 'fan-preset': this._call(fanPresetCalls(e, el.dataset.v)); this._haptic(); return this._optimistic(id, {on: true, preset: el.dataset.v});
      case 'fan-osc': this._call(fanOscillateCalls(e, !e.oscillating)); this._haptic(); return this._optimistic(id, {oscillating: !e.oscillating});
      case 'fan-dir': this._call(fanDirectionCalls(e, el.dataset.v)); this._haptic(); return this._optimistic(id, {direction: el.dataset.v});
      case 'shortcut-toggle': {
        // One Home Assistant hides has to be read before it can be a shortcut: it's added by hand, in no room.
        if (!e && !this._profile.placed[id] && this._hass.states[id]) await this._save({placed: {...this._profile.placed, [id]: ''}});
        if (!this._model.entities[id]) return;
        const before = this._profile.shortcuts, had = before.includes(id), name = itemName(this._model, id);
        if (!had && before.length >= 24) return this._toast('There’s room for 24 shortcuts. Remove one first.', 'alert');
        this._toast(had ? `${name} removed from shortcuts` : `${name} added to shortcuts`, 'check', () => this._save({shortcuts: before}));
        return this._save({shortcuts: had ? before.filter(x => x !== id) : [...before, id]});
      }
      case 'cam-live': {
        const before = this._profile.liveCameras || [], live = before.includes(id);
        this._haptic();   // the menu stays open: its switch shows the change
        return this._save({liveCameras: live ? before.filter(x => x !== id) : [...before, id]});
      }
      case 'cam-change': this._sheet = {type: 'cam-change', id}; return this._render();
      // The camera on Home (2.42.0): choose it, or put one there from its menu on Security (the menu stays open: its switch shows the change).
      case 'home-cam-open': this._sheet = {type: 'home-cam'}; return this._render();
      case 'home-cam-pick': this._sheet = null; this._haptic(); return this._save({homeCamera: el.dataset.v || null, ...hidePatch(this._profile, HOME_CARDS, 'card.camera', false)});
      case 'home-cam-toggle': {
        const c = this._ctx(), on = showsCard(c.p, 'camera') && homeCamId(c) === id;
        this._haptic();
        if (on) return this._save(hidePatch(this._profile, HOME_CARDS, 'card.camera', true));
        this._toast(`${itemName(m, id)} is on Home`, 'camera');
        return this._save({homeCamera: id, ...hidePatch(this._profile, HOME_CARDS, 'card.camera', false)});
      }
      // Sports scores (2.42.0): a team on or off Home, from Settings → Home Page.
      // The Sports page (2.48.0): a game's details, a team's menu (also its ⚙ button), and renaming it there.
      case 'team-open': this._sheet = {type: 'team', id: el.dataset.id, show: el.dataset.show || null}; return this._render();   // show: one wrestling show of the promotion's (2.49.0)
      case 'show-reveal': if (this._sheet?.type === 'team') this._sheet = {...this._sheet, reveal: true}; return this._render();
      case 'team-menu': this._sheet = {type: 'team-menu', id: el.dataset.id}; return this._render();
      case 'team-rename': if (this._sheet?.type === 'team-menu') this._sheet = {...this._sheet, renaming: true}; return this._render();
      case 'sports-team': {
        const off = this._profile.sportsOff || [];
        return this._save({sportsOff: off.includes(el.dataset.v) ? off.filter(x => x !== el.dataset.v) : [...off, el.dataset.v]});
      }
      case 'media-pause-all': this._haptic(); return this._call(pauseAllCalls(homePlayers(this._ctx()).ids.map(x => m.entities[x])));
      case 'cam-swap': {
        const to = el.dataset.v, before = this._profile;
        this._sheet = null;
        if (to === id) return this._render();
        this._haptic();
        this._toast(`${itemName(m, to)} is in ${itemName(m, id)}’s spot`, 'camera', () => this._save({order: before.order, hidden: before.hidden, liveCameras: before.liveCameras}));
        return this._save(cameraSwapPatch(this._profile, m.cameras, id, to));
      }
      case 'cam-primary': {
        const ids = arranged(this._profile, 'cameras', m.cameras.filter(c => m.entities[c]?.available));
        this._sheet = null;
        this._toast(`${itemName(m, id)} is now the main view`, 'camera');
        return this._save(orderPatch(this._profile, 'cameras', [id, ...ids.filter(x => x !== id)]));
      }
      case 'unhide': await this._store.setHidden(id, false); return this._refresh();
      case 'bday-add': return this._save({birthdays: newBirthday(this._profile.birthdays, {people: this._model.people.map(x => x.id), tz: this._hass.config?.time_zone})});
      case 'bday-set': return this._save({birthdays: {...normalizeBirthdays(this._profile.birthdays), on: el.dataset.v === 'true'}});
      case 'bday-del': return this._save({birthdays: editBirthday(this._profile.birthdays, el.dataset.id, 'remove')});
      case 'bday-photo-del': return this._save({birthdays: editBirthday(this._profile.birthdays, el.dataset.id, 'photo', null)});
      case 'bday-preview': return this._bdayShow();
      case 'theme-retry': this._themeFiles?.retry(el.dataset.v); return this._render();
      case 'sched-add': { const s = normalizeSchedule(this._profile.themeSchedule); return this._save({themeSchedule: {...s, rules: [...s.rules, newRule(this._profile, SKINS)]}}); }
      case 'sched-resume': return this._save({themeHold: null});
      case 'th-preview': return this._previewSkin(el.dataset.v);
      case 'th-group': this._thOpen = {...this._thOpen, [el.dataset.v]: el.getAttribute('aria-expanded') !== 'true'}; return this._render();
      case 'sched-on': return this._save({themeSchedule: {...normalizeSchedule(this._profile.themeSchedule), on: el.dataset.v === 'true'}});
      case 'sched-defaults': return this._save({themeSchedule: {...normalizeSchedule(this._profile.themeSchedule), rules: defaultRules()}});
      case 'sched-move': return this._save({themeSchedule: shiftRule(this._profile.themeSchedule, +el.dataset.i, +el.dataset.v)});
      case 'set':
        if (el.dataset.k === 'animations') return this._save({animations: el.dataset.v === 'true'});
        if (el.dataset.k === 'statusOpen' && el.dataset.v === 'false') { const c = this._ctx(); this._attn ||= createAttention(); seenAll(this._attn, c.issues, +c.now); }
        if (el.dataset.k === 'locked') {
          const on = el.dataset.v === 'true';
          if (on) { this._arrange = null; this._section = null; }
          this._toast(on ? 'Interface lock is on · turn it off here any time' : 'Interface lock is off', on ? 'lock' : 'unlock');
          return this._save({locked: on});
        }
        if (['mediaAdd', 'confirmSecurity', 'showIds', 'navScroll', 'timersOn', 'accentSliders', 'climateOpen', 'statusCard', 'statusOpen', 'statusAuto', 'agendaOpen', 'shortcutsOpen', 'houseOpen', 'peopleOpen', 'energyOpen', 'shadesOpen', 'mediaOpen', 'cameraOpen', 'sportsOpen', 'sportsLogos'].includes(el.dataset.k)) return this._save({[el.dataset.k]: el.dataset.v === 'true'});
        if (el.dataset.k === 'skin') return this._pickSkin(el.dataset.v);
        if (el.dataset.k === 'alarm') return this._save({alarm: el.dataset.v || null});
        if (el.dataset.k === 'energy') return this._save({energy: el.dataset.v || null});   // the Energy card switch: 'auto', or off   // the Alarm clock switch: 'off', or back to Automatic
        return this._save({[el.dataset.k]: el.dataset.k === 'idleHome' || el.dataset.k === 'carLow' ? +el.dataset.v : el.dataset.v});
      case 'clock': this._haptic(); if (this._sheet?.type === 'more') this._sheet = null; return this._openClock({tapped: true});
      case 'clock-exit': return this._closeClock();
      case 'copy-id': {   // the ID at the bottom of the press-and-hold menu
        const ok = await copyText(el.dataset.v);
        if (ok) return this._toast('Copied', 'check', null, 1500);
        const r = document.createRange(), sel = getSelection();   // no clipboard at all: select it, for the device's own Copy
        r.selectNodeContents(el); sel.removeAllRanges(); sel.addRange(r);
        return this._toast('Couldn’t copy here · it’s selected', 'alert');
      }
      // Timers (core/timers.js): the Timer popup, its custom length, starting one, and a running timer's buttons.
      case 'timer-open': this._sheet = {type: 'timer', min: this._sheet?.type === 'timer' ? this._sheet.min : 10}; return this._render();
      case 'clock-timer': this._closeClock(); this._sheet = {type: 'timer', min: 10}; return this._render();
      case 'timer-min': if (this._sheet?.type === 'timer') this._sheet = {...this._sheet, min: Math.min(1439, Math.max(1, (this._sheet.min || 10) + +el.dataset.v)), name: this.shadowRoot.querySelector('[data-timer-name]')?.value || ''}; return this._render();
      case 'timer-start': return this._startTimer(+el.dataset.v);
      case 'timer-ctl': return this._timerCtl(id, el.dataset.src, el.dataset.v);
      case 'clock-lights-off': {
        const room = this._profile.room, r = roomOffCalls(m, room, m.rooms[room]?.lights || []);
        this._haptic();
        if (!r.count) return this._toast('The lights are already off', 'power');
        this._call(r.calls);
        for (const id2 of r.calls.flatMap(c => c.data.entity_id)) this._optimistic(id2, {on: false});
        return this._toast(`Turned off ${r.count} light${r.count === 1 ? '' : 's'}`, 'power', () => this._call(r.undo));
      }
      case 'clock-actions': this._sheet = {type: 'picker', target: 'clock', group: 'Scripts', q: ''}; return this._render();
      case 'clock-photo-clear': { const was = this._profile.clock.photo;
        await this._save({clock: {...this._profile.clock, photo: null}});
        return this._toast('Background cleared', 'check', was ? () => this._save({clock: {...this._profile.clock, photo: was}}) : null); }
      case 'clock-set': {
        const k = el.dataset.k, v = k === 'idle' ? +el.dataset.v : ['photoLook', 'shiftWhat'].includes(k) ? el.dataset.v : el.dataset.v === 'true';
        this._save({clock: {...this._profile.clock, [k]: v, ...(k === 'tapClose' ? {tapV: 1} : {})}});
        return this._syncNative();
      }
      case 'set-open': return this._openSection(el.dataset.v || null);
      // A room, a thermostat, a speaker or a list on its Settings page: the same change as in Quick Setup's review, saved right away.
      case 'show-tap': {
        const before = quickPatch(this._profile), next = quickPatch(quickTap(this._profile, m, el.dataset.k, {id, sec: el.dataset.sec}));
        this._haptic();
        if (el.dataset.k === 'rooms') this._toast('Rooms changed on this display', 'check', () => this._save(before));
        return this._save(next);
      }
      case 'pages-reset': {
        const before = this._profile.pageOrder;
        this._toast('Pages are back in the standard order', 'check', () => this._save({pageOrder: before}));
        return this._save({pageOrder: []});
      }
      case 'toggle-page': {
        const on = !hasService(this._profile, el.dataset.v);
        return this._save({services: togglePage(this._profile, el.dataset.v, on)});
      }
      // Refresh, backup and reset. Both reset prompts always show; a double tap on the first can't answer the second.
      case 'refresh-page': return this._refreshPage();
      case 'reset-ask': this._sheet = {type: 'reset', step: 1}; return this._render();
      case 'reset-next': this._sheet = {type: 'reset', step: 2, at: Date.now()}; return this._render();
      case 'reset-do': if (this._sheet?.type !== 'reset' || this._sheet.step !== 2 || Date.now() - this._sheet.at < 700) return; return this._factoryReset();
      case 'export-open':
        this._sheet = {type: 'export', id: this._profile.id};
        this._render();
        return this._store.load().then(() => this._render());   // the other displays, as they are now
      case 'export-save': return this._export('save');
      case 'export-share': return this._export('share');
      case 'export-copy': return this._export('copy');
      case 'import-open': this._sheet = {type: 'import'}; return this._render();
      case 'import-file': return this._chooseFile();
      case 'import-paste': this._sheet = {type: 'import', paste: true}; this._render(); return this.shadowRoot.querySelector('[data-import-text]')?.focus();
      case 'import-text': return this._readImport(this.shadowRoot.querySelector('[data-import-text]')?.value || '');
      case 'import-fit': this._sheet = {...this._sheet, fit: !!el.dataset.v}; return this._render();
      case 'import-do': return this._import();
      // Device setup. Nothing is saved until Finish (or Save), and then only the answers.
      case 'device-edit': this._detectHw(); return this._setSetup(startSetup(this._profile, {rooms: m.rooms, edit: true}));
      case 'setup-pick':
        if (Date.now() - (this._setupAt || 0) < 300) return;   // the second half of a double tap isn't an answer to the next question
        this._haptic();
        return this._setSetup(setupPick(this._setup, el.dataset.v));
      case 'setup-next': return this._setSetup(setupMove(this._setup, 1));
      case 'setup-back': return this._setSetup(setupMove(this._setup, -1));
      case 'sync-stop': return this._unlink();
      case 'sync-del': {   // the list of displays to sync with: Delete, then Tap again to delete
        const s = this._setup, id = el.dataset.v;
        if (!s) return;
        if (s.delAsk !== id) return this._setSetup({...s, delAsk: id});
        if (!(await this._store.forget(id))) return this._toast('That display couldn’t be deleted', 'alert');
        this._toast('Display deleted', 'check');
        const others = syncChoices(this._store.all(), this._profile.id, deviceMark(), this._store.browserId()), next = {...s, others, mine: (s.mine || []).filter(o => o.id !== id), delAsk: null, syncWith: s.syncWith === id ? null : s.syncWith};
        if (others.length) return this._setSetup(next);
        return s.edit ? this._setSetup(null) : this._setSetup({...next, start: 'new', step: 'name'});   // nothing left to sync with
      }
      case 'sync-start': {   // Settings: the same list as a new display's Sync with another
        await this._store.load();   // the displays as they are in Home Assistant now
        const others = syncChoices(this._store.all(), this._profile.id, deviceMark(), this._store.browserId());
        this._detectHw();
        return others.length && this._setSetup({...startSetup(this._profile, {rooms: m.rooms, edit: true}), others, mine: this._leftovers(true), user: this._hass?.user?.name || null, start: 'sync', step: 'name', deviceName: this._profile.deviceName || this._profile.name});
      }
      case 'setup-later': this._setupLater = true; return this._setSetup(null);   // until the next reload; Settings has it too
      case 'setup-cancel': return this._setSetup(null);
      case 'setup-finish': {
        const s = this._setup;
        if (!s || !setupDone(s)) return;
        if (s.quick) {
          const patch = quickPatch(s.draft), cals = String(patch.calendarsOff) !== String(this._profile.calendarsOff);
          this._toast('Quick Setup saved · your other settings are unchanged', 'check');
          this._profile = {...this._profile, ...patch};
          this._setSetup(null);
          await this._save(patch);
          if (cals) { this._loadEvents(); if (this._cal.events.length) this._loadMonth(); }
          return;
        }
        if (s.start === 'sync') return this._linkTo(s.syncWith, {os: s.os, deviceType: s.deviceType, deviceSize: s.deviceSize, deviceName: s.deviceName?.trim() || null}, s.edit, s.leftover === 'delete' ? leftoversFor(s).map(o => o.id) : []);
        const patch = {...setupPatch(s), ...(s.draft ? quickPatch(s.draft) : {})}, name = m.rooms[patch.room]?.name;
        if (!s.edit && s.room === '' && s.spaceName != null) Object.assign(patch, spaceNamePatch(this._profile, s.spaceName));   // Custom (no single room), named
        if (name && !patch.name && this._profile.name === 'New display') patch.name = `${name} display`;
        if (!s.edit) patch.seen = deviceMark();
        this._toast(s.edit ? 'Device updated · your other settings are unchanged' : name ? `This is now the ${name} display` : 'This device is set up', 'check');
        this._profile = {...this._profile, ...patch};   // before the questions close, so they aren't asked again
        this._setSetup(null);
        await this._save(patch);
        if (patch.calendarsOff?.length) this._loadEvents();
        return;
      }
      // Quick Setup: each tap changes the draft under review; setup-finish saves it.
      case 'quick-preset': return this._setSetup(startQuick(this._profile));
      case 'quick-adjust': return this._setSetup(startQuick(this._profile, 'adjust'));
      case 'quick-open': {
        const s = this._setup, v = el.dataset.v, open = s?.open || [];
        return s && this._setSetup({...s, open: open.includes(v) ? open.filter(k => k !== v) : [...open, v]});
      }
      case 'quick-tap': {
        if (!this._setup?.draft || Date.now() - (this._setupAt || 0) < 300) return;   // the second half of a double tap on a preset
        this._haptic();
        return this._setSetup({...this._setup, draft: quickTap(this._setup.draft, m, el.dataset.k, {id, sec: el.dataset.sec})});
      }
      default:
    }
  }

  // ── gestures: a tile is a slider (drag), a switch (tap) and a door to details (hold) ─────────

  _bindEvents() {
    const root = this.shadowRoot;
    root.addEventListener('click', ev => {
      if (Date.now() - (this._heldAt || 0) < 350) return;   // the click fired by lifting the finger after a hold
      if (this._clock) {   // the first tap only brings up the buttons, so a tap in the dark never presses one
        const ready = !!this._clock.revealAt && Date.now() - this._clock.revealAt > 300;
        const tap = clockTap({tapClose: tapCloses(this._profile.clock), inRow: !!ev.target.closest('.ck-ctl') && !ev.target.closest('.ck-hint'), hasActions: !!this.shadowRoot.querySelector('.ck-ctl button:not(.ck-exit)'), ready});
        if (tap === 'close') return this._closeClock();
        this._revealClock();
        if (tap === 'reveal') return;
      }
      if (this._arrange === 'dock') { if (!ev.target.closest('.rail') || ev.target.closest('.dock-done')) { this._arrange = null; this._html = null; this._render(); } return; }   // moving the dock's icons: a tap anywhere else ends it
      const practice = !ev.target.closest('.cbtn') && ev.target.closest('[data-lesson]');
      if (practice) return this._setLesson(lessonTap(this._lesson, practice.dataset.lesson));   // a tap on the tutorial's lamp or fan, or Enter
      const el = ev.target.closest('[data-act]');
      if (!el || (el.closest('.tile') && !el.classList.contains('rm') && !el.classList.contains('cbtn'))) return;   // tiles handle their own taps
      if (ev.target.closest('.vrow') && !el.closest('.vrow')) return;   // a volume slider inside a card that's a button itself
      // A menu row that acts on the item closes the menu (Rename/Move/Hide manage the sheet themselves).
      if (el.closest('.actions-list') && !el.classList.contains('gsw') && !['rename', 'move', 'hide-item', 'color', 'light-sheet', 'fan-sheet', 'lesson-pick', 'place-open', 'car-row-rename', 'car-card', 'car-menu', 'team-rename', 'team-open', 'reading-rooms', 'contact-open', 'volume-from-open'].includes(el.dataset.act) && !(this._sheet?.type === 'found' && ['shortcut-toggle', 'unhide-item', 'place-undo'].includes(el.dataset.act))) this._sheet = this._sheet?.back || null;
      this._act(el);
    });
    root.addEventListener('keydown', ev => {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('div[role=button][data-act],.cbtn[data-act]')) { ev.preventDefault(); this._act(ev.target); return; }
      // A thermostat's knob steps with the arrow keys, like + and −.
      const kn = ev.target.closest?.('.knob[data-knob]');
      if (kn && /^Arrow(Up|Down|Left|Right)$/.test(ev.key)) {
        ev.preventDefault();
        this._act({dataset: {act: 'bump', id: kn.dataset.id, w: kn.dataset.knob, d: /Up|Right/.test(ev.key) ? '1' : '-1'}});
        return;
      }
      // A page's grip also moves it with the arrow keys.
      if ((ev.key === 'ArrowUp' || ev.key === 'ArrowDown') && ev.target.matches('.grip[data-page]')) {
        ev.preventDefault();
        const id = ev.target.dataset.page, order = orderedPages(this._profile).map(([k]) => k), at = order.indexOf(id), to = at + (ev.key === 'ArrowUp' ? -1 : 1);
        if (to < 0 || to >= order.length) return;
        order.splice(at, 1); order.splice(to, 0, id);
        this._save({pageOrder: order});
        root.querySelector(`.grip[data-page="${id}"]`)?.focus();
        return;
      }
      if (ev.key === 'Enter' && ev.target.matches('[data-ptz-input]')) this.shadowRoot.querySelector('[data-act=ptz-add-save]')?.click();
      if (ev.key === 'Enter' && ev.target.matches('[data-alias-input]')) this.shadowRoot.querySelector('[data-act=alias-save]')?.click();
      if (ev.key === 'Enter' && ev.target.matches('[data-space-name]')) this.shadowRoot.querySelector('[data-act=space-name-save]')?.click();
    });
    root.addEventListener('contextmenu', ev => {
      // The lesson's lamp: a right-click, or the keyboard's menu key, opens its menu too (a finger's long press is timed in _down).
      if (ev.target.closest('[data-lesson]')) { ev.preventDefault(); if (!this._g?.lesson && this._lesson?.step === 'hold') this._act({dataset: {act: 'lesson-open'}}); return; }
      if (ev.target.closest('.tile,.sc,[data-hold],[data-move]')) ev.preventDefault();
    });
    root.addEventListener('pointerdown', ev => { this._lastTouch = Date.now(); this._down(ev); });
    root.addEventListener('submit', ev => {
      const f = ev.target.closest('[data-todo-add]');
      if (!f) return;
      ev.preventDefault();
      const input = f.querySelector('input'), calls = todoAddCalls(f.dataset.todoAdd, input.value);
      if (calls.length) { this._call(calls); input.value = ''; this._haptic(); }
    });
    root.addEventListener('pointermove', ev => this._move(ev));
    root.addEventListener('pointerup', ev => this._up(ev));
    root.addEventListener('pointercancel', () => this._cancel());
    root.addEventListener('input', ev => {
      const t = ev.target;
      if (t.matches('[data-picker-search]')) {
        this._sheet = {...this._sheet, q: t.value};
        const tg = this._sheet.target;
        root.querySelector('[data-picker-list]').innerHTML = (tg === 'clock' && !t.value ? clockPicker(this._model, this._profile).lead : '') + pickerList(this._model, tg === 'clock' ? clockActions(this._profile.clock) : tg === 'climate' ? this._profile.climateShortcuts : this._profile.shortcuts, this._sheet.group, t.value, this._profile.showIds, tg === 'climate' ? 'climate' : null);
      } else if (t.matches('[data-player-search]')) {
        this._sheet = {...this._sheet, q: t.value};
        root.querySelector('[data-player-list]').innerHTML = addPlayersList(this._ctx(), t.value);
      } else if (t.matches('[data-setup-name]')) {
        if (this._setup) this._setup = {...this._setup, deviceName: t.value};   // no redraw while typing: only Next follows it
        const go = root.querySelector('.setup .go');
        if (go) go.disabled = !t.value.trim();
      } else if (t.matches('[data-setup-space]')) {
        if (this._setup) this._setup = {...this._setup, spaceName: t.value};   // kept for Finish; no redraw while typing
      } else if (t.matches('[data-space-search]')) {
        this._sheet = {...this._sheet, q: t.value};
        root.querySelector('[data-space-list]').innerHTML = spaceAddList(this._ctx(), this._sheet);
      } else if (t.matches('[data-find-search]')) {
        this._findQ = t.value;
        root.querySelector('[data-find-list]').innerHTML = findList(this._ctx(), t.value);
      } else if (t.matches('[data-set=zoom]')) {
        this._profile = {...this._profile, zoom: +t.value};
        this._layout();
        clearTimeout(this._zoomSave);
        this._zoomSave = setTimeout(() => this._save({zoom: +t.value}), 400);
      }
    });
    root.addEventListener('change', ev => {
      const t = ev.target;
      if (t.matches('[data-export-id]')) { this._sheet = {...this._sheet, id: t.value}; this._render(); }
      else if (t.matches('[data-timer-helper]') && this._sheet?.type === 'timer') this._sheet = {...this._sheet, helper: t.value};
      else if (t.matches('[data-set=room]')) this._save({room: t.value || null});   // None: a phone with no Home room
      else if (t.matches('[data-set=alarm]')) this._save({alarm: t.value || null});
      else if (t.matches('[data-set=energy]')) this._save({energy: t.value || 'auto'});
      else if (t.matches('[data-set=homeCamera]')) this._save({...(t.value === 'off' ? {} : {homeCamera: t.value || null}), ...hidePatch(this._profile, HOME_CARDS, 'card.camera', t.value === 'off')});   // Off hides the card; a camera shows it
      else if (t.matches('[data-set=timer]')) this._save({timer: t.value || null});
      else if (t.matches('[data-set=weather],[data-set=inside]')) this._setSource(t.dataset.set, t.value);
      else if (t.matches('[data-set=alarmPanel]')) this._save({alarmPanel: t.value || null});
      else if (t.matches('[data-set=deviceSize]')) this._save({deviceSize: t.value});
      else if (t.matches('[data-set=defaultPage]')) this._save({defaultPage: t.value});
      else if (t.matches('[data-set=pageHelper]')) this._save({pageHelper: t.value || null});
      else if (t.matches('[data-clock]')) { this._save({clock: {...this._profile.clock, [t.dataset.clock]: t.value}}); this._syncNative(); }
      else if (t.matches('[data-set=person]')) this._save({person: t.value || null});
      else if (t.matches('[data-set=name]')) this._save({name: t.value.trim() || 'Display', deviceName: t.value.trim() || null});   // on a synced device, its own
      else if (t.matches('[data-sched]')) this._save({themeSchedule: editRule(this._profile.themeSchedule, +t.dataset.sched, t.dataset.f, t.value)});
      else if (t.matches('[data-set=themeHelper]')) this._save({themeSchedule: {...normalizeSchedule(this._profile.themeSchedule), helper: t.value || null}});
      else if (t.matches('[data-set=spaceName]')) this._save(spaceNamePatch(this._profile, t.value));
      else if (t.matches('[data-bd]')) this._save({birthdays: editBirthday(this._profile.birthdays, t.dataset.bd, t.dataset.f, t.value)});
      else if (t.matches('[data-bd-photo]')) { this._bdayPhoto(t.dataset.bdPhoto, t.files?.[0]); t.value = ''; }
      else if (t.matches('[data-flat-photo]')) { this._flatPhoto(t.files?.[0]); t.value = ''; }
      else if (t.matches('[data-clock-photo]')) { this._flatPhoto(t.files?.[0], true); t.value = ''; }
      else if (t.matches('[data-car-photo]')) { this._carPhoto(t.dataset.carPhoto, t.files?.[0]); t.value = ''; }
      else if (t.matches('[data-set=bdayCalendar]')) { this._save({birthdays: {...normalizeBirthdays(this._profile.birthdays), calendar: t.value || null}}); this._loadBdayEvents(); }
    });
  }

  /**
   * What's being held sinks in a little until the finger lifts or wanders. A quick tap never gets this far, so it moves nothing.
   * An animation rather than a class, so a render in the middle of a hold doesn't undo it.
   */
  _sink(g, el) {
    if (!el?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    g.press = setTimeout(() => {
      if (g.moved || this._g !== g) return;
      g.sunk = el.animate([{transform: 'none'}, {transform: `scale(${el.matches('.sc,.chip') ? .95 : .97})`}], {duration: 220, easing: 'ease-out', fill: 'forwards'});
    }, PRESS_MS);
  }
  _rise(g) {
    clearTimeout(g?.press);
    if (!g?.sunk) return;
    const a = g.sunk;
    g.sunk = null;
    a.onfinish = () => a.cancel();
    a.reverse();
  }

  /**
   * A setpoint changed here (a +/− tap or a drag on the dial). Changes are gathered and sent once, 0.9 s after the last one, so the
   * thermostat isn't flooded; `hold` (a finger still on the dial) waits with no timer. Until then Home Assistant's updates don't undo it.
   */
  _setpointLater(id, patch, {hold = false} = {}) {
    const e = this._model.entities[id];
    if (e) Object.assign(e, patch);
    const pending = this._sendLater.get(id);
    clearTimeout(pending?.timer);
    const merged = {...pending?.patch, ...patch};
    this._sendLater.set(id, {patch: merged, timer: hold ? null : setTimeout(() => this._sendSetpoint(id), 900)});
  }

  _sendSetpoint(id) {
    const o = this._sendLater.get(id);
    if (!o) return;
    clearTimeout(o.timer);
    this._sendLater.delete(id);
    const cur = this._model?.entities[id];
    if (cur && this._hass) { this._call(setpointCalls({...cur, ...o.patch})); this._optimistic(id, o.patch); }
  }

  /** Never lose a change: leaving the page, Clock Mode, a hidden screen or a removed card sends what's waiting at once. */
  _flushSetpoints() {
    if (this._dialDrag) { this._dialDrag = null; this._drag = false; }
    for (const id of [...this._sendLater.keys()]) this._sendSetpoint(id);
  }

  /** A finger (or mouse) on a thermostat's knob: the dial keeps its scale, and only that card redraws until the finger lifts. */
  _dialMove(g, ev) {
    const e = this._model.entities[g.id];
    if (!e) return;
    const r = g.svg.getBoundingClientRect();
    const v = dialValue((ev.clientX - r.left) / r.width * 300, (ev.clientY - r.top) / r.height * 300, g.frame);
    const patch = dragSetpoint(e, g.which, v);
    if (patch[g.which] === e[g.which]) return;
    this._setpointLater(g.id, patch, {hold: true});
    g.moved = true;
    this._haptic();
    cancelAnimationFrame(g.raf);
    g.raf = requestAnimationFrame(() => this._dialPaint(g));
  }

  _dialPaint(g) {
    const e = this._model.entities[g.id], card = g.card;
    if (!e || !card.isConnected) return;
    const shown = shownClimate(e), box = card.querySelector('.dial'), tpl = document.createElement('template');
    tpl.innerHTML = dial(shown, g.frame);
    if (box) box.innerHTML = tpl.content.firstElementChild.innerHTML;
    card.classList.add('wait');
    const b = card.querySelector(`[data-act=bump][data-w="${g.which}"]`)?.parentElement.querySelector('b');
    const v = shown[g.which];
    if (b && v != null) b.textContent = `${Number.isInteger(v) ? v : v.toFixed(1)}°`;
    g.svg = box?.querySelector('svg') || g.svg;
  }

  _dialEnd(g) {
    cancelAnimationFrame(g.raf);
    this._dialDrag = null;
    this._drag = false;
    if (this._sendLater.has(g.id)) this._setpointLater(g.id, {});   // the 0.9 s wait starts when the finger lifts
    this._html = null;
    this._render();
  }

  _down(ev) {
    this._rise(this._g);   // a second finger takes over
    if (this._clock || Date.now() - (this._clockClosedAt || 0) < 350) return;   // Clock Mode has plain buttons only
    // Phone: a panel's header drags down to close it (once the panel is scrolled to its top).
    const sh = this._layoutInfo?.name === 'phone' && ev.target.closest('#sheet-root .sheet');
    if (sh && ev.target.closest('.sheet-h') && !ev.target.closest('button,input,select,textarea,[data-act]') && sh.scrollTop <= 0) {
      this._g = {sheet: sh, sy: ev.clientY, pid: ev.pointerId, dy: 0};
      return;
    }
    // A thermostat's knob: drag it around the dial (not while arranging). Nothing else on the card reacts, so no hold starts.
    const kn = ev.target.closest('.knob[data-knob]');
    if (kn && !this._arrange && this._model.entities[kn.dataset.id]) {
      const e = this._model.entities[kn.dataset.id], card = kn.closest('.tstat');
      if (!e.available || e.mode === 'off' || !card) return;
      ev.preventDefault();
      try { card.setPointerCapture(ev.pointerId); } catch { /* pointer already gone */ }
      this._drag = true;
      this._g = this._dialDrag = {knob: true, id: e.id, which: kn.dataset.knob, card, svg: kn.ownerSVGElement, frame: dialFrame(shownClimate(e)), moved: false};
      return;
    }
    // The history graph: a finger on it reads the value at that time (a vertical swipe still scrolls the panel).
    const hc = ev.target.closest('.hchart');
    if (hc) { this._g = {hc, rect: hc.querySelector('.hc-plot').getBoundingClientRect()}; return this._scrub(this._g, ev.clientX); }
    // Volume, and the place in a track: a sideways drag sets it (a vertical swipe still scrolls the page); the big player also takes a tap.
    const hs = ev.target.closest('.hslider[data-vol],.hslider[data-seek]');
    if (hs) {
      this._g = {hs, id: hs.dataset.vol || hs.dataset.seek, dur: +hs.dataset.dur || 0, rect: hs.getBoundingClientRect(), sx: ev.clientX, sy: ev.clientY, pid: ev.pointerId, tap: hs.dataset.tap === '1' || !!hs.dataset.seek, started: false, moved: false};
      return;
    }
    const vs = ev.target.closest('.vslider');
    if (vs) {
      vs.setPointerCapture(ev.pointerId);
      this._drag = true;
      this._g = {vs, id: vs.dataset.vs, e: this._model.entities[vs.dataset.vs], rect: vs.getBoundingClientRect()};
      return this._move(ev);
    }
    // The color panel's hue and saturation bars.
    const cp = ev.target.closest('[data-cpick]');
    if (cp) {
      cp.setPointerCapture(ev.pointerId);
      this._drag = true;
      this._g = {cp, id: cp.dataset.id, which: cp.dataset.cpick, hue: +cp.dataset.h, sat: +cp.dataset.s, rect: cp.getBoundingClientRect()};
      return this._move(ev);
    }
    // Holding one of the dock's pages starts moving the dock's icons (not with the interface locked).
    const nb = !this._arrange && !this._profile.locked && !this._setup && !this._lesson && ev.target.closest('.rail .navbtn[data-act=nav]:not([data-v=settings])');
    if (nb) {
      const g = {h: nb, sx: ev.clientX, sy: ev.clientY, moved: false, held: false}, id = `page.${nb.dataset.v}`;
      g.hold = setTimeout(() => {
        if (g.moved) return;
        g.held = true; this._haptic(); this._arrange = 'dock'; this._sheet = null; this._render();
        // The same finger can go straight on to drag the icon it held.
        const mv = [...this.shadowRoot.querySelectorAll('.rail [data-move]')].find(x => x.dataset.move === id);
        if (mv && this._g === g) { this._rise(g); this._heldAt = Date.now(); this._g = {mv, sx: g.sx, sy: g.sy, pid: ev.pointerId}; }
      }, HOLD_MS);
      this._g = g;
      return this._sink(g, nb);
    }
    if (ev.target.closest('.cbtn')) return;   // the paintbrush is a plain button, not part of the tile's gestures
    // Arranging: drag an item (long-list rows only by their grip, so the rest of the row still scrolls).
    const mv = ev.target.closest('[data-move]');
    if (mv && !ev.target.closest('.rm') && (!mv.classList.contains('by-grip') || ev.target.closest('.grip'))) {
      this._g = {mv, sx: ev.clientX, sy: ev.clientY, pid: ev.pointerId};
      return;
    }
    // A device tile: tap toggles, a sideways drag dims or sets the speed, holding opens its menu.
    const pl = ev.target.closest('[data-lesson]');
    if (pl) {
      if (ev.button > 0) return;   // a right-click opens the menu by itself (contextmenu)
      const g = this._g = {h: pl, lesson: pl.dataset.lesson, rect: pl.getBoundingClientRect(), pid: ev.pointerId, sx: ev.clientX, sy: ev.clientY, moved: false, held: false};
      g.hold = setTimeout(() => { if (g.moved || this._lesson?.step !== 'hold') return; g.held = true; this._act({dataset: {act: 'lesson-open'}}); }, HOLD_MS);
      return this._sink(g, pl);
    }
    const tile = ev.target.closest('.tile[data-tile]');
    if (tile && !tile.classList.contains('unavail')) {
      const e = this._model.entities[tile.dataset.tile];
      if (!e) return;
      const g = {tile, e, sx: ev.clientX, sy: ev.clientY, rect: tile.getBoundingClientRect(), pid: ev.pointerId, moved: false, drag: false, held: false};
      g.hold = setTimeout(() => {
        if (g.moved) return;
        g.held = true;
        this._haptic();
        this._openMenu(e.id, tile.dataset.sec);
      }, HOLD_MS);
      this._g = g;
      this._sink(g, tile);
      return;
    }
    // Anything else that can be held: shortcuts, rooms, players, thermostats, doors, locks, cameras, offline tiles.
    const h = ev.target.closest('[data-hold]'), locked = this._profile.locked;
    if (locked && (!h || isLockedHold(h.dataset.hold))) return;   // Interface lock: nothing here to hold for
    // An open part of a page, around and between its controls, holds for the page's own menu. The days of the month and the tasks fill
    // their cards and have nothing else to hold for, so they count too.
    if (!h && !this._arrange && this._view !== 'settings' && !this._setup && !this._lesson && ev.target.closest('#view') && (ev.target.closest('.month,.task') || !ev.target.closest('button,input,select,textarea,a,label,.vrow,[data-act]'))) {
      const g = {h: ev.target, sx: ev.clientX, sy: ev.clientY, moved: false, held: false};
      g.hold = setTimeout(() => { if (g.moved) return; g.held = true; this._haptic(); this._openMenu(`page.${this._view}`); }, HOLD_MS);
      this._g = g;
      this._sink(g, ev.target.closest('.card,.cam'));
      return;
    }
    if (h && !(h.matches('.card:not(.a-people):not(.car)') && ev.target.closest('button,input,select')) && !ev.target.closest('.vrow')) {   // a car's card holds from any of its parts   // a card's own buttons, and volume, get tapped quickly or leaned on: never a hold. Family is nearly all photos, so holding one counts
      const g = {h, sx: ev.clientX, sy: ev.clientY, moved: false, held: false};
      g.hold = setTimeout(() => {
        if (g.moved) return;
        g.held = true;
        this._haptic();
        this._openMenu(h.dataset.hold, h.dataset.sec);
      }, HOLD_MS);
      this._g = g;
      const inner = ev.target.closest('button');
      if ((!inner || inner === h || !h.contains(inner) || h.matches('.card')) && !h.matches('.car-row,.car-stat,.car-energy')) this._sink(g, h);   // Details rows and a car card's parts stay still   // a row's own button shows its own press
    }
  }

  _move(ev) {
    const g = this._g;
    if (!g) return;
    if (g.sheet) {
      g.dy = Math.max(0, ev.clientY - g.sy);
      if (!g.started && g.dy > 6) {
        g.started = true;
        g.sheet.classList.add('dragging');
        try { g.sheet.setPointerCapture(g.pid); } catch { /* pointer already gone */ }
      }
      if (g.started) g.sheet.style.transform = `translateY(${g.dy / (this._layoutInfo?.zoom || 1)}px)`;
      return;
    }
    if (g.mv) return this._moveItem(g, ev.clientX, ev.clientY);
    if (g.knob) return this._dialMove(g, ev);
    if (g.hc) return this._scrub(g, ev.clientX);
    if (g.hs) {
      if (!g.started) {
        const dx = Math.abs(ev.clientX - g.sx), dy = Math.abs(ev.clientY - g.sy);
        if (dy > 8 && dy > dx) { g.moved = true; this._g = null; return; }   // a scroll, not a volume change
        if (dx < 6) return;
        g.started = g.moved = true;
        try { g.hs.setPointerCapture(g.pid); } catch { /* pointer already gone */ }
        this._drag = true;
        g.hs.classList.add('dragging');
      }
      g.val = clamp01((ev.clientX - g.rect.left) / g.rect.width);
      g.hs.style.setProperty('--v', g.val);
      if (g.dur) { g.hs.parentElement.firstElementChild.textContent = mmss(g.val * g.dur); return; }
      const pct = g.hs.parentElement.querySelector('.volpct');
      if (pct) pct.textContent = `${Math.round(g.val * 100)}%`;
      return;
    }
    if (g.lesson && this._lessonDrag(g, ev)) return;
    // A finger that wanders (a scroll, a swipe) is not a hold.
    if (g.h) { if (Math.abs(ev.clientX - g.sx) > 10 || Math.abs(ev.clientY - g.sy) > 10) { g.moved = true; clearTimeout(g.hold); this._rise(g); } return; }
    if (g.vs) {
      const v = clamp01(1 - (ev.clientY - g.rect.top) / g.rect.height), pct = Math.round(v * 100);
      g.vs.style.setProperty('--v', v);
      g.val = pct;
      if (g.e?.kind === 'fan') {
        // Fans snap to their steps (or 1% when they have many).
        g.step = pct ? Math.max(1, Math.ceil(v * g.e.speeds)) : 0;
        g.vs.querySelector('.val').textContent = g.step ? speedLabel(g.e, g.step) : 'Off';
      } else if (g.e?.kind === 'cover') g.vs.querySelector('.val').textContent = pct ? `${pct}%` : 'Closed';
      else g.vs.querySelector('.val').textContent = pct ? `${pct}%` : 'Off';
      return;
    }
    if (g.cp) {
      const pad = 18, v = clamp01((ev.clientX - g.rect.left - pad) / (g.rect.width - 2 * pad));
      g.cp.style.setProperty('--v', v.toFixed(3));
      if (g.which === 'hue') {
        g.hue = Math.round(v * 360) % 360;
        g.cp.style.setProperty('--h', g.hue);
        g.cp.parentElement.querySelector('.cpick.sat')?.style.setProperty('--h', g.hue);
      } else g.sat = Math.round(v * 100);
      g.moved = true;
      return;
    }
    const dx = ev.clientX - g.sx, dy = ev.clientY - g.sy;
    // A shade's tile follows the display's swipe direction: left to right (as lights and fans) or up and down. One that can't be set
    // part way still takes a swipe: towards open (right, or up) opens it, the other way closes it.
    const ud = g.e.kind === 'cover' && this._profile.coverSwipe === 'updown', along = ud ? dy : dx, across = ud ? dx : dy;
    const flick = g.e.kind === 'cover' && !g.e.access && g.tile.classList.contains('onoff');
    if (!g.drag && flick && Math.abs(along) > 24 && Math.abs(along) > Math.abs(across)) {
      g.flick = ud ? (along < 0 ? 1 : -1) : (along > 0 ? 1 : -1);
      g.moved = true; clearTimeout(g.hold); this._rise(g);
      return;
    }
    if (g.flick) return;
    if (!g.drag && !g.tile.classList.contains('onoff') && Math.abs(along) > 8 && Math.abs(along) > Math.abs(across)) {
      g.drag = g.moved = true;
      clearTimeout(g.hold);
      this._rise(g);
      g.tile.setPointerCapture(g.pid);
      g.tile.classList.add('dragging', 'on');
      this._drag = true;
    } else if (!g.drag && (Math.abs(dy) > 10 || Math.abs(dx) > 10)) { g.moved = true; clearTimeout(g.hold); this._rise(g); }
    if (!g.drag) return;
    const v = ud ? clamp01(1 - (ev.clientY - g.rect.top) / g.rect.height) : clamp01((ev.clientX - g.rect.left) / g.rect.width);
    g.tile.style.setProperty('--v', v);
    const pct = g.tile.querySelector('.pct');
    if (g.e.kind === 'cover') { g.val = Math.round(v * 100); pct.textContent = g.val ? `${g.val}%` : 'Close'; }
    else if (g.e.kind === 'light') { g.val = Math.max(1, Math.round(v * 100)); pct.textContent = `${g.val}%`; }
    else { g.val = Math.max(1, Math.ceil(v * g.e.speeds)); pct.textContent = speedLabel(g.e, g.val); }
  }

  /** A slide across the tutorial's lamp or fan. It moves as a real tile does, and only its own picture changes. */
  _lessonDrag(g, ev) {
    const dx = ev.clientX - g.sx, dy = ev.clientY - g.sy;
    if (!g.drag) {
      if (g.moved || g.held || Math.abs(dx) <= 8 || Math.abs(dx) <= Math.abs(dy)) return false;
      g.drag = g.moved = this._drag = true;
      clearTimeout(g.hold);
      this._rise(g);
      try { g.h.setPointerCapture(g.pid); } catch { /* pointer already gone */ }
      g.h.classList.add('dragging', 'on');
    }
    const v = clamp01((ev.clientX - g.rect.left) / g.rect.width);
    g.val = lessonAt(g.lesson, v);
    g.h.style.setProperty('--v', v);
    g.h.querySelector('.pct').textContent = lessonText(g.lesson, g.val);
    return true;
  }

  /** Moves the history graph's marker to the reading nearest the finger and names its value and time. */
  _scrub(g, x) {
    const d = g.hc.dataset, entry = this._hist.get(d.hc);
    if (!entry?.points) return;
    const start = +d.start, end = +d.end, lo = +d.lo, hi = +d.hi;
    const f = clamp01((x - g.rect.left) / g.rect.width), p = pointAt(entry.points, start + f * (end - start));
    if (!p) return;
    const cur = g.hc.querySelector('.hc-cur'), read = g.hc.parentElement.querySelector('.hc-read');
    cur.hidden = false;
    cur.style.left = `${((p[0] - start) / (end - start) * 100).toFixed(2)}%`;
    cur.firstElementChild.style.top = `${((hi - p[1]) / (hi - lo) * 100).toFixed(2)}%`;
    if (read) read.textContent = readoutText(p, d.kind, new Date(), this._use24());
  }

  _up() {
    const g = this._g;
    this._g = null;
    if (!g) return;
    this._rise(g);
    if (g.knob) { if (g.moved) this._heldAt = Date.now(); return this._dialEnd(g); }
    if (g.sheet) return this._sheetDrop(g, g.dy > Math.min(120, g.sheet.offsetHeight * 0.25));
    if (g.held) this._heldAt = Date.now();   // the click that follows lifting the finger is not a tap
    if (g.h) {
      clearTimeout(g.hold);
      if (!g.drag) return;
      this._drag = false;
      this._heldAt = Date.now();   // the click after a slide is not a tap
      g.h.classList.remove('dragging');
      this._haptic();
      return this._setLesson(lessonSlide(this._lesson, g.lesson, g.val));
    }
    if (g.mv) return this._dropItem(g);
    if (g.hs) {
      this._drag = false;
      g.hs.classList.remove('dragging');
      if (!g.started) {
        if (!g.tap || g.moved) return;
        g.val = clamp01((g.sx - g.rect.left) / g.rect.width);
      }
      const e = this._model.entities[g.id];
      if (g.dur) {
        if (e && g.val != null) { const at = g.val * g.dur; this._keepPlayer(); this._call(seekCalls(e, at)); this._optimistic(e.id, {position: at, positionAt: Date.now()}); }
        return this._haptic();
      }
      // Turning the volume while muted unmutes too, as on the device itself.
      if (e && g.val != null) { this._call([...volumeCalls(e, g.val), ...(e.muted ? muteCalls(e, false) : [])]); this._optimistic(e.id, {volume: Math.round(g.val * 100) / 100, muted: false}); }
      return this._haptic();
    }
    if (g.vs) {
      this._drag = false;
      const e = this._model.entities[g.id];
      if (e?.kind === 'fan' && g.step != null) {
        this._call(fanSpeedCalls(e, g.step));
        this._optimistic(e.id, g.step ? {on: true, preset: null, percentage: Math.round(g.step * 100 / e.speeds)} : {on: false});
      } else if (e?.kind === 'cover') { if (g.val != null) this._setCover(e, g.val); }
      else if (e && g.val != null) { this._call(brightnessCalls(e, g.val)); this._optimistic(e.id, g.val ? {on: true, brightness: g.val} : {on: false}); }
      return this._haptic();
    }
    if (g.cp) {
      this._drag = false;
      if (g.moved) this._setColor(this._model.entities[g.id], g.hue, g.sat);
      return;
    }
    clearTimeout(g.hold);
    if (g.flick) {
      const open = g.flick > 0;
      this._call(coverCalls(g.e, open)); this._optimistic(g.e.id, {state: open ? 'opening' : 'closing'});
      return this._haptic();
    }
    if (g.drag) {
      this._drag = false;
      g.tile.classList.remove('dragging');
      if (g.e.kind === 'cover') this._setCover(g.e, g.val);
      else if (g.e.kind === 'light') { this._call(brightnessCalls(g.e, g.val)); this._optimistic(g.e.id, {on: true, brightness: g.val}); }
      else { this._call(fanSpeedCalls(g.e, g.val)); this._optimistic(g.e.id, {on: true, percentage: Math.round(g.val * 100 / g.e.speeds)}); }
      return this._haptic();
    }
    if (!g.moved && !g.held) this._toggle(g.e);
  }

  /**
   * iPhone-style rearranging, for any section: the held item follows the finger, the others slide out of its
   * way (FLIP) as it passes over them, and a long list scrolls when the finger nears its top or bottom edge.
   * Moves use the `translate` property, so they compose with the wiggle (an animated `transform`) instead of
   * replacing it: items keep wiggling while they slide.
   */
  _moveItem(g, x, y) {
    const el = g.mv, z = this._layoutInfo?.zoom || 1;   // pointer and box positions are screen pixels; `translate` is enlarged with the dashboard
    g.lx = x; g.ly = y;
    if (!g.started) {
      if (Math.abs(x - g.sx) < 6 && Math.abs(y - g.sy) < 6) return;
      g.started = true;
      this._drag = true;
      try { el.setPointerCapture(g.pid); } catch { /* pointer already gone */ }
      el.classList.add('lifting');
      const r = el.getBoundingClientRect();
      g.ox = g.sx - r.left; g.oy = g.sy - r.top;
      const row = el.closest('.navscroll') || el.closest('.rail');   // a scrolling dock: drag to its end to see more of it
      g.across = !!row && row.scrollWidth > row.clientWidth + 1;
      g.scroller = row || scrollerOf(el);
      if (row) row.style.scrollSnapType = 'none';   // snapping would undo the scroll at its ends while the icon is dragged
      if (g.scroller) g.raf = requestAnimationFrame(() => this._autoScroll(g));
    }
    const board = el.closest('[data-cards]');   // Home's cards move between columns; everything else within its own list
    const siblings = () => (board ? [...board.querySelectorAll('[data-move]')] : [...el.parentElement.children].filter(c => c.hasAttribute('data-move')));
    const others = siblings().filter(o => o !== el), now = Date.now();
    g.settling = g.settling || new Map();
    // Items still sliding into place are ignored: hit-testing them mid-slide would swap them straight back.
    const over = others.find(o => { if ((g.settling.get(o) || 0) > now) return false; const r = o.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; });
    // Below a column's last card, or in an empty one: the card goes to its end.
    const col = board && !over && [...board.children].find(c => { const r = c.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; });
    const last = col && [...col.children].filter(c => c !== el).pop(), end = col && (col !== el.parentElement || el.nextElementSibling) && (!last || y > last.getBoundingClientRect().bottom) ? col : null;
    if (over || end) {
      const all = siblings(), before = new Map(others.map(o => [o, o.getBoundingClientRect()]));
      if (end) end.append(el);
      else if (over.parentElement !== el.parentElement) { const r = over.getBoundingClientRect(); if (y < r.top + r.height / 2) over.before(el); else over.after(el); }
      else if (all.indexOf(over) < all.indexOf(el)) over.before(el); else over.after(el);
      for (const o of others) {
        const a = before.get(o), b = o.getBoundingClientRect();
        if (a.left === b.left && a.top === b.top) continue;
        if (this._profile.animations) o.animate([{translate: `${(a.left - b.left) / z}px ${(a.top - b.top) / z}px`}, {translate: '0 0'}], {duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)'});
        g.settling.set(o, now + 230);
      }
      // A finger resting over an item that was sliding gets its swap once things settle.
      clearTimeout(g.recheck);
      g.recheck = setTimeout(() => { if (this._g === g) this._moveItem(g, g.lx, g.ly); }, 240);
      this._haptic();
    }
    el.style.translate = 'none';
    const r = el.getBoundingClientRect();
    el.style.translate = `${(x - g.ox - r.left) / z}px ${(y - g.oy - r.top) / z}px`;
  }

  _autoScroll(g) {
    if (!g.started || this._g !== g) return;
    const r = g.scroller.getBoundingClientRect(), edge = 56, [p, lo, hi, side] = g.across ? [g.lx, r.left, r.right, 'scrollLeft'] : [g.ly, r.top, r.bottom, 'scrollTop'];
    const d = p < lo + edge ? -Math.ceil((lo + edge - p) / 5) : p > hi - edge ? Math.ceil((p - hi + edge) / 5) : 0;
    if (d) {
      const before = g.scroller[side];
      g.scroller[side] = before + d;
      if (g.scroller[side] !== before) this._moveItem(g, g.lx, g.ly);
    }
    g.raf = requestAnimationFrame(() => this._autoScroll(g));
  }

  _dropItem(g) {
    const el = g.mv;
    cancelAnimationFrame(g.raf);
    clearTimeout(g.recheck);
    if (!g.started) return;
    el.classList.remove('lifting');
    el.style.translate = '';
    if (g.across) g.scroller.style.scrollSnapType = '';
    this._drag = false;
    const parent = el.parentElement, section = parent.dataset.section;
    const ids = [...parent.children].filter(c => c.hasAttribute('data-move')).map(c => c.dataset.move);
    this._html = null;
    this._sheetHtml = null;
    if (section === 'shortcuts') {
      const rest = this._profile.shortcuts.filter(id => !ids.includes(id));   // ones not on screen keep their place at the end
      return this._save({shortcuts: [...ids, ...rest]});
    }
    if (section === 'climate-sc') return this._save({climateShortcuts: [...ids, ...this._profile.climateShortcuts.filter(id => !ids.includes(id))]});
    if (section === 'home-media') return this._save(homePlayersPatch(this._profile, ids));
    if (section === 'pages') return this._save({pageOrder: ids.map(x => x.slice(5))});
    if (section === 'dock') return this._save({pageOrder: dockOrder(orderedPages(this._profile).map(([k]) => k), ids.map(x => x.slice(5)))});
    if (section?.startsWith('page:')) {
      const page = section.slice(5), lists = [...parent.parentElement.children].map(c => [...c.children].map(x => x.dataset.move));
      return this._save(pageLayoutPatch(this._profile, page, this._layoutInfo.name, lists, pageBlocks(this._ctx(), page).std));
    }
    if (section === 'home-cards') {
      const kind = homeKind(this._layoutInfo.name), lists = [...parent.parentElement.children].map(c => [...c.children].map(x => x.dataset.move.slice(5)));
      return this._save({homeLayout: {...this._profile.homeLayout, [kind]: keepHidden(kind, homeArrangement(this._profile, kind), lists)}});
    }
    if (section && section.startsWith('room:')) {
      // The room panel splits a room into Lights and Fans: the moved group takes back the places it held, so the other keeps its order.
      const room = section.slice(5), lines = arranged(this._profile, section, this._model.rooms[room]?.readings || []), all = [...roomDeviceIds({m: this._model, p: this._profile}, room, true), ...lines];
      let k = 0;
      const merged = ids.length < all.length ? all.map(id => (ids.includes(id) ? ids[k++] : id)) : ids;
      return this._save(orderPatch(this._profile, section, merged));
    }
    if (/^car-(read|ctl):/.test(section || '')) return this._save(orderPatch(this._profile, section, [...ids, ...(this._profile.order[section] || []).filter(x => !ids.includes(x))]));   // Details shows a list in two parts: the other keeps its order
    if (section) return this._save(orderPatch(this._profile, section, ids));
    this._render();
  }

  /** The end of a panel drag: far enough closes it (back to the panel it came from, if any), otherwise it springs back. */
  _sheetDrop(g, close) {
    if (!g.started) return;
    this._heldAt = Date.now();   // lifting the finger isn't a tap on whatever is under it
    g.sheet.classList.remove('dragging');
    if (close) { g.sheet.style.transform = ''; return this._act({dataset: {act: 'close-sheet'}}); }
    g.sheet.classList.add('settle');
    g.sheet.style.transform = '';
    setTimeout(() => g.sheet.classList.remove('settle'), 260);
  }

  _cancel() {
    const g = this._g;
    this._g = null;
    this._rise(g);
    if (g?.knob) return this._dialEnd(g);   // a change made before the cancel is still sent
    if (g?.sheet) return this._sheetDrop(g, false);
    if (g?.mv) return this._dropItem(g);
    if (g?.hold) clearTimeout(g.hold);
    if (g?.h) { if (g.drag) { g.h.classList.remove('dragging'); this._drag = false; this._html = null; this._render(); } return; }
    g?.hs?.classList.remove('dragging');
    if (g?.cp || g?.vs) { this._drag = false; this._html = null; this._sheetHtml = null; this._render(); return; }
    g?.tile?.classList.remove('dragging');
    if (this._drag) { this._drag = false; this._html = null; this._render(); }
  }
}

if (!customElements.get('pg-dash-next')) customElements.define('pg-dash-next', PgDash);
// Test builds before 1.0 used `custom:pg-dash`; dashboards still set up that way keep working.
if (!customElements.get('pg-dash')) customElements.define('pg-dash', class extends PgDash {});
window.customCards = window.customCards || [];
if (!window.customCards.some(c => c.type === 'pg-dash-next')) window.customCards.push({type: 'pg-dash-next', name: 'PG Dash (Next)', description: 'A room-aware dashboard for wall tablets, smart displays and phones', preview: false, documentationURL: 'https://github.com/power-geek-tech/pg-dash-next'});
offerBoard();
console.info(`%c PG Dash (Next) %c v${PG_DASH_VERSION} `, 'background:#ffb340;color:#2a1a00;font-weight:700', 'background:#222;color:#fff');
