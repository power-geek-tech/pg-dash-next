// PG Dash (Next) custom card: `type: custom:pg-dash-next`, meant for a panel view on a wall display or a phone.
// Home is this display's own room; Rooms, Climate, Media, Security, Calendar and Family are the same on every display.
import {buildModel} from './core/model.js';
import {loadRegistries} from './core/hass.js';
import {changeUrgency, changeWait, unlistedIds, CHANGE_NOW, REGISTRY_EVENTS, REGISTRY_SETTLE_MS, REGISTRY_FALLBACK_MS} from './core/churn.js';
import {findIssues, splitSafety} from './core/issues.js';
import {findHealth, splitIgnored} from './core/health.js';
import {micState, muteMicCalls} from './core/voice.js';
import {motionState, restDue, perfPatch} from './core/motion.js';
import {resolveLayout} from './core/layout.js';
import {tilePhotoOf, withTilePhoto, TILE_PHOTO_MAX, deviceTileSize} from './core/tilephotos.js';
import {PAGES, photoLinkPatch, newDisplayPatch, roomPhotosOn, createProfileStore, CLIMATE_SC_MAX, CAM_SC_MAX, cachedProfile, startLook, defaultProfile, hasService, togglePage, enabledPages, orderedPages, startPage, namedPage, MOVING_SKINS, MODE_SKINS, SKINS, dockOf, dockOrder, syncedDevices} from './core/profiles.js';
import {coverStopCalls, coverPositionCalls, coverTiltCalls, tapCalls, helperChange, brightnessCalls, kelvinCalls, fanSpeedCalls, roomOffCalls, mediaOffCalls, fixCalls, mediaCalls, setpointCalls, bumpSetpoint, setpointGap, dragSetpoint, hvacModeCalls,
  fanModeCalls, lockCalls, coverCalls, sensitiveAction, alarmNeedsCode, volumeCalls, powerCalls, todoClearCalls,
  fanPresetCalls, fanOscillateCalls, fanDirectionCalls, colorCalls, effectCalls, presetCalls, volumeStepCalls, muteCalls, playMediaCalls,
  MP, browseSources, shuffleCalls, repeatCalls, nextRepeat, seekCalls, stopCalls, mediaPickCalls, pauseAllCalls, volumeControl, volumePlayer, isHeldOut, isAppliance, heldOutIds} from './core/actions.js';
import {phaseOf, isEvening, eventTimes} from './core/time.js';
import {CSS} from './ui/styles.js';
import {icon} from './ui/icons.js';
import {esc, morph, hsToRgb, setData, numberDock} from './ui/html.js';
import {homeKind, homeArrangement, keepHidden, isHaCard} from './core/homelayout.js';
import {createAttention, newAttention, seenAll} from './core/attention.js';
import {groupable, joinCalls, unjoinCalls} from './core/groups.js';
import {homeRoomId, renderHome, homeCardSheet, addBoxSheet, sourceSheet, homeCardName, colorFor, speedLabel, roomDeviceIds, hasCard, showsCard, homeCamId} from './ui/home.js';
import {energyParts, energySeries, ENERGY_HOURS, ENERGY_REFRESH} from './core/energy.js';
import {zoomPress, zoomOpen, zoomClose, zoomsHere, ZOOM_IN_MS, ZOOM_OUT_MS} from './ui/zoom.js';
import {renderTiles, fitRoomChips, tilesNow, tileGroup, tileMoveSpots, withTileGroup, tileCardSheet, tileAddSheet, tileAddList, tilePopSheet, classicAddSheet, cardName, paintBlurs, tileSpot} from './ui/tiles.js';
import {clockWx, tilesOn, TILE_EDITS, tilesPatch, cleanTiles, tileLayout, pinScreen} from './core/tileset.js';
import {cardOf, startScreens, CARD_REG} from './core/cardreg.js';
import {RR, roomReadings, rrSection} from './core/roomclimate.js';
import {HOME_CARD_INFO} from './ui/cards.js';
import {watchingNow, watchClearPatch} from './core/watching.js';
import {tileFits, suggestSwap, placeTiles, dropTile, tileDims} from './core/tiles.js';
import {amLegacy, amHead, amGroup, amRow, amFoot} from './ui/actionmenu.js';
import {SYNC_PROPS, syncPatch, syncUndo, hideItem} from './core/propsync.js';
import {SHARED_KEY, appendShared, applyShared, mergeShared, sharedMissing} from './core/shared.js';
import {favApply, favUndo, favFullText, favEligible, FAV_MAX} from './core/favorites.js';
import {bellButtonsPart, airvacSheet, iconSheet, favScopeSheet, PG_LEAD, sheetFloatX, lightSheet, lightPaneTab, fanSheet, coverSheet, roomSheet, alertsSheet, pickerSheet, pickerList, menuSheet, confirmSheet, micSheet, cameraSheet, ptzAddSheet, camScIds, roomCams, roomCamsSheet} from './ui/sheets.js';
import {humidifierCalls, vacuumCalls} from './core/airvac.js';
import {ptzPresetCalls, ptzPatrolCalls, ptzTrackCalls, presetProblem} from './core/ptz.js';
import {camStatus, probeStream} from './core/camstatus.js';
import {arrangeBar, hiddenSheet, itemName, sectionLabel} from './ui/arrange.js';
import {arranged, hidePatch, isHidden, orderPatch, cameraSwapPatch, tapEndsArrange, HOME_CARDS} from './core/arrange.js';
import {renderSettings, settingsSplit, SETTINGS_SHEETS, settingsIndex, settingsResults, SETTINGS_PAGES, SETTINGS_SUBS, subParent, SKIN_INFO, LAYOUT_NAMES, protectStatusOptions} from './ui/settings.js';
import {resetSheet, exportSheet, importSheet, checkSheet} from './ui/backup.js';
import {checkDisplay, missingPatch} from './core/checkup.js';
import {displayRows, displaysSheet, setupLink, canDelete} from './ui/displays.js';
import {exportSettings, exportFileName, readSettings, planImport, EXPORT_MAX_BYTES, IMPORT_ACCEPT, PORTABLE_KEYS} from './core/transfer.js';
import {scriptUrlOf, freshenScript} from './core/refresh.js';
import {offerBoard} from './ui/firstrun.js';
import {installedVersion, pgDashResources, healPlan, healUrls, HEAL_KEY, compareVersions, updateOffer, updateStatus, pgDashRepo} from './core/selfupdate.js';
import {updateAskSheet, updateNotesSheet} from './ui/update.js';
import {renderSetup} from './ui/setup.js';
import {startLesson, lessonBack, lessonNext, lessonTap, lessonAt, lessonSlide, lessonText, renderLesson} from './ui/lesson.js';
import {roomOf, homeSpace, spaceNamePatch, spaceTogglePatch} from './core/spaces.js';
import {spaceAddSheet, spaceAddList, spaceNameSheet} from './ui/spaces.js';
import {haConfig, haCustomTag, haKey, haCardOf, haCardName, newHaId, MAX_HA_CARDS, haDashboards, haDashMessage, haDashCards, haCopyYaml, homeHaCards, pageHaCards, haPageOf, haPageKey, MAX_HA_PAGES, haLook} from './core/hacards.js';
import {haEditSheet, haMenuSheet, haCopySheet, cardPageView, ownPageSheet, haCardsSheet, homeHaShown} from './ui/hacards.js';
import {findList, BROWSE_PAGE, foundSheet, findIdSheet, bugReportSheet, pickRoomSheet, roomSensorSheet, contactSheet, moveInfo, laundrySheet, laundryAddSheet, laundryAddList} from './ui/finder.js';
import {laundryDevices, laundryCandidates} from './core/laundry.js';
import {displayUnits, shows24, weatherIn, convertTemp, shownClimate} from './core/units.js';
import {isLockedAct, isLockedHold} from './core/lock.js';
import {CONTACT_WORDS} from './core/finder.js';
import {canSuggest, usageMessages, countUses} from './core/usage.js';
import {linkedSetup, hasDevice, detectDevice, screenPixels, uiScale, densityFor, startSetup, startQuick, deviceMark, syncChoices, leftovers, leftoversFor, deviceLabel, isConfigured, setupPick, setupMove, setupSteps, setupDone, setupPatch} from './core/device.js';
import {quickPatch, quickTap, withDraft, shownRooms, securityLists} from './core/quick.js';
import {renderRooms} from './ui/rooms.js';
import {renderClimate, dial, dialFrame, dialValue, climatePicker, thermostatCard} from './ui/climate.js';
import {renderMedia, pickPlayer, playerOrder, mmss, playerSheet, remoteSheet, artworkSheet, fitPlayerSheet, fitBigPlayer} from './ui/media.js';
import {renderSecurity, liveCameraCard, protectSheet, openShutters} from './ui/security.js';
import {protectPlan, protectChosen, cleanProtect, isSecureNow, sentText, PROTECT_ARM, customMode, customPlan, protectStatus, PROTECT_WAIT_MS} from './core/protect.js';
import {renderCalendar, calDaySheet, calEventSheet, calEditSheet, calPickSheet, keyDay} from './ui/calendar.js';
import {remoteCall} from './core/remote.js';
import {calWritable, calCan, calDraft, draftOf, draftProblem, calCreateMsg, calUpdateMsg, calDeleteMsg, calError, CAL_CACHE_KEY, calCacheRead, calCacheText, calCacheKey, todoEvents, calPageShown} from './core/calextras.js';
import {calRange, calStep, cleanCalView} from './core/calmonth.js';
import {renderTasks, famInfo, famItemSheet, famWhoSheet, choresSheet, homeFamCard, findSheet} from './ui/family.js';
import {coinSound} from './ui/sound.js';
import {userPeople, TODO_NOTE, TODO_DUE_TIME, CHORES_AUTO_ID, ACTOR_MS, actorNow, cleanChore, cleanChores, choresAutomation, choresFrom, familyAddCalls, familyTickCalls, familyCommentCalls, familyRemoveCalls, coinSide} from './core/family.js';
import {renderVehicles, carDetailsSheet, carMenuSheet, carRowMenuSheet, carPartMenuSheet, carMapSheet, carClimateSheet, carTiresSheet, carHistorySheet, carStartSheet, CAR_SAFETY} from './ui/vehicles.js';
import {renderCovers, shadeRooms} from './ui/covers.js';
import {homePlayers, homePlayersPatch, addPlayer, roomPlayersOn} from './core/players.js';
import {addPlayersSheet, addPlayersList, playerInfoSheet, homeRoomSheet, cameraPickSheet, homeCamSheet} from './ui/playerlist.js';
import {playerPickerSheet, mediaPickSheet, groupSheet, browseSheet, volumeFromSheet, BROWSE_LIMIT} from './ui/player.js';
import {noteActivity, activePlayers, nextExpiry, addActive, removeActive, pruneActive, pickActive} from './core/mediaactive.js';
import {cleanFavs, favFromBrowse, favFromSource, favToggle, favRemove, favRename, favSetArt, favRemember, favMove, favTargets, checkedIn, favPlan, favResult, favRun, favTitle, favVerb, keepArt} from './core/mediafavs.js';
import {startMediaSheet, noRemoteSheet, favPlaySheet, favMenuSheet, favRenameSheet, favArtSheet, favAddSheet} from './ui/mediapage.js';
import {browserInfo} from './core/browser.js';
import {noteError, caughtErrors, bugReport, houseNames} from './core/bugreport.js';
import {bellCamera, rang, ringingBells, chosenBellCam, cleanDoorbell, BELL_MAX} from './core/doorbell.js';
import {bellBar, bellSheet} from './ui/doorbell.js';
import {weatherSheet, renderWeather, wxDaySheet} from './ui/weather.js';
import {hasAlertSource} from './core/wxalerts.js';
import {personSheet} from './ui/person.js';
import {comingsMessage, comingsFrom, comingsKey} from './core/comings.js';
import {personRingDevices, ringDefault, canRing, ringScriptReady, ringScriptOld, ringScript, ringCall, ringPhase, RING_SCRIPT_ID, RING_MAX_S, RING_WAIT_MS} from './core/ringdevice.js';
import {renderAlerts, issueMenuSheet, ignoredSheet, haPageSheet} from './ui/alerts.js';
import {HA_INFO_MESSAGES, haInfoRows} from './core/hainfo.js';
import {renderPhoneHome, moreSheet} from './ui/phone.js';
import {pageBlocks, canAdjust, arrangePage, pageMenuSheet} from './ui/pages.js';
import {pageName} from './ui/quick.js';
import {pageLayoutPatch} from './core/pagelayout.js';
import {clockDue, holdsNative, windowStart, shiftRange, shiftAt, clockActions, clockTap, tapCloses, CLOCK_MAX_ACTIONS, BLUR_SHARE, BLUR_WIDTH, burnInParts, photoShiftAt, PHOTO_SHIFT_MS} from './core/clock.js';
import {createBacklight} from './core/backlight.js';
import {clockFace, clockControls, clockPicker, clockActionItems, clockLook} from './ui/clock.js';
import {secondsDelay} from './ui/analog.js';
import {saverBg, saverFace, saverLook, lookOf, nowPlayingBlock} from './ui/savers.js';
import {popupCloses} from './core/popups.js';
import {SHOWN_SAVERS, saverDue, saverPatch, saverClock, SAVER_VIDEO_MAX, SAVER_VIDEO_SECONDS, saverVideoName, svTodayText} from './core/saver.js';
import {pgMenuSheet, pgPicker, pgLabel, pgButton} from './ui/pgbutton.js';
import {lightsOn, lightsOnSheet, lightsOnMenu, lightMonPicker, secureOn, secureOnSheet, secureOnMenu, houseSheet, playingSheet, homeIssueList, safetyMonPicker} from './ui/house.js';
import {pgFromPick} from './core/pgbutton.js';
import {tickerEvents, tickerShift} from './core/ticker.js';
import {feedItems, feedCals, feedShows, defaultWhen, FEED_CATS, FEED_MAX_DEVICES, FEED_MAX_FEEDS, FEED_MAX_REMOVED} from './core/newsfeed.js';
import {NewsCrawl, feedItemSheet} from './ui/newsfeed.js';
import {guessIcon} from './ui/icons.js';
import {choreBoard, choresListId, familyPeople} from './core/family.js';
import {readingText} from './core/model.js';
import {weatherIcon, weatherLabel} from './ui/home.js';
import {gameStatus, shownGames, sportIcon} from './core/sports.js';
import {phoneNav, navIndicator, backStep, backDepth, backLevel} from './core/phone.js';
import {vehicleDevices} from './core/vehicles.js';
import {renderSports, teamSheet, teamMenuSheet} from './ui/sports.js';
import {renderAnnounce, annPickSheet, annPickList, annSpeakerSheet, annGroupSheet, annVoiceSheet} from './ui/announce.js';
import {alarmsSheet} from './ui/alarms.js';
import {ksAlarmKiosks, ksAlarmsFrom, ksAlarmFrom, ksListMessage, ksSkipMessage} from './core/ksalarms.js';
import {cleanAlarm, alarmRings, alarmAutoId, alarmAutomation, alarmEntity, alarmOn, alarmTime, alarmPlaces, alarmSays, alarmSoundName, alarmSoundId, mediaDir, ALARM_REC_MAX, alarmStartTime} from './core/alarms.js';
import {hasAnnounce, micSupport, readInfo, recType, choiceTargets, annError, annSentLine, annShown, withAllPlayers, VOICE_SAMPLE, cleanVoice, voiceData, readEngines, readVoices, voiceSpot, annIdleChoice} from './core/announce.js';
import {allTeams} from './core/sports.js';
import {carDetailRows, carSections, carCardPatch, carControls, carStartCall, carStartOpts, carRunning} from './core/cars.js';
import {defaultSensor, roomSensors, hiddenRoomSensors, historyMessage, parseHistory, downsample, rangeHours, pointAt} from './core/history.js';
import {historySheet, readoutText} from './ui/history.js';
import {stateKind, stateHistoryMessage, logbookMessage, parseStateRows, whoDid} from './core/statehistory.js';
import {stateHistorySheet} from './ui/statehistory.js';
import {activitySpan, activityItems, activityMessages, activityEvents} from './core/roomactivity.js';
import {roomActivitySheet, roomActivityList} from './ui/roomactivity.js';
import {photoChips} from './ui/photorows.js';
import {timerList, helperCalls, helperStart, leftText, timerTarget, idleHelpers, timerHelperPick} from './core/timers.js';
import {timerSheet, stopwatchSheet} from './ui/timers.js';
import {cleanStopwatch, swToggle, swLap, swReset, swText, SW_KEY} from './core/stopwatch.js';
import {createScene} from './ui/synthwave-scene.js';
import {createSky} from './ui/skyscape.js';
import {createThemeFiles, FILE_SKINS, OVER_FLAT_SKINS, themeFull} from './core/themefile.js';
import {shownSkin, holdFor, newRule, editRule, shiftRule, normalizeSchedule, defaultRules, modeNow} from './core/schedule.js';
import {birthdaysNow, normalizeBirthdays, newBirthday, editBirthday, namesText, PREVIEW_MS} from './core/birthday.js';
import {inGestureStrip} from './core/gesture.js';
import {bdDecor, bdConfetti} from './ui/birthday.js';
import {setZone, shownZone, zoneNames, zDate, zDay, zHour, zMinute, zMonth, zSecond, zYear, zoneFor} from './core/zone.js';

const SCRIPT_URL = scriptUrlOf(new Error().stack);   // where this build came from, for Refresh Dashboard
// Settings that change how the house is read, so the model is built again when one is saved.
const MODEL_SETTINGS = ['hidden', 'vehicleKinds', 'volumeFrom', 'mediaAdded', 'aliases', 'icons', 'placed', 'roomSensors', 'contactKinds', 'laundryPicks', 'inside', 'unitTemp', 'tempStep', 'ptzPresets'];
const HOLD_MS = 480;
// 4.1.0: the press-and-hold menus that take the Action Menu's look (their own rows stay as they are; the generic one is built for it).
const SYNC_LABEL = {fav: 'Favorite', name: 'Name', icon: 'Icon', place: 'Room', ask: 'Ask before', alloff: 'All Off', monitor: 'Home monitor', watch: 'Home monitor', safety: 'Alert on this display', contact: 'Door type', volume: 'Volume from', weather: 'Weather source', inside: 'Inside source'};
const AM_SHEETS = new Set(['mx-fav-menu', 'mx-fav-rename', 'mx-fav-art', 'mx-bitem', 'item', 'fav-scope', 'team-menu', 'car-menu', 'car-row', 'car-part', 'ann-grp', 'ann-spk', 'hacard-menu', 'homecard', 'issue', 'lon-menu', 'son-menu', 'pg-menu', 'page', 'source', 'player-info', 'tile-card', 'find-id', 'addbox']);
const PRESS_MS = 180;   // a finger down this long is holding, not tapping: what's under it starts to sink in
const IDLE_CHECK_MS = 5000;          // how often to check whether it's time to return to the default page (profile.idleHome seconds after the last tap)
const PROTECT_CHECK_MS = 45000;      // Protect This House looks again this long after sending, and names what isn't secure yet
const CLOCK_CONTROLS_MS = 6000;      // Clock Mode's buttons stay this long after a tap
const HOLD_AGAIN_MS = 20000;         // how often a hold on Kiosk Satellite's screensaver is renewed
const VIEWS = {alerts: renderAlerts, rooms: renderRooms, climate: renderClimate, weather: renderWeather, media: renderMedia, security: renderSecurity, calendar: renderCalendar, tasks: renderTasks, vehicles: renderVehicles, sports: renderSports, covers: renderCovers, announce: renderAnnounce};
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

/** How long a chosen video runs, read from the file on this device; 0 when the browser can't tell (then only the size limit applies). */
function videoSeconds(file) {
  return new Promise(ok => {
    const v = document.createElement('video'), url = URL.createObjectURL(file);
    let t = 0;
    const done = d => { if (t === null) return; clearTimeout(t); t = null; URL.revokeObjectURL(url); ok(Number.isFinite(d) ? d : 0); };
    v.preload = 'metadata'; v.muted = true;
    v.onloadedmetadata = () => done(v.duration); v.onerror = () => done(0);
    t = setTimeout(() => done(0), 8000);
    v.src = url;
  });
}


/** Which way the screen itself is turned (3.7.2): the device's orientation, which a keyboard never changes; else the screen's shape. */
function screenOrient() {
  const t = screen.orientation?.type;
  return t ? t.split('-')[0] : screen.width > screen.height ? 'landscape' : 'portrait';
}

/** GitHub #41: mark a popup scrolled once its heading is out of sight, so the floating Close shows (cheap: one attribute, only on a change). */
function sheetScrolled(sheet) {
  const h = sheet.querySelector('.sheet-h'), past = sheet.scrollTop > (h ? h.offsetTop + h.offsetHeight : 72);
  if (past !== sheet.hasAttribute('data-scrolled')) sheet.toggleAttribute('data-scrolled', past);
}


/** What makes an open popup the same popup, for item 140's kept height: its whole state, which only a tap changes. */
function keepKey(s) {
  try { return JSON.stringify(s); } catch { return s.type; }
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
    this._cal = {month: zDate(zYear(now), zMonth(now), 1), at: zDate(zYear(now), zMonth(now), zDay(now)), day: null, events: [], loading: false};
    this._todo = {};               // to-do list id → items, kept live by subscriptions
    this._todoSubs = new Map();
    this._annTts = {status: null, engines: null, voices: {}};   // Home Assistant's text-to-speech engines and their voices (3.1.0), asked for by the voice popup
    this._ann = {status: 'idle'};   // Announcements: HA-nnounce's info, a recording, the message being typed (src/ui/announce.js)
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
    this._followZone();
    if (this._mapCard) this._mapCard.hass = hass;   // the open person panel's map follows them
    for (const card of this._haEls || []) if (card.isConnected) card.hass = hass; else this._haEls.delete(card);   // Home Assistant cards on Home (3.1.0)
    this._sidebarSync();
    if (first) this._init();
    else if (this._model) { this._followPageHelper(before); this._checkBell(before, hass.states); }
    if (!first && this._model) this._schedule(this._pendingLevel === CHANGE_NOW ? CHANGE_NOW
      : changeUrgency(before, hass.states, {unlisted: this._unlisted || new Set(), shown: id => this._shows(id)}));
  }
  get hass() { return this._hass; }
  /** Does the model keep this entity anywhere (a device, a reading, a door, a car's part), or has this display chosen it? */
  _shows(id) {
    const m = this._model, p = this._profile;
    return !!(m.entities[id] || m.sensors?.[id] || m.readings?.[id] || m.contacts?.[id] || m.vehicles?.[id]
      || Object.hasOwn(p.placed || {}, id) || p.inside === id || p.alarm === id || JSON.stringify(p.roomSensors || {}).includes(`"${id}"`)
      || (Array.isArray(p.saver?.nowPlaying) && p.saver.nowPlaying.includes(id)));   // 5.1.2: the screen saver's Now playing, hidden here or not
  }

  connectedCallback() {
    if (!window.__pgDashErrors) {   // 177: errors thrown from PG Dash's own code, for Copy details for a bug report
      window.__pgDashErrors = true;
      const ours = s => /pg-dash-next/.test(String(s || ''));
      window.addEventListener('error', ev => { if (ours(ev.filename) || ours(ev.error?.stack)) noteError('error', ev.error || ev.message); });
      window.addEventListener('unhandledrejection', ev => { if (ours(ev.reason?.stack)) noteError('promise', ev.reason); });
    }
    window.__pgDashCardSeen = true;   // the first-run setup offer stays away where the card is already in use
    if (!this.shadowRoot) {
      // the first paint is already this display's theme (from the profile this browser kept), and nothing moves until the first render
      this._skinNames ||= Object.fromEntries(Object.entries(SKIN_INFO).map(([k, v]) => [k, v[0]]));
      let dark = true; try { dark = !window.matchMedia?.('(prefers-color-scheme: light)')?.matches; } catch { /* no matchMedia */ }
      setZone(zoneFor(cachedProfile()?.timeZone, this._hass));   // the first paint's day/night look, too
      const look = startLook(cachedProfile(), {states: this._hass?.states, tz: this._hass?.config?.time_zone, names: this._skinNames, prefersDark: dark});
      this.attachShadow({mode: 'open'}).innerHTML = `<style>${CSS}</style>
        <div class="pg" data-skin="${esc(look.skin)}" data-theme="${look.theme}" data-accent="${esc(look.accent)}" data-tint="${look.tint}" data-palette="${look.palette}" data-phase="${look.phase}" data-motion="still">
          <div class="ambient"><div class="base"></div><div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div><div class="grain"></div><div class="th-wall"></div><div class="th-fx th-a"></div><div class="th-fx th-b"></div><div class="th-fx th-c"></div><div class="th-fx th-i"></div><div class="th-fx th-j"></div><div class="th-fx th-k"></div><div class="th-fx th-l"></div><div class="th-fx th-m"></div><div class="th-fx th-n"></div><div class="th-fx th-o"></div><div class="th-fx th-p"></div><div class="th-fx th-q"></div></div><div class="th-front"><div class="th-fx th-d"></div><div class="th-fx th-e"></div><div class="th-fx th-f"></div><div class="th-fx th-g"></div><div class="th-fx th-h"></div></div><style id="theme-file"></style>
          <div class="ui"><div class="app"><nav class="rail"></nav><main><div id="view"><div class="empty" style="padding:30px">Reading your home…</div></div><div id="ticker-root"></div><div id="bday-root"></div></main></div>
          <div id="sheet-root"></div><div id="arrange-root"></div><div id="clock-root"></div><div id="toasts" role="status" aria-live="polite"></div><div class="am-tip" id="am-tip" role="tooltip" hidden></div></div>
        </div>`;
      this._bindEvents();
    }
    this._onResize = () => { this._tipHide?.(); this._layout(); fitRoomChips(this.shadowRoot.getElementById('view')); fitPlayerSheet(this.shadowRoot.querySelector('.sheet.s-player')); fitBigPlayer(this.shadowRoot.getElementById('view')); };
    this._ro = new ResizeObserver(this._onResize);
    this._ro.observe(this);
    addEventListener('resize', this._onResize);
    // Kiosk Satellite says when its screensaver ends: start again from the default page, as the idle return would have.
    this._onSaverStop = () => { this._nativeSaver = false; this._wokeAt = Date.now(); this._idleCheck(true); this._syncNative(true); this._syncScene(); this._syncSkies(); };
    this._onSaverStart = () => { this._nativeSaver = true; this._closePopup('saver'); };   // a popup doesn't wait behind it
    this._onKsTimers = ev => { this._ksTimers = ev.detail || null; this._render(); };   // Kiosk Satellite's timers changed
    addEventListener('kiosksatellite:screensaverstop', this._onSaverStop);
    addEventListener('kiosksatellite:screensaverstart', this._onSaverStart);
    addEventListener('kiosksatellite:timers', this._onKsTimers);
    // Taps anywhere count as use, including in Home Assistant's own dialogs over the dashboard.
    this._onTouch = () => { this._lastTouch = this._touchedAt = Date.now(); if (this._rest) this._restCheck(); };   // the first touch wakes a resting display (232)
    for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, this._onTouch, {capture: true, passive: true});
    this._onKey = ev => { if (this._clock) { if (ev.key === 'Escape') this._closeClock(); else this._revealClock(); } };
    addEventListener('keydown', this._onKey);
    this._onVisible = () => { if (!document.hidden) this._wokeAt = Date.now(); else { this._dropTouch(); this._flushSetpoints(); } };
    document.addEventListener('visibilitychange', this._onVisible);
    this._onLeave = () => { this._dropTouch(); this._flushSetpoints(); this._light.leave(); this._holdNative(false); };
    addEventListener('pagehide', this._onLeave);
    // Phones: the on-screen keyboard and the browser's toolbars change the visible height without always resizing the window.
    window.visualViewport?.addEventListener('resize', this._onResize);
    // Turning a phone (3.7.2): some report the new size in steps or late, so measure again once it settles.
    this._onTurn = () => { this._turnedAt = Date.now(); this._layout(); clearTimeout(this._turnT); clearTimeout(this._turnT2); this._turnT = setTimeout(this._onResize, 150); this._turnT2 = setTimeout(this._onResize, 600); };
    screen.orientation?.addEventListener?.('change', this._onTurn);
    addEventListener('orientationchange', this._onTurn);
    this._onPop = ev => { this._dropTouch(); this._onPopState(ev); };
    addEventListener('popstate', this._onPop);
    // Android's system gestures (the home pill, a back swipe) start as a touch on the page and often end without a pointercancel:
    // a hold still running would open a menu behind them, or on the next page. Leaving the app ends the touch.
    this._onBlur = () => this._dropTouch();
    addEventListener('blur', this._onBlur);
    if (this._model) { this._startTimers(); this._watch(); this._carRun(); this._protectWatch(); this._render(); }
  }

  disconnectedCallback() {
    this._flushSetpoints();
    this._crawl?.destroy(); this._crawl = null; clearTimeout(this._shapeT);
    clearInterval(this._carTimer); this._carTimer = null; clearInterval(this._protectWait); this._protectWait = null;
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
    screen.orientation?.removeEventListener?.('change', this._onTurn);
    removeEventListener('orientationchange', this._onTurn);
    clearTimeout(this._turnT); clearTimeout(this._turnT2);
    removeEventListener('popstate', this._onPop);
    removeEventListener('blur', this._onBlur);
    this._have = undefined;   // entries left behind are adopted (and taken away) when the card connects again
    this._stopTimers();
    this._unwatch();
    // A removed card lets go of what only it could stop (3.1.1): an alarm recording's microphone, a sound playing, and the screen
    // saver's video, read into memory, which nothing else frees until the page reloads.
    if (this._alarmRecorder) this._alarmRecStop(false);
    this._alarmAudio?.pause(); this._alarmAudio = null;
    if (this._svVideo?.own) URL.revokeObjectURL(this._svVideo.url);
    this._svVideo = null;
  }

  /** The live subscriptions: forecasts, to-do lists and registry changes. Started again when the card comes back. */
  _watch() {
    this._subscribeWeather();
    this._syncTodoSubs();
    this._watchRegistries();
    this._followProfile();
    this._followShared();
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
    this._unsubShared?.then(u => u?.(), () => {}); this._unsubShared = null;
    this._annSub?.then(u => u?.()); this._annSub = null;
    if (this._ann?.rec) this._annStop(false);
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
      this._followShared();   // 4.1.0: what an administrator applied to every display, on every account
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
      const cam = this._askedCamera();
      if (cam) { this._sheet = {type: 'camera', id: cam}; this._render(); }
      this._startTimers();
      if (this._view === 'calendar') this._loadMonth();
      this._loadEvents();
      this._watchRegistries();
      this._loadRepairs();
      this._versionCheck(true);
    } catch (err) {
      this.shadowRoot.getElementById('view').innerHTML = `<div class="empty" style="padding:30px">PG Dash (Next) couldn’t read Home Assistant: ${esc(err?.message || err)}</div>`;
    }
  }

  _startTimers() {
    this._stopTimers();
    this._timers = [
      setInterval(() => (this._stale ? this._refresh() : this._render()), 15000),   // clock, media progress, and readings nobody sees
      setInterval(() => this._tickTimers(), 1000),                  // timer countdowns
      setInterval(() => { if (this._view === 'security' || (this._view === 'home' && this.shadowRoot.querySelector('.hcam,.tt-cam'))) { this._camTick = Math.floor(Date.now() / 10000); this._render(); } }, 10000),
      setInterval(() => { this._idleCheck(); this._popupCheck(); this._restCheck(); this._annIdle(); this._clockCheck(); this._versionCheck(); if (hasDevice(this._profile)) { this._store.touch(); this._markUse(); } }, IDLE_CHECK_MS),   // touch: at most every 12 hours; markUse: hourly, only after a real tap (225)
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
    const ss = `:${String(zSecond(new Date(now))).padStart(2, '0')}`;
    for (const el of this.shadowRoot?.querySelectorAll('.tt-sec[data-tsec]') || []) if (el.textContent !== ss) el.textContent = ss;   // the clock tile's seconds
    for (const el of this.shadowRoot?.querySelectorAll('[data-end]:not(.hchart)') || []) { const t = leftText(Math.max(0, Math.ceil((+el.dataset.end - now) / 1000))); if (el.textContent !== t) el.textContent = t; }   // a history graph's span has a data-end too: not a timer
    for (const el of this.shadowRoot?.querySelectorAll('[data-sw-from]') || []) { const t = swText(now - +el.dataset.swFrom); if (el.textContent !== t) el.textContent = t; }   // the stopwatch's pills count up
  }
  // ── The stopwatch (3.1.0, core/stopwatch.js): this display's own, kept in localStorage ──
  _swGet() {
    if (!this._sw) { let v = null; try { v = JSON.parse(localStorage.getItem(SW_KEY) || 'null'); } catch { /* blocked or damaged */ } this._sw = cleanStopwatch(v); }
    return this._sw;
  }
  _swSet(sw) {
    this._sw = cleanStopwatch(sw);
    try { if (sw.run || sw.acc) localStorage.setItem(SW_KEY, JSON.stringify(this._sw)); else localStorage.removeItem(SW_KEY); } catch { /* blocked: it still runs until a reload */ }
    this._render();
  }
  /** The Stopwatch tab's tenths: ten times a second, only while it's open and running; it stops itself otherwise. */
  _swFast() {
    if (this._swIv || !this._sw?.run) return;
    this._swIv = setInterval(() => {
      const el = this._sheet?.type === 'stopwatch' && this._sw?.run && this.shadowRoot?.querySelector('[data-sw-big]');
      if (!el) { clearInterval(this._swIv); this._swIv = null; return; }
      const t = swText(Date.now() - +el.dataset.swBig, true);
      if (el.textContent !== t) el.textContent = t;
    }, 100);
  }
  _stopTimers() { (this._timers || []).forEach(clearInterval); this._timers = []; clearInterval(this._swIv); this._swIv = null; }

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
    // A popup zooming open or closed (GitHub #17) isn't interrupted by a rebuild: a change from Home Assistant waits the moment out.
    const zooming = Math.max(0, (this._zoomUntil || 0) - Date.now());
    this._pending = setTimeout(() => { this._pending = null; this._pendingLevel = null; this._refresh(); }, Math.max(wait, zooming));
  }

  _refresh() {
    this._lastRefresh = Date.now();
    this._stale = false;
    const {exclude} = this._config;
    const names = {...this._config.names, ...this._profile.aliases};   // this display's aliases win
    const m = buildModel({states: this._hass.states, ...this._registries, wol: !!this._hass.services?.wake_on_lan?.send_magic_packet}, {exclude, names, icons: this._profile.icons, addPlayers: this._profile.mediaAdded, placed: this._profile.placed, roomSensors: this._profile.roomSensors,
      contactKinds: this._profile.contactKinds, laundryPicks: this._profile.laundryPicks, vehicleKinds: this._profile.vehicleKinds, volumeFrom: this._profile.volumeFrom, hiddenSensors: hiddenRoomSensors(this._profile), keep: [this._profile.inside], units: this._units(), ptzPresets: this._profile.ptzPresets, carPhotos: this._store.household().carPhotos, calColors: this._store.household().calColors});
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

  /** Ring device (3.1.0) for one person: who may ring, the phones, the one picked, and how a ring started here is going. */
  _ringInfo(id, service = null) {
    const st = this._hass.states, user = this._hass.user || {}, admin = !!user.is_admin, f = this._finder();
    const can = canRing({admin, userId: user.id, anyone: this._profile.ringAnyone}, st[id]?.attributes?.user_id);
    const own = personRingDevices(id, {states: st, registry: f.registry, devices: f.devices, services: this._hass.services});
    // Only the person's own phones (3.2.0): before, an admin saw every phone with the app for someone with none linked.
    const list = own, pick = (service && own.find(x => x.service === service)) || ringDefault(own, this._store.household().ringDevice?.[id]);   // a Find tile may name one phone (3.2.0)
    return {can, admin, own: true, list, pick, ready: ringScriptReady(st), phase: pick ? ringPhase(this._rings, pick.service, st) : null};
  }

  async _ring(id, stop, service = null) {
    const r = this._ringInfo(id, service);
    if (!r.can || !r.pick || !r.ready) return;
    this._rings ||= {};
    if (stop) {
      try { await this._hass.callService(...ringCall(r.pick, '', 'stop')); } catch { return this._toast('Couldn’t stop it · Home Assistant didn’t answer', 'alert'); }
      this._rings[r.pick.service] = {...this._rings[r.pick.service], stopped: true};
      this._render();
      return this._toast(`Stopped ringing ${r.pick.name}`, 'check');
    }
    if (r.admin && !this._ringChecked) {   // a script from an older PG Dash is written again first
      this._ringChecked = true;
      try { if (ringScriptOld(await this._hass.callApi('GET', `config/script/config/${RING_SCRIPT_ID}`))) await this._hass.callApi('POST', `config/script/config/${RING_SCRIPT_ID}`, ringScript()); } catch { /* ring with what's there */ }
    }
    const uid = this._hass.user?.id, me = uid && this._model.people.find(x => this._hass.states[x.id]?.attributes?.user_id === uid)?.name;   // who is looking, said on the phone
    const svc = r.pick.service;
    if (this._rings[svc]?.calling) return;
    this._rings[svc] = {calling: true};   // a spinner until Home Assistant has started the ring
    this._render();
    let wait;
    try {
      await Promise.race([this._hass.callService(...ringCall(r.pick, (me || this._hass.user?.name || 'Someone').split(' ')[0])),
        new Promise((_, no) => { wait = setTimeout(() => no(new Error('timeout')), RING_WAIT_MS); })]);
    } catch {
      delete this._rings[svc];
      this._render();
      return this._toast(`Couldn’t ring ${r.pick.name} · Home Assistant didn’t answer`, 'alert');
    } finally { clearTimeout(wait); }
    this._rings[svc] = {at: Date.now()};
    for (const ms of [9000, RING_MAX_S * 1000 + 500]) setTimeout(() => (['person', 'ring-find'].includes(this._sheet?.type) || this._view === 'home') && this._render(), ms);
    this._render();
    this._toast(`Now ringing ${r.pick.name} · until it’s found, Stop, or 10 minutes`, 'phone');
  }

  /**
   * Message the family (3.2.0): a short note to each chosen person's phone, the one Ring device would ring, through the Home
   * Assistant app. Only people this login may ring, by the same rule.
   */
  async _msgSend(el) {
    const input = el.closest('.tt')?.querySelector('[data-msg-text]'), text = String(input?.value || '').trim().slice(0, 300);
    const to = (this._msg?.to || []).map(id => [id, this._ringInfo(id)]).filter(([, r]) => r.can && r.pick);
    if (!to.length) return this._toast('Choose who gets it', 'alert');
    if (!text) return input?.focus();
    const uid = this._hass.user?.id, me = (uid && this._model.people.find(x => this._hass.states[x.id]?.attributes?.user_id === uid)?.name) || this._hass.user?.name || this._profile.name;
    const sent = [];
    for (const [id, r] of to) {
      try { await this._hass.callService('notify', r.pick.service, {title: `From ${String(me || 'home').split(' ')[0]}`, message: text}); sent.push(this._model.people.find(x => x.id === id)?.name.split(' ')[0]); }
      catch { this._toast(`Couldn’t send to ${r.pick.name} · Home Assistant didn’t answer`, 'alert'); }
    }
    if (!sent.length) return;
    if (input) input.value = '';
    this._haptic();
    this._toast(`Sent to ${sent.length > 1 ? `${sent.slice(0, -1).join(', ')} and ${sent.at(-1)}` : sent[0]}`, 'check');
  }

  async _ringSetup() {
    if (!this._hass.user?.is_admin) return;
    try { await this._hass.callApi('POST', `config/script/config/${RING_SCRIPT_ID}`, ringScript()); this._ringChecked = true; }
    catch { return this._toast('Couldn’t add the script · Home Assistant didn’t take it', 'alert'); }
    this._toast('Ring device is ready on every display', 'check');
    this._refresh();
  }

  /**
   * Who came and went (3.2.0): the people's history for the last day, asked only while a tile on this display shows it, again
   * when someone's state changes and at least every 5 minutes (1 after a failure).
   */
  async _comingsCheck() {
    const t = this._profile.tiles, wants = !!t?.sets && Object.values(t.sets).some(screens => (screens || []).some(s => (s.items || []).some(x => x.card === 'comings')));
    if (!wants || !this._model.people.length) return;
    const ids = this._model.people.map(x => x.id), key = comingsKey(ids, this._hass.states), had = this._comings, now = Date.now();
    if (had && (had.loading || (had.key === key && now - had.at < (had.ok ? 300e3 : 60e3)))) return;
    this._comings = {...(had || {}), loading: true};
    let next;
    try { next = {ok: true, key, at: Date.now(), list: comingsFrom(await this._hass.connection.sendMessagePromise(comingsMessage(ids, now)), ids)}; }
    catch { next = {ok: false, key, at: Date.now(), list: had?.list || null}; }
    this._comings = next;
    if (this._view === 'home') this._render();
  }

  /** Timer helpers hidden in Home Assistant (GitHub #83): left out of the Timer dialog and the running timers. Kept until the registries reload. */
  _timerHidden() {
    const r = this._registries || {};
    if (this._tmHidden?.of !== r) this._tmHidden = {of: r, set: new Set((r.entities || []).filter(e => e.hidden && e.entity_id?.startsWith('timer.')).map(e => e.entity_id))};
    return this._tmHidden.set;
  }

  /** What Find a Device looks through. The lookup by entity id is kept until the registries reload. */
  _finder() {
    if (this._regMap?.of !== this._registries) this._regMap = {of: this._registries, map: new Map((this._registries.entities || []).map(e => [e.entity_id, e]))};
    return {m: this._model, p: this._profile, states: this._hass.states, registry: this._regMap.map, devices: this._registries.devices || [], areas: this._registries.areas || [], exclude: this._config.exclude || [], now: Date.now()};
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
    const f = this._profile?.feed, own = f?.on && f.cats?.calendar !== false ? feedCals(f, this._model?.calendars) : null;   // the News Feed's own calendars, if it has any (230; the ticker's before)
    if (!this._events.length && !this._calKept) { const kept = this._calCacheGet().home; if (kept.length) { this._events = kept; this._render(); } }   // the last ones, until these arrive (item 85)
    const [events, tk] = await Promise.all([this._fetchEvents(start, end), own ? this._fetchEvents(start, end, own) : null]);
    this._calKept = true;
    this._events = events;
    this._calCachePut({home: events});
    this._tkEvents = tk;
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
      await this._save(forClock === 'custom' ? {saver: saverPatch(this._profile.saver, 'look', {saver: 'custom', k: 'photo', v: photo})} : forClock ? {clock: {...this._profile.clock, photo}} : {flatPhoto: photo});
      this._toast('Background photo set', 'check');
    } catch (err) {
      this._toast(String(err?.message) === '401' || String(err?.message) === '403' ? 'Only an administrator can upload photos to Home Assistant' : 'The photo didn’t upload · Home Assistant didn’t take it', 'alert');
    }
  }

  /**
  /** A picture from this device, at most 768 pixels across, uploaded to Home Assistant (admins only): its 512 × 512 address. */
  async _uploadTilePic(file) {
    let blob = file;
    try {
      const bmp = await createImageBitmap(file), k = Math.min(1, 768 / Math.max(bmp.width, bmp.height));
      const c = Object.assign(document.createElement('canvas'), {width: Math.round(bmp.width * k), height: Math.round(bmp.height * k)});
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      bmp.close?.();
      blob = await new Promise(ok => c.toBlob(b => ok(b || file), 'image/jpeg', 0.85));
    } catch { /* an older browser: the picture as it is */ }
    const body = new FormData(); body.append('file', blob, 'pg-dash-tile.jpg');
    const r = await this._hass.fetchWithAuth('/api/image/upload', {method: 'POST', body});
    if (!r.ok) throw new Error(String(r.status));
    const {id: img} = await r.json();
    return `/api/image/serve/${img}/512x512`;
  }

  /** A photo for one Tile Home tile alone (GitHub #50), `at` "<screen>:<place>": uploaded, then kept on that tile. */
  async _tileOwnPhoto(at, file) {
    if (!file) return;
    if (this._profile.locked) return this._toast('Interface lock is on · turn it off in Settings to change this', 'lock', null, 4000);
    const [screen, i] = at.split(':').map(Number);
    try {
      const url = await this._uploadTilePic(file);
      await this._tileEdit('photo', {screen, i, photo: url, focus: null});
      this._toast('Photo saved on this tile', 'check');
    } catch (err) {
      this._toast(String(err?.message) === '401' || String(err?.message) === '403' ? 'Only an administrator can upload photos to Home Assistant' : 'The photo didn’t upload · Home Assistant didn’t take it', 'alert');
    }
  }

  /**
   * A shortcut tile's photo (item 110), from this device: at most 768 pixels across, then uploaded to Home Assistant (admins only).
   * It goes where the tile's photo already is (this display, or every display), and on this display when it's new.
   */
  async _tilePhoto(id, file) {
    if (!file) return;
    if (this._profile.locked) return this._toast('Interface lock is on · turn it off in Settings to change this', 'lock', null, 4000);
    try {
      const url = await this._uploadTilePic(file);
      // 3.7.1: a photo belongs to the entity, so a new one is for every display; one already kept to this display stays there.
      const had = tilePhotoOf(this._profile.tilePhotos, this._store.household().tilePhotos, id), every = had ? had.every : true;
      const next = withTilePhoto(every ? this._store.household().tilePhotos : this._profile.tilePhotos, id, url);
      if (!next) return this._toast(`Up to ${TILE_PHOTO_MAX} photos · remove one first`, 'alert');
      if (every) { await this._store.setTilePhotos(next); this._refresh(); } else await this._save({tilePhotos: next});
      // From a room, where Small and Large tiles show no photos: say where to see it (3.7.1).
      const inRoom = /^room:/.test(this._sheet?.section || '') || this._sheet?.type === 'room', size = deviceTileSize(this._profile, this._layoutInfo?.name);
      const hint = inRoom && size !== 'smallphoto' && size !== 'photo' ? ' · in rooms it shows with Settings → Rooms → Device tiles → Round or Photo' : '';
      this._toast(`${every ? 'Photo saved for every display' : 'Photo saved on this display'}${hint}`, 'check', null, hint ? 6000 : undefined);
    } catch (err) {
      this._toast(String(err?.message) === '401' || String(err?.message) === '403' ? 'Only an administrator can upload photos to Home Assistant' : 'The photo didn’t upload · Home Assistant didn’t take it', 'alert');
    }
  }

  /** Moves a shortcut tile's photo between this display and every display (`every`), or removes it (null), with Undo. Admins only. */
  async _tilePhotoMove(id, every) {
    if (!this._hass.user?.is_admin) return;
    const own = this._profile.tilePhotos, house = this._store.household().tilePhotos, ph = tilePhotoOf(own, house, id);
    if (!ph) return;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const put = async (o, h) => { if (!same(h, this._store.household().tilePhotos)) await this._store.setTilePhotos(h); if (!same(o, this._profile.tilePhotos)) await this._save({tilePhotos: o}); else this._refresh(); };
    const o = ph.every ? own : withTilePhoto(own, id, null), h = ph.every ? withTilePhoto(house, id, null) : house;
    const o2 = every === true ? o : every === false ? withTilePhoto(o, id, ph.url) : o, h2 = every === true ? withTilePhoto(h, id, ph.url) : h;
    if (!o2 || !h2) return this._toast(`Up to ${TILE_PHOTO_MAX} photos · remove one first`, 'alert');
    await put(o2, h2);
    if (every == null) this._toast('Photo removed', 'check', () => put(own, house));
  }

  async _fetchEvents(start, end, ids = null) {
    const off = this._profile?.calendarsOff || [];   // calendars this display leaves out (Settings → Calendar); `ids`: the ticker's own choice
    const cals = ids ? ids.slice(0, 12) : (this._config.calendars || this._model?.calendars.map(c => c.id) || []).filter(id => !off.includes(id)).slice(0, 12);
    if (!cals.length || !this._hass.callApi) return [];
    const q = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
    const name = id => this._hass.states[id]?.attributes?.friendly_name || id;
    const lists = await Promise.all(cals.map(id => this._hass.callApi('GET', `calendars/${id}?${q}`).then(evs => evs.map(e => ({
      ...eventTimes(e), key: `${id}|${e.uid || e.summary}|${JSON.stringify(e.start)}`, title: e.summary || 'Busy', where: e.location || '', description: e.description || '',
      uid: e.uid || null, rid: e.recurrence_id || null,   // for changing or deleting it (item 85)
      calendar: name(id), calendarId: id, color: this._model?.calendars.find(c => c.id === id)?.color || colorFor(id),
    }))).catch(() => [])));
    return lists.flat().filter(e => e.start).sort((a, b) => a.start - b.start);
  }

  /** Events for what the Calendar page shows: the month's 6-week grid, the week, or the day (3.0.7). */
  async _loadMonth() {
    const at = this._cal.at, view = cleanCalView(this._profile.calView), {from, to} = calRange(view, at), key = calCacheKey(view, from);
    const kept = !this._cal.events.length && this._calCacheGet().page;   // what this range had last time, shown at once (item 85)
    this._cal = {...this._cal, loading: true, ...(kept?.key === key && kept.events.length ? {events: kept.events} : {})};
    if (kept?.key === key && kept.events.length) this._render();
    const events = await this._fetchEvents(from, to);
    if (this._cal.at !== at || cleanCalView(this._profile.calView) !== view) return;   // the day or view changed while loading
    this._cal = {...this._cal, events, loading: false};
    this._calCachePut({page: {key, events}});
    this._render();
  }

  /** The last events kept in this browser (item 85): Home's week and the Calendar page's last range. Never in Home Assistant. */
  _calCacheGet() {
    if (!this._calCache) { let t = null; try { t = localStorage.getItem(CAL_CACHE_KEY); } catch { /* blocked */ } this._calCache = calCacheRead(t); }
    return this._calCache;
  }
  _calCachePut(part) {
    this._calCache = {...this._calCacheGet(), ...part};
    try { localStorage.setItem(CAL_CACHE_KEY, calCacheText(this._calCache)); } catch { /* blocked or full: it loads as before */ }
  }

  /** The Calendar page's entries: the calendars on for this display, to-dos with a due date when shown (item 85), and `all` before its chips. */
  _calPage(p) {
    const base = this._calShown(this._cal.events), m = this._model;
    const todos = p.calExtras?.todos ? todoEvents(this._todo, m.todos, id => m.entities[id]?.name || id) : [];
    const all = todos.length ? [...base, ...todos].sort((a, b) => a.start - b.start) : base;
    return {all, events: calPageShown(all, p.calPageOff)};
  }

  /** The event form's fields as typed, into the sheet's draft (before a choice redraws it). */
  _calDraftRead() {
    const s = this._sheet;
    if (s?.type !== 'cal-edit') return null;
    const d = {...s.draft};
    for (const el of this.shadowRoot.querySelectorAll('[data-ce]')) d[el.dataset.ce] = el.value;
    return d;
  }

  async _calSend(msg, done, what) {
    const s = this._sheet;
    if (s?.type === 'cal-edit') { this._sheet = {...s, busy: true}; this._render(); }
    try {
      await this._hass.connection.sendMessagePromise(msg);
    } catch (err) {
      if (this._sheet?.type === 'cal-edit') { this._sheet = {...this._sheet, busy: false, err: calError(err, what)}; return this._render(); }
      return this._toast(calError(err, what), 'alert', null, 5000);
    }
    this._haptic();
    this._sheet = null;
    this._toast(done, 'check');
    this._loadEvents();
    return this._loadMonth();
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

  /**
   * Announcements start fresh (3.3.0): once nobody has touched the display for `announceClear` minutes, the ticked speakers are cleared,
   * or set back to the display's default group, and a typed message and this message's chime and volume go too. Never mid-recording or sending.
   */
  _annIdle() {
    const p = this._profile, mins = p?.announceClear;
    if (!mins || this._ann.rec || this._ann.busy || Date.now() - this._lastTouch < mins * 60000) return;
    const next = annIdleChoice(p.announceLast, p.announceDefault, this._store.household().announceSets || [], p.hidden.ann || []);
    const a = this._ann, typed = a.text || a.volume != null || a.chime != null || a.result;
    if (next === undefined && !typed) return;
    this._ann = {...a, text: '', volume: null, chime: null, result: null};
    if (next !== undefined) this._save({announceLast: next}); else this._render();
  }

  /** Back to this display's default page once nobody has touched the display for this profile's idle time (or right away when the screensaver ends). */
  _idleCheck(now = false) {
    const secs = this._profile?.idleHome;
    if (!secs || this._drag || this._lesson || (!now && Date.now() - this._lastTouch < secs * 1000)) return;
    // Settings stays put so a half-made change isn't lost; any other page, an open panel or arranging ends.
    const base = startPage(this._profile), away = this._view !== base && this._view !== 'settings';
    // Calendar starts again from today: someone may have browsed to another month, or the month has changed since.
    const {month, day, at} = this._cal, today = new Date(), cv = cleanCalView(this._profile.calView);
    const calOff = base === 'calendar' && this._view !== 'settings' && (!!day || zMonth(month) !== zMonth(today) || zYear(month) !== zYear(today)
      || (cv !== 'month' && +calRange(cv, at).from !== +calRange(cv, today).from));
    if (!away && !calOff && !this._arrange && !(this._sheet && this._view === base)) return;
    if (calOff) this._cal = {...this._cal, month: zDate(zYear(today), zMonth(today), 1), at: zDate(zYear(today), zMonth(today), zDay(today)), day: null, events: []};
    if (away || calOff) { this._scrolls = {}; return this._go(base); }   // from the top, as at startup
    if (this._view === base) this._sheet = null;
    this._arrange = null; this._html = null;
    this._render();
  }

  /** A popup nobody has touched for a minute closes (core/popups.js), also with Return to the default page off. */
  _popupCheck() {
    if (!this._sheet || document.hidden) return;
    this._closePopup('idle', Date.now() - Math.max(this._lastTouch, this._wokeAt || 0));
  }
  /** Closes the open popup, and any it was opened from, as the X does: unless popupCloses() says it stays. */
  _closePopup(why, quietMs = 0) {
    const busy = !!(this._setup || this._lesson || this._arrange || this._drag || this._g || this._view === 'settings');
    const idle = this._profile?.popupClose;
    if (!popupCloses(this._sheet, {why, quietMs, busy, idleMs: idle === undefined ? undefined : idle * 1000, editing: !busy && !!this._sheet && this._popupEditing()})) return;
    this._act({dataset: {act: 'close-sheet'}, matches: sel => sel === '.scrim', closest: () => null});
  }
  /** Is someone part-way through typing in the open popup? Its focused field, or a field whose text has changed. A search doesn't count. */
  _popupEditing() {
    const root = this.shadowRoot, a = root.activeElement;
    if (a?.closest?.('.sheet') && a.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]), textarea, select, [contenteditable]')) return true;
    return [...root.querySelectorAll('.sheet input:not([type]), .sheet input[type=text], .sheet input[type=number], .sheet input[type=url], .sheet textarea')].some(f => f.value !== f.defaultValue);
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
   * Follow a helper (Settings → Layout & Pages): when this display's page helper changes to a page's key or name, that
   * page opens, as if someone had tapped it; to a camera's entity ID, its live view opens (3.1.0). Clock Mode closes. Only a change counts, so people can still leave the page, and
   * Return to Default Page brings the display back as usual. Not while setting up or in the tutorial.
   */
  _followPageHelper(before) {
    const id = this._profile?.pageHelper, now = id && this._hass.states[id];
    if (!now || now.state === before?.[id]?.state || this._setup || this._lesson) return;
    const page = namedPage(now.state, this._profile);
    const cam = !page && this._namedCamera(now.state);
    if (!page && !cam) return;
    this._closeClock();
    this._lastTouch = Date.now();   // Return to the default page counts from now
    if (cam) { this._arrange = null; this._sheet = {type: 'camera', id: cam}; return this._render(); }   // a camera's ID opens its live view, on any page (3.1.0)
    if (page !== this._view || this._sheet || this._arrange) this._go(page);
  }

  /** A camera Home Assistant has, by its entity ID (the page helper's value, or `?camera=`), or null. */
  _namedCamera(v) {
    const id = String(v ?? '').trim().toLowerCase();
    return id.startsWith('camera.') && this._model?.cameras.includes(id) ? id : null;
  }

  /** The camera asked for as the dashboard opens: the page helper's, set in the last minute, else the address's `?camera=` (3.1.0). */
  _askedCamera() {
    const h = this._profile?.pageHelper && this._hass?.states?.[this._profile.pageHelper];
    if (h && Date.now() - Date.parse(h.last_changed) < 60e3 && this._namedCamera(h.state)) return this._namedCamera(h.state);
    let q = null; try { q = new URLSearchParams(window.location?.search || '').get('camera'); } catch { /* no address */ }
    return this._namedCamera(q);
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
  /**
   * 4.1.0: follows PG Dash's key in Home Assistant's system data (2025.12+, src/core/shared.js). Older Home Assistant answers
   * unknown_command: `_sharedOk` stays false and Every display stays this login's. Each value is applied to this display's own settings.
   */
  _followShared() {
    const conn = this._hass?.connection;
    if (!conn?.subscribeMessage || !this._store || this._unsubShared) return;
    this._unsubShared = conn.subscribeMessage(ev => { this._sharedOk = true; this._sharedIn(ev?.value); }, {type: 'frontend/subscribe_system_data', key: SHARED_KEY});
    this._unsubShared.then(() => { this._sharedOk = true; }, () => { this._sharedOk = false; this._unsubShared = null; });
  }
  /** Applies what this display hasn't yet. Which entries it has applied (and its earlier values, for Undo) stay in this browser. */
  _sharedIn(value) {
    this._sharedVal = value;
    if (!this._profile?.id || !this._model) return;
    const key = `pg-dash:shared:${this._profile.id}`, m = this._model;
    let applied = {};
    try { applied = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { /* blocked */ }
    const entityOf = id => { const e = m.entities[id]; return e && e.kind === 'media' ? {...e, copies: Object.keys(m.playerOf || {}).filter(k => k !== id && m.playerOf[k] === id)} : e || null; };
    const r = applyShared(this._profile, value, applied, entityOf);
    try { localStorage.setItem(key, JSON.stringify(r.applied)); } catch { /* storage full or blocked */ }
    if (r.patch) this._save(r.patch);
    this._sharedRepair(value);
  }
  /**
   * An administrator's change, for every display on every account. Read fresh, added to, written back: the entry's id, false when
   * Home Assistant refused it, null when there's nothing to share. Another administrator's recent change to the same setting, unseen
   * here, is kept for the toast (`_sharedWord`). The entry is remembered for a few minutes, so a write that drops it is mended.
   */
  async _sharedOut(op) {
    const conn = this._hass?.connection;
    if (!this._sharedOk || !this._hass.user?.is_admin || !conn) return null;
    try {
      const now = await conn.sendMessagePromise({type: 'frontend/get_system_data', key: SHARED_KEY});
      const r = appendShared(now?.value, op, Date.now(), Math.random, this._sharedVal);
      if (!r) return null;
      await conn.sendMessagePromise({type: 'frontend/set_system_data', key: SHARED_KEY, value: r.value});
      const t = Date.now();
      this._sharedMine = [...(this._sharedMine || []).filter(o => t - o.at < 5 * 60e3), r.op];
      if (r.conflict) (this._sharedClash ||= {})[r.id] = r.conflict;
      return r.id;
    } catch (err) { noteError('shared', err); return false; }
  }
  /** The toast's words for a shared entry: reached later, refused, or replacing another administrator's change just made. */
  _sharedWord(op) {
    if (op === false) return ' · other accounts’ displays not reached (Home Assistant refused)';
    if (!op) return '';
    const c = this._sharedClash?.[op];
    if (c) { delete this._sharedClash[op]; const min = Math.max(1, Math.round((Date.now() - c.at) / 60e3)); return ` · this replaces another administrator’s change from ${min} min ago · other accounts’ displays as they come online`; }
    return ' · other accounts’ displays as they come online';
  }
  /**
   * Two administrators writing at once: Home Assistant keeps the last write, which may lack the other's entry. An administrator's
   * display that sees a value without one of its own recent entries puts it back (after a short random wait, so two don't collide
   * again), at most a few times. Both entries then survive, and each display applies both in time order.
   */
  _sharedRepair(value) {
    const mine = (this._sharedMine || []).filter(o => Date.now() - o.at < 5 * 60e3 && (o.tries || 0) < 5);
    if (!mine.length || this._repairT || !this._hass?.user?.is_admin || !sharedMissing(value, mine).length) return;
    this._repairT = setTimeout(async () => {
      this._repairT = null;
      const conn = this._hass?.connection;
      if (!conn) return;
      try {
        const now = await conn.sendMessagePromise({type: 'frontend/get_system_data', key: SHARED_KEY});
        const lost = sharedMissing(now?.value, mine);
        if (!lost.length) return;
        lost.forEach(o => { o.tries = (o.tries || 0) + 1; });
        const m = mergeShared(now?.value, lost);
        if (m.changed) await conn.sendMessagePromise({type: 'frontend/set_system_data', key: SHARED_KEY, value: m.value});
      } catch (err) { noteError('shared', err); }
    }, 400 + Math.random() * 1200);
  }

  _followProfile() {
    if (!this._store || this._unsubProfile) return;
    this._unsubProfile = this._store.subscribe(p => this._fromElsewhere(p)) || null;
  }

  // ── Clock Mode (core/clock.js, ui/clock.js) ───────────────────────────
  // It lies over the dashboard and leaves it as it was: the idle return still takes the page underneath back to the
  // default page, so closing Clock Mode lands wherever the display would have been without it.

  /** Opens Clock Mode. `tapped`: someone asked for it, so its buttons (and the way out) show at once. */
  _openClock({tapped = false, kind = null} = {}) {
    if (this._clock) { if (kind && kind !== this._clock.kind) this._saverKind(kind, true); return; }
    if (!this._model) return;
    if (!tapped) this._closePopup('saver');   // a popup left open doesn't wait behind the screensaver, to be there when it ends
    this._flushSetpoints();
    if (!tapped && history.state?.dialog && history.state.open !== false) history.back();   // a Home Assistant dialog left open would sit on top: Back closes it
    // kind: the screen saver due now (Screen Saver's schedule), or the one asked for (a Preview), which then stays until it closes.
    const due = saverDue(this._profile.saver);   // None as the saver due: a tap still shows Night Clock
    this._clock = {tapped, openedAt: Date.now(), scheduled: !!windowStart(this._sched()), kind: SHOWN_SAVERS.includes(kind) ? kind : due === 'none' ? 'clock' : due, pin: SHOWN_SAVERS.includes(kind)};
    this.shadowRoot.getElementById('clock-root').innerHTML = '<div class="clockm" role="dialog" aria-label="Screen saver"><div class="sv-bg"></div><div class="ck-photo"></div><div class="ck-bday"></div><div class="ck-stage"><div class="ck-block"></div></div><div class="ck-ctl"></div></div>';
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

  /** Changes the screen saver showing: when Screen Saver's schedule moves on, or a Preview of another. Everything is drawn anew. */
  _saverKind(kind, pin = false) {
    const c = this._clock;
    if (!c || !SHOWN_SAVERS.includes(kind)) return;
    Object.assign(c, {kind, pin: pin || c.pin, face: null, controls: null, at: null, bg: null});
    this._lightClock(); this._render();
  }

  /** Takes the clock off the screen and stops everything it had running. */
  _endClock() {
    clearTimeout(this._clockTimer);
    const vid = this.shadowRoot?.querySelector('video.ck-video');   // Custom's video stops with the saver, and lets its decoder go
    if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); vid.remove(); }
    this.shadowRoot?.querySelector('.clockm')?.toggleAttribute('data-video', false);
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
  _darkHours(now = new Date()) { return phaseOf(zHour(now)) === 'night' || !!windowStart(this._sched(now), now); }
  /** Clock Mode's start-and-close settings with Screen Saver's Schedule in them (saverClock): the window holding now, and None starting nothing. */
  _sched(now = new Date()) { return saverClock(this._profile.clock, this._profile.saver, now); }

  /** The backlight for Clock Mode (Kiosk Satellite only): lowest, and brighter while the buttons show. */
  _lightClock() {
    if (this._clock?.kind === 'clock' && this._profile.clock.dim) this._light.set(!this._clock.revealAt ? 'low' : this._darkHours() ? 'night' : 'full');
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
    const now = new Date(), clock = this._sched(now);
    this._syncNative();
    if (this._clock) {
      const due = saverDue(this._profile.saver, now);
      if (!this._clock.pin && !this._clock.tapped && due === 'none') return this._closeClock(false);   // a None window began: the kiosk's own takes over
      if (!this._clock.pin && due !== 'none' && due !== this._clock.kind) this._saverKind(due);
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
    const want = !!this._profile && holdsNative(this._sched(), {open: !!this._clock});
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
    const c = this._clock, night = c.kind === 'clock';   // Night Clock, or another screen saver (savers.js) in the same layer
    if (root.dataset.saver !== c.kind) root.dataset.saver = c.kind;
    root.classList.toggle('dim', night && this._darkHours(ctx.now) && !(ctx.p.clock.dim && window.kioskSatellite?.setBrightness));   // with the backlight down, full-strength text stays readable
    const own = night ? null : lookOf(ctx, c.kind);
    this._clockPhoto(root, night ? ctx.p.clock : c.kind === 'custom' ? own : {}, ctx.hassUrl);   // Night Clock's photo, or Custom's
    this._clockVideo(root, c.kind === 'custom' ? own.video : null, !['static', 'off'].includes(ctx.motion?.mode), c.kind === 'custom' && own.videoSound);
    const look = night ? clockLook(ctx.p.clock) : saverLook(ctx, c.kind);
    if (root.dataset.pos !== look.pos) root.dataset.pos = look.pos;
    root.style.setProperty('--ck-scale', look.scale);
    root.style.setProperty('--ck-op', look.opacity);
    const bg = night ? '' : saverBg(ctx, c.kind);
    if (bg !== c.bg) { root.querySelector('.sv-bg').innerHTML = bg; c.bg = bg; }
    const face = (night ? clockFace(ctx) : saverFace(ctx, c.kind)) + nowPlayingBlock(ctx), controls = clockControls(ctx);   // 5.1.2: Now playing under any saver
    const hb = ctx.bday.length ? `Happy Birthday, ${namesText(ctx.bday)}` : '', hbEl = root.querySelector('.ck-bday');   // top center, while a birthday is on
    if (hbEl.textContent !== hb) hbEl.textContent = hb;
    const parts = burnInParts(night ? ctx.p.clock : {...ctx.p.clock, photo: c.kind === 'custom' ? own.photo : null}), ph = root.querySelector('.ck-photo');
    const [px, py] = parts.photo ? photoShiftAt(Math.floor((Date.now() - c.openedAt) / PHOTO_SHIFT_MS)) : [0, 0];
    const pt = `translate(${px}px,${py}px)`;
    if (ph.style.transform !== pt) ph.style.transform = pt;   // a jump of a few pixels, no glide
    const step = parts.text ? Math.floor((Date.now() - c.openedAt) / 60000 + .5) : 0;
    const at = [step, width, height, face.length, look.pos, look.scale].join();
    if (face !== c.face) {
      morph(block, face); c.face = face;
      const sec = block.querySelector('.an-sec > g');   // a new seconds hand starts its sweep at the real second
      if (sec && !sec.style.animationDelay) sec.style.animationDelay = secondsDelay();
    }
    if (controls !== c.controls) { morph(root.querySelector('.ck-ctl'), controls); c.controls = controls; }
    if (at === c.at) return;   // moved already for this minute, size and content
    c.at = at;
    const area = block.parentElement, [x, y] = !parts.text ? [0, 0] : shiftAt(step, shiftRange({width: area.clientWidth, height: area.clientHeight}, {width: block.offsetWidth, height: block.offsetHeight}), look.pos);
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
   * Custom's looping video (3.1.0, GitHub #2): read once from Home Assistant's media folder into this page, so it loops from memory
   * (no signed link to run out mid-loop, nothing fetched again each time round). Muted, as a browser only plays a silent video by
   * itself. With motion off on this display, it holds on its first frame. Under the clock and the shade, over a photo.
   */
  _clockVideo(root, id, play, sound = false) {
    let v = root.querySelector('video.ck-video');
    if (!id) {
      // No video now (another screen saver, or it was cleared): its decoder stops, and the copy in memory goes (3.1.1).
      if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); root.toggleAttribute('data-video', false); }
      if (this._svVideo?.own) URL.revokeObjectURL(this._svVideo.url);
      this._svVideo = null;
      return;
    }
    if (this._svVideo?.id !== id) {
      if (this._svVideo?.own) URL.revokeObjectURL(this._svVideo.url);
      const want = this._svVideo = {id, url: null};
      this._hass.connection.sendMessagePromise({type: 'media_source/resolve_media', media_content_id: id})
        .then(r => (/^(blob|data):/.test(r.url) ? r.url : fetch(this._hass.hassUrl ? this._hass.hassUrl(r.url) : r.url).then(f => { if (!f.ok) throw new Error(String(f.status)); return f.blob(); })))
        .then(b => { if (this._svVideo !== want) return; want.url = typeof b === 'string' ? b : URL.createObjectURL(b); want.own = typeof b !== 'string'; if (this._clock) this._render(); })
        .catch(() => { if (this._svVideo === want) want.failed = true; });   // gone from the media folder: the photo or the wash shows instead
    }
    const url = this._svVideo.url;
    if (!url) return;
    if (!v) {
      v = Object.assign(document.createElement('video'), {muted: true, loop: true, playsInline: true, defaultMuted: true});
      v.className = 'ck-video'; v.setAttribute('aria-hidden', 'true'); v.disablePictureInPicture = true;
      root.querySelector('.ck-photo').after(v);
    }
    if (v.src !== url) v.src = url;
    root.toggleAttribute('data-video', true);
    // Its sound only when chosen. A browser may refuse sound nobody tapped for: then it plays silently rather than not at all.
    if (!sound) { v.muted = true; v._soundRefused = false; } else if (!v._soundRefused) v.muted = false;
    if (play && v.paused) v.play().catch(() => { if (!v.muted) { v.muted = true; v._soundRefused = true; v.play().catch(() => {}); } });
    else if (!play && !v.paused) v.pause();
  }

  /** Custom's video, from this device into Home Assistant's media folder (as an alarm's recording goes). Administrators only. */
  async _saverVideoUp(file) {
    if (!file) return;
    if (this._profile.locked) return this._toast('Interface lock is on · turn it off in Settings to change this', 'lock', null, 4000);
    if (!/^video\//.test(file.type || '') && !/\.(mp4|webm|mov|m4v)$/i.test(file.name || '')) return this._toast('That isn’t a video · choose an MP4 or WebM', 'alert');
    const secs = await videoSeconds(file);
    if (secs > SAVER_VIDEO_SECONDS + 0.5) return this._toast(`That video is ${Math.round(secs)} seconds long · choose one of ${SAVER_VIDEO_SECONDS} seconds or less`, 'alert', null, 6000);
    if (file.size > SAVER_VIDEO_MAX) return this._toast(`That video is ${(file.size / 1048576).toFixed(0)} MB · Home Assistant takes up to 16 MB, so choose a shorter or smaller one`, 'alert', null, 6000);
    if (!this._hass.user?.is_admin) return this._toast('Only an administrator can upload to Home Assistant’s media folder', 'alert');
    if (!mediaDir(this._hass.config)) return this._toast('Home Assistant has no media folder to keep the video in', 'alert');
    const was = lookOf({p: this._profile}, 'custom').video, name = saverVideoName(file);
    const busy = this._toast('Uploading the video…', 'upload', null, 60000);
    try {
      const body = new FormData();
      body.append('media_content_id', 'media-source://media_source/local');
      body.append('file', new File([file], name, {type: file.type || 'video/mp4'}));
      const r = await this._hass.fetchWithAuth('/api/media_source/local_source/upload', {method: 'POST', body});
      busy();
      if (!r.ok) throw new Error(String(r.status));
      await this._save({saver: saverPatch(this._profile.saver, 'look', {saver: 'custom', k: 'video', v: `media-source://media_source/local/${name}`})});
      if (was) this._hass.connection.sendMessagePromise({type: 'media_source/local_source/remove', media_content_id: was}).catch(() => {});
      this._toast('Video set · it plays behind the Custom screen saver', 'check');
    } catch (err) {
      busy();
      this._toast(String(err?.message) === '401' || String(err?.message) === '403' ? 'Only an administrator can upload to Home Assistant’s media folder' : `The video didn’t upload · Home Assistant didn’t take it${String(err?.message) === '413' ? ' (too large)' : ''}`, 'alert');
    }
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
      const people = userPeople(this._hass.states);
      entry = {status: 'ok', at: Date.now(), start, end: now, rows: whoDid(parseStateRows(res, s.id, start), log, people)};
    } catch (err) {
      entry = {status: 'error', at: Date.now()};
    }
    this._hist.set(key, entry);
    if (this._hist.size > 12) this._hist.delete(this._hist.keys().next().value);
    if (this._sheet?.type === 'state-history') this._render();
  }

  /** The cache key of a room's activity for one span. */
  _activityKey(s) { return `ra|${s.room}|${s.span || 'today'}`; }

  /**
   * Loads the room activity popup (item 122): the states of what the room's popup shows (plus its locks, doors, windows,
   * thermostats, motion sensors and readings) for the span, the thermostats' heating, and the logbook for who did what.
   * Only when it's opened; kept for a minute. Without the logbook it still shows, without names.
   */
  async _loadRoomActivity(force = false) {
    const s = this._sheet;
    if (s?.type !== 'room-activity' || !s.room) return;
    const key = this._activityKey(s), have = this._hist.get(key), now = Date.now();
    if (!force && have && (have.status === 'loading' || now - have.at < 60e3)) return;
    const m = this._model, {start, end} = activitySpan(s.span, now), ctx = {m, p: this._profile};
    const items = activityItems(m, s.room, roomDeviceIds(ctx, s.room, true), roomPlayersOn(this._profile, m, s.room).map(e => e.id), {temp: this._units().temp});
    const msgs = activityMessages(items, start, end), ask = msg => (msg ? this._hass.connection.sendMessagePromise(msg) : Promise.resolve(null));
    this._hist.set(key, {status: 'loading', at: now});
    let entry;
    try {
      const [res, clim, log] = await Promise.all([ask(msgs.history), ask(msgs.climate), ask(msgs.logbook).catch(() => null)]);
      const people = userPeople(this._hass.states);
      entry = {status: 'ok', at: Date.now(), rows: activityEvents(items, {res, clim, log, people, start, end})};
    } catch (err) {
      entry = {status: 'error', at: Date.now()};
    }
    this._hist.set(key, entry);
    if (this._hist.size > 12) this._hist.delete(this._hist.keys().next().value);
    if (this._sheet?.type === 'room-activity') this._render();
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
    const s = this._sheet, target = timerTarget(this._profile.timer, this._hass.states, !!(this._ksTimers?.canStart && window.kioskSatellite?.startTimer), this._timerHidden());
    if (!(sec > 0) || s?.type !== 'timer') return;
    const ks = target?.src === 'ks', name = this.shadowRoot.querySelector('[data-timer-name]')?.value.trim() || '';
    const helper = timerHelperPick(idleHelpers(this._hass.states, this._timerHidden()), s.helper, this._profile.timerLast, target, this._hass.states)?.id;
    this._haptic();
    this._sheet = null; this._render();
    const words = `${leftText(sec)}${name ? ` · ${name}` : ''}`;
    if (ks) {
      const ok = await window.kioskSatellite.startTimer({hours: Math.floor(sec / 3600), minutes: Math.floor(sec / 60) % 60, seconds: sec % 60, name});
      return ok ? this._toast(`Timer started · ${words}`, 'clock') : this._toast("The timer didn’t start · Home Assistant didn’t answer", 'alert');
    }
    if (!helper) return this._toast('No timer helper to start', 'alert');
    this._call(helperStart(helper, sec));
    return this._toast(`Timer started · ${words}`, 'clock');
  }

  /** Pause, resume, one more minute, cancel or dismiss a timer, on the kiosk or its Home Assistant helper. */
  _timerCtl(id, src, action) {
    const t = timerList(this._hass.states, this._ksTimers, Date.now(), this._timerHidden()).find(x => x.id === id && x.src === src);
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

  /** 203: can this login rename it in Home Assistant? An admin, the interface unlocked, and a room or an entity Home Assistant keeps a registry entry for. */
  _haRenamable(id) {
    if (!this._hass?.user?.is_admin || this._profile.locked || this._model?.ptzItems?.[id] || this._model?.fxItem?.(id)) return false;
    if (id.startsWith('area.')) return (this._registries.areas || []).some(a => a.area_id === id.slice(5));
    return (this._registries.entities || []).some(e => e.entity_id === id);
  }
  /** The Home Assistant device an entity belongs to, for Rename's Also rename its device (4.1.0): {id, name}, or null. */
  _haDeviceOf(id) {
    if (!id || id.startsWith('area.') || !this._haRenamable(id)) return null;
    const did = (this._registries.entities || []).find(e => e.entity_id === id)?.device_id, d = did && (this._registries.devices || []).find(x => x.id === did);
    return d ? {id: d.id, name: d.name || ''} : null;
  }

  /**
   * 4.1.0: an administrator's icon in Home Assistant itself (Change icon → Home Assistant & every display): an mdi: icon, or null to
   * put back the integration's own. The displays' own icons would hide it, so this login's displays drop theirs for it. Undo puts back
   * the Home Assistant icon it had.
   */
  async _haIcon(id, v) {
    const was = (this._hass.entities?.[id]?.icon) ?? null;
    try { await this._hass.connection.sendMessagePromise({type: 'config/entity_registry/update', entity_id: id, icon: v || null}); }
    catch (err) { noteError('icon', err); return this._toast('Home Assistant didn’t take the icon', 'alert'); }
    const r = await this._store.patchAll(p => (p.icons?.[id] != null ? {icons: Object.fromEntries(Object.entries(p.icons).filter(([k]) => k !== id))} : null));
    if (r.changed) { this._profile = this._store.current(); this._refresh(); }
    const undo = () => this._hass.connection.sendMessagePromise({type: 'config/entity_registry/update', entity_id: id, icon: was}).catch(err => { noteError('icon', err); this._toast('Home Assistant didn’t take the icon back', 'alert'); });
    this._toast(`${v ? 'New icon' : 'Usual icon'} in Home Assistant${r.changed && !r.synced ? ' · the displays’ own icons are cleared here, the rest when Home Assistant is reachable' : ''}`, 'check', undo, 6000);
  }

  /**
   * 4.1.0: Every display: one setting of one item (its favorite, name, icon, room in PG Dash, Ask before, All Off, Home monitor), copied
   * from this display onto every display of this login and nothing else. Says how many changed, already matched, or were full (for a
   * favorite); Undo puts back each display's own value where nobody has changed it since.
   */
  async _propAll(prop, id, given) {
    if (!this._hass.user?.is_admin || this._profile.locked) return this._toast('Only an administrator can change every display', 'lock');
    const P = SYNC_PROPS[prop], m = this._model;
    let e = m.entities[id] || null;
    if (!P) return;
    if (prop === 'volume' && e) e = {...e, copies: Object.keys(m.playerOf || {}).filter(k => k !== id && m.playerOf[k] === id)};   // its other copies' saved choices go too
    if (prop === 'weather' || prop === 'inside') id = '';   // a display-wide choice
    const value = given !== undefined ? given : P.get(this._profile, id, e), tally = {changed: 0, same: 0, full: 0}, before = {};
    const r = await this._store.patchAll(syncPatch(prop, id, value, e, tally, before));
    const op = await this._sharedOut({prop, item: id, value});   // other accounts' displays: as they come online
    this._profile = this._store.current(); this._refresh();
    const label = prop === 'fav' ? (value ? 'Favorite added' : 'Favorite removed') : SYNC_LABEL[prop] || 'Setting', undo = tally.changed || op ? () => { if (op) this._sharedOut({undo: op}); return this._store.patchAll(syncUndo(prop, id, value, e, before)).then(() => { this._profile = this._store.current(); this._refresh(); }); } : null;
    const bits = [tally.changed ? `${label}${prop === 'fav' ? ' on' : ' copied to'} ${tally.changed} display${tally.changed === 1 ? '' : 's'}` : op ? 'Every display on this login already matches' : `Every display already matches`, tally.changed && tally.same > (given === undefined ? 1 : 0) ? `${tally.same - (given === undefined ? 1 : 0)} already matched` : '', tally.full ? `${tally.full} full (24 favorites)` : '', tally.changed && !r.synced ? 'sync pending' : ''];
    bits.push(this._sharedWord(op).replace(/^ · /, ''));
    this._toast(bits.filter(Boolean).join(' · '), tally.full ? 'alert' : 'check', undo, 6000);
  }

  /** 4.1.0: the same icon on every display of this login (or none, for Default), nothing else on them. Undo puts back each one's own. */
  async _iconAll(id, v) {
    const before = {};
    const r = await this._store.patchAll(p => {
      const was = p.icons?.[id] ?? null;
      if ((was || '') === (v || '')) return null;
      before[p.id] = was;
      const icons = {...(p.icons || {})};
      if (v) icons[id] = v; else delete icons[id];
      return {icons};
    });
    const op = await this._sharedOut({prop: 'icon', item: id, value: v || null});   // other accounts' displays too
    this._profile = this._store.current(); this._refresh();
    const undo = () => { if (op) this._sharedOut({undo: op}); return this._store.patchAll(p => (p.id in before && (p.icons?.[id] ?? null) === (v || null) ? {icons: (({[id]: _x, ...rest}) => (before[p.id] ? {...rest, [id]: before[p.id]} : rest))(p.icons || {})} : null)).then(() => { this._profile = this._store.current(); this._refresh(); }); };
    this._toast(`Icon on ${r.changed} display${r.changed === 1 ? '' : 's'}${r.skipped ? ` · ${r.skipped} already had it` : ''}${r.changed && !r.synced ? ' · sync pending' : ''}${this._sharedWord(op)}`, 'check', r.changed || op ? undo : null, 6000);
  }

  async _haRename({id, name, device = null}) {
    const area = id.startsWith('area.');
    try {
      await this._hass.connection.sendMessagePromise(area ? {type: 'config/area_registry/update', area_id: id.slice(5), name} : {type: 'config/entity_registry/update', entity_id: id, name});
    } catch (err) { noteError('rename', err); return this._toast('Home Assistant didn’t take the new name', 'alert'); }
    // 4.1.0: its device too, when asked. The entity's new name is already in; if the device's isn't, say so rather than claim both.
    if (device) {
      try { await this._hass.connection.sendMessagePromise({type: 'config/device_registry/update', device_id: device, name_by_user: name}); }
      catch (err) { noteError('rename', err); this._toast(`Renamed in Home Assistant · “${name}” · its device kept its old name (Home Assistant refused it)`, 'alert', null, 7000); }
      this._reloadRegistries();
    }
    // The displays' own names would hide the new one: this login's displays drop theirs for it (4.1.0: every one of them, not only this one).
    const r = await this._store.patchAll(p => (p.aliases?.[id] != null ? {aliases: Object.fromEntries(Object.entries(p.aliases).filter(([k]) => k !== id))} : null));
    if (r.changed) { this._profile = this._store.current(); this._refresh(); }
    this._toast(`Renamed in Home Assistant · “${name}”${r.changed && !r.synced ? ' · the displays’ own names are cleared here, the rest when Home Assistant is reachable' : ''}`, 'check', null, r.changed && !r.synced ? 6000 : 0);
  }

  /**
   * 4.1.0: an administrator's rename on every display of this login (the Action Menu's Rename → *Every display signed in as …*): the
   * same alias on each, nothing else on them. Undo puts back each display's own name, but only where nobody has renamed it since.
   */
  async _aliasAll(id, name) {
    if (!this._hass.user?.is_admin || this._profile.locked) return this._toast('Only an administrator can change every display', 'lock');
    const before = {}, user = this._hass.user?.name || 'this user';
    const r = await this._store.patchAll(p => {
      const was = p.aliases?.[id] ?? null;
      if ((was || '') === (name || '')) return null;
      before[p.id] = was;
      const aliases = {...(p.aliases || {})};
      if (name) aliases[id] = name; else delete aliases[id];
      return {aliases};
    });
    const op = await this._sharedOut({prop: 'name', item: id, value: name || null});   // other accounts' displays too
    this._sheet = this._sheet?.back || null;
    this._profile = this._store.current(); this._refresh();
    if (!r.changed && !op) return this._toast(`Already “${name || this._haName(id)}” on every display signed in as ${user}`, 'check');
    const undo = async () => {
      if (op) this._sharedOut({undo: op});
      await this._store.patchAll(p => (p.id in before && (p.aliases?.[id] ?? '') === (name || '') ? {aliases: Object.fromEntries(Object.entries({...p.aliases, [id]: before[p.id]}).filter(([, v]) => v != null))} : null));
      this._profile = this._store.current(); this._refresh();
    };
    this._toast(`${name ? `Renamed to “${name}”` : 'Using the Home Assistant name'} on ${r.changed} display${r.changed === 1 ? '' : 's'} signed in as ${user}${r.synced ? '' : ' · saved here, the rest when Home Assistant is reachable'}${this._sharedWord(op)}`, 'check', undo, 6000);
  }

  /** 4.1.0: an administrator's Hide on every display of this login, from the same section on each. Undo shows it again where it's still hidden. */
  async _hideAll(sec, id) {
    if (!sec || !id) return;
    if (!this._hass.user?.is_admin || this._profile.locked) return this._toast('Only an administrator can change every display', 'lock');
    const name = itemName(this._model, id, this._hass.states), user = this._hass.user?.name || 'this user', hid = [];
    const r = await this._store.patchAll(p => { if ((p.hidden?.[sec] || []).includes(id)) return null; hid.push(p.id); return hidePatch(p, sec, id, true); });
    const op = await this._sharedOut({prop: 'hide', item: hideItem(sec, id), value: true});   // 4.1.0: other accounts' displays too, that section only
    this._sheet = this._sheet?.back || null;
    this._profile = this._store.current(); this._refresh();
    const undo = async () => { if (op) this._sharedOut({undo: op}); await this._store.patchAll(p => (hid.includes(p.id) && (p.hidden?.[sec] || []).includes(id) ? hidePatch(p, sec, id, false) : null)); this._profile = this._store.current(); this._refresh(); };
    this._toast(`${name} hidden from ${sectionLabel(this._model, sec)} on ${r.changed} display${r.changed === 1 ? '' : 's'} signed in as ${user}${r.synced ? '' : ' · saved here, the rest when Home Assistant is reachable'}${this._sharedWord(op)}`, 'eyeoff', r.changed || op ? undo : null, 6000);
  }
  /** 4.1.0: Hidden items' *Show everywhere*: shown again in that section on every display (every account's too). Undo hides it again where it was. */
  async _showAll(sec, id) {
    if (!sec || !id) return;
    if (!this._hass.user?.is_admin || this._profile.locked) return this._toast('Only an administrator can change every display', 'lock');
    const name = itemName(this._model, id, this._hass.states), was = [];
    const r = await this._store.patchAll(p => (SYNC_PROPS.hide.get(p, hideItem(sec, id)) ? (was.push(p.id), hidePatch(p, sec, id, false)) : null));
    const op = await this._sharedOut({prop: 'hide', item: hideItem(sec, id), value: false});
    this._profile = this._store.current(); this._refresh();
    const undo = async () => { if (op) this._sharedOut({undo: op}); await this._store.patchAll(p => (was.includes(p.id) && !SYNC_PROPS.hide.get(p, hideItem(sec, id)) ? hidePatch(p, sec, id, true) : null)); this._profile = this._store.current(); this._refresh(); };
    this._toast(`${name} shown in ${sectionLabel(this._model, sec)} on ${r.changed} display${r.changed === 1 ? '' : 's'}${r.changed && !r.synced ? ' · sync pending' : ''}${this._sharedWord(op)}`, 'eye', r.changed || op ? undo : null, 6000);
  }

  _haName(id) {
    if (this._model?.ptzItems?.[id]) return this._model.ptzItems[id].value;   // a PTZ position or patrol: its name in UniFi Protect
    if (this._model?.fxItem?.(id)) return this._model.fxItem(id).haName;   // a light's effect, preset or color: the light's name and the setting's
    if (id.startsWith('area.')) return (this._registries.areas || []).find(a => a.area_id === id.slice(5))?.name || id.slice(5);
    return this._hass.states[id]?.attributes?.friendly_name || id;
  }


  /** The blue circle with a + that grows under a finger holding empty space on Home (3.0). Only with Animation on. */
  _spot(ev) {
    if (this._motion().mode !== 'on') return null;
    const pg = this.shadowRoot.querySelector('.pg'), r = pg.getBoundingClientRect(), z = this._layoutInfo?.zoom || 1, el = document.createElement('div');
    pg.querySelectorAll('.tt-spot').forEach(x => x.remove());   // never two, and never one left from an earlier hold
    el.className = 'tt-spot'; el.innerHTML = icon('plus');
    el.style.left = `${(ev.clientX - r.left) / z}px`; el.style.top = `${(ev.clientY - r.top) / z}px`;
    pg.append(el);
    return el;
  }

  /** The hold on empty space has lasted: Add a card zooms out of the circle (Tiles), or Classic's Home menu opens with Add a card first. */
  _addFromSpot(g) {
    if (g.spot) { Object.assign(this._zoom ||= {}, {el: g.spot, at: Date.now(), key: null}); setTimeout(() => g.spot.remove(), 420); }
    this._sheet = tilesOn(this._profile, this._layoutInfo) ? {type: 'tile-add', screen: g.screen || 0, q: ''} : {type: 'page', page: 'home'};
    this._render();
  }

  /** Home's cards hidden on this display, for Classic's Add a card: [id, name, icon]. */
  /**
   * One of Home's Home Assistant cards in its menu (item 229): the cards drawn above and below it ({up, down}, their names), whether
   * Arrange Home can move it, and `swap(±1)`, the patch that trades places with that neighbor. Where Home's cards are arranged, that's
   * its column of this layout's arrangement (hidden cards keep their places); in Compact and Mini, the order Home's cards are drawn in.
   */
  _haHomeMove(ctx, key) {
    const kind = homeKind(ctx.layout?.name), p = this._profile;
    if (!kind) {
      const shown = homeHaShown(p).map(c => haKey(c.id)), at = shown.indexOf(key), name = k => k && haCardName(haCardOf(p, k), haConfig(haCardOf(p, k).yaml).config);
      if (at < 0) return {};
      return {up: name(shown[at - 1]), down: name(shown[at + 1]), arrange: false, swap: d => {
        const other = haCardOf(p, shown[at + d]), me = haCardOf(p, key);
        return other && {haCards: (p.haCards || []).map(c => (c === me ? other : c === other ? me : c))};
      }};
    }
    const saved = homeArrangement(p, kind), cols = kind === 'wide' ? saved : [saved], ci = cols.findIndex(c => c.includes(key));
    if (ci < 0) return {arrange: true};
    const col = cols[ci], shown = col.filter(id => hasCard(ctx, id) && showsCard(p, id)), at = shown.indexOf(key);
    const near = d => (at >= 0 ? shown[at + d] : undefined);
    return {up: near(-1) && homeCardName(ctx, near(-1)), down: near(1) && homeCardName(ctx, near(1)), arrange: true, swap: d => {
      const other = near(d);
      if (!other) return null;
      const next = cols.map((c, i) => (i !== ci ? c : c.map(id => (id === key ? other : id === other ? key : id))));
      return {homeLayout: {...p.homeLayout, [kind]: kind === 'wide' ? next : next[0]}};
    }};
  }

  _hiddenHomeCards(ctx) {
    const kind = homeKind(ctx.layout?.name);
    if (!kind) return [];
    return homeArrangement(ctx.p, kind).flat().filter(id => hasCard(ctx, id) && !showsCard(ctx.p, id)).map(id => [id, homeCardName(ctx, id), isHaCard(id) ? 'layout' : HOME_CARD_INFO[id]?.[1] || 'grid']);
  }

  /** A tile held: PG Dash's own menu for that thing, with This tile under it. `at` is "<screen>:<place>". */
  _tileMenu(id, at) {
    const m = this._model, c = cardOf(id, m), e = m.entities[id];
    const can = id.startsWith('area.') || !!e || !!m.sensors?.[id] || !!m.readings?.[id];
    const base = c?.menu === 'car-menu' ? {type: 'car-menu', id: id.slice(4), haName: (this._registries.devices || []).find(d => d.id === id.slice(4))?.name || ''}
      : c?.menu === 'team-menu' ? {type: 'team-menu', id: id.slice(5)}
      : c?.menu === 'source' ? {type: 'source', which: 'out'}
      : c?.menu === 'tile-card' || !can ? {type: 'tile-card', id}
      : {type: 'item', id, section: null, back: null, haName: this._haName(id)};
    this._sheet = {...base, tile: at};
    this._render();
  }

  /** A Tiles card's tap where it has a popup of its own (3.0), or the one PG Dash already has. */
  _tilesOpen(id, room = null) {
    const m = this._model, c = cardOf(id, m), e = m.entities[id];
    if (!c) return;
    if (c.id === 'reading') {
      const s = m.sensors?.[id] || m.readings?.[id];
      if (s?.room && m.sensors?.[id]) { this._sheet = {type: 'history', room: s.room, id, range: '24h', back: null}; this._loadHistory(); return this._render(); }
      return this._moreInfo(id);
    }
    if (c.id === 'sensor') return this._moreInfo(id);   // item 167: its Home Assistant popup, with its history
    if (c.id === 'roomclimate') {   // item 109: the room's sensor history at its first shown reading that has one
      const rid = id.slice(RR.length), rs = roomReadings(m, rid, this._profile), x = rs.find(r => r.sensor) || roomReadings(m, rid).find(r => r.sensor);
      if (x) { this._sheet = {type: 'history', room: rid, id: x.sensor, range: '24h', back: null}; this._loadHistory(); return this._render(); }
      const own = rs.find(r => !r.key.startsWith('pg.'));
      return own ? this._moreInfo(own.key) : this._act({dataset: {act: 'open-room', room: rid}});
    }
    if (c.id === 'appliance') { const w = watchingNow(this._ctx(), true).find(x => x.card === id); return w ? this._moreInfo(w.id) : undefined; }
    if (c.id === 'timers') return this._act({dataset: {act: 'timer-open'}});
    if (c.id === 'opening' || c.id === 'lock' || c.id === 'gate') return this._act({dataset: {act: 'state-history', id}});
    if (c.id === 'climate' && e?.kind !== 'climate') return;
    this._sheet = {type: 'tile-pop', id, room: room || null};   // room: opened from a Room tile's status line (5.0.2, #77)
    this._render();
  }

  /** One edit to this size's screens (TILE_EDITS), saved as its own arrangement. */
  _tileEdit(op, args, toast = null) {
    const ctx = this._ctx(), now = tilesNow(ctx), before = now.screens;
    // GitHub #35: the other tiles stay where they are; a tile made bigger keeps its corner and moves only the tiles it now covers
    const pinned = ['remove', 'size', 'keep', 'noRead', 'line', 'wx', 'bg', 'digits', 'change'].includes(op) ? pinScreen(before, args.screen, now.grid) : before;
    let after = TILE_EDITS[op](pinned, args);
    if (op === 'size' && after !== pinned) {
      const items = pinned[args.screen].items, spots = items[args.i]?.at && dropTile(items.map(x => [x.card, x.size, false, x.at]), args.i, items[args.i].at, now.grid, args.size);
      if (spots) after = TILE_EDITS.places(after, {screen: args.screen, spots});
    }
    if (after === before || after === pinned) return;
    this._haptic();
    if (toast) this._toast(toast, 'check', () => this._save(tilesPatch(this._profile, now.cls, before)));
    return this._save(tilesPatch(this._profile, now.cls, after));
  }

  /** Scrolls Tiles to one of its screens. */
  _tileScreen(i, smooth = true) {
    this._tilePage = i;
    const box = this.shadowRoot.querySelector('[data-tt-pages]'), pg = box?.children[i];
    if (pg) box.scrollTo({left: pg.offsetLeft - box.offsetLeft, behavior: smooth && this._motion().mode === 'on' ? 'smooth' : 'auto'});
  }

  /** The shared press-and-hold menu for an item, as held in `section`. A light or fan held in a room opens its own panel. */
  _openMenu(id, section) {
    if (section?.startsWith('tiles:')) return this._tileMenu(id, section.slice(6));
    if (section === 'mfav') { if (this._mxFav(id.slice(5))) this._sheet = {type: 'mx-fav-menu', id: id.slice(5)}; return this._render(); }   // 5.1: a Media Favorite on the Media page
    if (section === 'mbrowse' && this._sheet?.type === 'browse') { this._sheet = {type: 'mx-bitem', i: +id.slice(8), back: this._sheet}; return this._render(); }   // 5.1: an item in the media browser
    if (section === 'find') { this._sheet = {type: 'find-id', id, back: null}; return this._render(); }   // held in Find a Device: its full ID to copy (item 191)
    if (id.startsWith('issue:')) { this._sheet = {type: 'issue', key: id.slice(6)}; return this._render(); }   // an issue on the Alerts page
    if (id.startsWith('feed:')) { this._sheet = {type: 'feed-item', key: id.slice(5)}; return this._render(); }   // an item in the News Feed (230): Remove from dashboard
    if (id.startsWith('card.')) { this._sheet = {type: 'homecard', id: id.slice(5)}; return this._render(); }   // one of Home's own cards
    if (section === 'home-ha' || section === 'page-ha') { this._sheet = {type: 'hacard-menu', id}; return this._render(); }   // a Home Assistant card on Classic's or a phone's Home
    if (id.startsWith('player.')) { this._sheet = {type: 'player-info', id: id.slice(7)}; return this._render(); }   // a speaker or TV in Settings
    if (id === 'tile.wx') { this._sheet = {type: 'source', which: 'out', page: true}; return this._render(); }   // 4.1.0: the Weather page's hero: its source, nothing to move
    if (id.startsWith('tile.')) { this._sheet = {type: 'source', which: id.slice(5).split(' ')[0]}; return this._render(); }   // Outside or Inside on Home
    if (id.startsWith('page.')) { this._sheet = {type: 'page', page: id.slice(5)}; return this._render(); }
    if (section === 'lights-on') { this._sheet = {type: 'lon-menu', id, back: this._sheet?.type === 'lights-on' ? this._sheet : null}; return this._render(); }
    if (section === 'secure-on') { this._sheet = {type: 'son-menu', id, back: this._sheet?.type === 'secure-on' ? this._sheet : null}; return this._render(); }   // a lock or garage door in the Locks & garage popup (3.1.0)   // a light in the Lights on popup (3.0.6)
    if (id === 'pg.button') { this._sheet = {type: 'pg-menu'}; return this._render(); }   // holding the PG button (3.0.0)   // an open part of a page
    if (id === 'addbox.media') { this._sheet = {type: 'addbox'}; return this._render(); }   // Home's Add a speaker or TV box
    if (/^car-card:/.test(section || '')) { this._sheet = {type: 'car-part', id, car: section.slice(9)}; return this._render(); }   // a part of a car's card
    if (/^car-(read|ctl):/.test(section || '')) { this._sheet = {type: 'car-row', id, car: section.slice(section.indexOf(':') + 1), sec: section, back: this._sheet?.type === 'car' ? this._sheet : null}; return this._render(); }   // a row in a car's Details
    if (section === 'ann-groups') { this._sheet = {type: 'ann-grp', id}; return this._render(); }   // a saved group on the Announce page
    if (section?.startsWith('ann:')) { this._sheet = {type: 'ann-spk', id, section, haName: this._haName(id), back: this._sheet?.type === 'ann-pick' ? this._sheet : null}; return this._render(); }   // a speaker on the Announce page
    if (section === 'teams') { this._sheet = {type: 'team-menu', id, back: this._sheet?.type === 'team' ? this._sheet : null}; return this._render(); }   // a team on the Sports page, or its Schedule row
    if (section === 'cars') { const dev = id.slice(4); this._sheet = {type: 'car-menu', id: dev, haName: (this._registries.devices || []).find(d => d.id === dev)?.name || ''}; return this._render(); }   // a car's card on Vehicles
    const e = this._model.entities[id];
    // Held inside a room, history, camera or light panel: Back returns there. A light, fan or shade held in a room gets its Action Menu
    // with its controls in it (4.1.0), as it does anywhere else.
    const back = this._sheet && ['room', 'history', 'camera', 'light', 'room-cams', 'item'].includes(this._sheet.type) ? this._sheet : null;
    this._sheet = {type: 'item', id, section: section || null, back, haName: this._haName(id)};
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

  /**
   * What the bell and the Alerts page show: active smoke/CO/leak alarms, then device issues this display doesn't ignore. A sensor this
   * display doesn't alert on (257, `safetyIgnored`: a leak sensor in a pond) is `quiet`: still listed on Alerts, never counted by the bell (5.1.3).
   */
  _alerts(issues, now) {
    const all = this._health(now), {active} = splitIgnored(all, this._profile.ignored), {safety, quiet} = splitSafety(issues, this._profile.safetyIgnored);
    return {all, active, safety, quiet, count: safety.length + active.length};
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
  /**
   * Settings → About's Home Assistant card: Supervisor versions and addresses (core/hainfo.js). Admins only, read when
   * About opens and kept for 10 minutes; a refused message (no Supervisor) just leaves its rows out.
   */
  async _loadHaInfo() {
    const conn = this._hass?.connection;
    if (!conn || !this._hass.user?.is_admin || this._haInfoBusy || Date.now() - (this._haInfoAt || 0) < 10 * 60000) return;
    this._haInfoBusy = true;
    try {
      const keys = Object.keys(HA_INFO_MESSAGES), res = await Promise.all(keys.map(k => conn.sendMessagePromise(HA_INFO_MESSAGES[k]).catch(() => null)));
      this._haInfo = Object.fromEntries(keys.map((k, i) => [k, res[i]]));
      this._haInfoAt = Date.now();
      this._render();
    } finally { this._haInfoBusy = false; }
  }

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
    this._findQ = ''; this._findBrowse = null; this._findSel = null; this._findF = null; this._setQ = '';
    this._view = view; this._section = null; this._arrange = null; this._html = null; this._sheet = null;
    if (view === 'calendar') this._loadMonth();
    if (view === 'announce' && this._ann.info) this._ann = {...this._ann, stale: true, result: null, mode: null};   // HA-nnounce's speakers and quiet hours, read again
    if (view === 'alerts') this._loadRepairs();
    if (view === 'settings' && this._profile.locked) this._loadHaInfo();   // locked Settings shows About straight away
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
    if (id === 'show') id = 'rooms';   // Pages & Rooms was split between Layout & Pages and Rooms (punch list 60)
    this._section = SETTINGS_PAGES[id] ? id : null;
    this._setSub = null; this._setInfo = null; this._subTops = {};
    if (this._section === 'about' || this._profile.locked) this._loadHaInfo();
    this._thOpen = null;   // the theme list's groups fold as they first did
    this._sheet = null;
    this._render();
    if (split) return;
    tops().forEach((x, i) => { x.scrollTop = this._section ? 0 : this._setTops?.[i] || 0; });
    view.querySelector(this._section ? '.set-title' : `[data-act=set-open][data-v="${was}"]`)?.focus({preventScroll: true});
  }

  /** 4.1.0: a page inside the open Settings section (SETTINGS_SUBS), or back to the section with null. Each level keeps its scroll. */
  _openSub(id) {
    const pane = () => this.shadowRoot.querySelector(settingsSplit(this._layoutInfo) ? '.set-pane' : '#view');
    const was = this._setSub || '', el = pane();
    if (el) (this._subTops ||= {})[was] = el.scrollTop;
    this._setSub = id && SETTINGS_SUBS[this._section]?.[id] ? id : null;
    this._setInfo = null;
    this._render();
    const now = pane();
    const back = (this._setSub || null) === (subParent(this._section, was) || null) && !!was;   // up a level: where it was; down: the top
    if (now) now.scrollTop = back ? this._subTops?.[this._setSub || ''] || 0 : 0;
    this.shadowRoot.querySelector('.set-title')?.focus?.({preventScroll: true});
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
    const want = this._layoutInfo?.name === 'phone' ? backDepth({view: this._view, sheet: this._sheet, arrange: this._arrange, base: startPage(this._profile), clock: !!this._clock?.tapped, section: this._section, sub: this._setSub}) + (this._setup?.edit ? (this._setup.quick ? setupSteps(this._setup).indexOf(this._setup.step) : 0) + 1 : this._lesson?.again ? 1 : 0) : 0;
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
    const step = backStep({view: this._view, sheet: this._sheet, arrange: this._arrange, base: startPage(this._profile), clock: !!this._clock, section: this._section, sub: this._setSub});
    if (step === 'close-clock') return this._closeClock();
    if (step === 'browse-up') return this._act({dataset: {act: 'bback'}});
    if (step === 'close-sheet') {
      if (this._sheet?.type === 'hapage') { this._healthCache = null; this._loadRepairs(); }
      this._sheet = this._sheet.back || null;
    } else if (step === 'end-arrange') { this._arrange = null; this._html = null; }
    else if (step === 'settings-sub') return this._openSub(subParent(this._section, this._setSub));
    else if (step === 'settings') return this._openSection(null);
    else if (step === 'base') return this._go(startPage(this._profile));
    this._render();
  }

  // Alerts is a page this display can turn off (Settings → Layout & Pages), but it sits apart: directly above Settings.
  // Vehicles is in the navigation only while Home Assistant has a car.
  _tabs() { return enabledPages(this._profile).filter(([k]) => (k !== 'vehicles' || this._model?.cars?.length) && (k !== 'covers' || this._model?.shades) && (k !== 'weather' || this._model?.weather?.length > 0) && (k !== 'sports' || allTeams(this._hass?.states, this._profile).length > 0) && (k !== 'announce' || hasAnnounce(this._hass))); }

  // ── rendering ─────────────────────────────────────────────────────────

  _use24() { return shows24(this._profile, this._haUse24()); }
  _haUse24() {
    const tf = this._hass.locale?.time_format;
    if (tf === '24') return true;
    if (tf === '12') return false;
    const lang = this._hass.locale?.language;   // the language's own habit, worked out once (it's asked on every redraw)
    if (this._h24?.lang !== lang) { let v = false; try { v = !new Intl.DateTimeFormat(lang, {hour: 'numeric'}).resolvedOptions().hour12; } catch { /* not a language this browser knows */ } this._h24 = {lang, v}; }
    return this._h24.v;
  }

  /**
   * Scrolling navigation (phones): keeps the current page's button in view when the page changes, and sizes the indicator from the scroll
   * position. A page out of view that needs attention marks the indicator's end on its side (data-flag).
   */
  _navScroll(rail) {
    const row = rail.querySelector('.navscroll') || rail, ind = rail.querySelector('.navind'), own = row === rail;   // elsewhere the dock itself scrolls (2.26.2)
    if (ind && !row._pgScroll) { row._pgScroll = true; row.addEventListener('scroll', () => this._navInd(row, ind), {passive: true}); row.addEventListener('scrollend', () => this._navInd(row, ind), {passive: true}); }   // scrollend: where a swipe settles (GitHub #61)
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
    return motionState({animations: this._profile.animations, reduced: !!this._rmq?.matches, effects: this._profile.effects !== false, rest: !!this._rest && !this._clock});   // the screen saver keeps its own motion (232)
  }

  /**
   * Performance mode's Rest when idle (232): from the 5 s idle check, and at once on the first touch after. Resting only pauses
   * decoration (data-motion=rest holds CSS animations where they are; the skies and Synthwave's scene stop asking for frames), so waking
   * is immediate, with nothing redrawn, reloaded or restarted from the beginning. Information keeps updating throughout.
   * Clock Mode and the screen saver never rest: they are what shows while nobody is there, and their motion is their own choice.
   */
  _restCheck() {
    const due = !!this._profile && restDue(this._profile, Date.now() - this._lastTouch);
    if (due === !!this._rest) return;
    this._rest = due;
    const pg = this.shadowRoot?.querySelector('.pg');
    if (pg) setData(pg, 'motion', this._motion().mode);
    this._syncSkies(); this._syncScene();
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
    if (file) this._themeFiles.keep(skin);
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
    const issues = findIssues(m, {commonRooms: this._config.common_rooms, evening: isEvening(zHour(now)), now: +now, hidden: id => isHidden(p, 'safety', id)});
    const w = m.weather.find(x => x.id === this._wxId);
    const wa = w && this._hass.states[w.id]?.attributes, shown = list => (wa ? list?.map(f => weatherIn(f, units, wa)) : list), forecast = {daily: shown(this._wx.daily), hourly: shown(this._wx.hourly)};
    const day = forecast.daily?.[0];
    const hours = (forecast.hourly || []).slice(0, 5).map(h => {
      const d = new Date(h.datetime), hr = zHour(d);
      return {label: use24 ? `${hr}:00` : `${hr % 12 || 12}${hr < 12 ? 'a' : 'p'}`, condition: h.condition, temperature: h.temperature};
    });
    return {
      ...this._mxCtx(m, p, +now),
      m, p, now, use24, tabs: this._tabs(), arrange: this._arrange, user: this._hass.user || null, kiosk: !!window.kioskSatellite, kioskName: this._kioskName, ksAlarms: this._ksAlarmsCtx(), events: this._calShown(this._events), tickerEvents: this._feedEvents(), states: this._hass.states,
      timers: p.timersOn === false ? [] : timerList(this._hass.states, this._ksTimers, +now, this._timerHidden()), timerHidden: this._timerHidden(), ksTimers: this._ksTimers || null, sw: this._swGet(),
      services: this._hass.services || {}, carPending: this._carPending || {}, tempUnit: this._hass.config?.unit_system?.temperature, ann: this._ann.info ? {...this._ann, info: this._annInfo()} : this._ann, annInstalled: hasAnnounce(this._hass), annCan: this._annCan(), annTts: this._annTts, annQuiet: (this._registries?.entities || []).find(r => r.platform === 'hannounce' && r.entity_id.startsWith('switch.'))?.entity_id || null, annTargetN: this._ann.info ? this._annTargets().ids.length : 0, hassLang: this._annLang(), country: this._hass.config?.country || '', annSets: this._store.household().announceSets || [], alarms: this._store.household().alarms || [], mediaDir: mediaDir(this._hass.config), alarmPlaces: alarmPlaces(this._hass, this._registries.devices || []),
      favBusy: this._favBusy || null, userName: this._hass.user?.name || '', displayCount: this._sameUserDisplays().length, sharedOk: !!this._sharedOk,   // 4.1.0: the Action Menu's stars and scopes
      tilePage: this._tilePage || 0, scPage: this._scPage || 0, volShow: this._volShow || null, watchCleared: this._store.household().watchCleared || {}, camShortcuts: this._store.household().camShortcuts || {}, tilePhotos: this._store.household().tilePhotos || {},
      protectQ: this._protectQ || '', protectAll: !!this._protectAll, selPlayer: this._selPlayer, cal: {...this._cal, view: cleanCalView(p.calView), ...this._calPage(p)}, calPeople: this._store.household().calPeople || {}, todo: this._todo, forecast, units, autoUse24: this._haUse24(), zones: zoneNames(this._hass), find: this._finder(), findQ: this._findQ, findF: this._findF, findBrowse: this._findBrowse, findSel: this._findSel, displays: this._view === 'settings' ? displayRows(this._store.all(), this._profile.id) : [], dispAsk: this._dispAsk || null, protectPending: this._protectPending || null, protectNote: this._protectNote || null, connected: this._hass.connected !== false, setQ: this._setQ, setSub: this._setSub || null, setInfo: this._setInfo || null, setIndex: this._setIdx?.of === this._profile ? this._setIdx.idx : null, update: updateOffer(this._hass.states, p, !!this._hass.user?.is_admin), updateAny: updateOffer(this._hass.states, p, !!this._hass.user?.is_admin, true), updStatus: updateStatus(this._hass.states), updCheck: this._updCheck || null, haInfo: haInfoRows(this._hass.config?.version, this._haInfo), admin: !!this._hass.user?.is_admin, usage: this._usage, camTick: this._camTick || Math.floor(Date.now() / 10000),
      weather: w ? {entity: w, hi: day?.temperature, lo: day?.templow, hours} : null,
      issues, alerts: this._alerts(issues, +now), devices: this._registries.devices || [],
      mic: micState({kiosk: !!window.kioskSatellite, kioskName: this._kioskName, kioskChecked: this._kioskChecked, devices: this._registries.devices, entities: this._registries.entities, states: this._hass.states, pending: this._micPending}),
      hassUrl: u => (this._hass.hassUrl ? this._hass.hassUrl(u) : u), ringFor: (id, svc) => this._ringInfo(id, svc), homeFam: homeFamCard,
      layout: this._layoutInfo || this._resolve(this._screen()),
      famActor: this._famPicked?.until > +now ? this._famPicked.id || null : null, coin: this._coin || null,
      motion: this._motion(), skinNow: this._skinNow(), thOpen: this._thOpen, themeFile: id => this._themeFiles?.state(id), bday: this._bday(now, m, p),
      alertSource: () => hasAlertSource(this._hass.states, this._registries.entities || []),
      energy: {rates: this._registries.energy || null, hist: this._energyHist || null}, comings: this._comings?.list || null, msg: this._msg || null,
      climateUi: {wait: new Set(this._sendLater.keys()), frame: this._dialDrag ? {id: this._dialDrag.id, ...this._dialDrag.frame} : null},
    };
  }

  /** The Energy card's graph: the last hours of its sensors, loaded at most every five minutes, and only while it's on Home. */
  async _syncEnergy(ctx) {
    const tiles = tilesOn(ctx.p, ctx.layout) && tilesNow(ctx).screens.some(s => s.items.some(x => x.card === 'energy'));
    if (!tiles && (!hasCard(ctx, 'energy') || !showsCard(ctx.p, 'energy'))) return;
    const parts = energyParts(tiles && !ctx.p.energy ? {...ctx.p, energy: 'auto'} : ctx.p, ctx.energy.rates, ctx.states), key = parts.map(r => r.id).join(), now = Date.now(), h = this._energyHist;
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

  /** The News Feed's events (230; the calendar ticker's, 3.0.0): Up next's, or its own calendars' while it has a choice of them; null while it's off. */
  _feedEvents() {
    const f = this._profile?.feed;
    if (!f?.on || f.cats?.calendar === false) return null;
    const own = feedCals(f, this._model?.calendars);
    return tickerEvents(own ? (this._tkEvents || []).filter(e => own.includes(e.calendarId)) : this._calShown(this._events || []));
  }

  /** What the News Feed says now (core/newsfeed.js), from what this render already has. Categories that are off aren't read. */
  _feedNow(ctx) {
    const f = ctx.p.feed, m = ctx.m, on = c => f.cats?.[c] !== false, st = ctx.states;
    const list = on('chores') ? choresListId(m, ctx.p) : null;
    const name = id => ctx.p.aliases?.[id] || m.entities[id]?.name || m.readings?.[id]?.name || st[id]?.attributes?.friendly_name || id;
    const ic = id => (m.entities[id] ? guessIcon(m.entities[id]) : m.readings?.[id] ? guessIcon(m.readings[id]) : 'bulb');
    return feedItems(f, {now: ctx.now, use24: ctx.use24, weather: ctx.weather, weatherIcon, weatherLabel, events: ctx.tickerEvents || [], issues: ctx.issues.filter(i => !(i.entities || []).some(id => (ctx.p.secureIgnored || []).includes(id))),
      states: st, games: on('sports') ? shownGames(st, ctx.p, ctx.now) : [], gameStatus: (g, now) => gameStatus(g, now, {use24: ctx.use24}), sportIcon,
      chores: list ? choreBoard(ctx.todo?.[list] || [], ctx.now, familyPeople(st)) : [], choresList: list, entityName: name, entityIcon: ic, readingText: s => readingText(s, ctx.units || {}).text});
  }

  /** The News Feed along the bottom (230): a crawl, or one item at a time without motion. Never on a phone or a Mini display. */
  _renderTicker(ctx) {
    const root = this.shadowRoot.getElementById('ticker-root'), pg = root.closest('.pg');
    const L = this._layoutInfo || ctx.layout || {}, f = ctx.p.feed;
    const items = f?.on && feedShows(L) && !this._setup && !this._lesson ? this._feedNow(ctx) : [];
    this._feedItemsNow = items;
    if (items.length && !this._crawl) this._crawl = new NewsCrawl(root, pg);
    const shows = items.length ? this._crawl.update(items, {mode: ['on', 'rest'].includes(ctx.motion.mode) ? 'scroll' : 'step', speed: f.speed}) : (this._crawl?.update([]), false);
    pg.toggleAttribute('data-ticker', shows);
    const [dx, dy] = tickerShift(+ctx.now);   // burn-in: the strip shifts a few pixels every few minutes
    root.style.setProperty('--tk-dx', `${dx}px`); root.style.setProperty('--tk-dy', `${dy}px`);
  }

  /** Events from the calendars this display shows (a calendar switched off disappears at once, before the refetch). */
  /**
   * Home Assistant's sidebar (3.1.0, GitHub #18): hidden on this display when Settings → Layout & Pages says so. It's Home Assistant's own
   * "always hidden" (its menu button at the top still opens it), set in this browser the way its frontend sets it, so nothing else changes.
   */
  _sidebarSync(off = false) {
    const h = this._hass;
    if (!h || !('dockedSidebar' in h)) return;
    const want = off ? 'docked' : this._profile?.hideSidebar ? 'always_hidden' : null;
    if (!want || h.dockedSidebar === want || this._sidebarAsked === `${want}|${h.dockedSidebar}`) return;
    this._sidebarAsked = `${want}|${h.dockedSidebar}`;   // once for each change, in case Home Assistant doesn't take it
    this.dispatchEvent(new CustomEvent('hass-dock-sidebar', {detail: {dock: want}, bubbles: true, composed: true}));
  }

  _calShown(events) {
    const off = this._profile?.calendarsOff || [];
    return off.length ? events.filter(e => !off.includes(e.calendarId)) : events;
  }

  /** Clocks, days and calendars follow this display's time zone choice (3.5.0, GitHub #38). */
  // The calendar's day and month are moments at midnight: on a change of zone they're moved to the same date's midnight there.
  _followZone() {
    const before = shownZone(), c = this._cal, days = c && ['at', 'month', 'day'].map(k => (c[k] instanceof Date ? [zYear(c[k]), zMonth(c[k]), zDay(c[k])] : null));
    if (setZone(zoneFor(this._profile?.timeZone, this._hass)) === before || !c) return;
    const [at, month, day] = days.map(x => (x ? zDate(...x) : null));
    this._cal = {...c, ...(at && {at}), ...(month && {month}), ...(day && {day}), events: []};
    if (this._view === 'calendar' && this._model) this._loadMonth();
  }

  _render() {
    if (!this._model || !this.shadowRoot) return;
    this._followZone();
    if (this._carPending && Object.keys(this._carPending).length) this._carCheck();   // before the drag return (item 174)
    if (this._drag) { this._dirty = true; return; }
    if (this._view === 'settings' && this._section === 'find') this._loadUsage();
    if (this._view === 'home') this._comingsCheck();
    if ((this._view === 'announce' || this._section === 'announce' || this._sheet?.type === 'alarms') && hasAnnounce(this._hass)) this._annLoad();
    const ctx = this._ctx(), pg = this.shadowRoot.querySelector('.pg'), p = this._profile;
    this._shape = this._homeShape(this._layoutInfo);
    if (this._sheetFirst(ctx, pg)) return;
    if (this._view === 'home') this._syncEnergy(ctx);
    if (this._statusNews({...ctx, issues: hasService(p, 'security') ? homeIssueList(ctx) : []})) ctx.p = {...p, statusOpen: true};
    const skin = ctx.skinNow.skin;
    this._skinWas = skin;
    setData(pg, 'skin', OVER_FLAT_SKINS.includes(skin) ? 'flat' : skin);   // a seasonal or inspired theme is Flat underneath
    this._syncThemeFile(pg, skin);
    setData(pg, 'theme', !MODE_SKINS.includes(skin) ? 'dark' : modeNow(this._setup?.look || p.theme, this._hass.states, this._hass.themes?.darkMode));   // Auto: by the sun; setup's look question shows its answer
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
    setData(pg, 'popups', 'new');   // popup-styles.js: 3.0's popup look, on every display
    setData(pg, 'phase', phaseOf(zHour(ctx.now)));
    // The device profile, for styles that need to target one combination of system, type and size.
    for (const [k, v] of [['os', p.os], ['device', p.deviceType], ['size', p.deviceSize]]) setData(pg, k, v || null);
    this._layout();
    if (!this._setup && !hasDevice(p) && !this._setupLater) { this._detectHw(); this._setup = startSetup(p, {rooms: ctx.m.rooms, phone: this._layoutInfo.name === 'phone', others: syncChoices(this._store.all(), p.id, deviceMark(), this._store.browserId())}); this._setup.user = this._hass?.user?.name || null; this._setup.mine = this._leftovers(); this._setup = linkedSetup(this._setup, this._askedDisplay()); }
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
    // Weather's button shows the temperature outside in place of its icon (3.1.0), and the icon while there's no temperature.
    const wxT = ctx.weather?.entity?.temperature, outside = Number.isFinite(wxT) ? `${Math.round(wxT)}°` : '';
    const pill = (v, ic) => (v === 'weather' && outside ? `<span class="pill wx-temp num">${outside}</span>` : `<span class="pill">${icon(ic)}</span>`);
    const nav = (v, label, ic) => docking && v === 'settings' ? done : `<button class="navbtn${docking && v !== 'settings' ? ' wiggle' : ''}" ${docking ? (v === 'settings' ? '' : `data-move="page.${v}"`) : `data-act="nav" data-v="${v}"`} ${this._view === v ? 'aria-current="page"' : ''}${v === 'weather' && outside ? ` aria-label="Weather: ${outside} outside"` : ''}>${pill(v, ic)}${label}${v === 'security' && alerts ? '<span class="dot"></span>' : ''}</button>`;
    // Last in the order, as it starts out, the bell sits directly above Settings. It has the usual color when all is well, red while anything needs attention.
    const n = ctx.alerts.count;
    const bell = `<button class="navbtn bell ${n ? 'alerting' : ''}${docking ? ' wiggle' : ''}" ${docking ? 'data-move="page.alerts"' : 'data-act="nav" data-v="alerts"'} ${this._view === 'alerts' ? 'aria-current="page"' : ''} aria-label="${n ? `Alerts: ${n} need${n === 1 ? 's' : ''} attention` : 'Alerts: all clear'}"><span class="pill">${icon('bell')}</span>Alerts</button>`;
    const item = t => (t[0] === 'alerts' ? bell : nav(...t)), bellLast = tabs[tabs.length - 1][0] === 'alerts';
    let rail = `${pgButton(ctx.m, p, tabs, {still: docking})}${(bellLast ? tabs.slice(0, -1) : tabs).map(item).join('')}<div class="spacer"></div>${bellLast ? bell : ''}${nav('settings', 'Settings', 'settings')}`;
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
    rail = numberDock(rail);
    const railEl = this.shadowRoot.querySelector('.rail');
    railEl.dataset.section = 'dock';
    if (railEl._html !== rail) { morph(railEl, rail); railEl._html = rail; }
    setData(pg, 'navscroll', phone && p.navScroll ? '' : null);
    this._navScroll(railEl);
    const html = this._setup ? renderSetup(this._setup, {m: ctx.m, p, detected: this._hw}) : this._lesson ? renderLesson(this._lesson) : this._view === 'settings'
      ? renderSettings({...ctx, section: this._section, household: this._store.household(), synced: this._synced, sync: this._syncInfo(), version: PG_DASH_VERSION, browser: this._browser, detected: this._detected()})
      : haPageOf(p, this._view) ? cardPageView(ctx, haPageOf(p, this._view)) : this._arrange === `page:${this._view}` ? arrangePage(ctx, this._view) : VIEWS[this._view] ? VIEWS[this._view](ctx) : phone ? renderPhoneHome(ctx) : tilesOn(p, this._layoutInfo) ? renderTiles(ctx) : renderHome(ctx);
    if (html !== this._html) {
      morph(this.shadowRoot.getElementById('view'), html); this._html = html;
      fitRoomChips(this.shadowRoot.getElementById('view'));   // whole chips only on room tiles (3.8.1)
      // A phone's shortcut pages drawn anew (back on Home, or turned) open at the page the dots say.
      const sp = this._scPage && this.shadowRoot.querySelector('[data-sc-pages]');
      if (sp && sp.clientWidth && Math.round(sp.scrollLeft / sp.clientWidth) !== this._scPage) sp.scrollLeft = Math.min(this._scPage, sp.children.length - 1) * sp.clientWidth;
    }
    this._renderTicker(ctx);
    fitBigPlayer(this.shadowRoot.getElementById('view'));   // after the News Feed, which takes height from the page (5.0.3)
    if (this._view === 'media') this._mxSignThumbs();   // 5.1: Media Favorites' artwork that Home Assistant serves
    this._renderBday(ctx);
    this._renderSheet(ctx);
    this._mountCameraStreams();
    this._mountHaCards();
    paintBlurs(this.shadowRoot);
    for (const g of this.shadowRoot.querySelectorAll('.tt .an-sec > g')) if (!g.style.animationDelay) g.style.animationDelay = secondsDelay();   // a new seconds hand on the clock tile starts at the real second
    this._watchCamera();
    this._syncSkies();
    pg.toggleAttribute('data-sheet', !!this._sheet);   // the wallpaper pauses under an open panel (its blurred backdrop is costly to redraw)
    pg.toggleAttribute('data-arranging', !!this._arrange);   // lifts toasts above the arranging bar
    const bar = this._sheet?.type === 'ann-pick' ? '' : arrangeBar(ctx),   // moving speakers in the picker: its own Done
    barEl = this.shadowRoot.getElementById('arrange-root');
    if (barEl._html !== bar) { morph(barEl, bar); barEl._html = bar; }
    this._syncBack();
  }

  /**
   * A popup opening or closing (GitHub #17): only the popup is drawn now, so its zoom starts at once and plays without the page being
   * rebuilt under it (on a slow tablet that rebuild took longer than a frame, before the popup moved and again as it closed). The page
   * catches up once the zoom is over; under the popup nothing of it shows, and on the way out what the popup changed lands as it ends.
   * Only for a page already drawn, with nothing else on screen: not the setup questions, the lesson or the screen saver.
   */
  _sheetFirst(ctx, pg) {
    const open = !!this._sheet, was = this._sheetShown;
    this._sheetShown = open;
    if (was === undefined || open === was || this._html == null || this._clock || this._setup || this._lesson) return false;
    if (!zoomsHere(ctx.motion?.mode, ctx.layout?.name) && !open) return false;   // nothing animates on the way out: draw it all now
    this._renderSheet(ctx);
    pg.toggleAttribute('data-sheet', open);
    this._syncBack();
    const ms = open ? ZOOM_IN_MS : ZOOM_OUT_MS;
    this._zoomUntil = Date.now() + ms;
    clearTimeout(this._afterZoom);
    this._afterZoom = setTimeout(() => { this._afterZoom = null; this._render(); }, ms);
    return true;
  }

  /**
   * Home Assistant cards (3.1.0, item 83): each `.ha-host` gets the card its YAML describes, made with Home Assistant's own card helpers
   * (as the live camera and the map are). The editor's preview (`draft`) reads the popup's YAML. A host is rebuilt only when its YAML
   * changes, or when the card asks (`ll-rebuild`, once a custom card's code has loaded). A custom type that isn't installed says so, and
   * shows itself the moment it's defined.
   */
  _mountHaCards() {
    for (const host of this.shadowRoot.querySelectorAll('.ha-host[data-hacard]')) {
      const key = host.dataset.hacard, yaml = key === 'draft' ? (this._sheet?.type === 'hacard-edit' ? this._sheet.shown : null) : haCardOf(this._profile, key)?.yaml;
      if (yaml == null || host._yaml === yaml) continue;
      host._yaml = yaml;
      this._buildHaCard(host, yaml);
    }
  }

  async _buildHaCard(host, yaml) {
    const say = (title, text) => { host.innerHTML = `<div class="ha-msg">${icon('alert')}<div><b>${esc(title)}</b>${esc(text)}</div></div>`; };
    const r = haConfig(yaml);
    if (r.error) return say('This card’s YAML can’t be read', `${r.line ? `Line ${r.line}: ` : ''}${r.error}. Edit the card to fix it.`);
    const tag = haCustomTag(r.config);
    if (tag && !customElements.get(tag)) {
      say(`${r.config.type} isn’t installed`, 'Install it in Home Assistant from Settings → Marketplace, then reload this page. If it is installed, check its name in the type: line.');
      customElements.whenDefined(tag).then(() => { if (host.isConnected && host._yaml === yaml) { host._yaml = null; this._mountHaCards(); } });
      return;
    }
    try {
      const helpers = window.loadCardHelpers ? await window.loadCardHelpers() : null;
      if (!helpers?.createCardElement) throw new Error('Home Assistant card helpers are not available');
      const card = await helpers.createCardElement(r.config);
      if (!host.isConnected || host._yaml !== yaml) return;
      card.hass = this._hass;
      card.addEventListener('ll-rebuild', ev => { ev.stopPropagation(); if (host._yaml === yaml) { host._yaml = null; this._mountHaCards(); } });
      host.replaceChildren(card);
      (this._haEls ||= new Set()).add(card);
    } catch (err) {
      console.warn('PG Dash (Next): Home Assistant card unavailable', err); noteError('Home Assistant card unavailable', err);
      if (host._yaml === yaml) say('This card couldn’t be shown', String(err?.message || err));
    }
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
        const card = await helpers.createCardElement(liveCameraCard(id, !host.closest('#sheet-root')));
        if (!host.isConnected) return;
        card.hass = this._hass;
        host.appendChild(card);
      }).catch(err => { host._failed = true; console.warn('PG Dash (Next): live camera unavailable', err); noteError('live camera unavailable', err); });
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
    const zooms = zoomsHere(ctx.motion?.mode, ctx.layout?.name);
    if (!s) {
      if (root.firstChild && zooms) zoomClose(this._zoom ||= {}, root, key => key && [...this.shadowRoot.querySelectorAll('#view [data-key], .rail [data-key]')].find(x => x.dataset.key === key));
      if (root.firstChild) root.innerHTML = '';
      this._sheetHtml = null; this._mapCard = null; return;
    }
    let html = '';
    if (s.type === 'light' || s.type === 'fan') {
      const e = ctx.m.entities[s.id];
      if (!e) { this._sheet = null; return this._renderSheet(ctx); }
      const inShortcuts = ctx.p.shortcuts.includes(s.id);
      const locked = ctx.p.locked, ids = ctx.p.showIds;
      const pics = e.laundry ? '' : photoChips(ctx, s.id);   // 3.7.1: a device's photo from its panel too
      if (s.type === 'light' && !s.tab) { const t = lightPaneTab(e); if (t) s.tab = t; }   // item 140: keep the tab it opened on
      const asks = (ctx.p.askFirst || []).includes(e.id);   // 176
      html = s.type === 'fan' ? fanSheet(e, ctx.m, s.section, {inShortcuts, locked, ids, skip: heldOutIds(ctx.p, ctx.m), pics, asks}) : lightSheet(e, ctx, s);
    } else if (s.type === 'cover') {
      const e = ctx.m.entities[s.id];
      if (e?.kind !== 'cover') { this._sheet = s.back || null; return this._renderSheet(ctx); }
      html = coverSheet(e, ctx.m, s.section, {locked: ctx.p.locked, ids: ctx.p.showIds, skip: heldOutIds(ctx.p, ctx.m), pics: photoChips(ctx, s.id), asks: ctx.p.confirmSecurity ? 'security' : (ctx.p.askFirst || []).includes(s.id)});
    } else if (s.type === 'found' || s.type === 'find-id' || s.type === 'bug-report' || s.type === 'room-pick' || s.type === 'room-sensor' || s.type === 'contact') {
      html = s.type === 'found' ? foundSheet(ctx, s.id) : s.type === 'find-id' ? findIdSheet(ctx, s.id) : s.type === 'bug-report' ? bugReportSheet(s.text) : s.type === 'room-pick' ? pickRoomSheet({...ctx, admin: !!this._hass.user?.is_admin, move: s.ask ? this._moveInfo(s.id) : null}, s) : s.type === 'room-sensor' ? roomSensorSheet(ctx, s) : contactSheet(ctx, s.id);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone from Home Assistant while it was open
    } else if (s.type === 'laundry' || s.type === 'laundry-add') {
      html = s.type === 'laundry' ? laundrySheet(ctx, s.id, this._laundryInfo(s.id)) : laundryAddSheet(this._laundryCands(), s);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }
    } else if (s.type === 'room') html = roomSheet(ctx, s.room || ctx.p.room, s);
    else if (s.type === 'hidden') html = hiddenSheet(ctx, s.sections || s.section);
    else if (s.type === 'confirm') html = confirmSheet(s);
    else if (s.type === 'protect') html = protectSheet(ctx);
    else if (s.type === 'car' || s.type.startsWith('car-')) {
      // A car's popups: Details, its press-and-hold menu, the map, Climate, Tires and a reading's history. Gone from Home Assistant: back out.
      const draw = {'car-start': carStartSheet, car: carDetailsSheet, 'car-menu': carMenuSheet, 'car-row': carRowMenuSheet, 'car-part': carPartMenuSheet, 'car-map': carMapSheet, 'car-climate': carClimateSheet, 'car-tires': carTiresSheet}[s.type];
      html = s.type === 'car-hist' ? carHistorySheet(ctx, s, this._hist.get(`car|${s.id}|${s.range}`)) : draw ? draw(ctx, s) : '';
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'update-ask') { html = updateAskSheet(ctx); if (!html) { this._sheet = null; return this._renderSheet(ctx); } }
    else if (s.type === 'update-notes') html = updateNotesSheet(ctx, s);
    else if (s.type === 'reset') html = resetSheet(s);
    else if (s.type === 'check') html = checkSheet(this._checkLines());   // 180
    else if (s.type === 'displays') html = displaysSheet(displayRows(this._store.all(), this._profile.id), {ask: this._dispAsk, loc: window.location, admin: !!this._hass.user?.is_admin});   // 182
    else if (s.type === 'export') html = exportSheet(s, {displays: this._store.all(), own: ctx.p.id, can: this._fileSupport()});
    else if (s.type === 'import') html = importSheet(s, {m: ctx.m, p: ctx.p, plan: s.file && this._importPlan(s), skins: SKIN_INFO, layouts: LAYOUT_NAMES});
    else if (s.type === 'camera') {
      html = cameraSheet(ctx, s.id, this._camNow(ctx.m), this._ptzMoving?.until > Date.now() ? this._ptzMoving.id : null);
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }
      if (s.bell) html = html.replace('<div class="cv-body', `${bellBar(s.bell)}${bellButtonsPart(ctx)}<div class="cv-body`);   // 178: someone rang; 179: its buttons
    }
    else if (s.type === 'bell') html = bellSheet(s.bell, bellButtonsPart(ctx));   // 178: a doorbell without a camera
    else if (s.type === 'picker' && s.target === 'bell') html = pickerSheet(ctx.m, ctx.p.doorbell.buttons.filter(id => ctx.m.entities[id]), s.group, s.q, {title: 'Doorbell buttons', note: `Under the doorbell’s camera · <b>${ctx.p.doorbell.buttons.length}</b> of up to ${BELL_MAX} · this display`, source: 'camera'}, ctx.p.showIds);
    else if (s.type === 'alarms') html = alarmsSheet(ctx, s);
    else if (s.type === 'hacards') html = haCardsSheet(ctx);
    else if (s.type === 'fam-item') html = famItemSheet(ctx, s);
    else if (s.type === 'fam-who') html = famWhoSheet(ctx);
    else if (s.type === 'chores') html = choresSheet(ctx, s);
    else if (s.type === 'ann-grp') {
      html = annGroupSheet(ctx, s);
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'ann-spk') {
      html = annSpeakerSheet(ctx, s);
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }   // hidden, or HA-nnounce no longer offers it
    }
    else if (s.type === 'ann-voice') {
      html = annVoiceSheet(ctx, s);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }
      const {key, eng, lang} = voiceSpot(this._annTts.engines || [], s, this._ann.info?.ttsEngine, ctx.hassLang, ctx.country);
      if (eng && !(key in this._annTts.voices)) queueMicrotask(() => this._annVoicesLoad(eng.id, lang));
    }
    else if (s.type === 'ann-pick') {
      html = annPickSheet(ctx, s);
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'ptz-add') {
      html = ptzAddSheet(ctx, s);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'mic') { if (ctx.mic.status === 'none') { this._sheet = null; return this._renderSheet(ctx); } html = micSheet(ctx.mic); }
    else if (s.type === 'alerts') html = alertsSheet(ctx.issues);
    else if (s.type === 'house') html = houseSheet(ctx);   // 217: Tiles' Around the house
    else if (s.type === 'house-playing') html = playingSheet(ctx);
    else if (s.type === 'feed-item') {
      html = feedItemSheet({...ctx, feedItems: this._feedItemsNow}, s.key);
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }   // it left the feed while the menu was open
    }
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
    else if (s.type === 'picker' && s.target === 'camera') html = pickerSheet(ctx.m, camScIds(ctx, s.cam), s.group, s.q, {title: 'Camera favorites', note: `${esc(itemName(ctx.m, s.cam))} · <b>${camScIds(ctx, s.cam).length}</b> of up to ${CAM_SC_MAX} · every display`, source: 'camera'}, ctx.p.showIds);
    else if (s.type === 'picker' && s.target === 'feed') { const ids = ctx.p.feed.devices.map(d => d.id); html = pickerSheet(ctx.m, ids, s.group, s.q, {source: 'feed', title: 'News Feed devices', note: `<b>${ids.length}</b> chosen · each shows only when it’s news: on, open, unlocked or a low battery`}, ctx.p.showIds); }
    else if (s.type === 'picker' && s.target === 'safetymon') html = pickerSheet(ctx.m, ctx.p.safetyIgnored, s.group, s.q, safetyMonPicker(ctx.p), ctx.p.showIds);
    else if (s.type === 'picker' && s.target === 'lightmon') html = pickerSheet(ctx.m, ctx.p.lightsIgnored, s.group, s.q, lightMonPicker(ctx.p), ctx.p.showIds);
    else if (s.type === 'picker' && s.target === 'pgbutton') { const pk = pgPicker(ctx, this._tabs()); html = pickerSheet(ctx.m, pk.chosen, s.group, s.q, pk, ctx.p.showIds); }
    else if (s.type === 'picker') html = s.target === 'clock' ? pickerSheet(ctx.m, clockActions(ctx.p.clock), s.group, s.q, clockPicker(ctx.m, ctx.p), ctx.p.showIds) : pickerSheet(ctx.m, ctx.p.shortcuts, s.group, s.q, null, ctx.p.showIds);
    else if (s.type === 'fav-scope') html = favScopeSheet(ctx);   // 4.1.0
    else if (s.type === 'icon-pick') html = iconSheet(ctx, s, typeof customElements !== 'undefined' && !!customElements.get('ha-icon'));   // item 147
    else if (s.type === 'airvac') html = airvacSheet(ctx, s.id);   // a humidifier or vacuum (item 164)
    else if (s.type === 'homecard') html = homeCardSheet(ctx, s.id);
    else if (s.type === 'tile-card') html = tileCardSheet(ctx, s);
    else if (s.type === 'tile-add') html = tileAddSheet(ctx, s);
    else if (s.type === 'classic-add') html = classicAddSheet(ctx, this._hiddenHomeCards(ctx));
    else if (s.type === 'hacard-edit') html = haEditSheet(ctx, s);
    else if (s.type === 'hacard-menu') html = haMenuSheet(ctx, {...s, ...this._haHomeMove(ctx, s.id)});
    else if (s.type === 'hapage-edit') html = ownPageSheet(ctx, s);
    else if (s.type === 'hacard-copy') html = haCopySheet(ctx, s);
    else if (s.type === 'tile-pop') {
      const e = ctx.m.entities[s.id];
      html = tilePopSheet(ctx, s, e?.kind === 'climate' ? {thermostat: thermostatCard(e, {attrs: ''}, ctx.p.aliases?.[e.id], ctx.climateUi)} : {});
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'addbox') html = addBoxSheet();
    else if (s.type === 'source') html = sourceSheet(ctx, s.which, {page: !!s.page, sub: s.sub || null});
    else if (s.type === 'page') html = pageMenuSheet(ctx, s.page);
    else if (s.type === 'pg-menu') html = pgMenuSheet(ctx, this._tabs());
    else if (s.type === 'lights-on') html = lightsOnSheet(ctx, s);
    else if (s.type === 'secure-on') html = secureOnSheet(ctx, s);
    else if (s.type === 'son-menu') {
      html = secureOnMenu(ctx, s.id);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'lon-menu') {
      html = lightsOnMenu(ctx, s.id);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone from Home Assistant while it was open
    }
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
      html = ctx.m.entities[s.id] ? mediaPickSheet(ctx.m.entities[s.id], s.kind, ctx.p.locked ? null : {list: ctx.mediaFavs || [], add: !!s.fav}) : '';
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }   // switched off while the list was open
    }
    else if (s.type === 'player') {
      const e = ctx.m.entities[s.id];
      if (e?.kind !== 'media') { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone from Home Assistant while it was open
      html = playerSheet(e, ctx);
    }
    else if (s.type === 'artwork') {
      const e = ctx.m.entities[s.id];
      if (!e?.picture) { this._sheet = s.back || null; return this._renderSheet(ctx); }   // the track changed to one without a picture
      html = artworkSheet(e, ctx);
    }
    else if (s.type === 'remote') {
      const e = ctx.m.entities[s.id];
      if (!e?.remote) { this._sheet = s.back || null; return this._renderSheet(ctx); }
      html = remoteSheet(e, ctx);
    }
    else if (s.type === 'players') html = playerPickerSheet(ctx, s);
    // 5.1 Media (src/ui/mediapage.js): Start Media, a TV with no remote, and Media Favorites' picker, Action Menu and pages
    else if (s.type === 'mx-start') html = startMediaSheet(ctx, playerOrder(ctx.m, ctx.p), ctx.mxActiveIds || new Set());
    else if (s.type === 'mx-noremote') {
      if (!ctx.m.entities[s.id]) { this._sheet = null; return this._renderSheet(ctx); }
      html = noRemoteSheet(ctx, ctx.m.entities[s.id]);
    }
    else if (s.type === 'mx-fav') {
      const f = (ctx.mediaFavs || []).find(x => x.id === s.id);
      if (!f) { this._sheet = null; return this._renderSheet(ctx); }
      const targets = favTargets(f, playerOrder(ctx.m, ctx.p), s.checked);
      html = favPlaySheet(ctx, {...s, fav: f}, targets, favPlan(f, targets.filter(t => t.status === 'ok' && s.picked.has(t.e.id)), ctx.m));
    }
    else if (['mx-fav-menu', 'mx-fav-rename', 'mx-fav-art'].includes(s.type)) {
      const list = ctx.mediaFavs || [], at = list.findIndex(x => x.id === s.id), f = list[at];
      if (!f) { this._sheet = null; return this._renderSheet(ctx); }
      html = s.type === 'mx-fav-menu' ? favMenuSheet(ctx, f, at, list.length) : s.type === 'mx-fav-rename' ? favRenameSheet(f) : favArtSheet(f, ctx);
    }
    else if (s.type === 'mx-fav-add') html = favAddSheet(ctx, playerOrder(ctx.m, ctx.p), this._mxShown);
    else if (s.type === 'mx-bitem') {   // an item in the media browser, held: Add to Media Favorites, and Play
      const b = s.back, c = b?.node?.children?.[s.i], pl = b && ctx.m.entities[b.id];
      if (!c || !pl) { this._sheet = b || null; return this._renderSheet(ctx); }
      const via = (pl.copies || []).find(x => x.id === b.via) || {id: b.via, platform: pl.platform, entry: pl.entry};
      const on = !!(ctx.mediaFavs || []).find(f => f.kind === 'media' && f.cid === String(c.media_content_id) && f.platform === via.platform && (f.origin === via.id || (f.entry && f.entry === via.entry)));
      html = `${amHead({ic: icon('music'), title: c.title || 'Untitled', sub: `${(c.media_class || 'media').replace(/_/g, ' ')} · ${pl.name}`})}${amGroup('', amRow('mx-fav-star', on ? 'star' : 'staroff', on ? 'Remove from Media Favorites' : 'Add to Media Favorites', {sub: 'Show this item on your Media page', stay: true, attrs: `data-v="${s.i}"`})
        + (c.can_play ? amRow('bplay', 'play', `Play on ${pl.name}`, {attrs: `data-v="${s.i}"`}) : ''))}${amFoot()}`;
    }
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
    else if (s.type === 'wx-day') { html = wxDaySheet(ctx, s); if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); } }
    else if (s.type === 'ring-find') html = findSheet(ctx);
    else if (s.type === 'person') {
      if (!ctx.m.people.some(x => x.id === s.id)) { this._sheet = null; return this._renderSheet(ctx); }
      html = personSheet(ctx, s.id, s.map);
    }
    else if (s.type === 'item') {
      if (!s.id.startsWith('area.') && !ctx.m.entities[s.id] && !ctx.m.sensors?.[s.id] && !ctx.m.readings?.[s.id] && !ctx.m.ptzItems?.[s.id] && !ctx.m.fxItem?.(s.id) && !ctx.m.sensorItem?.(s.id)) { this._sheet = null; return this._renderSheet(ctx); }
      html = menuSheet(ctx, s);
    } else if (s.type === 'timer') html = timerSheet(ctx, s);
    else if (s.type === 'stopwatch') { html = stopwatchSheet(ctx); this._swFast(); }
    else if (s.type === 'cal-day') html = calDaySheet(ctx, s);
    else if (s.type === 'cal-pick') html = calPickSheet(ctx);
    else if (s.type === 'cal-edit') html = calEditSheet(ctx, s);
    else if (s.type === 'cal-event') {
      html = calEventSheet(ctx, s);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone after a refresh
    }
    else if (s.type === 'room-cams') {   // item 124: several cameras in a room
      html = roomCamsSheet(ctx, s.room);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'room-activity') {
      html = roomActivitySheet(ctx, s, this._hist.get(this._activityKey(s)));
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }   // the room is gone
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
    // A tile's menu: its own rows, then This tile (3.0). 4.1.0: in the Action Menu, This tile is a row under Organization with a page of its own.
    if (s.tile && s.type === 'item') { if (s.sub === 'tile') html = html.replace('<!--am-tile-group-->', tileGroup(ctx, s.tile).replace(/^<div class="actions-list tt-menu"><button[^>]*data-act="state-history"[^]*?<\/button><\/div>/, '').replace('<div class="sect-t tt-grp">This tile</div>', '')); }   // its History is with the menu's controls
    else if (s.tile && !s.sub && !s.renaming) html = withTileGroup(html, tileGroup(ctx, s.tile));
    // 4.1.0: every press-and-hold menu is an Action Menu: the same compact sheet, and a chevron on the older menus' rows that open a page.
    const am = AM_SHEETS.has(s.type) || /class="sheet-h am-head/.test(html);
    if (am && !/class="sheet-h am-head/.test(html)) html = amLegacy(html, ctx.p?.locked ? 'Interface locked' : ctx.admin ? 'Administrator' : 'This display');   // the older menus, grouped as approved
    const fresh = !root.querySelector('.sheet');
    if (fresh) root.innerHTML = '<div class="scrim" data-act="close-sheet"></div><div class="sheet" role="dialog"></div>';
    const sheet = root.querySelector('.sheet');
    // 194: a popup opened from another one gets a Back button at the top left, to the one before; X and a tap outside close them all.
    const ownBack = /data-act="bback"/.test(html);   // the media browser's own Back, a folder up, comes first
    const hasBack = !!s.back || (s.type === 'item' && !!(s.sub || s.renaming));   // an Action Menu's own page (Rename, Move…) goes back to the menu
    if (hasBack && !ownBack) {
      const bk = `<button class="iconbtn sheet-back" data-act="sheet-back" aria-label="Back" data-tip="Back">${icon('arrowl')}</button>`;
      html = /<div class="sheet-h( am-head[^"]*)?">/.test(html) ? html.replace(/<div class="sheet-h( am-head[^"]*)?">/, (x, more) => `<div class="sheet-h${more || ''} has-back">${bk}`) : `<div class="sheet-h has-back sheet-h-bare">${bk}</div>${html}`;
    }
    html = (hasBack || ownBack ? sheetFloatX.replace('<div class="sheet-fx">', `<div class="sheet-fx has-back"><button class="iconbtn" data-act="${ownBack ? 'bback' : 'sheet-back'}" aria-label="Back" tabindex="-1">${icon('back')}</button>`) : sheetFloatX) + html;   // GitHub #41
    if (fresh) sheet.addEventListener('scroll', () => sheetScrolled(sheet), {passive: true});
    sheet.className = `sheet s-${s.type}${am ? ` am-sheet${fresh ? ' am-in' : sheet.classList.contains('am-in') ? ' am-in' : ''}` : ''} ${s.type === 'room' ? 'room-sheet' : s.type === 'browse' ? 'browse-sheet' : s.type === 'weather' ? `wx-sheet${hasService(this._profile, 'weather') ? ' wx-lite' : ''}` : s.type === 'person' || s.type === 'car-map' ? 'person-sheet' : s.type === 'hapage' ? 'hapage-sheet' : s.type === 'mic' ? 'mic-sheet' : s.type === 'more' ? 'more-sheet' : s.type === 'history' || s.type === 'car-hist' ? 'hist-sheet' : ''}${this._view === 'settings' && SETTINGS_SHEETS.has(s.type) ? ' pgs-sheet' : ''}`;
    if (s.type === 'player' && sheet.style.getPropertyValue('--sp-art')) sheet.classList.add('sp-fit');   // 3.10.1: keep the fitted artwork between redraws
    // Item 140: an open popup doesn't get shorter when Home Assistant changes (a light going off, a TV turning off, a list
    // emptying): it keeps the tallest height it has had for this same popup. Anything that changes the popup itself (a tab, Show
    // offline, another device, arranging, the layout) starts over at its own height. Capped by the popup's own max-height.
    const keep = `${ctx.layout?.name}|${ctx.arrange || ''}|${keepKey(s)}`;
    if (fresh || keep !== this._keepKey) { this._keepKey = keep; this._keepH = 0; sheet.style.minHeight = ''; }
    if (html !== this._sheetHtml || !this._keepH) {
      if (html !== this._sheetHtml) { morph(sheet, html); this._sheetHtml = html; fitPlayerSheet(sheet); sheetScrolled(sheet); }
      const h = sheet.offsetHeight;
      if (h > this._keepH) { this._keepH = h; const mx = getComputedStyle(sheet).maxHeight; sheet.style.minHeight = mx && mx !== 'none' ? `min(${h}px, ${mx})` : `${h}px`; }
    }
    if (fresh && zooms) zoomOpen(this._zoom ||= {}, sheet);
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
      console.warn('PG Dash (Next): map unavailable', err); noteError('map unavailable', err);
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
  /** Item 178: a ring on a doorbell this display watches opens its camera over whatever is showing, for a while. */
  _checkBell(before, after) {
    const set = this._profile?.doorbell;
    if (!set?.on || !before || !this._registries) return;
    const bell = ringingBells(set, after, this._finder().registry).filter(b => rang(b.id, before, after)).pop();   // 243: and the custom doorbell
    if (bell) this._ringBell(bell, this._bellCam(bell));
  }
  /** The camera a doorbell shows on this display: the one chosen for it, else its device's, else one in its room (item 178, 243). */
  _bellCam(bell) {
    const m = this._model, cams = (m.cameras || []).map(id => m.entities[id]).filter(Boolean).map(e => ({id: e.id, device: e.device, room: e.room, available: e.available}));
    const areaOf = id => (this._registries?.devices || []).find(d => d.id === id)?.area_id || null;
    return bellCamera(bell, cams, {chosen: chosenBellCam(this._profile.doorbell, bell), areaOf});
  }
  _ringBell(bell, cam) {
    if (this._clock) this._closeClock(false);   // Clock Mode gives way, as to a tap
    try { window.kioskSatellite?.pauseScreensaver?.(true)?.catch?.(() => {}); } catch { /* an older Kiosk Satellite */ }
    const was = this._sheet?.bell ? this._sheet.back : this._sheet;   // another ring: the same place to go back to, the time again
    const ring = {name: bell.name, pinned: false, at: Date.now()};
    this._sheet = cam ? {type: 'camera', id: cam, bell: ring, back: was || null} : {type: 'bell', bell: ring, back: was || null};
    clearTimeout(this._bellTimer);
    this._bellTimer = setTimeout(() => this._bellDone(), (this._profile.doorbell.secs || 60) * 1000);
    this._haptic?.();
    this._render();
  }
  /** The time is up: back where the display was, unless it's pinned. */
  _bellDone() {
    const s = this._sheet;
    if (s?.bell?.pinned) return;
    if (s?.bell) { this._sheet = s.back || null; this._render(); }
    this._bellRelease();
  }
  _bellRelease() {
    clearTimeout(this._bellTimer);
    if (!this._heldNativeAt) try { window.kioskSatellite?.pauseScreensaver?.(false)?.catch?.(() => {}); } catch { /* an older Kiosk Satellite */ }
  }

  /** Item 177: the details for a bug report, redacted (core/bugreport.js). */
  _bugReport() {
    const h = this._hass, p = this._profile, m = this._model, b = this._browser || {}, d = this._detected();
    const names = houseNames({states: h.states, users: [h.user], extra: [...Object.values(m.rooms).map(r => r.name), ...Object.values(m.entities).flatMap(e => [e.name, e.fullName, e.deviceName]),
      ...m.people.map(x => x.name), ...Object.values(this._store.all() || {}).map(x => x?.name), p.name, ...Object.values(p.aliases || {})]});
    return bugReport({version: PG_DASH_VERSION, installed: updateStatus(h.states)?.installed, browser: {...b, webview: b.webview || null}, ua: navigator.userAgent, ha: h.config?.version,
      layout: this._layoutInfo?.name, width: d.width, height: d.height, ratio: d.ratio, zoom: this._layoutInfo?.zoom, theme: `${p.theme} · ${p.skin}`, home: p.homeStyle,
      pages: p.services, kiosk: !!this._hw?.kiosk, states: h.states, names, errors: caughtErrors()});
  }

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
    return resolveLayout({...scr, layout: p.layout, deviceType: p.deviceType, scale: uiScale(p, scr, screen, this._hw?.os === 'computer' ? screenPixels(screen.width, screen.height, window.devicePixelRatio || 1) : null)});
  }

  _layout() {
    const pg = this.shadowRoot?.querySelector('.pg');
    if (!pg || !this._profile) return;
    const scr = this._screen();
    let L = this._resolve(scr);
    // The keyboard shrinking a phone's screen mustn't flip it to a landscape layout mid-word: keep the layout until it closes.
    // Nor move the navigation bar to the side, nor resize what follows the screen's height (3.0.4): the shorter screen is the keyboard's.
    // On a phone, the same width and a much shorter screen is the keyboard even when the focus can't be seen (inside the Home Assistant
    // app the box's focus may land after the resize); turning the phone changes the width.
    const shorter = scr.height < (this._layoutH || 0), sameW = Math.abs(scr.width - (this._layoutW || 0)) < 2;
    // A tablet's too (GitHub #34): a keyboard over half a landscape tablet made it too short for Tiles, and Settings redrew without the box being typed in.
    const touch = this._layoutInfo?.name === 'phone' || this._hw?.os !== 'computer';
    // 3.7.2: a keyboard never turns the screen itself. A phone that reports a turn in two steps (the width, then the height) looked like
    // a keyboard on the second, and kept its portrait height: cut off at the bottom, with a part that wouldn't scroll.
    // A turn counts for a moment after the orientation changes, while the window catches up in steps.
    const orient = screenOrient();
    if (this._orient && orient !== this._orient) this._turnedAt = Date.now();
    const turned = Date.now() - (this._turnedAt || 0) < 1500;
    const kb = !!this._layoutInfo && !turned && shorter && (this._typing() || (touch && sameW && scr.height < this._layoutH * 0.85));
    if (kb) L = this._layoutInfo;   // the keyboard changes nothing: same layout, same size, so nothing redraws under the finger
    else if (this._layoutInfo && L.name !== this._layoutInfo.name && this._typing()) L = {...L, name: this._layoutInfo.name, tiny: this._layoutInfo.tiny};
    if (!kb) { this._layoutH = scr.height; this._layoutW = scr.width; this._layoutWide = L.width > L.height; this._orient = orient; }
    // 190: what the keyboard covers, so a popup with a text box (Rename, search) moves up above it instead of sitting under it.
    const kbH = kb ? Math.max(0, Math.round(this._layoutH - scr.height)) : 0;
    pg.toggleAttribute('data-kb', kbH > 0);
    pg.style.setProperty('--kb', `${kbH}px`);
    if (kbH && kbH !== this._kbH) requestAnimationFrame(() => this.shadowRoot?.activeElement?.scrollIntoView?.({block: 'nearest'}));
    this._kbH = kbH;
    pg.toggleAttribute('data-edge-top', scr.top < 1);   // no Home Assistant header above: keep clear of the status bar and notch
    pg.style.setProperty('--pg-h', `${Math.round(kb ? this._layoutH : scr.height)}px`);
    pg.style.setProperty('--z', L.zoom);
    setData(pg, 'layout', L.name);
    const dock = dockOf(this._profile, L.name, kb ? this._layoutWide : L.width > L.height);
    setData(pg, 'dock', dock);
    L.dock = dock;   // 4.1.0: Settings asks how much width the navigation leaves it (settingsRoom)
    pg.toggleAttribute('data-bar', dock === 'top' || dock === 'bottom');   // the navigation lies flat; otherwise it's a column at one side
    pg.toggleAttribute('data-tiny', L.tiny);
    setData(pg, 'density', densityFor(this._profile, L));
    const changed = !this._layoutInfo || ['name', 'width', 'height', 'zoom', 'dock'].some(k => this._layoutInfo[k] !== L[k]);
    this._layoutInfo = L;
    if (changed) { this._scene?.sync(); for (const s of this._skies || []) s.sync(); }
    if (changed && this._view === 'settings' && this._model && !this._inLayout) { this._inLayout = true; this._render(); this._inLayout = false; }
    // Home redraws once the window settles when its shape changes (3.1.0): Tiles ⇄ Classic, or the tile grid. It waited for the next state change.
    if (changed && this._view === 'home' && this._model && this._homeShape(L) !== this._shape) {
      clearTimeout(this._shapeT);
      this._shapeT = setTimeout(() => { if (this._view === 'home' && this._homeShape(this._layoutInfo) !== this._shape) this._render(); }, 150);
    }
  }

  /** What Home's markup depends on in the layout: Classic, or the tile grid and its arrangement. */
  _homeShape(L) {
    if (!L || this._view !== 'home') return '';
    if (L.name === 'phone' || !tilesOn(this._profile, L)) return `c:${L.name}`;
    const {grid, cls} = tileLayout(L, dockOf(this._profile, L.name, L.width > L.height), cleanTiles(this._profile.tiles).space);
    return `t:${grid.cols}x${grid.rows}:${cls}`;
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
    // Then the update entity rereads it (after a refresh too: the integration may update it only on its next poll), and Check now
    // waits for it to change, up to 8 s, in place of a fixed 1.5 s that was often too soon (3.7.3).
    if (!failed) try { await this._hass.callService('homeassistant', 'update_entity', {entity_id: u.id}); } catch (err) { if (!refreshed) failed = err?.message || String(err); }
    if (!failed) {
      const before = this._hass.states[u.id]?.attributes?.latest_version;
      for (let i = 0; i < 16; i++) {
        await new Promise(r => setTimeout(r, 500));
        const now = updateStatus(this._hass.states);
        if (now?.ready || this._hass.states[u.id]?.attributes?.latest_version !== before) break;
      }
    }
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

  /**
   * 4.1.0: one star's change, the same for every list: add or remove `id`, and nothing else. Home's Favorites are this display's
   * (`scope` 'home'); 'cam:<camera>' is that camera's favorites, shared by every display and changed only by an administrator. Nothing
   * runs, nothing else on the list moves, a full list refuses. The notice comes once the change is kept, and says where (this display
   * only, while Home Assistant hasn't got it yet); Undo is the opposite change on the list as it is then.
   */
  async _fav(scope, id, on, at = null) {
    const key = `${scope}|${id}`, m = this._model, cam = scope.startsWith('cam:') ? scope.slice(4) : null;
    if ((this._favBusy ||= new Set()).has(key) || !id) return;   // a second tap while the first is still being saved
    if (this._profile.locked) return this._toast('Interface lock is on: Favorites can’t be changed here', 'lock');
    if (cam && !this._hass.user?.is_admin) return this._toast('Only an administrator can change a camera’s favorites', 'lock');
    if (cam && !m.entities[cam]) return;
    if (!cam && on && !favEligible(m, id, this._profile.shortcuts) && !(this._hass.states[id] && !m.entities[id])) return;
    const list = cam ? camScIds(this._ctx(), cam) : this._profile.shortcuts || [], max = cam ? CAM_SC_MAX : FAV_MAX;
    const r = favApply(list, id, on, {max, at});
    if (r.full) { this._haptic(); return this._toast(favFullText(max), 'alert'); }
    if (!r.changed) return this._render();
    const name = itemName(m, id, this._hass.states), undo = favUndo(list, id, on);
    this._favBusy.add(key); this._haptic();
    let res;
    try {
      if (cam) res = {synced: await this._store.setCamShortcuts(cam, r.list)};
      else {
        // One Home Assistant hides has to be read before it can be a favorite: it's added by hand, in no room.
        if (on && !m.entities[id] && !m.fxItem?.(id) && !this._profile.placed[id] && this._hass.states[id]) await this._save({placed: {...this._profile.placed, [id]: ''}});
        res = await this._save({shortcuts: favApply(this._profile.shortcuts || [], id, on, {max, at}).list});
      }
    } catch (err) { res = {failed: err}; } finally { this._favBusy.delete(key); }
    this._render();
    if (res?.superseded) return;
    if (res?.failed) return this._toast(`${name} couldn’t be ${on ? 'added to' : 'removed from'} Favorites. Try again.`, 'alert');
    const where = cam ? 'Shared camera favorites' : res?.synced ? 'This display' : 'Saved on this display · sync pending';
    return this._toast(`${name} ${on ? 'added to' : 'removed from'} Favorites · ${where}`, 'star', () => this._fav(scope, id, undo.on, undo.at));
  }

  /** This login's displays (not deleted ones): what *Every display signed in as …* reaches. Other people's logins keep their own. */
  _sameUserDisplays() {
    return Object.values(this._store?.all?.() || {}).filter(p => p?.id && p.name !== 'Deleted display');   // forget() leaves that name on a deleted one
  }

  _toast(msg, ic = 'check', undo, ms, label = 'Undo') {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `${icon(ic)}<span>${esc(msg)}</span>${undo ? `<button>${esc(label)}</button>` : ''}`;
    this.shadowRoot.getElementById('toasts').append(t);
    const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 300); };
    if (undo) t.querySelector('button').onclick = () => { undo(); kill(); };
    setTimeout(kill, ms || (undo ? 4500 : 2600));
    return kill;   // to take it away sooner (an upload that's finished)
  }

  _haptic() { try { navigator.vibrate?.(8); } catch { /* not supported */ } }

  /**
   * 4.1.0: the short label over an icon-only button (`data-tip`): the star's *Add to Favorites*, Close, Back, a swatch's color. On
   * hover after a moment and on keyboard focus; never from a finger, so a tap on the star just stars. It sits above the button, or
   * below near the top, inside the card's own box whatever zoom the layout uses.
   */
  _bindTips(r) {
    let wait = 0, on = null, down = null;   // down: where the last press was; a tap's re-drawn button under it doesn't bring the label back
    const tip = () => r.getElementById('am-tip');
    const hide = () => { clearTimeout(wait); on = null; const t = tip(); if (t) t.hidden = true; };
    const show = el => {
      hide(); on = el;
      wait = setTimeout(() => {
        const t = tip();
        if (!t || !el.isConnected || on !== el) return;
        t.textContent = el.dataset.tip; t.hidden = false; t.style.left = '0px'; t.style.top = '0px';
        const base = t.getBoundingClientRect(), z = this._layoutInfo?.zoom || 1, r = el.getBoundingClientRect(), w = base.width, h = base.height;
        let x = Math.max(8, Math.min(innerWidth - w - 8, r.left + (r.width - w) / 2)), y = r.top - h - 8;
        if (y < 8) y = r.bottom + 8;
        t.style.left = `${(x - base.left) / z}px`; t.style.top = `${(y - base.top) / z}px`;
      }, 250);
    };
    r.addEventListener('pointerover', ev => { const el = ev.target.closest?.('[data-tip]'); if (el && el !== on && ev.pointerType !== 'touch' && !down) show(el); });
    r.addEventListener('pointermove', ev => {
      if (!down || Math.hypot(ev.clientX - down[0], ev.clientY - down[1]) <= 8) return;
      down = null;
      const el = ev.target.closest?.('[data-tip]');
      if (el && el !== on && ev.pointerType !== 'touch') show(el);
    });
    r.addEventListener('pointerout', ev => { if (on && !on.contains(ev.relatedTarget)) hide(); });
    r.addEventListener('focusin', ev => { const el = ev.target.closest?.('[data-tip]'); if (el && !down && el.matches(':focus-visible')) show(el); });
    r.addEventListener('keydown', () => { down = null; }, true);
    r.addEventListener('focusout', hide);
    r.addEventListener('pointerdown', ev => { down = [ev.clientX, ev.clientY]; hide(); });
    r.addEventListener('scroll', hide, true);
    this._tipHide = hide;
  }

  /** 4.1.0: while a color is being picked, the wheel's marker, the Hue and Saturation bars and their numbers follow, before anything is sent. */
  _amColor(h, s, bars = true) {
    const root = this.shadowRoot, mk = root.querySelector('[data-wheel] .am-mark'), a = h * Math.PI / 180;
    if (mk) { mk.style.left = `${50 + Math.cos(a) * s / 2}%`; mk.style.top = `${50 + Math.sin(a) * s / 2}%`; mk.style.background = `hsl(${h},100%,${100 - s / 2}%)`; }
    const hl = root.querySelector('[data-am-hue]'), sl = root.querySelector('[data-am-sat]');
    if (hl) hl.textContent = `${h}°`;
    if (sl) sl.textContent = `${s}%`;
    root.querySelector('[data-am-preview]')?.style.setProperty('--c', `hsl(${h},100%,${100 - s / 2}%)`);
    if (!bars) return;
    for (const c of root.querySelectorAll('[data-cpick]')) { c.style.setProperty('--h', h); c.style.setProperty('--v', (c.dataset.cpick === 'hue' ? h / 360 : s / 100).toFixed(3)); }
  }

  /** 4.1.0: an Action Menu slider or color bar stepped from the keyboard (arrows, Page Up and Down, Home and End), one command each. */
  /** A unit slider's value, snapped to its step and kept inside its range. */
  _amSnap(g, raw) {
    const v = Math.round((raw - g.min) / g.ustep) * g.ustep + g.min;
    return Math.round(Math.min(g.max, Math.max(g.min, v)) * 1000) / 1000;
  }
  _amUnitText(e, unit, val) {
    if (unit === 'kelvin') return `${Math.round(val)} K`;
    const shown = e?.show && e.show !== e.unit ? convertTemp(val, e.unit, e.show) : val;
    return `${Number.isInteger(shown) ? shown : Math.round(shown * 10) / 10}°${e?.show || e?.unit || ''}`;
  }
  /** Sends a unit slider's value: a light's white through Kelvin (and its Ask first); a setpoint as the card's − and + do, kept apart from the other. */
  _amUnitSet(e, unit, w, val) {
    if (!e) return;
    if (unit === 'kelvin') return this._act({dataset: {act: 'kelvin', id: e.id, k: String(Math.round(val))}});
    const gap = setpointGap(e);
    const v = w === 'low' && e.high != null ? Math.min(val, e.high - gap) : w === 'high' && e.low != null ? Math.max(val, e.low + gap) : val;
    this._setpointLater(e.id, {[w || 'target']: v});
    this._render();
  }

  _amKey(ev) {
    const el = ev.target, k = ev.key, up = /^(ArrowUp|ArrowRight|PageUp)$/.test(k), dn = /^(ArrowDown|ArrowLeft|PageDown)$/.test(k);
    if (!up && !dn && k !== 'Home' && k !== 'End') return false;
    ev.preventDefault();
    if (el.matches('[data-cpick]')) {
      const e = this._model.entities[el.dataset.id], hue = el.dataset.cpick === 'hue', now = hue ? +el.dataset.h : +el.dataset.s, big = /Page/.test(k) ? 4 : 1;
      if (!e) return true;
      const next = k === 'Home' ? 0 : k === 'End' ? (hue ? 359 : 100) : hue ? (now + (up ? 5 : -5) * big + 360) % 360 : Math.max(0, Math.min(100, now + (up ? 5 : -5) * big));
      this._setColor(e, hue ? next : +el.dataset.h, hue ? +el.dataset.s : next);
      return true;
    }
    const e = this._model.entities[el.dataset.vs];
    if (!e) return true;
    if (el.dataset.unit) {   // kelvin or degrees: a step each press, ten with Page Up and Down
      const g = {min: +el.dataset.min, max: +el.dataset.max, ustep: +el.dataset.step || 1}, now = +el.getAttribute('aria-valuenow');
      const val = k === 'Home' ? g.min : k === 'End' ? g.max : this._amSnap(g, now + (up ? 1 : -1) * g.ustep * (/Page/.test(k) ? 10 : 1));
      this._amUnitSet(e, el.dataset.unit, el.dataset.w || null, val);
      return true;
    }
    const step = +el.dataset.step || 5, now = +el.getAttribute('aria-valuenow') || 0;
    const pct = k === 'Home' ? 0 : k === 'End' ? 100 : Math.max(0, Math.min(100, now + (up ? step : -step) * (/Page/.test(k) ? 2 : 1)));
    if (e.kind === 'fan') { const st = pct ? Math.max(1, Math.ceil(pct / 100 * e.speeds)) : 0; this._act({dataset: {act: 'fan-speed', id: e.id, v: String(st)}}); }
    else if (e.kind === 'cover') this._setCover(e, pct);
    else this._act({dataset: {act: 'level', id: e.id, v: String(pct)}});
    return true;
  }

  // ── Announcements (3.0): HA-nnounce's interfaces, as its own card uses them (src/core/announce.js) ──

  /** What this browser can send: 'voice', or why only text ('insecure', 'nomic'). */
  // ── Alarms (3.0, src/core/alarms.js): Home Assistant automations written by an administrator, listed for every display ──

  _alarmOpen(draft = null, edit = null) {
    this._alarmRecStop(false);
    this._sheet = draft ? {type: 'alarms', draft, edit} : {type: 'alarms'};
    if (!draft && this._ksAl) this._ksAl.at = 0;   // the tablets' alarms are read again each time the list opens
    this._render();
  }
  // Kiosk Satellite's own alarms (item 169, src/core/ksalarms.js): read through each kiosk's alarm_list action while the Alarms list
  // is open (again after a minute, and after a skip), skipped one alarm at a time through alarm_skip. Any user may call them.
  _ksAlarmsCtx() {
    const s = this._sheet;
    if (s?.type !== 'alarms' || s.draft) return null;
    const kiosks = ksAlarmKiosks(this._hass?.services, this._kioskName);
    if (!kiosks.length) return null;
    this._ksLoad(kiosks);
    return {kiosks, by: this._ksAl.by, busy: this._ksAl.busy || null};
  }
  _ksLoad(kiosks, force = false) {
    const k = this._ksAl ||= {by: {}, at: 0};
    if (!force && Date.now() - k.at < 60e3) return;
    k.at = Date.now();
    for (const t of kiosks) {
      k.by[t.node] = {...k.by[t.node], loading: true};
      this._hass.connection.sendMessagePromise(ksListMessage(t.node))
        .then(res => { k.by[t.node] = {alarms: ksAlarmsFrom(res)}; }, () => { k.by[t.node] = {alarms: k.by[t.node]?.alarms || null, error: true}; })
        .then(() => { if (this._sheet?.type === 'alarms') this._render(); });
    }
  }
  async _ksSkip(node, id) {
    const k = this._ksAl, list = k?.by[node]?.alarms, a = list?.find(x => x.id === id);
    if (!a || k.busy) return;
    k.busy = `${node}/${id}`;
    this._render();
    try {
      const got = ksAlarmFrom((await this._hass.connection.sendMessagePromise(ksSkipMessage(node, id)))?.response);
      if (got) k.by[node] = {...k.by[node], alarms: list.map(x => (x.id === id ? got : x))};
      this._toast(`Skipped ${a.label || 'the alarm'} at ${alarmTime(a.time, this._use24())}`, 'check');
    } catch (e) {
      this._toast(`Couldn’t skip it · ${e?.message || e?.error?.message || 'the tablet didn’t answer'}`, 'alert');
    }
    k.busy = null;
    this._ksLoad(ksAlarmKiosks(this._hass?.services, this._kioskName), true);
    this._render();
  }
  _alarmDraft(id = null) {
    const a = id ? (this._store.household().alarms || []).find(x => x.id === id) : null;
    return a ? {...a, days: [...a.days], speakers: [...a.speakers], sats: [...a.sats], phones: [...a.phones]}
      : {time: alarmStartTime(zHour(new Date()), zMinute(new Date())), name: '', days: [1, 2, 3, 4, 5], person: this._profile.person || null, speakers: [], sats: [], phones: [], chime: null, repeat: 1, voice: null, say: 'time', message: '', sound: null};
  }
  /** A recording the alarm no longer plays: taken out of the media folder. A failure leaves it there, harmless. */
  _alarmSoundGone(sound) { this._hass.connection.sendMessagePromise({type: 'media_source/local_source/remove', media_content_id: alarmSoundId(sound)}).catch(() => {}); }
  /** Records the alarm's message (3.1.0): until Stop or ALARM_REC_MAX seconds. It's kept in the form until the alarm is saved. */
  async _alarmRec() {
    const s = this._sheet;
    if (s?.type !== 'alarms' || !s.draft || s.rec?.on || this._annCan() !== 'voice') return;
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}}); } catch (e) {
      this._sheet = {...this._sheet, rec: {...this._sheet.rec, denied: e?.name === 'NotAllowedError' || e?.name === 'SecurityError'}, error: e?.name === 'NotAllowedError' ? null : 'The microphone didn’t start. Check that one is connected and not in use.'};
      return this._render();
    }
    const fmt = recType(t => MediaRecorder.isTypeSupported(t)), chunks = [];
    let rec;
    try { rec = new MediaRecorder(stream, fmt.type ? {mimeType: fmt.type} : undefined); } catch { rec = new MediaRecorder(stream); }
    const r = {start: Date.now(), rec, stream, keep: false};
    rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
    rec.onstop = () => {
      stream.getTracks().forEach(x => x.stop());
      clearInterval(r.tick);
      if (!r.keep || this._sheet?.type !== 'alarms' || !chunks.length) return;
      const blob = new Blob(chunks, {type: (rec.mimeType || fmt.type || 'audio/webm').split(';')[0]});
      if (this._sheet.rec?.url) URL.revokeObjectURL(this._sheet.rec.url);
      this._sheet = {...this._sheet, rec: {blob, url: URL.createObjectURL(blob), ext: fmt.ext}};
      this._render();
    };
    r.tick = setInterval(() => {
      const left = ALARM_REC_MAX - (Date.now() - r.start) / 1000, el = this.shadowRoot.querySelector('[data-alarm-left]');
      if (left <= 0 || this._sheet?.type !== 'alarms') return this._alarmRecStop(left <= 0);
      if (el) el.textContent = `${Math.ceil(left)} s left`;
    }, 250);
    rec.start(250);
    this._alarmRecorder = r;
    this._sheet = {...this._sheet, rec: {on: true, left: ALARM_REC_MAX}, error: null};
    this._haptic();
    this._render();
  }
  _alarmRecStop(keep) {
    const r = this._alarmRecorder;
    if (!r) return;
    this._alarmRecorder = null;
    r.keep = keep;
    if (!keep && this._sheet?.type === 'alarms' && this._sheet.rec?.on) this._sheet = {...this._sheet, rec: null};
    try { if (r.rec.state !== 'inactive') r.rec.stop(); else r.rec.onstop(); } catch { r.stream.getTracks().forEach(x => x.stop()); clearInterval(r.tick); }
  }
  /** Plays the new recording here, or the saved one from Home Assistant. */
  async _alarmRecPlay() {
    const s = this._sheet;
    let url = s?.rec?.url;
    if (!url && s?.draft?.sound) { try { url = (await this._hass.connection.sendMessagePromise({type: 'media_source/resolve_media', media_content_id: alarmSoundId(s.draft.sound)})).url; url = this._hass.hassUrl ? this._hass.hassUrl(url) : url; } catch { /* it's gone */ } }
    if (!url) return this._toast('That recording isn’t there any more · record it again', 'alert');
    try { this._alarmAudio?.pause(); this._alarmAudio = new Audio(url); await this._alarmAudio.play(); } catch { this._toast('It didn’t play on this display', 'alert'); }
  }
  /** Saves an alarm: its automation first (so a failure leaves the list as it was), then the household's list. Admins only. */
  async _alarmSave() {
    const s = this._sheet;
    if (!s?.draft || s.busy || !this._hass.user?.is_admin) return;
    const id = s.edit || Date.now().toString(36), rec = s.rec?.blob ? s.rec : null;
    let a = cleanAlarm({...s.draft, id, on: true, sound: s.rec?.cleared ? null : s.draft.sound});
    if (!a || !alarmRings(a)) { this._sheet = {...s, error: 'Choose a time and at least one place for it to ring.'}; return this._render(); }
    if (!alarmSays(a, !!rec)) { this._sheet = {...s, error: a.say === 'text' ? 'Type the message first.' : 'Record the message first.'}; return this._render(); }
    this._sheet = {...s, busy: true, error: null};
    this._render();
    const old = (this._store.household().alarms || []).find(x => x.id === id)?.sound || null;
    try {
      // A new recording goes into Home Assistant's media folder first, under a new name (so nothing plays an old copy).
      if (a.say === 'rec' && rec) {
        const dir = mediaDir(this._hass.config), name = alarmSoundName(id, rec.ext), body = new FormData();
        if (!dir) throw new Error('Home Assistant has no media folder to keep the recording in');
        body.append('media_content_id', 'media-source://media_source/local');
        body.append('file', new File([rec.blob], name, {type: rec.blob.type || 'audio/webm'}));
        const r = await this._hass.fetchWithAuth('/api/media_source/local_source/upload', {method: 'POST', body});
        if (!r.ok) throw new Error(`the recording wasn’t saved (${r.status})`);
        a = {...a, sound: {name, dir}};
      }
      await this._hass.callApi('POST', `config/automation/config/${alarmAutoId(a)}`, alarmAutomation(a, {use24: this._use24()}));
      const list = this._store.household().alarms || [];
      await this._store.setAlarms(s.edit ? list.map(x => (x.id === a.id ? a : x)) : [...list, a]);
      if (old && (a.say !== 'rec' || a.sound?.name !== old.name)) this._alarmSoundGone(old);   // the recording it no longer plays
      const ent = alarmEntity(a, this._hass.states);
      if (ent && this._hass.states[ent].state === 'off') await this._hass.callService('automation', 'turn_on', {entity_id: ent}).catch(() => {});
      this._toast(`Alarm set for ${alarmTime(a.time, this._use24())}`, 'bell');
      this._sheet = {type: 'alarms'};
    } catch (e) {
      this._sheet = {...this._sheet, busy: false, error: `Home Assistant didn’t save it: ${e?.body?.message || e?.message || e?.error || 'no answer'}`};
    }
    this._render();
  }
  /** Switches an alarm on or off for everyone: its automation, and the list. */
  async _alarmToggle(id) {
    const list = this._store.household().alarms || [], a = list.find(x => x.id === id);
    if (!a || !this._hass.user?.is_admin) return;
    const on = !alarmOn(a, this._hass.states), ent = alarmEntity(a, this._hass.states);
    if (ent) await this._call([{domain: 'automation', service: on ? 'turn_on' : 'turn_off', data: {entity_id: ent}}]);
    await this._store.setAlarms(list.map(x => (x.id === id ? {...x, on} : x)));
    this._haptic();
    this._render();
  }
  /** Delete asks once more (the button changes), then removes the automation and the alarm. */
  async _alarmDelete(id) {
    const s = this._sheet;
    if (!this._hass.user?.is_admin) return;
    if (!s.sure) { this._sheet = {...s, sure: true, error: 'Tap Delete again to delete this alarm on every display.'}; return this._render(); }
    const list = this._store.household().alarms || [], a = list.find(x => x.id === id);
    if (!a) return this._alarmOpen();
    try { await this._hass.callApi('DELETE', `config/automation/config/${alarmAutoId(a)}`); } catch (e) {
      if (alarmEntity(a, this._hass.states)) { this._sheet = {...s, sure: false, error: `Home Assistant didn’t delete it: ${e?.body?.message || e?.message || 'no answer'}`}; return this._render(); }
    }
    await this._store.setAlarms(list.filter(x => x.id !== id));
    if (a.sound) this._alarmSoundGone(a.sound);
    this._toast(`${a.name || 'Alarm'} deleted`, 'trash');
    this._alarmOpen();
  }

  // ── Family (3.1.0, src/core/family.js): who did what goes in each to-do item's description; chores are one automation ──

  /** Runs `go(person)` with who's acting, asking Who's this? first on a shared display. A list without notes records no name, so it never asks. */
  _famAs(list, go) {
    if (!(this._model.entities[list]?.features & TODO_NOTE)) return go(null, false);
    const people = famInfo(this._ctx()).people;
    const who = actorNow({mode: this._profile.familyWho, phone: this._layoutInfo?.name === 'phone', people, userId: this._hass.user?.id, picked: this._famPicked});
    if (who !== undefined) { if (this._famPicked?.until > Date.now()) this._famPicked = {...this._famPicked, until: Date.now() + ACTOR_MS}; return go(who, true); }
    this._sheet = {type: 'fam-who', go, back: this._sheet};
    this._render();
  }
  _famItem(list, uid) { return (this._todo[list] || []).find(i => i.uid === uid) || null; }
  _famTick(list, uid) {
    const item = this._famItem(list, uid);
    if (!item) return;
    this._famAs(list, (who, note) => {
      this._haptic();
      this._call(familyTickCalls(list, item, {who, note}));
      this._todo = {...this._todo, [list]: this._todo[list].map(i => (i === item ? {...i, status: i.status === 'completed' ? 'needs_action' : 'completed'} : i))};
      this._render();
    });
  }
  /** The chores editor: its chores are read back from the automation, so any administrator's display has the same list. */
  async _choresOpen() {
    this._sheet = {type: 'chores', chores: this._sheet?.type === 'chores' ? this._sheet.chores : null, loading: true};
    this._render();
    if (!this._hass.user?.is_admin) return;
    let chores = [];
    try { chores = choresFrom(await this._hass.callApi('GET', `config/automation/config/${CHORES_AUTO_ID}`)); } catch { /* none yet */ }
    if (this._sheet?.type === 'chores') { this._sheet = {type: 'chores', chores}; this._render(); }
  }
  async _choresWrite(chores, after) {
    const s = this._sheet, info = famInfo(this._ctx()), list = info.chores;
    if (!list || !this._hass.user?.is_admin) return;
    this._sheet = {...s, busy: true, error: null};
    this._render();
    try {
      if (chores.length) {
        await this._hass.callApi('POST', `config/automation/config/${CHORES_AUTO_ID}`, choresAutomation(chores, {list, people: info.people, timed: !!(this._model.entities[list]?.features & TODO_DUE_TIME)}));
        // Today's chores go on the list now: the automation runs once (it skips any already there). Its entity can take a moment to appear.
        for (let i = 0; i < 10; i++) {
          const ent = Object.keys(this._hass.states).find(k => k.startsWith('automation.') && this._hass.states[k].attributes?.id === CHORES_AUTO_ID);
          if (ent) { if (this._hass.states[ent].state === 'off') await this._hass.callService('automation', 'turn_on', {entity_id: ent}).catch(() => {}); await this._hass.callService('automation', 'trigger', {entity_id: ent, skip_condition: true}).catch(() => {}); break; }
          await new Promise(ok => setTimeout(ok, 500));
        }
      } else await this._hass.callApi('DELETE', `config/automation/config/${CHORES_AUTO_ID}`).catch(() => {});
      this._toast(after, 'check');
      this._sheet = {type: 'chores', chores};
    } catch (e) {
      this._sheet = {...this._sheet, busy: false, error: `Home Assistant didn’t save it: ${e?.body?.message || e?.message || e?.error || 'no answer'}`};
    }
    this._render();
  }
  _choreSave() {
    const s = this._sheet, c = cleanChore({...s.draft, id: s.edit || Date.now().toString(36)});
    if (!c) { this._sheet = {...s, error: 'Give it a name and at least one day.'}; return this._render(); }
    const list = cleanChores(s.chores || []);
    return this._choresWrite(s.edit ? list.map(x => (x.id === c.id ? c : x)) : [...list, c], s.edit ? `${c.name} changed` : `${c.name} added`);
  }
  _choreDelete(id) {
    const s = this._sheet;
    if (!s.sure) { this._sheet = {...s, sure: true}; return this._render(); }
    const c = (s.chores || []).find(x => x.id === id);
    return this._choresWrite(cleanChores(s.chores).filter(x => x.id !== id), `${c?.name || 'Chore'} deleted`);
  }
  /** Makes a Local To-do list called Chores (administrators), through Home Assistant's integration setup. */
  async _famMakeList() {
    const s = this._sheet;
    if (!this._hass.user?.is_admin || s?.busy) return;
    this._sheet = {...s, busy: true, error: null};
    this._render();
    try {
      const flow = await this._hass.callApi('POST', 'config/config_entries/flow', {handler: 'local_todo', show_advanced_options: false});
      const done = await this._hass.callApi('POST', `config/config_entries/flow/${flow.flow_id}`, {todo_list_name: 'Chores'});
      if (done?.type !== 'create_entry') throw new Error(done?.errors ? Object.values(done.errors).join(', ') : 'it wasn’t made');
      this._toast('Chores list made', 'check');
      for (let i = 0; i < 10 && !famInfo(this._ctx()).chores; i++) await new Promise(ok => setTimeout(ok, 500));
      return this._choresOpen();
    } catch (e) {
      this._sheet = {...this._sheet, busy: false, error: `Home Assistant didn’t make it: ${e?.body?.message || e?.message || 'no answer'}`};
      this._render();
    }
  }
  _coinFlip() {
    const side = coinSide(), still = this._motion() !== 'on';
    this._coin = {side, n: (this._coin?.n || 0) + 1};
    this._haptic();
    if (this._profile.sounds) coinSound(still ? 0.25 : 1.05);
    this._render();
  }

  _annCan() {
    return micSupport({secure: !!window.isSecureContext, media: !!navigator.mediaDevices?.getUserMedia, recorder: typeof MediaRecorder !== 'undefined'});
  }
  /** HA-nnounce's speakers, defaults and quiet hours. Asked for when the page or its settings open; a failure is retried after a minute or on Try again. */
  async _annLoad(force = false) {
    const a = this._ann;
    if (!force && (a.status === 'loading' || (a.info && !a.stale) || (a.status === 'error' && Date.now() - (a.at || 0) < 60000))) return;
    this._ann = {...a, status: 'loading', stale: false};
    try {
      const info = readInfo(await this._hass.connection.sendMessagePromise({type: 'hannounce/info'}));
      this._ann = info ? {...this._ann, status: 'ready', info, error: null, at: Date.now()} : {...this._ann, status: 'error', error: annError('unknown_command'), at: Date.now()};
      if (info) this._annSubscribe();
    } catch (e) { this._ann = {...this._ann, status: 'error', error: annError(e?.code, e?.message), at: Date.now()}; }
    this._render();
  }
  /** Every announcement, from any display or automation: Play again then repeats the newest one. */
  _annSubscribe() {
    if (this._annSub) return;
    this._annSub = this._hass.connection.subscribeMessage(ev => {
      if (!this._ann.info || !ev?.id) return;
      this._ann = {...this._ann, info: {...this._ann.info, last: ev}};
      if (this._view === 'announce') this._render();
    }, {type: 'hannounce/subscribe'});
    this._annSub.catch?.(() => { this._annSub = null; });
  }
  /** HA-nnounce's speakers plus every other media player, as this display shows them. */
  _annInfo() {
    return annShown(withAllPlayers(this._ann.info, this._hass?.states, this._registries), this._profile);
  }
  _annTargets() {
    const info = this._annInfo();
    return info ? choiceTargets(this._profile.announceLast || {kind: 'pick', ids: []}, info.speakers, this._store.household().announceSets || []) : {ids: [], missing: 0, name: ''};
  }
  /** This message's own chime and volume, when chosen on the page; otherwise HA-nnounce's. */
  _annOpts() {
    const a = this._ann;
    return {...(a.volume != null ? {volume: a.volume} : {}), ...(a.chime ? {chime: a.chime} : {})};
  }
  _annDone(res) {
    this._ann = {...this._ann, busy: null, result: res};
    this._haptic();
    this._render();
    clearTimeout(this._annResT);
    if (res.ok) this._annResT = setTimeout(() => { if (this._ann.result === res) { this._ann = {...this._ann, result: null}; this._render(); } }, 8000);
  }
  /** Typed text, read out by Home Assistant's text-to-speech. If HA-nnounce ever drops hannounce/say, its documented action still works. */
  async _annSay(force = false) {
    const a = this._ann, text = (a.text || '').trim(), ids = this._annTargets().ids;
    if (!text || !ids.length || a.busy || !a.info) return;
    this._ann = {...a, busy: 'sending', result: null};
    this._render();
    try {
      const r = await this._hass.connection.sendMessagePromise({type: 'hannounce/say', message: text, targets: ids, ...this._annOpts(), ...voiceData(this._profile.announceVoice), ...(force ? {force: true} : {})});
      return this._annDone({ok: true, text: annSentLine(r?.targets || ids, a.info.speakers)});   // the text stays, so Send sends it again
    } catch (e) {
      if (e?.code === 'unknown_command') {
        try { await this._hass.callService('hannounce', 'announce', {message: text, ...this._annOpts(), ...voiceData(this._profile.announceVoice)}, {entity_id: ids}); return this._annDone({ok: true, text: annSentLine(ids, a.info.speakers)}); } catch (e2) { return this._annDone({ok: false, code: e2?.code, text: annError(e2?.code, e2?.message)}); }
      }
      return this._annDone({ok: false, code: e?.code, text: this._annVoiceErr(e)});
    }
  }
  /** A failure to read the text out, when this display chose its own voice: say where to change it. */
  _annVoiceErr(e) {
    const t = annError(e?.code, e?.message);
    return cleanVoice(this._profile.announceVoice) && /^tts_/.test(e?.code || '') ? `${t} Or choose another voice.` : t;
  }
  /** The display's language for picking an engine's language: Home Assistant's for this user, else the browser's. */
  _annLang() { return this._hass?.locale?.language || this._hass?.language || navigator.language || 'en'; }
  /** Home Assistant's text-to-speech engines, once (Try again asks again). */
  async _annTtsLoad(force = false) {
    const t = this._annTts;
    if (!force && (t.status === 'loading' || t.status === 'ready')) return;
    this._annTts = {...t, status: 'loading', ...(force ? {voices: {}} : {})};
    try {
      const engines = readEngines(await this._hass.connection.sendMessagePromise({type: 'tts/engine/list'}), this._hass.states);
      this._annTts = {...this._annTts, status: 'ready', engines};
    } catch { this._annTts = {...this._annTts, status: 'error', engines: null}; }
    this._render();
  }
  /** One engine's voices for one language; [] when it has none to choose. */
  async _annVoicesLoad(engine, lang) {
    const key = `${engine}|${lang || ''}`;
    if (key in this._annTts.voices) return;
    this._annTts = {...this._annTts, voices: {...this._annTts.voices, [key]: 'loading'}};
    let v;
    try { v = lang ? readVoices(await this._hass.connection.sendMessagePromise({type: 'tts/engine/voices', engine_id: engine, language: lang})) : []; } catch { v = 'error'; }
    this._annTts = {...this._annTts, voices: {...this._annTts.voices, [key]: v}};
    this._render();
  }
  /** The voice a row of the voice popup stands for: null for the house voice. */
  _annVoiceOf(el) {
    return el.dataset.house ? null : cleanVoice({engine: el.dataset.engine, language: el.dataset.lang || null, voice: el.dataset.voice || null, name: el.dataset.name || ''});
  }
  /** Hear a voice: a short sample on the speakers ticked on the page (or the alarm's), with this message's chime and volume left to HA-nnounce. */
  async _annVoiceTest(el) {
    const s = this._sheet, v = this._annVoiceOf(el), ids = s.forAlarm ? s.back?.draft?.speakers || [] : this._annTargets().ids;
    if (s.testing) return;
    const k = v ? `${v.engine}|${v.language || ''}|${v.voice || ''}` : '|||';
    this._sheet = {...s, testing: k, result: null};
    this._render();
    let result;
    // 196: heard on this display first, through Home Assistant's own text-to-speech; the ticked speakers only where that fails.
    const d = voiceData(v), engine = d.tts_entity || this._ann.info?.ttsEngine;
    if (engine) {
      try {
        const r = await this._hass.callApi('POST', 'tts_get_url', {engine_id: engine, message: VOICE_SAMPLE, ...(d.language ? {language: d.language} : {}), ...(d.tts_options ? {options: d.tts_options} : {})});
        const a = new Audio(this._hass.hassUrl ? this._hass.hassUrl(r.path) : r.path);
        await a.play();
        await new Promise(done => { a.onended = a.onerror = done; setTimeout(done, 30000); });
        result = {ok: true, text: 'Played on this display'};
      } catch { result = null; }
    }
    if (!result && !ids.length) result = {ok: false, text: 'This display couldn’t play it. Tick a speaker on the page to hear it there.'};
    if (result) { if (this._sheet?.type === 'ann-voice') { this._sheet = {...this._sheet, testing: null, result}; this._render(); } return; }
    try {
      const r = await this._hass.connection.sendMessagePromise({type: 'hannounce/say', message: VOICE_SAMPLE, targets: ids, ...voiceData(v)});
      result = {ok: true, text: annSentLine(r?.targets || ids, this._ann.info?.speakers || [])};
    } catch (e) { result = {ok: false, text: annError(e?.code, e?.message)}; }
    if (this._sheet?.type === 'ann-voice') { this._sheet = {...this._sheet, testing: null, result}; this._render(); }
  }
  async _annReplay() {
    const a = this._ann, ids = this._annTargets().ids;
    if (!ids.length || a.busy || !a.info) return;
    this._ann = {...a, busy: 'sending', result: null};
    this._render();
    try {
      const r = await this._hass.connection.sendMessagePromise({type: 'hannounce/replay', targets: ids, ...(a.volume != null ? {volume: a.volume} : {})});
      this._annDone({ok: true, text: `Again: ${annSentLine(r?.targets || ids, a.info.speakers).replace(/^Sent/, 'sent')}`});
    } catch (e) { this._annDone({ok: false, code: e?.code, text: e?.code === 'not_found' ? 'There’s nothing to play again yet.' : annError(e?.code, e?.message)}); }
  }
  /** Tap to talk: records until tapped again, Cancel, or HA-nnounce's longest recording. Nothing is kept on the display. */
  async _annRecord() {
    const a = this._ann, info = a.info, ids = this._annTargets().ids;
    if (!info || !ids.length || a.busy || a.rec || this._annCan() !== 'voice') return;
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}}); } catch (e) {
      const denied = e?.name === 'NotAllowedError' || e?.name === 'SecurityError';
      this._ann = {...this._ann, denied, result: denied ? null : {ok: false, text: 'The microphone didn’t start. Check that one is connected and not in use.'}};
      return this._render();
    }
    const fmt = recType(t => MediaRecorder.isTypeSupported(t)), chunks = [];
    let rec;
    try { rec = new MediaRecorder(stream, fmt.type ? {mimeType: fmt.type} : undefined); } catch { rec = new MediaRecorder(stream); }
    const r = {start: Date.now(), rec, stream, ids, send: false};
    rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
    rec.onstop = () => {
      stream.getTracks().forEach(x => x.stop());
      clearInterval(r.tick);
      if (r.send) this._annUpload(new Blob(chunks, {type: (rec.mimeType || fmt.type || 'audio/webm').split(';')[0]}), fmt.ext, r.ids);
    };
    const max = info.defaults.maxDuration;
    r.tick = setInterval(() => {
      const left = max - (Date.now() - r.start) / 1000, el = this.shadowRoot.querySelector('[data-ann-left]');
      if (left <= 0) return this._annStop(true);
      if (el) el.textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} left`;
    }, 250);
    rec.start(250);
    this._ann = {...this._ann, rec: r, denied: false, result: null};
    this._haptic();
    this._render();
  }
  /** Ends a recording: sends it, or (Cancel, leaving the page) throws it away. */
  _annStop(send) {
    const r = this._ann.rec;
    if (!r) return;
    r.send = send;
    this._ann = {...this._ann, rec: null, busy: send ? 'sending' : null};
    try { if (r.rec.state !== 'inactive') r.rec.stop(); else r.rec.onstop(); } catch { r.stream.getTracks().forEach(x => x.stop()); clearInterval(r.tick); }
    this._render();
  }
  async _annUpload(blob, ext, ids) {
    const a = this._ann, body = new FormData();
    body.append('audio', blob, `pg-dash.${ext}`);
    body.append('targets', ids.join(','));
    const o = this._annOpts();
    if (o.volume != null) body.append('volume', String(o.volume));
    if (o.chime) body.append('chime', o.chime);
    try {
      const r = await this._hass.fetchWithAuth('/api/hannounce/announce', {method: 'POST', body}), j = await r.json().catch(() => ({}));
      this._annDone(r.ok ? {ok: true, text: annSentLine(j.targets || ids, a.info?.speakers || [])} : {ok: false, code: j.code, text: annError(j.code || (r.status === 404 ? 'unknown_command' : ''), j.message)});
    } catch (e) { this._annDone({ok: false, text: annError('', e?.message)}); }
  }
  /** Choose speakers, or a saved set to make or change (from Settings). */
  _annPickOpen(setEdit, id) {
    const sets = this._store.household().announceSets || [];
    if (!this._ann.info) return this._annLoad(true);
    if (setEdit) {
      const set = id ? sets.find(x => x.id === id) : null;
      this._sheet = {type: 'ann-pick', edit: set?.id || null, create: !set, ids: set ? [...set.ids] : [], name: set?.name || '', q: ''};
    } else this._sheet = {type: 'ann-pick', ids: [...this._annTargets().ids], name: '', q: ''};
    this._render();
  }
  async _annPickDone() {
    if (this._sheet.forAlarm) { const s = this._sheet; this._sheet = {...s.back, draft: {...s.back.draft, speakers: s.ids}}; return this._render(); }
    const s = this._sheet, name = (this.shadowRoot.querySelector('[data-ann-setname]')?.value ?? s.name ?? '').trim().slice(0, 40), sets = this._store.household().announceSets || [];
    if (!s.ids.length) return;
    if ((s.edit || s.create) && !name) { this._sheet = {...s, error: 'Give the group a name.'}; return this._render(); }
    if (s.edit || s.create || name) {
      const sid = s.edit || `s${Date.now().toString(36)}`, set = {id: sid, name, ids: s.ids};
      const was = s.edit && sets.find(x => x.id === sid), last = this._profile.announceLast;
      await this._store.setAnnounceSets(s.edit ? sets.map(x => (x.id === sid ? set : x)) : [...sets, set]);
      if (was && last?.kind === 'pick' && last.ids.length === was.ids.length && last.ids.every(x => was.ids.includes(x))) await this._save({announceLast: {kind: 'pick', ids: [...s.ids]}});   // it was ticked on the page: tick its new speakers
      if (!s.edit && !s.create) await this._save({announceLast: {kind: 'set', id: sid}});
      this._toast(s.edit ? `${name} saved` : `${name} saved for every display`, 'check');
    } else await this._save({announceLast: {kind: 'pick', ids: s.ids}});
    this._sheet = null;
    this._render();
  }
  async _annSetDelete(id) {
    const before = this._store.household().announceSets || [], set = before.find(x => x.id === id);
    if (!set) return;
    await this._store.setAnnounceSets(before.filter(x => x.id !== id));
    if (this._profile.announceLast?.kind === 'set' && this._profile.announceLast.id === id) await this._save({announceLast: {kind: 'pick', ids: set.ids}});
    this._sheet = null;
    this._toast(`${set.name} deleted`, 'trash', async () => { await this._store.setAnnounceSets(before); this._render(); });
    this._render();
  }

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
    if (since !== this._replaced) return {synced: false, superseded: true};   // reset or imported over while this was being saved: that's the newer one
    this._profile = profile;
    this._synced = synced;
    if (MODEL_SETTINGS.some(k => k in patch)) this._refresh(); else this._render();
    return {synced};   // kept on this display; `synced` says whether Home Assistant has it too
  }

  _setAlias(id, name) {
    const aliases = {...this._profile.aliases};
    // A name typed here is kept as written, even the Home Assistant name itself: PG Dash may show that one with the room taken out (GitHub #23)
    if (!name) delete aliases[id]; else aliases[id] = name;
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
    if (id?.startsWith('pga:')) return this._alarmOpen();   // one of the household's Home Assistant alarms
    if (window.kioskSatellite) { window.open('ks://alarms', '_blank'); return; }
    if (id) this._moreInfo(id);
  }

  /**
   * Item 176: a light or fan set to Ask before switching asks before a slider, a level, a color or a speed changes it too. After a
   * yes its popup works freely until it closes. True when it asked (the change waits for the answer, then `patch` shows at once).
   */
  _askChange(e, calls, patch) {
    if (!e || !['light', 'fan'].includes(e.kind) || !(this._profile.askFirst || []).includes(e.id)) return false;
    const pop = this._sheet;
    if (pop?.id === e.id && pop.asked) return false;
    const name = e.fullName || e.name;
    this._sheet = {type: 'confirm', title: `Change ${name}?`, detail: 'Are you sure? This display asks first for this one.', ok: 'Change', ic: 'shield', calls, patch, eid: e.id, done: `Changing ${name}…`, back: pop && pop.type !== 'menu' ? pop : null};
    this._render();
    return true;
  }

  _setColor(e, h, s) {
    if (!e) return;
    if (this._askChange(e, colorCalls(e, h, s), {on: true, hs: [h, s], rgb: hsToRgb(h, s), kelvin: null, colorMode: 'hs'})) return;
    this._call(colorCalls(e, h, s));
    this._haptic();
    this._optimistic(e.id, {on: true, hs: [h, s], rgb: hsToRgb(h, s), kelvin: null, colorMode: 'hs'});
  }

  _toggle(e) {
    if (e.laundry) { const a = this._model.laundry?.find(x => x.id === e.laundry); if (a) return this._moreInfo(a.status); }   // a washer's tile never switches it off mid-cycle
    if (e.kind === 'humidifier' || e.kind === 'vacuum') return this._act({dataset: {act: 'airvac', id: e.id}});   // item 164: its popup, never a switch
    if (e.kind === 'cover' && e.access && e.available) {   // GitHub #60: a garage door or gate, in one tap less, as a lock asks at a tap
      const f = e.features || 0, asks = this._profile.confirmSecurity || (this._profile.askFirst || []).includes(e.id);
      if (e.state === 'closed' && f & 1 && asks) return this._sensitive(e, 'open');   // never opens at a tap without asking: then its popup
      if ((e.state === 'open' || e.state === 'opening') && f & 2) return this._act({dataset: {act: 'garage-close', id: e.id}});   // as its Close does
    }
    if (e.kind === 'cover' && !tapCalls(e).length) return this._openCover(e);   // nothing safe to do at a tap: its panel has the buttons
    const calls = tapCalls(e);
    if (!calls.length) return;
    if (e.kind !== 'cover' && (this._profile.askFirst || []).includes(e.id) && !(this._sheet?.id === e.id && this._sheet.asked)) {   // Ask before running (3.1.0): from its hold menu, per display
      const verb = e.domain === 'script' || e.domain === 'scene' || e.domain === 'button' ? 'Run' : e.on ? 'Turn off' : 'Turn on', name = e.fullName || e.name;
      const back = this._sheet && this._sheet.type !== 'menu' ? this._sheet : null;
      this._sheet = {type: 'confirm', title: `${verb} ${name}?`, detail: 'Are you sure? This display asks first for this one.', ok: verb, ic: 'shield', calls, done: `${verb === 'Run' ? 'Running' : verb === 'Turn off' ? 'Turning off' : 'Turning on'} ${name}…`, back};
      return this._render();
    }
    if (e.kind === 'cover') { this._call(calls); this._haptic(); const s = calls[0].service; if (s !== 'stop_cover') this._optimistic(e.id, {state: s === 'open_cover' ? 'opening' : 'closing'}); return; }
    this._call(calls);
    if (['light', 'fan', 'switch', 'input_boolean', 'automation'].includes(e.domain)) this._optimistic(e.id, {on: !e.on});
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

  /** A washer's or dryer's device for its sheet (item 166): its name, what PG Dash finds by itself, and its sensors. */
  _laundryInfo(dev) {
    const reg = this._registries, d = (reg.devices || []).find(x => x.id === dev);
    if (!d) return null;
    const st = this._hass.states, mine = (reg.entities || []).filter(e => e.device_id === dev && st[e.entity_id]);
    const guess = laundryDevices(Object.fromEntries(mine.map(e => [e.entity_id, st[e.entity_id]])), new Map(mine.map(e => [e.entity_id, e])), new Map([[dev, d]])).find(a => a.id === dev) || null;
    const sensors = mine.filter(e => e.entity_id.startsWith('sensor.'))
      .map(e => ({id: e.entity_id, name: this._haName(e.entity_id), state: st[e.entity_id].state, unit: st[e.entity_id].attributes?.unit_of_measurement || ''})).sort((a, b) => a.name.localeCompare(b.name));
    return {name: d.name_by_user || d.name || 'Washer', guess, sensors};
  }

  /** Devices that could be a washer or dryer PG Dash didn't find, for Add (item 166). */
  _laundryCands() {
    const reg = this._registries;
    return laundryCandidates(this._hass.states, new Map((reg.entities || []).map(e => [e.entity_id, e])), new Map((reg.devices || []).map(d => [d.id, d])), (this._model.laundry || []).map(a => a.id));
  }

  /** Changes a saved choice by hand, keyed in a map (`placed`, `roomSensors`, `contactKinds`); null goes back to automatic. `also`: other settings changed along with it. */
  _setChoice(k, key, v, note, also = {}) {
    const rest0 = Object.fromEntries(Object.keys(also).map(x => [x, this._profile[x]]));
    const before = this._profile[k], {[key]: _was, ...rest} = before;
    this._haptic();
    this._toast(note, 'check', () => this._save({[k]: before, ...rest0}));
    return this._save({...also, [k]: v == null ? rest : {...rest, [key]: v}});
  }

  /** Puts several entities in one room on this display, as one change with one Undo (GitHub #39). Any hidden from that room are shown again. */
  _placeMany(ids, room) {
    const p = this._profile, sec = `room:${room}`, hid = p.hidden[sec] || [], placed = {...p.placed};
    for (const id of ids) placed[id] = room;
    const patch = {placed, ...(ids.some(id => hid.includes(id)) ? {hidden: {...p.hidden, [sec]: hid.filter(x => !ids.includes(x))}} : {})};
    const before = {placed: p.placed, ...(patch.hidden ? {hidden: p.hidden} : {})};
    this._sheet = null; this._findSel = null;
    this._haptic();
    this._toast(`${ids.length} added to ${this._model?.rooms?.[room]?.name || 'the room'} on this display`, 'check', () => this._save(before));
    return this._save(patch);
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
    if (this._view === 'media' && !this._selPlayer) this._selPlayer = this._mxShown || pickPlayer(this._model, null, this._profile.room, this._profile)?.id || null;
  }

  /**
   * 5.1 Media: the Active players and the one shown large, brought up to date for this render (core/mediaactive.js), and Media
   * Favorites. A player with a popup of its own open, or the one just picked with Start Media, doesn't leave while it's in use. One
   * timer redraws the page when the next player's two hours run out.
   */
  _mxCtx(m, p, now) {
    const mediaFavs = this._store?.household?.()?.mediaFavs || [];
    if (this._view !== 'media' || !m?.players) return {mediaFavs, mxThumbs: this._mxThumbs || {}};
    const list = playerOrder(m, p), all = [...list, ...m.offlinePlayers.map(id => m.entities[id]).filter(Boolean)];
    this._mxSeen = noteActivity(this._mxSeen, list, now).seen;
    const keep = new Set([this._sheet?.id, this._sheet?.back?.id].filter(id => typeof id === 'string' && id.startsWith('media_player.')));
    const store = p.mediaActive || {}, entries = activePlayers(list, {seen: this._mxSeen, store, touch: this._mxTouch || {}, keep, now, roomId: p.room});
    const sel = pickActive(entries, this._selPlayer, p.room);
    this._mxShown = sel?.id || null;
    clearTimeout(this._mxTimer);
    const next = nextExpiry(entries, {store, keep, now});
    if (next) this._mxTimer = setTimeout(() => { if (this._view === 'media') this._render(); }, Math.min(next - now + 250, 2 ** 31 - 1));
    const pruned = pruneActive(store, all, now);
    if (pruned && !this._mxPruning) { this._mxPruning = true; queueMicrotask(() => this._save({mediaActive: pruned}).finally?.(() => { this._mxPruning = false; })); }
    return {mediaFavs, mxThumbs: this._mxThumbs || {}, mxActive: entries, mxSel: sel, mxActiveIds: new Set(entries.map(x => x.e.id))};
  }

  /** A player's controls were used here: that's activity, for its place in Active players. */
  _mxTouched(id) { if (id?.startsWith('media_player.')) this._mxTouch = {...(this._mxTouch || {}), [id]: Date.now()}; }

  /** Media Favorites saved on every display of this login: the whole list, then redrawn. */
  async _mxFavsSave(list) { await this._store.setMediaFavs(cleanFavs(list)); this._render(); }

  /** A favorite by id, or null. */
  _mxFav(id) { return (this._store.household().mediaFavs || []).find(f => f.id === id) || null; }

  /** A favorite's player picker: every player this display uses, and the ones it was last played on ticked, when they still can. */
  _mxFavOpen(id) {
    const f = this._mxFav(id);
    if (!f) return;
    const targets = favTargets(f, playerOrder(this._model, this._profile));
    const picked = new Set(f.last.filter(x => targets.some(t => t.e.id === x && t.status === 'ok')));
    const back = this._sheet?.type === 'mx-fav-menu' ? this._sheet : null;
    this._sheet = {type: 'mx-fav', id, fav: f, picked, checked: {}, busy: false, results: null, back};
    this._render();
    this._mxFavCheck();
  }

  /** Looks in each same-integration player's own library for the favorite, so only those that really have it can be picked. */
  async _mxFavCheck() {
    const s = this._sheet;
    if (s?.type !== 'mx-fav') return;
    const todo = favTargets(s.fav, playerOrder(this._model, this._profile), s.checked).filter(t => t.status === 'check').map(t => t.copy);
    for (const copy of [...new Set(todo)]) {
      let found = false;
      try { found = checkedIn(s.fav, await this._hass.connection.sendMessagePromise({type: 'media_player/browse_media', entity_id: copy})); } catch { found = false; }
      if (this._sheet?.type !== 'mx-fav' || this._sheet.id !== s.id) return;
      this._sheet = {...this._sheet, checked: {...this._sheet.checked, [copy]: found}};
      this._render();
    }
  }

  /**
   * Plays or opens a favorite on the players ticked: favPlan()'s steps one after another, each one's result kept, so a player that
   * fails is named and the others still play. Every player it reached joins Active players; the first is shown large.
   */
  async _mxFavGo() {
    const s = this._sheet, m = this._model;
    if (s?.type !== 'mx-fav' || s.busy) return;
    const targets = favTargets(s.fav, playerOrder(m, this._profile), s.checked), picks = targets.filter(t => t.status === 'ok' && s.picked.has(t.e.id));
    if (!picks.length) return this._toast('Choose at least one player', 'alert');
    this._sheet = {...s, busy: true, results: null};
    this._render();
    const where = id => { const e = m.entities[id]; return e ? [m.rooms[e.room]?.name, e.name].filter(Boolean).join(' · ') : id; };
    const results = (await favRun(favPlan(s.fav, picks, m), (d, sv, x) => this._hass.callService(d, sv, x))).map(r => ({...r, what: r.ids.map(where).join(', ')}));
    const said = favResult(s.fav, results, where), bad = new Set(results.filter(r => !r.ok).flatMap(r => r.ids));
    const reached = [...new Set(results.filter(r => r.ok).flatMap(r => r.ids))].filter(id => !bad.has(id));
    let list = favRemember(this._store.household().mediaFavs, s.fav.id, picks.map(t => t.e.id));
    await this._store.setMediaFavs(list);
    let store = this._profile.mediaActive || {};
    for (const id of reached) store = addActive(store, id, Date.now());
    if (reached.length) { this._selPlayer = reached[0]; await this._save({mediaActive: store}); }
    this._toast(said.text, said.ok ? (s.fav.kind === 'source' ? 'apps' : 'play') : 'alert', null, said.ok ? undefined : 6000);
    if (this._sheet?.type !== 'mx-fav') return this._render();
    this._sheet = said.ok ? null : {...this._sheet, busy: false, results};
    this._render();
  }

  /** Signs Home Assistant's own artwork paths for the favorites shown, once each (as its own media browser does). */
  async _mxSignThumbs() {
    const have = this._mxThumbs || (this._mxThumbs = {}), favs = this._store.household().mediaFavs || [];
    const paths = [...new Set(favs.map(f => f.art || f.thumb).filter(u => u && u.startsWith('/') && !(u in have)))];
    if (!paths.length || this._mxSigning) return;
    this._mxSigning = true;
    for (const t of paths) have[t] = null;
    const signed = await Promise.all(paths.map(t => this._hass.connection.sendMessagePromise({type: 'auth/sign_path', path: t, expires: 86400}).then(r => [t, r.path], () => [t, null])));
    this._mxSigning = false;
    this._mxThumbs = {...have, ...Object.fromEntries(signed.filter(([, v]) => v))};
    this._render();
  }

  /**
   * Home's players saved, as homePlayersPatch. On a phone with no Custom Home room, players show only in the Speakers & TVs card, so
   * adding one there also shows that card when it was hidden (as phones set up before 2.42.0 start out): otherwise "added to Home" showed nothing.
   */
  _homePlayersSave(ids) {
    const p = this._profile, patch = homePlayersPatch(p, ids);
    const show = ids?.length && (this._layoutInfo || this._resolve(this._screen()))?.name === 'phone' && !homeSpace({m: this._model, p}) && isHidden(p, HOME_CARDS, 'card.media');
    return this._save(show ? {...patch, ...hidePatch(p, HOME_CARDS, 'card.media', false)} : patch);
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
      return this._homePlayersSave(next);
    }
    this._haptic();
    return this._homePlayersSave(now.includes(id) ? now.filter(x => x !== id) : [...now, id]);
  }
  /** Puts Home's players back as they are now: for the room they're in, whichever is the Home room by then. */
  _homePlayersUndo() {
    const {room, roomPlayers} = this._profile, before = roomPlayers[room || ''] || null;
    return () => this._save({roomPlayers: homePlayersPatch({room, roomPlayers: this._profile.roomPlayers}, before).roomPlayers});
  }

  /** Opens the media browser on a player, through its first library (more than one shows as tabs). */
  _openBrowse(id) {
    const e = this._model.entities[id], sources = browseSources(e);
    if (!sources.length) return this._toast(`${e?.name || 'This player'} can’t browse media`, 'alert');
    // Back one step to whatever it opened over (a player, a room), never closing everything (punch list 137); a hold menu goes.
    const back = this._sheet?.type === 'item' ? this._sheet.back || null : this._sheet || null;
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
    } catch (err) { error = `Couldn’t open this: ${err?.message || err?.code || err}`; }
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
   * older copy is running, offers a Reload (the display that pressed Install reloads straight away).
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
    const plan = healPlan({running: PG_DASH_VERSION, installed, installing: !!updateStatus(this._hass?.states)?.installing, resources: this._resources, last});
    const key = plan.issues.map(i => i.issue_id).join();
    if (key !== (this._selfIssues || []).map(i => i.issue_id).join()) { this._selfIssues = plan.issues; this._healthCache = null; this._render(); }
    // Still older (installing, or a try that didn't help): keep checking, so it tries again after HEAL_GAP instead of never (222).
    if (!plan.reload) { if (plan.settled) this._checkedFor = installed; return; }
    // Only the display that pressed Install reloads by itself: someone there asked for the new version (never with a thermostat
    // change still waiting to be sent). Every other display shows a notice and reloads only when someone taps Reload (4.0.4,
    // the HACS review: the dashboard never reloads Home Assistant's page unasked).
    const now = Date.now();
    const mine = !!this._installedHere && compareVersions(installed, this._installedHere) >= 0;
    if (!mine) {
      if (this._offeredFor !== installed) {
        this._offeredFor = installed;
        this._toast(`PG Dash ${installed} is installed. Reload to use it.`, 'refresh', () => this._refreshPage(), 864e5, 'Reload');
      }
      return;
    }
    if (this._sendLater.size) return;
    this._toast(`PG Dash ${installed} is installed. Reloading…`, 'refresh', null, 8000);
    this._healing = true;
    try { localStorage.setItem(HEAL_KEY, JSON.stringify({to: installed, at: now})); } catch { /* the gap check then can't hold: still reload once now */ }
    console.info(`PG Dash (Next): running ${PG_DASH_VERSION}, Home Assistant has ${installed}. Refreshing.`);
    // The addresses as they are now: an update moves the resource to a new one, and the reload loads that (222).
    try { this._resources = pgDashResources(await this._hass.connection.sendMessagePromise({type: 'lovelace/resources'})); } catch { /* keep the ones read at start */ }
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
    try { this._resources = pgDashResources(await this._hass.connection.sendMessagePromise({type: 'lovelace/resources'})); } catch { /* keep the ones read at start */ }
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
    return {save: !window.kioskSatellite, share, secure: window.isSecureContext !== false};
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
    const url = URL.createObjectURL(new Blob([text], {type}));
    if (how === 'tab') {   // the http:// fallback (GitHub #48): the file in a tab of its own, saved from the browser's menu
      if (!window.open(url, '_blank')) this._toast('The new tab was blocked · copy the settings as text instead', 'alert', null, 5000);
      setTimeout(() => URL.revokeObjectURL(url), 600e3);
      return;
    }
    const a = document.createElement('a');
    Object.assign(a, {href: url, download: name});
    a.style.display = 'none';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60e3);   // the Companion app reads it after the tap
    this._toast(`Saving ${name}`, 'download', null, 4000);
    if (window.isSecureContext === false && this._sheet?.type === 'export' && !this._sheet.tried) { this._sheet = {...this._sheet, tried: true}; this._render(); }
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

  /** Item 182: a setup link's `?display=<id>`, or null. */
  _askedDisplay() { try { return new URLSearchParams(window.location?.search || '').get('display'); } catch { return null; } }

  /** Item 180: this display's settings run through the import's pruning, as if exported and brought back here. */
  _checkPlan() { return this._importPlan({file: JSON.parse(exportSettings(this._profile)), fit: false}); }
  _checkLines() {
    const p = this._profile, m = this._model, skin = this._skinNow().skin;
    const cards = (p.haCards || []).map(c => { const cfg = haConfig(c.yaml).config, tag = cfg && haCustomTag(cfg); return {name: haCardName(c, cfg), tag}; })
      .filter(c => c.tag && !customElements.get(c.tag));
    const unasked = p.confirmSecurity ? [] : Object.values(m.entities).filter(e => e.kind === 'lock' || (e.kind === 'cover' && e.access)).map(e => ({name: e.fullName || e.name}));
    return checkDisplay({gone: this._checkPlan().gone, cards, theme: this._themeFiles?.state(skin) === 'failed' ? SKIN_INFO[skin]?.[0] || skin : null,
      synced: !!this._synced, leftovers: this._leftovers(true), unasked});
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
    } catch (err) { console.warn('PG Dash (Next): import failed', err); noteError('import failed', err); }
    if (ok) return this._toast('Settings imported', 'check');
    this._sheet = {...s, busy: false};
    this._render();
    this._toast('The import couldn’t be saved. Your settings haven’t changed.', 'alert', null, 5000);
  }

  /** Unlocking, opening the garage, arming or disarming: asks first, unless this display has that switched off. */
  _sensitive(e, what, label) {
    if (!e) return;
    const s = sensitiveAction(e, what, label);
    if (this._profile.confirmSecurity || (this._profile.askFirst || []).includes(e.id)) this._sheet = {type: 'confirm', ...s};   // GitHub #60: a garage or gate can ask on its own
    else this._runSensitive(s);
    this._render();
  }

  /**
   * Protect This House: sends only lock.lock, cover.close_cover and alarm_arm_* for what's not secure yet, then looks again
   * after 45 seconds and names anything that still isn't locked, closed or armed.
   */
  _protect() {
    if (customMode(this._profile)) return this._protectCustom();
    const {go, skip} = protectPlan(this._model, this._profile, this._hass.states);
    if (!go.length) { this._render(); return this._toast('Everything chosen is already secure', 'shield'); }
    this._call(go.map(x => x.call));
    for (const x of go) if (this._model.entities[x.id] && x.kind !== 'alarm') this._optimistic(x.id, {state: x.kind === 'cover' ? 'closing' : 'locking'});
    const left = skip.filter(x => x.why !== 'already' && x.why !== 'moving').length;
    this._toast(`Protecting the house: ${sentText(go)}${left ? ` · ${left} left alone` : ''}`, 'shield');
    clearTimeout(this._protectTimer);
    this._protectTimer = setTimeout(() => {
      this._protectTimer = null;
      const missed = go.filter(x => !isSecureNow(x, this._hass?.states?.[x.id]));
      this._toast(missed.length ? `Not secure yet: ${missed.map(x => x.name).join(', ')}` : 'The house is protected', missed.length ? 'alert' : 'shield', null, missed.length ? 8000 : undefined);
    }, PROTECT_CHECK_MS);
  }

  /**
   * Custom mode (4.1.0): runs only the chosen script or scene (script.turn_on or scene.turn_on, as the signed-in user), then waits
   * for the chosen status to say protected. The call going through isn't proof: only the status is. A second press can't start
   * while one waits; after PROTECT_WAIT_MS with no protected status it says Not confirmed. Nothing here sets the status itself.
   */
  _protectCustom() {
    if (this._protectPending) return;
    const plan = customPlan(this._profile, this._hass.states);
    if (!plan.call) { this._render(); return this._toast(plan.why, 'alert'); }
    this._protectNote = null;
    this._protectPending = {at: Date.now()};
    this._render();
    this._hass.callService(plan.call.domain, plan.call.service, plan.call.data).then(() => this._protectWatch(), err => {
      this._protectPending = null; this._protectNote = 'failed';
      this._toast(`Home Assistant said no: ${err?.message || err}`, 'alert', null, 6000);
      this._render();
    });
  }
  /** Every 2 seconds while a custom press waits: protected ends it; the wait running out says Not confirmed. */
  _protectWatch() {
    if (!this._protectPending || this._protectWait) return;
    const tick = () => {
      const w = this._protectPending;
      if (!w) { clearInterval(this._protectWait); this._protectWait = null; return; }
      const st = protectStatus(this._profile, this._hass?.states, this._hass?.connected !== false);
      if (st !== 'protected' && Date.now() - w.at < PROTECT_WAIT_MS) return;
      clearInterval(this._protectWait); this._protectWait = null; this._protectPending = null;
      this._protectNote = st === 'protected' ? null : 'unverified';
      this._toast(st === 'protected' ? 'The house is protected' : 'Not confirmed: the status doesn’t say protected yet', st === 'protected' ? 'shield' : 'alert', null, st === 'protected' ? undefined : 8000);
      if (this._drag) this._dirty = true; else this._render();
    };
    this._protectWait = setInterval(tick, 2000);
    tick();
  }

  _runSensitive(s) {
    this._call(s.calls);
    const car = s.car && (this._model.cars || []).find(c => c.id === s.car);
    if (car) return this._carWatch(car, s.what, carControls(car, this._hass.states, this._hass.services));
    this._toast(s.done, 'check');
  }
  /**
   * After Start or Stop: the button says Starting… until the car says it's running (or stopped), for up to two minutes; cars can
   * take a while. Then Started, Didn't start, or The car didn't answer (nothing new from it at all). A car with nothing that says
   * whether it runs only gets Sent.
   */
  _carWatch(car, what, c) {
    if (c?.running === null || !c) { this._toast(`${what === 'stop' ? 'Stop' : 'Start'} sent to ${car.name} · it may take a minute`, 'power'); return this._render(); }
    this._carPending = {...this._carPending, [car.id]: {what, at: Date.now(), updated: car.updated}};
    this._carRun();
    this._render();
  }
  /** The pending check's own timer (item 174): it runs whatever redraws, mid-drag too, and starts again when the card comes back. */
  _carRun() {
    if (this._carTimer || !Object.keys(this._carPending || {}).length) return;
    this._carTimer = setInterval(() => {
      const n = Object.keys(this._carPending || {}).length;
      this._carCheck();
      if (Object.keys(this._carPending || {}).length !== n) { if (this._drag) this._dirty = true; else this._render(); }
    }, 2000);
  }
  _carCheck() {
    const now = Date.now(), left = {};
    for (const [id, w] of Object.entries(this._carPending || {})) {
      const car = (this._model.cars || []).find(c => c.id === id), run = car && carRunning(car, this._hass.states);
      if (!car) continue;
      if (w.what === 'start' ? run === true : run === false) { this._toast(w.what === 'stop' ? `${car.name} stopped` : `${car.name} started`, 'power'); continue; }
      if (now - w.at > 120000) { this._toast(car.updated > w.updated ? `${car.name} didn’t ${w.what === 'stop' ? 'stop' : 'start'}. Try again, or check it in its app.` : `${car.name} didn’t answer. It may be asleep or out of signal.`, 'alert', null, 6000); continue; }
      left[id] = w;
    }
    this._carPending = left;
    if (!Object.keys(left).length) { clearInterval(this._carTimer); this._carTimer = null; }
  }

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
      // Browse everything (GitHub #4): only the list is redrawn, so the search box keeps its place.
      case 'find-browse': case 'find-bgroup': case 'find-bmore': case 'find-bminor': {
        const b = this._findBrowse || {}, v = el.dataset.v;
        this._findBrowse = a === 'find-browse' ? (v ? {by: v, minor: b.minor} : null)
          : a === 'find-bgroup' ? {...b, open: b.open === v ? null : v, more: 0}
          : a === 'find-bmore' ? {...b, more: (b.more || BROWSE_PAGE) + BROWSE_PAGE} : {...b, minor: !b.minor};
        const list = this.shadowRoot.querySelector('[data-find-list]');
        if (list) list.innerHTML = findList(this._ctx(), this._findQ); else this._render();
        return;
      }
      case 'find-select': case 'find-pick': case 'find-sel-clear': {   // Select several, to add to a room at once (GitHub #39)
        const sel = this._findSel || [];
        this._findSel = a === 'find-select' ? (this._findSel ? null : []) : a === 'find-sel-clear' ? [] : sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id];
        this._haptic();
        const list = this.shadowRoot.querySelector('[data-find-list]');
        if (list) list.innerHTML = findList(this._ctx(), this._findQ); else this._render();
        return;
      }
      case 'find-kind': case 'find-on': case 'find-new': case 'find-fclear': {   // Find a Device's filters, for this visit only (item 121)
        const f = this._findF || {kinds: []}, v = el.dataset.v;
        const next = a === 'find-fclear' ? null : a === 'find-kind' ? {...f, kinds: f.kinds.includes(v) ? f.kinds.filter(x => x !== v) : [...f.kinds, v]} : a === 'find-on' ? {...f, on: !f.on} : {...f, fresh: !f.fresh};
        this._findF = next && (next.kinds.length || next.on || next.fresh) ? next : null;
        const list = this.shadowRoot.querySelector('[data-find-list]');
        if (list) list.innerHTML = findList(this._ctx(), this._findQ); else this._render();
        return;
      }
      case 'find-seen': await this._save({findSeen: Math.floor(Date.now() / 1000)}); return this._render();
      case 'place-open-many': if (this._findSel?.length) this._sheet = {type: 'room-pick', ids: [...this._findSel]}; return this._render();
      case 'place-open': this._sheet = {type: 'room-pick', id, back: this._sheet}; return this._render();
      case 'place': {
        if (this._sheet?.ids) return this._placeMany(this._sheet.ids, el.dataset.room);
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
        return this._setChoice('roomSensors', `${room}|${kind}`, id || null, id === 'none' ? `${name} shows no ${kind} here` : id ? `${name}’s ${kind} comes from ${this._haName(id)}` : `${name}’s ${kind} is automatic`, hidden ? hidePatch(this._profile, sec, id, false) : {});
      }
      case 'laundry-add': this._sheet = {type: 'laundry-add', q: ''}; return this._render();
      case 'laundry-edit': this._sheet = {type: 'laundry', id, back: this._sheet?.type === 'laundry-add' ? this._sheet : null}; return this._render();
      case 'laundry-set': {
        const k = el.dataset.k, v = el.dataset.v || null, cur = {...this._profile.laundryPicks[id]}, name = this._laundryInfo(id)?.name || 'It';
        if (v) cur[k] = v; else delete cur[k];
        if (this._sheet?.back?.type === 'laundry-add') this._sheet = {...this._sheet, back: null};   // added: Back no longer goes to the list
        return this._setChoice('laundryPicks', id, Object.keys(cur).length ? cur : null, `${name}: ${k === 'kind' ? (v ? `a ${v}` : 'washer or dryer automatic') : k === 'status' ? (v ? `status from ${this._haName(v)}` : 'status automatic') : v === 'none' ? 'no time left' : v ? `time left from ${this._haName(v)}` : 'time left automatic'}`);
      }
      case 'laundry-reset': return this._setChoice('laundryPicks', id, null, `${this._laundryInfo(id)?.name || 'It'} is back to automatic`);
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
      case 'volume-from-open': this._sheet = {type: 'volume-from', id, back: ['player', 'item'].includes(this._sheet?.type) ? this._sheet : null}; return this._render();
      // A player's card on Home or in a room: its full controls. From a room's panel, closing it goes back to the room.
      case 'player-open': this._sheet = {type: 'player', id, back: ['room', 'item'].includes(this._sheet?.type) || this._sheet?.type?.startsWith('house') ? this._sheet : null}; return this._render();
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
        this._sheet = s?.back || null;   // asked from a camera's shortcut: back to its live view
        if (s?.eid && this._sheet?.id === s.eid) this._sheet.asked = true;   // 176: its popup is free now, until it closes
        if (s?.haRename) { this._sheet = s.back?.back || null; this._haRename(s.haRename); return this._render(); }
        if (s?.haIcon) { this._sheet = s.back?.back || null; this._haIcon(s.haIcon.id, s.haIcon.v); return this._render(); }   // 4.1.0   // 203
        if (s?.calls) this._runSensitive(s);
        if (s?.patch) this._optimistic(s.eid, s.patch);
        return this._render();
      }
      case 'open-room': {
        this._sheet = {type: 'room', room: el.dataset.room};
        this._render();
        // 219: a Room tile's status line opens the room at what it's about (its doors and windows, shades or media)
        const at = el.dataset.at;
        if (at) requestAnimationFrame(() => [...(this.shadowRoot?.querySelectorAll('.rs-group') || [])].find(g => g.dataset.key === at)?.scrollIntoView?.({block: 'nearest'}));
        return;
      }
      // The hold menu's Exclude from All off / Include in All off (3.0.0; speakers and TVs for All Media Off, 3.1.0): the menu stays open, its row flips.
      // Lights on (3.0.6): Around the house's lights line opens it; a tap on a light turns it off, and nothing else.
      case 'lights-on': this._sheet = {type: 'lights-on', ids: lightsOn(m, this._profile).map(x => x.id), back: this._sheet?.type === 'house' ? this._sheet : null}; return this._render();
      // Locks & garage (3.1.0): Around the house's line opens it; a tap locks or closes one (the same 'lock' and 'garage-close' as Security), the top button all.
      case 'secure-on': this._sheet = {type: 'secure-on', ids: secureOn(this._ctx()).map(x => x.id), back: this._sheet?.type === 'house' ? this._sheet : null}; return this._render();
      case 'son-all': {
        const list = secureOn(this._ctx()), locks = list.filter(x => x.kind === 'lock'), gars = list.filter(x => x.kind !== 'lock');
        if (!list.length) return this._toast('Everything is already locked and closed', 'shield');
        this._haptic();
        this._call([...(locks.length ? [{domain: 'lock', service: 'lock', data: {entity_id: locks.map(x => x.id)}}] : []), ...(gars.length ? [{domain: 'cover', service: 'close_cover', data: {entity_id: gars.map(x => x.id)}}] : [])]);
        for (const x of list) this._optimistic(x.id, {state: x.kind === 'lock' ? 'locking' : 'closing'});
        return this._toast([locks.length ? `Locking ${locks.length === 1 ? locks[0].fullName : `${locks.length} locks`}` : '', gars.length ? `closing ${gars.length === 1 ? gars[0].fullName : `${gars.length} garage doors`}` : ''].filter(Boolean).join(', ').replace(/^c/, 'C') + '…', 'lock');
      }
      case 'son-exclude': {   // the popup's hold menu, or Settings → Security
        const before = this._profile.secureIgnored || [], out = before.includes(id), nm = itemName(m, id);
        await this._save({secureIgnored: out ? before.filter(x => x !== id) : [...before, id]});
        if (this._sheet?.type === 'son-menu') this._sheet = this._sheet.back;
        this._haptic(); this._render();
        return this._toast(out ? `Around the house watches ${nm} again` : `Around the house no longer watches ${nm}`, out ? 'shield' : 'eyeoff', () => this._save({secureIgnored: before}));
      }
      case 'lon-off': {
        if (!e?.on) return;
        this._haptic();
        this._call([{domain: 'light', service: 'turn_off', data: {entity_id: e.id}}]);
        return this._optimistic(id, {on: false});
      }
      case 'lon-all-off': {   // All lights off at the top of the Lights on popup (3.1.0): what it counts, less those held out of All off
        const skip = new Set(heldOutIds(this._profile, m)), lit = lightsOn(m, this._profile), ids = lit.filter(x => !skip.has(x.id)).map(x => x.id), kept = lit.length - ids.length;
        this._haptic();
        if (!ids.length) return this._toast(kept ? `Nothing turned off · ${kept} left on, not in All off` : 'Every light is already off', 'power');
        this._call([{domain: 'light', service: 'turn_off', data: {entity_id: ids}}]);
        for (const id2 of ids) this._optimistic(id2, {on: false});
        return this._toast(`Turned off ${ids.length} light${ids.length === 1 ? '' : 's'}${kept ? ` · ${kept} left on` : ''}`, 'power', () => this._call([{domain: 'light', service: 'turn_on', data: {entity_id: ids}}]));
      }
      case 'lon-exclude': case 'lon-include': {   // the popup's hold menu, or Settings → Rooms → Lights
        const before = this._profile.lightsIgnored || [], out = before.includes(id), nm = itemName(m, id);
        if (a === 'lon-include' && !out) return;
        await this._save({lightsIgnored: out ? before.filter(x => x !== id) : [...before, id]});
        if (this._sheet?.type === 'lon-menu') this._sheet = this._sheet.back;
        this._haptic(); this._render();
        return this._toast(out ? `${nm} counts again in Around the house` : `${nm} isn’t counted in Around the house`, out ? 'bulb' : 'eyeoff', () => this._save({lightsIgnored: before}));
      }
      case 'lon-add': this._sheet = {type: 'picker', target: 'lightmon', group: 'Lights', q: ''}; return this._render();
      case 'safe-exclude': case 'safe-include': {   // 257: the Action Menu's switch, or Settings → Home Page → Around the house → Excluded safety sensors
        const before = this._profile.safetyIgnored || [], out = before.includes(id), nm = itemName(m, id);
        if (a === 'safe-include' && !out) return;
        if (!out && m.entities[id]?.kind !== 'safety') return;
        await this._save({safetyIgnored: out ? before.filter(x => x !== id) : [...before, id]});
        this._haptic(); this._render();
        return this._toast(out ? `${nm} alerts on this display again` : `${nm} no longer alerts on this display · Security and Alerts still list it`, out ? 'shield' : 'eyeoff', () => this._save({safetyIgnored: before}));
      }
      case 'safe-add': this._sheet = {type: 'picker', target: 'safetymon', group: 'Safety sensors', q: ''}; return this._render();
      case 'alloff-toggle': {
        // 3.7.1: an appliance is held out until put back (allOffKeep); anything else until excluded by hand (allOffSkip).
        const P = this._profile, list = (P.allOffSkip || []).filter(x => m.entities[x]), keep = (P.allOffKeep || []).filter(x => m.entities[x]), out = isHeldOut(P, e || {id});
        const before = {allOffSkip: P.allOffSkip, allOffKeep: P.allOffKeep}, nm = itemName(m, id), shade = e?.kind === 'cover', media = id.startsWith('media_player.');
        this._save(out ? {allOffSkip: list.filter(x => x !== id), allOffKeep: isAppliance(e) ? [...new Set([...keep, id])] : keep}
          : {allOffSkip: isAppliance(e) ? list : [...list, id], allOffKeep: keep.filter(x => x !== id)});
        this._haptic();
        return this._toast(out ? `${nm} is back in ${shade ? 'Open all and Close all' : media ? 'All media off' : 'All off'}`
          : shade ? `${nm} stays where it is when every shade in its room opens or closes` : media ? `${nm} stays on when All media off is tapped` : `${nm} stays on when All off, All lights off or the screen saver’s Lights off is tapped`,
          out ? 'power' : 'hand', () => this._save(before));
      }
      case 'media-off': {   // All media off (3.1.0): the players this display's Media page lists, except those held out
        const r = mediaOffCalls(playerOrder(m, this._profile), this._profile.allOffSkip);
        this._haptic();
        if (!r.count) return this._toast(r.kept ? `Nothing turned off · ${r.kept} left on, not in All media off` : 'Every Media Player is already off', 'power');
        this._call(r.calls);
        for (const id2 of r.off) this._optimistic(id2, {state: 'off'});
        return this._toast(`Turned off ${r.count} speaker${r.count === 1 ? '' : 's'} & TV${r.count === 1 ? '' : 's'}${r.kept ? ` · ${r.kept} left on` : ''}`, 'power');
      }
      case 'laundry-open': return this._moreInfo(id);   // a washer or dryer's row on Home: its status in Home Assistant
      case 'house-off': {
        const rooms = shownRooms(this._profile, m).flatMap(([, , rs]) => rs), skip = heldOutIds(this._profile, m), all = rooms.map(r => roomOffCalls(m, r, roomDeviceIds({m, p: this._profile}, r), m.rooms[r], skip));
        const kept = all.reduce((n, r) => n + r.kept, 0);
        const ids = all.flatMap(r => r.calls).filter(c => c.domain === 'light').flatMap(c => [].concat(c.data.entity_id));
        if (!ids.length) return kept ? this._toast(`Nothing turned off · ${kept} left on, not in All off`, 'power') : undefined;
        this._call([{domain: 'light', service: 'turn_off', data: {entity_id: ids}}]);
        for (const id2 of ids) if (m.entities[id2]?.on) this._optimistic(id2, {on: false});
        const undo = all.flatMap(r => r.undo).filter(c => c.domain === 'light');
        return this._toast(`Turned off ${undo.length} light${undo.length === 1 ? '' : 's'}${kept ? ` · ${kept} left on` : ''}`, 'power', () => this._call(undo));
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
      case 'climpreset': if (e?.kind === 'climate') { this._call([{domain: 'climate', service: 'set_preset_mode', data: {entity_id: e.id, preset_mode: el.dataset.v}}]); return this._optimistic(id, {preset: el.dataset.v}); } return;   // 4.1.0: Fan & presets
      case 'fanmode': this._call(fanModeCalls(e, el.dataset.v)); return this._optimistic(id, {fanMode: el.dataset.v});
      case 'sel-player': this._selPlayer = id; return this._render();
      // 5.1 Media: Start Media, Remove from Active Players, the large player's •••, a TV with no remote
      case 'mx-start': this._sheet = {type: 'mx-start'}; return this._render();
      case 'mx-add': {
        if (!e) return;
        this._selPlayer = id; this._sheet = null; this._haptic();
        this._toast(`${e.name} added · choose something to play`, 'plus');
        return this._save({mediaActive: addActive(this._profile.mediaActive, id, Date.now())});
      }
      case 'mx-remove': {
        if (!e) return;
        const before = this._profile.mediaActive;
        if (this._selPlayer === id) this._selPlayer = null;
        if (this._sheet?.type === 'item') this._sheet = null;
        this._haptic();
        this._toast(`${e.name} removed from Active players · playback unchanged`, 'check', () => this._save({mediaActive: before}));
        return this._save({mediaActive: removeActive(before, e)});
      }
      case 'mx-menu': return e ? this._openMenu(id, 'players') : undefined;
      case 'mx-noremote': if (e) { this._sheet = {type: 'mx-noremote', id}; } return this._render();
      // Media Favorites (5.1): the shelf, its player picker and Action Menu, and ☆ in the browser and the list of sources
      case 'mx-fav': return this._mxFavOpen(el.dataset.v);
      case 'mx-fav-pick': {
        const s = this._sheet;
        if (s?.type !== 'mx-fav' || !id) return;
        const picked = new Set(s.picked);
        if (picked.has(id)) picked.delete(id); else picked.add(id);
        this._sheet = {...s, picked, results: null};
        return this._render();
      }
      case 'mx-fav-go': return this._mxFavGo();
      case 'mx-fav-menu': if (this._mxFav(el.dataset.v)) this._sheet = {type: 'mx-fav-menu', id: el.dataset.v}; return this._render();
      case 'mx-fav-rename': if (!this._profile.locked) this._sheet = {type: 'mx-fav-rename', id: el.dataset.v, back: this._sheet}; return this._render();
      case 'mx-fav-art': if (!this._profile.locked) this._sheet = {type: 'mx-fav-art', id: el.dataset.v, back: this._sheet}; return this._render();
      case 'mx-fav-name': {
        const f = this._mxFav(el.dataset.v);
        if (!f || this._profile.locked) return;
        const v = el.dataset.reset ? null : this.shadowRoot.querySelector('[data-mxfav-name]')?.value || null;
        this._sheet = this._sheet?.back || null;
        this._toast(v && v.trim() && v.trim() !== f.title ? `Renamed ${v.trim()}` : `${f.title} uses its own name`, 'pencil');
        return this._mxFavsSave(favRename(this._store.household().mediaFavs, f.id, v));
      }
      case 'mx-fav-setart': {
        const f = this._mxFav(el.dataset.v);
        if (!f || this._profile.locked) return;
        const raw = el.dataset.reset ? '' : (this.shadowRoot.querySelector('[data-mxfav-art]')?.value || '').trim();
        if (raw && !keepArt(raw)) return this._toast('Use an address that starts with https:// or /local/', 'alert');
        this._sheet = this._sheet?.back || null;
        this._toast(raw ? 'Artwork changed' : 'Back to its own artwork', 'image');
        return this._mxFavsSave(favSetArt(this._store.household().mediaFavs, f.id, raw || null));
      }
      case 'mx-fav-move': if (this._profile.locked) return; this._haptic(); return this._mxFavsSave(favMove(this._store.household().mediaFavs, el.dataset.v, +el.dataset.by));
      case 'mx-fav-remove': {
        const f = this._mxFav(el.dataset.v), before = this._store.household().mediaFavs;
        if (!f || this._profile.locked) return;
        this._sheet = null; this._haptic();
        this._toast(`${favTitle(f)} removed from Media Favorites`, 'trash', () => this._mxFavsSave(before));
        return this._mxFavsSave(favRemove(before, f.id));
      }
      case 'mx-fav-add': if (!this._profile.locked) this._sheet = {type: 'mx-fav-add'}; return this._render();
      case 'mx-fav-star': {   // ☆ on an item in the media browser (or its menu): kept with the library it came from
        const s = this._sheet?.type === 'mx-bitem' ? this._sheet.back : this._sheet, c = s?.type === 'browse' ? s.node?.children?.[+el.dataset.v] : null, p0 = s && m.entities[s.id];
        if (!c || !p0 || this._profile.locked) return;
        const via = (p0.copies || []).find(x => x.id === s.via) || {id: s.via, platform: p0.platform, entry: p0.entry};
        const list = this._store.household().mediaFavs || [], fav = favFromBrowse(c, via, {list});
        if (!fav) return this._toast('This one can’t be kept as a favorite', 'alert');
        const r = favToggle(list, fav);
        if (r.full) return this._toast('Media Favorites is full · remove one first', 'alert');
        this._haptic();
        this._toast(r.on ? `${fav.title} added to Media Favorites` : `${fav.title} removed from Media Favorites`, 'star');
        return this._mxFavsSave(r.list);
      }
      case 'mx-fav-src': {   // ☆ beside an app or input in a player's list of sources
        if (!e || this._profile.locked) return;
        const list = this._store.household().mediaFavs || [], fav = favFromSource(el.dataset.v, e, {list});
        const r = fav && favToggle(list, fav);
        if (!r) return;
        if (r.full) return this._toast('Media Favorites is full · remove one first', 'alert');
        this._haptic();
        this._toast(r.on ? `${fav.title} added to Media Favorites` : `${fav.title} removed from Media Favorites`, 'star');
        return this._mxFavsSave(r.list);
      }
      case 'mpower': this._keepPlayer(); this._mxTouched(id); this._call(powerCalls(e, el.dataset.v === 'on')); return this._optimistic(id, {state: el.dataset.v === 'on' ? 'on' : 'off'});
      case 'lock': this._call(lockCalls(e, true)); this._toast(`Locking ${e.fullName}…`, 'lock'); return this._optimistic(id, {state: 'locking'});
      // Vehicles: a car's lock, start and climate aren't the house's, so they're read from the car (cars.js), not m.entities.
      case 'car-lock': this._call(lockCalls({id}, true)); this._toast(`Locking ${this._haName(id)}…`, 'lock'); return;
      case 'car-unlock': return this._sensitive({id, domain: 'lock', fullName: this._haName(id)}, 'unlock');
      // Remote start (punch list 62): only what the car's integration offers. A start asks first (with the safety note) and is watched
      // until the car says it's running; a car that starts through its integration's action asks how long and how warm.
      case 'car-wait-off': { const {[el.dataset.v]: gone, ...rest} = this._carPending || {}; if (!gone) return; this._carPending = rest; if (!Object.keys(rest).length) { clearInterval(this._carTimer); this._carTimer = null; } return this._render(); }
      case 'car-start': case 'car-stop': case 'car-extend': {
        const car = (m.cars || []).find(c => c.id === el.dataset.v), c = car && carControls(car, this._hass.states, this._hass.services);
        if (!c) return;
        if (a === 'car-extend') { this._call([{domain: 'button', service: 'press', data: {entity_id: c.extend}}]); return this._toast(`Extending: ${car.name}`, 'power'); }
        if (a === 'car-stop' || (c.running && c.stop?.kind === 'switch')) { this._call([carStartCall(c, 'stop', car)]); return this._carWatch(car, 'stop', c); }
        if (c.opts) { const o = carStartOpts(this._profile.carStart?.[car.id], c.opts, this._hass.config?.unit_system?.temperature); this._sheet = {type: 'car-start', car: car.id, min: o.min, temp: o.temp}; return this._render(); }
        const s = {title: `Start ${car.name}?`, detail: CAR_SAFETY, ok: 'Start', ic: 'power', calls: [carStartCall(c, 'start', car)], done: 'Starting…', car: car.id, what: 'start'};
        if (this._profile.confirmSecurity) { this._sheet = {type: 'confirm', ...s}; return this._render(); }
        return this._runSensitive(s);
      }
      case 'car-start-opt': { const s = this._sheet, k = el.dataset.k; this._sheet = {...s, [k]: +el.dataset.v}; return this._render(); }
      case 'car-start-go': {
        const s = this._sheet, car = (m.cars || []).find(c => c.id === s?.car), c = car && carControls(car, this._hass.states, this._hass.services);
        if (!c?.opts) return;
        const o = carStartOpts({min: s.min, temp: s.temp}, c.opts, this._hass.config?.unit_system?.temperature);
        this._sheet = null;
        this._save({carStart: {...this._profile.carStart, [car.id]: {min: o.min, temp: o.temp}}});
        this._call([carStartCall(c, 'start', car, o)]);
        return this._carWatch(car, 'start', c);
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
      case 'protect-ask': this._sheet = {type: 'protect'}; return this._render();   // always asks: it moves garage doors
      case 'protect-go': this._sheet = null; return this._protect();
      case 'protect-all': this._protectAll = !this._protectAll; this._render(); return;   // 4.1.0: Protected status lists every eligible entity (this visit only)
      case 'protect-pick': case 'protect-arm': {   // Settings → Security → Protect This House
        const cur = cleanProtect(this._profile.protect), ids = protectChosen(this._model, this._profile).map(x => x.id), v = el.dataset.id;
        if (a === 'protect-arm') return PROTECT_ARM.includes(el.dataset.v) ? this._save({protect: {...cur, arm: el.dataset.v}}) : undefined;
        return this._save({protect: {...cur, ids: ids.includes(v) ? ids.filter(x => x !== v) : [...ids, v]}});
      }
      case 'ask-unlock': case 'ask-garage-open': {   // from a history popup, Cancel or the answer comes back to it (3.1.0)
        const from = ['state-history', 'secure-on'].includes(this._sheet?.type) ? this._sheet : null;
        this._sensitive(e, a === 'ask-unlock' ? 'unlock' : 'open');
        if (from && this._sheet?.type === 'confirm') { this._sheet.back = from; this._render(); }
        return;
      }
      case 'shutter-close': this._call(coverCalls(e, false)); this._toast(`Closing ${e.fullName}…`, 'shutter'); return this._optimistic(id, {state: 'closing'});   // 183
      case 'shutter-open': return this._openCover(e);
      case 'garage-close': this._call(coverCalls(e, false)); this._toast(`Closing ${e.fullName}…`, 'garage'); return this._optimistic(id, {state: 'closing'});
      case 'ask-alarm': {
        const st = el.dataset.v, label = el.textContent.trim();
        if (!e || e.state === st) return;
        if (alarmNeedsCode(e, st)) return this._moreInfo(id);   // a code is typed in Home Assistant's own keypad
        return this._sensitive(e, st, label);
      }
      case 'cal-month': {   // the arrows: a day, a week or a month back or on, by the view (3.0.7)
        const at = calStep(cleanCalView(this._profile.calView), this._cal.at, +el.dataset.d);
        this._cal = {...this._cal, at, month: zDate(zYear(at), zMonth(at), 1), day: null, events: []};
        this._render();
        return this._loadMonth();
      }
      case 'cal-today': {
        const n = new Date(), at = zDate(zYear(n), zMonth(n), zDay(n)), view = cleanCalView(this._profile.calView);
        const same = +calRange(view, this._cal.at).from === +calRange(view, at).from;
        this._cal = {...this._cal, at, month: zDate(zYear(n), zMonth(n), 1), day: null, ...(same ? {} : {events: []})};
        this._render();
        return same ? undefined : this._loadMonth();
      }
      case 'cal-view': {   // Day, Week or Month, saved for this display (3.0.7)
        const view = cleanCalView(el.dataset.v), n = new Date(), m = this._cal.month;
        if (view === cleanCalView(this._profile.calView)) return;
        // Into Day or Week from a month: today when it's in that month, otherwise the month's 1st.
        const at = view !== 'month' && zMonth(m) === zMonth(n) && zYear(m) === zYear(n) ? zDate(zYear(n), zMonth(n), zDay(n)) : this._cal.at;
        this._cal = {...this._cal, at, month: zDate(zYear(at), zMonth(at), 1), day: null, events: []};
        await this._save({calView: view});
        this._render();
        return this._loadMonth();
      }
      case 'cal-day': this._sheet = {type: 'cal-day', day: el.dataset.v}; return this._render();
      case 'cal-event': this._sheet = {type: 'cal-event', key: el.dataset.v, back: this._sheet?.type === 'cal-day' ? this._sheet : null}; return this._render();
      // Adding, changing and deleting events (item 85), where the calendar allows it; Interface lock blocks them.
      case 'cal-add': {
        const cals = calWritable(this._model, this._profile.calendarsOff), view = cleanCalView(this._profile.calView), n = new Date();
        if (!cals.length) return;
        const day = el.dataset.v ? keyDay(el.dataset.v) : view === 'day' ? this._cal.at : n;
        const off = this._profile.calPageOff || [], cal = (cals.find(c => !off.includes(c.id)) || cals[0]).id;
        this._sheet = {type: 'cal-edit', key: null, draft: calDraft(cal, day, n), err: null, back: this._sheet?.type === 'cal-day' ? this._sheet : null};
        return this._render();
      }
      case 'cal-edit': {
        const e = this._cal.events.find(x => x.key === el.dataset.v) || this._events.find(x => x.key === el.dataset.v);
        if (!e || !calCan(this._model, e.calendarId, 'update')) return;
        this._sheet = {type: 'cal-edit', key: e.key, rid: !!e.rid, draft: draftOf(e), err: null, back: this._sheet};
        return this._render();
      }
      case 'cal-edit-set': {
        const d = this._calDraftRead();
        if (!d) return;
        const k = el.dataset.k, v = k === 'allDay' ? el.dataset.v === 'true' : el.dataset.v;
        if (k === 'allDay' && v && d.endDate < d.date) d.endDate = d.date;
        this._sheet = {...this._sheet, draft: {...d, [k]: v}, err: null};
        return this._render();
      }
      case 'cal-edit-save': {
        const s = this._sheet, d = this._calDraftRead();
        if (!d || s.busy) return;
        const bad = draftProblem(d);
        if (bad) { this._sheet = {...s, draft: d, err: bad}; return this._render(); }
        this._sheet = {...s, draft: d};
        if (!s.key) return this._calSend(calCreateMsg(d), `Added to ${this._model.calendars.find(c => c.id === d.cal)?.name || 'the calendar'}`, 'added');
        const e = this._cal.events.find(x => x.key === s.key) || this._events.find(x => x.key === s.key);
        if (!e) { this._sheet = {...s, draft: d, err: 'This event isn’t on the calendar any more'}; return this._render(); }
        return this._calSend(calUpdateMsg(e, d), 'Event saved', 'saved');
      }
      case 'cal-delete': {
        const s = this._sheet, e = this._cal.events.find(x => x.key === el.dataset.v) || this._events.find(x => x.key === el.dataset.v);
        if (s?.type !== 'cal-event' || !e || !calCan(this._model, e.calendarId, 'delete')) return;
        if (el.dataset.sure !== 'go') { this._sheet = {...s, sure: el.dataset.sure}; return this._render(); }   // a second tap deletes
        return this._calSend(calDeleteMsg(e, el.dataset.range || ''), `${e.title} deleted`, 'deleted');
      }
      case 'cal-todo-done': this._sheet = this._sheet?.back || null; return this._famTick(id, el.dataset.uid);   // a to-do on its day: done, as on the Family page
      case 'cal-pick': this._sheet = {type: 'cal-pick'}; return this._render();   // GitHub #15: many calendars choose in a list
      case 'cal-page-all': return this._save({calPageOff: []});
      case 'cal-page-cal': {   // the page's chips: this page only (Home's Up next keeps it)
        const off = this._profile.calPageOff || [], v = el.dataset.v;
        return this._save({calPageOff: off.includes(v) ? off.filter(x => x !== v) : [...off, v]});
      }
      case 'todo-tick': return this._famTick(id, el.dataset.uid);   // Home's to-do tile too: who ticked it off goes in its note, as on the Family page
      case 'todo-clear': return this._call(todoClearCalls(id));
      case 'wx-day': this._sheet = {type: 'wx-day', id, i: +el.dataset.v || 0, back: this._sheet?.type === 'weather' ? this._sheet : null}; return this._render();   // a day's forecast (GitHub #10)
      case 'wx-warn': if (this._sheet?.type === 'wx-day') this._sheet = {...this._sheet, open: this._sheet.open === el.dataset.v ? null : el.dataset.v}; return this._render();   // a warning's full text, and closed again
      case 'close-sheet':
        if (this._sheet?.type === 'tile-add' && !this._profile.locked && (cleanTiles(this._profile.tiles).seen || []).length < CARD_REG.length) { const t = cleanTiles(this._profile.tiles); this._sheet = null; return this._save({tiles: {...t, seen: CARD_REG.map(c => c.id)}}); }   // the Add panel has been seen: nothing in it is New any more
        if (this._sheet?.type === 'hapage') { this._healthCache = null; this._loadRepairs(); }   // a repair or backup may have been dealt with
        if (this._sheet?.type === 'ann-pick' && this._arrange?.startsWith('ann:')) { this._arrange = null; this._html = null; }   // moving speakers in the picker ends with it
        if (this._sheet?.bell) this._bellRelease();   // 178
        // 194: the X at the top and a tap outside close every popup; a Cancel or Done inside one still goes back a step.
        // 5.0.2 (GitHub #85): except back to a room's panel, when the popup was opened from one: the room is where you were working.
        if (el?.matches?.('.scrim') || el?.closest?.('.sheet-h, .sheet-fx')) { let b = this._sheet?.back; while (b && b.type !== 'room') b = b.back; this._sheet = b || null; }
        else this._sheet = this._sheet?.back || null;
        return this._render();
      case 'sheet-back':
        if ((this._sheet?.type === 'item' || this._sheet?.type === 'source') && (this._sheet.sub || this._sheet.renaming)) { this._sheet = {...this._sheet, sub: null, renaming: false, seen: null}; return this._render(); }   // an Action Menu's own page: back to the menu
        if (this._sheet?.bell) this._bellRelease(); this._sheet = this._sheet?.back || null; return this._render();   // 194: one step back
      case 'am-sub': if (this._sheet?.type === 'item' || this._sheet?.type === 'source') { this._sheet = {...this._sheet, sub: el.dataset.v, seen: el.dataset.v === 'camfav' ? camScIds(this._ctx(), id || this._sheet.id) : null}; this._render(); } return;   // 4.1.0: Appearance, Move, Hide, Camera favorites
      case 'bell-on': return this._save({doorbell: cleanDoorbell({...this._profile.doorbell, on: !this._profile.doorbell?.on})});   // 178: Settings → Security → Doorbell
      case 'bell-buttons': this._sheet = {type: 'picker', target: 'bell', group: 'Lights', q: ''}; return this._render();   // 179
      case 'bell-secs': return this._save({doorbell: cleanDoorbell({...this._profile.doorbell, secs: +el.dataset.v})});
      case 'bell-test': { const b = ringingBells({...this._profile.doorbell, on: true}, this._hass.states, this._finder().registry)[0];
        if (!b) return this._toast('No doorbell in Home Assistant · choose a custom doorbell', 'alert');
        return this._ringBell(b, this._bellCam(b)); }
      case 'bell-pin': if (this._sheet?.bell) { this._sheet = {...this._sheet, bell: {...this._sheet.bell, pinned: !this._sheet.bell.pinned}}; if (!this._sheet.bell.pinned) { clearTimeout(this._bellTimer); this._bellTimer = setTimeout(() => this._bellDone(), (this._profile.doorbell.secs || 60) * 1000); } } return this._render();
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
      case 'alarms-open': this._clockTab = 'alarm'; return this._alarmOpen();
      case 'alarms-ks': window.open('ks://alarms', '_blank'); return;
      // Family (3.1.0)
      case 'fam-tick': return this._famTick(id, el.dataset.uid);
      case 'fam-item': this._sheet = {type: 'fam-item', id, uid: el.dataset.uid}; return this._render();
      case 'fam-del': {
        const s = this._sheet, item = this._famItem(id, el.dataset.uid);
        if (!item) return;
        if (!s?.sure) { this._sheet = {...s, sure: true}; return this._render(); }
        this._call(familyRemoveCalls(id, item));
        this._sheet = null;
        return this._toast(`${item.summary} deleted`, 'trash');
      }
      case 'fam-who-pick': {
        const s = this._sheet, people = famInfo(this._ctx()).people, who = people.find(x => x.id === id) || null;
        if (s?.type !== 'fam-who') return;
        this._famPicked = {id: who?.id || null, until: Date.now() + ACTOR_MS};
        this._sheet = s.back || null;
        s.go(who, true);
        return this._render();
      }
      case 'fam-who-forget': this._famPicked = null; return this._render();
      case 'coin-flip': return this._coinFlip();
      case 'chores-open': return this._choresOpen();
      case 'chore-new': this._sheet = {...this._sheet, draft: {name: '', who: null, days: [0, 1, 2, 3, 4, 5, 6], time: null}, edit: null, sure: false, error: null}; return this._render();
      case 'chore-edit': { const c = (this._sheet?.chores || []).find(x => x.id === id); if (c) this._sheet = {...this._sheet, draft: {...c, days: [...c.days]}, edit: id, sure: false, error: null}; return this._render(); }
      case 'chore-day': { const d = this._sheet.draft, v = +el.dataset.v; this._sheet = {...this._sheet, draft: {...d, days: d.days.includes(v) ? d.days.filter(x => x !== v) : [...d.days, v].sort()}}; return this._render(); }
      case 'chore-save': return this._choreSave();
      case 'chore-del': return this._choreDelete(id);
      case 'fam-make-list': return this._famMakeList();
      case 'alarm-say': this._sheet = {...this._sheet, draft: {...this._sheet.draft, say: el.dataset.v}, error: null}; return this._render();
      case 'alarm-rec': return this._alarmRecorder ? this._alarmRecStop(true) : this._alarmRec();
      case 'alarm-rec-play': return this._alarmRecPlay();
      case 'alarm-rec-clear': { const r = this._sheet?.rec; if (r?.url) URL.revokeObjectURL(r.url); this._sheet = {...this._sheet, rec: {cleared: true}}; return this._render(); }
      case 'alarm-new': return this._alarmOpen(this._alarmDraft());
      case 'alarm-edit': return this._alarmOpen(this._alarmDraft(id), id);
      case 'alarm-back': return this._alarmOpen();
      case 'alarm-on': return this._alarmToggle(id);
      case 'ks-skip': return this._ksSkip(el.dataset.node, id);
      case 'alarm-save': return this._alarmSave();
      case 'alarm-del': return this._alarmDelete(id);
      case 'alarm-day': case 'alarm-sat': case 'alarm-phone': {
        const s = this._sheet, k = {'alarm-day': 'days', 'alarm-sat': 'sats', 'alarm-phone': 'phones'}[el.dataset.act], v = k === 'days' ? +el.dataset.v : el.dataset.v, list = s.draft[k];
        this._sheet = {...s, error: null, sure: false, draft: {...s.draft, [k]: list.includes(v) ? list.filter(x => x !== v) : [...list, v].sort()}};
        return this._render();
      }
      case 'alarm-repeat': this._sheet = {...this._sheet, draft: {...this._sheet.draft, repeat: +el.dataset.v}}; return this._render();
      case 'alarm-speakers': {
        if (!this._ann.info) { this._annLoad(true); return; }
        this._sheet = {type: 'ann-pick', forAlarm: true, back: this._sheet, ids: [...this._sheet.draft.speakers], name: '', q: ''};
        return this._render();
      }
      case 'ann-load': return this._annLoad(true);
      // The voice for typed messages (3.1.0): this display's, or (alarm-voice) one alarm's. The house voice stays HA-nnounce's own.
      case 'ann-voice': case 'alarm-voice': {
        const info = this._ann.info;
        if (!info) { this._annLoad(true); return; }
        const forAlarm = el.dataset.act === 'alarm-voice', cur = cleanVoice(forAlarm ? this._sheet?.draft?.voice : this._profile.announceVoice);
        this._sheet = {type: 'ann-voice', forAlarm, back: forAlarm ? this._sheet : null, engine: cur?.engine || info.ttsEngine, language: cur?.language || null};
        this._annTtsLoad();
        return this._render();
      }
      case 'ann-voice-engine': this._sheet = {...this._sheet, engine: el.dataset.v, language: null, result: null}; return this._render();
      case 'ann-voice-reload': return this._annTtsLoad(true);
      case 'ann-voice-test': return this._annVoiceTest(el);
      case 'ann-quiet': this._haptic(); return this._call([{domain: 'switch', service: 'toggle', data: {entity_id: id}}]);   // 196: HA-nnounce's Quiet hours switch
      case 'ann-voice-pick': {
        const s = this._sheet, v = this._annVoiceOf(el);
        if (s.forAlarm) { this._sheet = {...s, back: {...s.back, draft: {...s.back.draft, voice: v}}}; return this._render(); }
        return this._save({announceVoice: v});
      }
      case 'ann-voice-done': this._sheet = this._sheet?.forAlarm ? this._sheet.back : null; return this._render();
      // The page's speaker list (one tick per speaker; a room is only a heading), its groups on top, Clear all and Save group.
      case 'ann-sel': { const ids = this._annTargets().ids, next = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]; this._ann = {...this._ann, result: null}; return this._save({announceLast: next.length ? {kind: 'pick', ids: next} : null}); }
      case 'ann-group': { const g = (this._store.household().announceSets || []).find(x => x.id === id), hid = this._profile.hidden.ann || []; return g && this._save({announceLast: {kind: 'pick', ids: g.ids.filter(x => !hid.includes(x))}}); }
      case 'ann-room': {   // a room's box: tick every speaker in it that answers, or untick them all once they all are
        const info = this._annInfo(), ids = this._annTargets().ids;
        const room = (info?.speakers || []).filter(x => (x.areaId || '') === el.dataset.v && x.available).map(x => x.id);
        const all = room.length && room.every(x => ids.includes(x)), next = all ? ids.filter(x => !room.includes(x)) : [...ids, ...room.filter(x => !ids.includes(x))];
        this._ann = {...this._ann, result: null};
        return this._save({announceLast: next.length ? {kind: 'pick', ids: next} : null});
      }
      case 'rr-show': {   // a Room climate tile's reading, shown or hidden on this display (item 109)
        const sec = rrSection(el.dataset.room), id = el.dataset.id;
        return this._save(hidePatch(this._profile, sec, id, !isHidden(this._profile, sec, id)));
      }
      case 'room-name': {   // a photo tile's name on the Rooms page, this display only (3.7.0)
        const rid = el.dataset.room, list = this._profile.roomsNoName || [], hide = !list.includes(rid);
        return this._save({roomsNoName: hide ? [...list, rid] : list.filter(x => x !== rid)});
      }
      case 'room-gray': {   // GitHub #42: this room's photo kept in color while Gray when off is on, this display only
        const rid = el.dataset.room, list = this._profile.roomsColor || [], keep = !list.includes(rid);
        return this._save({roomsColor: keep ? [...list, rid] : list.filter(x => x !== rid)});
      }
      case 'room-names-all': {
        const before = this._profile.roomsNoName || [];
        this._toast('Every room’s name is back on its photo', 'check', () => this._save({roomsNoName: before}));
        return this._save({roomsNoName: []});
      }
      case 'ann-default': {   // the group's hold menu: this display's default group, ticked again after announceClear minutes (3.3.0)
        const on = this._profile.announceDefault !== id;
        await this._save({announceDefault: on ? id : null});
        return this._toast(on ? (this._profile.announceClear ? 'Default group: ticked again whenever this display is left alone' : 'Default group set · turn on Start fresh in Settings → Announcements to use it') : 'No default group', 'check');
      }
      case 'ann-grp-ren': this._sheet = {type: 'ann-grp', id, renaming: true}; this._render(); return this.shadowRoot.querySelector('[data-ann-grpname]')?.select();
      case 'ann-grp-rename': {
        const name = (this.shadowRoot.querySelector('[data-ann-grpname]')?.value || '').trim().slice(0, 40), sets = this._store.household().announceSets || [];
        if (!name) return this._toast('Give the group a name', 'alert');
        await this._store.setAnnounceSets(sets.map(g => (g.id === id ? {...g, name} : g)));
        this._sheet = null; this._toast(`Renamed to “${name}”`, 'check');
        return this._render();
      }
      case 'ann-grp-del': {
        if (el.dataset.sure !== '1') { this._sheet = {type: 'ann-grp', id, sure: true}; return this._render(); }   // the second tap is marked on the button
        const sets = this._store.household().announceSets || [], g = sets.find(x => x.id === id);
        await this._store.setAnnounceSets(sets.filter(x => x.id !== id));
        this._sheet = null; this._toast(`${g?.name || 'Group'} deleted`, 'check', async () => { await this._store.setAnnounceSets(sets); this._render(); });
        return this._render();
      }
      case 'ann-rename': this._sheet = {type: 'ann-spk', id, section: el.dataset.sec, haName: this._haName(id), renaming: true, back: this._sheet?.back || null}; this._render(); return this.shadowRoot.querySelector('[data-alias-input]')?.focus();
      case 'ann-clear': this._ann = {...this._ann, saving: false, result: null}; return this._save({announceLast: null});
      case 'ann-group-new': this._ann = {...this._ann, saving: true, groupName: ''}; this._render(); return this.shadowRoot.querySelector('[data-ann-groupname]')?.focus();
      case 'ann-group-cancel': this._ann = {...this._ann, saving: false}; return this._render();
      case 'ann-group-save': {
        const name = (this.shadowRoot.querySelector('[data-ann-groupname]')?.value ?? this._ann.groupName ?? '').trim().slice(0, 40), ids = this._annTargets().ids, sets = this._store.household().announceSets || [];
        if (!name) return this._toast('Give the group a name', 'alert');
        if (ids.length < 2) return;
        await this._store.setAnnounceSets([...sets, {id: `s${Date.now().toString(36)}`, name, ids}]);
        this._ann = {...this._ann, saving: false, groupName: ''};
        this._toast(`${name} saved for every display`, 'check');
        return this._render();
      }
      case 'ann-pick': case 'ann-set-edit': return this._annPickOpen(el.dataset.act === 'ann-set-edit', el.dataset.id || null);
      case 'ann-view': return this._save({annView: el.dataset.v === 'rooms' ? 'rooms' : 'devices'});   // 3.7.1: Devices or Rooms
      case 'ann-tick-room': {   // Choose speakers' Rooms view: a room's speakers that answer, ticked or unticked together
        const s = this._sheet, room = (this._annInfo()?.speakers || []).filter(x => (x.areaId || '') === el.dataset.v && x.available).map(x => x.id);
        const all = room.length && room.every(x => s.ids.includes(x)), ids = all ? s.ids.filter(x => !room.includes(x)) : [...s.ids, ...room.filter(x => !s.ids.includes(x))];
        this._sheet = {...s, ids, error: null}; return this._render();
      }
      case 'ann-tick': { const s = this._sheet, ids = s.ids.includes(id) ? s.ids.filter(x => x !== id) : [...s.ids, id]; this._sheet = {...s, ids, error: null}; return this._render(); }
      case 'ann-pick-done': return this._annPickDone();
      case 'ann-set-del': return this._annSetDelete(el.dataset.id);
      case 'ann-mode': this._ann = {...this._ann, mode: el.dataset.v, result: null}; return this._render();
      case 'ann-opt': { const k = el.dataset.k, v = el.dataset.v; this._ann = {...this._ann, [k]: v === '' ? null : k === 'volume' && v !== 'keep' ? +v : v}; return this._render(); }
      case 'ann-rec': return this._ann.rec ? this._annStop(true) : this._annRecord();
      case 'ann-cancel': return this._annStop(false);
      case 'ann-say': return this._annSay(el.dataset.force === '1');
      case 'ann-replay': return this._annReplay();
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
      case 'icon-open': if (!e) return; this._sheet = {type: 'icon-pick', id, back: this._sheet, haRenamable: this._haRenamable(id)}; return this._render();   // item 147: from the item's hold menu, back to it
      case 'icon-set': {   // a line icon, Home Assistant's (mdi:) as typed, or '' for the default; this display only
        if (!e) return;
        let v = el.dataset.v || '';
        if (v === 'mdi') {
          v = (this.shadowRoot.querySelector('[data-icon-mdi]')?.value || '').trim().toLowerCase();
          if (v && !v.startsWith('mdi:')) v = `mdi:${v}`;
          if (v && !/^mdi:[a-z0-9-]{1,60}$/.test(v)) return this._toast('That isn’t an icon name: try one like mdi:lamp', 'alert', null, 4000);
        }
        // 4.1.0: where it goes, as Change icon's Apply change to says
        const scope = this._hass.user?.is_admin && !this._profile.locked ? this.shadowRoot.querySelector('input[name=am-scope]:checked')?.value || 'local' : 'local';
        if (scope === 'ha') {
          if (v && !v.startsWith('mdi:')) return this._toast('Home Assistant takes its own icons only: type one like mdi:lamp, or choose Default', 'alert', null, 5000);
          this._sheet = {type: 'confirm', ic: 'pencil', title: 'Change the icon in Home Assistant?', detail: `${e.name} gets ${v ? v : 'its usual icon'} for everyone: every display, and Home Assistant itself. Its ID stays ${id}.`, ok: 'Change icon', haIcon: {id, v}, back: this._sheet};
          return this._render();
        }
        if (scope === 'all') { this._sheet = this._sheet?.back || null; return this._iconAll(id, v); }
        const {[id]: _old, ...icons} = this._profile.icons || {};
        if (v) icons[id] = v;
        this._sheet = this._sheet?.back || null;
        this._toast(v ? `${e.name} has a new icon` : `${e.name} is back to its usual icon`, 'check', () => this._save({icons: this._profile.icons ? {...this._profile.icons, [id]: _old} : {}}));
        return this._save({icons});
      }
      case 'airvac': if (!e) return; this._sheet = {type: 'airvac', id, back: this._sheet && this._sheet.type !== 'menu' ? this._sheet : null}; return this._render();   // item 164: its popup, over the room it came from
      case 'airvac-set': {   // a humidifier's power, target or mode; a vacuum's Start, Pause, Dock, Locate or suction
        if (!e?.available) return;
        const what = el.dataset.what, v = el.dataset.v, calls = e.kind === 'vacuum' ? vacuumCalls(e, what, v) : humidifierCalls(e, what, v);
        if (!calls.length) return;
        this._call(calls); this._haptic();
        const patch = e.kind === 'vacuum' ? (what === 'fan' ? {fanSpeed: v} : {start: {activity: 'cleaning'}, pause: {activity: 'paused'}, stop: {activity: 'idle'}, return_to_base: {activity: 'returning'}}[what])
          : what === 'on' || what === 'off' ? {on: what === 'on'} : what === 'mode' ? {mode: v} : {target: calls[0].data.humidity};
        return patch ? this._optimistic(id, patch) : this._render();
      }
      case 'toggle': return e && this._toggle(e);
      case 'helper-text': case 'helper-date': {   // 4.1.0: a text or date helper's field in its Action Menu, saved with Save or Enter
        const box = el.closest('.am-hedit'), input = box?.querySelector('[data-helper-input]');
        if (!e || !input) return;
        const r = helperChange(e, a.slice(7), input.value);
        if (r.error) return this._toast(r.error, 'alert');
        if (!r.calls.length) return this._toast(e.secret ? 'Type a new value first' : 'No change', 'check');
        this._call(r.calls); this._haptic(); input.blur();
        this._toast(`${e.fullName || e.name} saved`, 'check');
        return r.patch ? this._optimistic(id, r.patch) : this._render();
      }
      case 'helper-step': case 'helper-pick': case 'helper-reset': {   // a number, choice list or counter from its Tiles card or popup
        const {calls, patch} = helperChange(e, a.slice(7), a === 'helper-pick' ? el.dataset.v : +el.dataset.by);
        if (!calls.length) return;
        this._call(calls); this._haptic();
        return patch ? this._optimistic(id, patch) : this._render();
      }
      case 'pg-run': {   // the PG button's device (3.0.0): a lock locks, and unlocking asks first; the rest as Home's shortcuts
        if (!e) return;
        this._haptic();
        if (!e.available) return this._toast(`${e.fullName || e.name} is offline`, 'alert');
        if (e.kind === 'lock') return e.state === 'locked' ? this._sensitive(e, 'unlock') : (this._call(lockCalls(e, true)), this._toast(`Locking ${e.fullName}…`, 'lock'), this._optimistic(id, {state: 'locking'}));
        this._toggle(e);
        if (e.domain !== 'input_boolean' && e.kind !== 'cover') this._toast(e.domain === 'scene' ? `${e.name} on` : `${e.name}`, 'sparkle');
        return;
      }
      case 'run': {
        if (!e) return;
        this._toggle(e);
        if (this._sheet?.type === 'confirm') return;   // it asks first: the answer says what happened
        if (e.domain !== 'input_boolean') this._toast(e.domain === 'scene' ? `${e.name} on` : `${e.name}`, 'sparkle');
        return;
      }
      case 'level': if (this._askChange(e, brightnessCalls(e, +el.dataset.v), {on: true, brightness: +el.dataset.v})) return;
        this._call(brightnessCalls(e, +el.dataset.v)); return this._optimistic(id, {on: true, brightness: +el.dataset.v});
      case 'kelvin': if (this._askChange(e, kelvinCalls(e, +el.dataset.k), {on: true, kelvin: +el.dataset.k})) return;
        this._call(kelvinCalls(e, +el.dataset.k)); return this._optimistic(id, {on: true, kelvin: +el.dataset.k});
      case 'media': this._keepPlayer(); this._mxTouched(id); return this._call(mediaCalls(e, el.dataset.cmd));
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
      case 'group-open': this._keepPlayer(); this._sheet = {type: 'group', id, back: ['player', 'item'].includes(this._sheet?.type) ? this._sheet : null}; return this._render();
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
      case 'media-pick-open': this._keepPlayer(); this._sheet = {type: 'media-pick', id, kind: el.dataset.k, fav: !!el.dataset.fav, back: ['player', 'item'].includes(this._sheet?.type) || this._sheet?.type === 'mx-fav-add' ? this._sheet : null}; return this._render();
      case 'media-pick': {
        const k = el.dataset.k, c = e?.ctl?.[k];
        // From Add favorites, a tap keeps (or drops) the app or input rather than switching the player to it.
        if (this._sheet?.type === 'media-pick' && this._sheet.fav && k === 'source') return this._act({dataset: {act: 'mx-fav-src', id, v: el.dataset.v}});
        this._sheet = this._sheet?.back || null;
        // 5.1: a player that's off, picked from the list one of its copies still reports (a Roku's apps): sent to that copy.
        const offCopy = !c && k === 'source' && (e?.copies || []).find(x => x.available && (x.inputs || []).includes(el.dataset.v) && x.features & MP.source);
        if (offCopy) { this._haptic(); this._mxTouched(id); this._call([{domain: 'media_player', service: 'select_source', data: {entity_id: offCopy.id, source: el.dataset.v}}]); return this._render(); }
        if (!c) return this._render();
        this._haptic(); this._call(mediaPickCalls(e, k, el.dataset.v));
        return this._optimistic(id, {ctl: {...e.ctl, [k]: {...c, now: el.dataset.v}}});
      }
      // The remote (GitHub #10): its popup from the player, and each key, sent to the TV's or box's own remote
      case 'artwork-open': if (e?.picture) { this._keepPlayer(); this._sheet = {type: 'artwork', id, back: this._sheet?.type === 'player' ? this._sheet : null}; } return this._render();
      case 'remote-open': if (e?.remote) { this._keepPlayer(); this._sheet = {type: 'remote', id, back: ['player', 'item'].includes(this._sheet?.type) ? this._sheet : null}; } return this._render();
      case 'rc-key': { const c = e?.remote && remoteCall(e.remote, el.dataset.k); if (c) { this._haptic(); this._call([c]); } return; }
      case 'vol-step': if (e) { this._mxTouched(id); this._call(volumeStepCalls(e, el.dataset.v === 'up')); this._haptic(); } return;
      case 'mute': if (e) { this._call(muteCalls(e, !e.muted)); this._haptic(); this._optimistic(id, {muted: !e.muted}); } return;
      case 'home-add': this._sheet = {type: 'players', mode: 'add'}; return this._render();
      case 'media-add-hide': this._sheet = null; this._toast('Hidden · show it again in Settings → Home Page', 'eyeoff', () => this._save({mediaAdd: true})); return this._save({mediaAdd: false});
      case 'home-change': this._sheet = {type: 'players', mode: 'change', replace: id}; return this._render();
      case 'pick-player': return this._pickPlayer(id);
      case 'home-auto': this._haptic(); this._toast('Home’s Media Players are automatic again', 'check', this._homePlayersUndo()); return this._save(homePlayersPatch(this._profile, null));
      // The update notice (admins only): Update now asks once, What's new loads Home Assistant's notes, Later hides this version here.
      case 'update-ask': this._sheet = {type: 'update-ask'}; return this._render();
      case 'update-install': return this._installUpdate();
      case 'update-check': return this._checkUpdate();
      case 'update-notes': return this._loadUpdateNotes();
      case 'update-later': if (this._sheet?.type === 'update-notes') this._sheet = null; this._toast('The update notice is hidden until the next version', 'check', () => this._save({updateLater: this._profile.updateLater})); return this._save({updateLater: el.dataset.v || null});
      case 'home-room-open': this._sheet = {type: 'home-room'}; return this._render();
      case 'room-tsize': { const rid = homeRoomId(this._ctx()), {[rid]: _was, ...rest} = this._profile.roomTileSize || {}; return rid ? this._save({roomTileSize: el.dataset.v ? {...rest, [rid]: el.dataset.v} : rest}) : undefined; }   // 202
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
        return this._homePlayersSave(had ? before.filter(x => x !== id) : [...before, id]);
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
        const s = this._sheet?.type === 'mx-bitem' ? this._sheet.back : this._sheet, i = +el.dataset.v, c = i < 0 ? s?.node : s?.node?.children?.[i];
        if (!c?.can_play) return;
        const player = m.entities[s.id];
        this._call(playMediaCalls(s.via, c));
        this._haptic();
        this._toast(`Playing “${c.title || 'media'}” on ${player?.name || 'the player'}`, 'play');
        this._sheet = s.back || null;
        return this._render();
      }
      // The Home weather row's outside half: the expanded forecast. A person's photo: their panel and map.
      case 'weather': this._sheet = {type: 'weather', id, back: this._sheet?.type === 'source' ? this._sheet : null}; return this._render();   // 4.1.0: from Outside's Action Menu, Back returns to it
      case 'person': this._sheet = {type: 'person', id}; return this._render();
      case 'ring-find-open': this._sheet = {type: 'ring-find'}; return this._render();
      case 'msg-to': { const to = this._msg?.to || []; this._msg = {...this._msg, to: to.includes(id) ? to.filter(x => x !== id) : [...to, id]}; return this._render(); }
      case 'tile-focus': return el.querySelector('input')?.focus();
      case 'ring-go': return this._ring(id, false, el.dataset.v || null);
      case 'ring-stop': return this._ring(id, true, el.dataset.v || null);
      case 'ring-pick': await this._store.setRingDevice(id, el.dataset.v); return this._refresh();
      case 'ring-setup': return this._ringSetup();
      case 'ring-anyone': if (!this._hass.user?.is_admin) return; return this._save({ringAnyone: !this._profile.ringAnyone});
      case 'cal-extra': {   // Settings → Calendar: to-dos and the forecast on the page (item 85)
        const x = this._profile.calExtras || {};
        return this._save({calExtras: {...x, [el.dataset.k]: !x[el.dataset.k]}});
      }
      case 'cal-person':   // Settings → Calendar → Photos: a person for every display ('' = none)
        await this._store.setCalPerson(el.dataset.id, el.dataset.v || null);
        return this._render();
      case 'cal-color':   // Settings → Calendar: a color for every display ('' = automatic)
        await this._store.setCalColor(el.dataset.id, el.dataset.v || null);
        return this._refresh();
      // PG News Feed (230): Settings → Layout & Pages → News Feed, and Remove from dashboard on an item's hold.
      case 'feed-dev-add': this._sheet = {type: 'picker', target: 'feed', group: 'Lights', q: ''}; return this._render();
      case 'feed-set': case 'feed-cat': case 'feed-cals': case 'feed-cal': case 'feed-dev': case 'feed-dev-when': case 'feed-rss': case 'feed-restore': case 'feed-restore-all': case 'feed-remove': case 'feed-cat-off': {
        const f = this._profile.feed, v = el.dataset.v, k = el.dataset.k, was = f;
        const shown = () => this._model.calendars.map(c => c.id).filter(id => !(this._profile.calendarsOff || []).includes(id));
        const flip = (list, x, max) => (list.includes(x) ? list.filter(y => y !== x) : [...list, x].slice(0, max));
        const next = a === 'feed-set' ? {...f, [k]: k === 'on' ? v === 'true' : k === 'battery' ? +v : v}
          : a === 'feed-cat' ? {...f, cats: {...f.cats, [k]: f.cats?.[k] === false}}
          : a === 'feed-cat-off' ? {...f, cats: {...f.cats, [v]: false}}
          : a === 'feed-cals' ? {...f, cals: v === 'choose' ? (f.cals || shown()) : null}
          : a === 'feed-cal' ? {...f, cals: flip(f.cals || [], v, 12)}
          : a === 'feed-dev' ? {...f, devices: f.devices.some(d => d.id === v) ? f.devices.filter(d => d.id !== v) : [...f.devices, {id: v, when: defaultWhen(v, this._hass.states[v])}].slice(0, FEED_MAX_DEVICES)}
          : a === 'feed-dev-when' ? {...f, devices: f.devices.map(d => (d.id === el.dataset.id ? {...d, when: v} : d))}
          : a === 'feed-rss' ? {...f, feeds: flip(f.feeds, v, FEED_MAX_FEEDS)}
          : a === 'feed-remove' ? {...f, removed: [...f.removed.filter(x => x !== v), v].slice(-FEED_MAX_REMOVED)}
          : a === 'feed-restore' ? {...f, removed: f.removed.filter(x => x !== v)} : {...f, removed: []};
        if (!FEED_CATS.includes(k) && a === 'feed-cat') return;
        if (a === 'feed-remove' || a === 'feed-cat-off') this._sheet = null;
        await this._save({feed: next});
        if (a === 'feed-remove' || a === 'feed-cat-off') this._toast('Removed from the News Feed', 'check', () => this._save({feed: was}));
        if (['feed-set', 'feed-cat', 'feed-cals', 'feed-cal'].includes(a)) return this._loadEvents();
        return;
      }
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
      case 'shutters-close-all': {   // GitHub #62: every shutter Security shows that's open
        const es = openShutters(this._ctx(), securityLists(m).shutters);
        if (!es.length) return;
        this._call([{domain: 'cover', service: 'close_cover', data: {entity_id: es.map(x => x.id)}}]);
        for (const x of es) this._optimistic(x.id, {state: 'closing'});
        return this._toast(`Closing ${es.length} shutters…`, 'shutter');
      }
      case 'shades-room': {   // the shades page: open or close every shade in a room this display shows
        const r = shadeRooms(this._ctx()).find(x => x.rid === el.dataset.room), open = el.dataset.v === 'open';
        const skip = new Set(this._profile.allOffSkip || []), es = (r?.ids || []).filter(x => !skip.has(x)).map(x => m.entities[x]).filter(x => x?.available);
        if (!es.length) return;
        this._call([{domain: 'cover', service: open ? 'open_cover' : 'close_cover', data: {entity_id: es.map(x => x.id)}}]);
        for (const x of es) this._optimistic(x.id, {state: open ? 'opening' : 'closing'});
        return this._haptic();
      }
      case 'room-off': {
        const room = el.dataset.room || this._profile.room, shown = roomDeviceIds({m, p: this._profile}, room, true), R = roomOf({m, p: this._profile}, room);
        const r = roomOffCalls(m, room, shown, R, heldOutIds(this._profile, m), {switches: true});   // 3.7.1: and its switches, appliances left out
        if (!r.count) return r.kept ? this._toast(`Nothing turned off · ${r.kept} left on, not in All off`, 'power') : undefined;
        this._call(r.calls);
        for (const id2 of r.calls.flatMap(c => [].concat(c.data.entity_id))) if (m.entities[id2]?.on) this._optimistic(id2, {on: false});
        this._haptic();
        return this._toast(`Turned off ${r.count} in ${R.name}${r.kept ? ` · ${r.kept} left on` : ''}`, 'power', () => this._call(r.undo));
      }
      case 'room-sheet': this._sheet = {type: 'room', room: el.dataset.room || null}; return this._render();
      // A room's sensor history: from a Climate row (tap or hold menu) or a room panel's temperature or humidity.
      case 'sensor-history': {
        const room = el.dataset.room, cur = this._sheet;
        const back = cur?.type === 'room' || cur?.type === 'item' ? cur : null;   // 4.1.0: Back returns to the Action Menu it was opened from
        this._sheet = {type: 'history', room, id: defaultSensor(m, room, el.dataset.kind || 'temperature', this._profile), range: '24h', back};
        this._loadHistory();
        return this._render();
      }
      // A Security row, tapped anywhere but its buttons: that device's history. Never locks, unlocks, opens or closes anything.
      case 'state-history': if (!stateKind(e)) return; this._sheet = {type: 'state-history', id, range: '24h', back: null}; this._loadStateHistory(); return this._render();
      case 'sh-range': if (this._sheet?.type === 'state-history') { this._sheet = {...this._sheet, range: el.dataset.v}; this._loadStateHistory(); } return this._render();
      case 'room-activity': { const back = this._sheet?.type === 'room' ? this._sheet : null; this._sheet = {type: 'room-activity', room: el.dataset.room, span: 'today', more: 0, back}; this._loadRoomActivity(); return this._render(); }
      // A room's camera (item 124): one opens its live view, several a short list; closing goes back the way it came.
      case 'room-cam': {
        const R = m.rooms[el.dataset.room], ids = R ? roomCams({m, p: this._profile}, R) : [], back = this._sheet;
        if (!ids.length) return;
        this._haptic();
        this._sheet = ids.length === 1 ? {type: 'camera', id: ids[0], back} : {type: 'room-cams', room: R.id, back};
        return this._render();
      }
      case 'room-cam-pick': if (m.entities[id]?.kind !== 'camera') return; this._haptic(); this._sheet = {type: 'camera', id, back: this._sheet}; return this._render();
      case 'ra-span': if (this._sheet?.type === 'room-activity') { this._sheet = {...this._sheet, span: el.dataset.v, more: 0}; this._loadRoomActivity(); } return this._render();
      case 'ra-filter': {   // item 165: Show, By, Group repeats, or clear them all; for while the popup is open
        if (this._sheet?.type !== 'room-activity') return this._render();
        const k = el.dataset.k, v = el.dataset.v;
        if (k === 'open') { const o = this._sheet.open || []; this._sheet = {...this._sheet, open: o.includes(v) ? o.filter(x => x !== v) : [...o, v]}; return this._render(); }   // #57: a folded line, open or shut; the page stays
        this._sheet = k === 'clear' ? {...this._sheet, q: '', show: 'all', by: '', more: 0} : {...this._sheet, [k]: k === 'group' ? v === '1' : v, more: 0};
        return this._render();
      }
      case 'ra-more': if (this._sheet?.type === 'room-activity') this._sheet = {...this._sheet, more: (this._sheet.more || 0) + 1}; return this._render();
      case 'ra-retry': if (this._sheet?.type === 'room-activity') this._loadRoomActivity(true); return this._render();
      case 'sh-retry': if (this._sheet?.type === 'state-history') this._loadStateHistory(true); return this._render();
      case 'hist-sensor': if (this._sheet?.type === 'history') { this._sheet = {...this._sheet, id}; this._loadHistory(); } return this._render();
      case 'hist-range': if (this._sheet?.type === 'history') { this._sheet = {...this._sheet, range: el.dataset.v}; this._loadHistory(); } return this._render();
      case 'hist-retry': if (this._sheet?.type === 'history') this._loadHistory(true); return this._render();
      case 'room-players': this._sheet = {...this._sheet, showPlayers: !this._sheet?.showPlayers}; return this._render();
      case 'room-offline': this._sheet = {...this._sheet, showOffline: !this._sheet?.showOffline}; return this._render();
      case 'alerts': this._sheet = {type: 'alerts', back: this._sheet?.type === 'house' ? this._sheet : null}; return this._render();
      // 217: Tiles' Around the house popup, and Playing now (Around the house's line for several players).
      case 'house-sheet': this._sheet = {type: 'house'}; return this._render();
      case 'house-playing': this._sheet = {type: 'house-playing', back: this._sheet?.type === 'house' ? this._sheet : null}; return this._render();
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
      case 'cam-sc-add':   // a camera popup's shortcuts (3.0): admins only, for every display
        if (!this._hass.user?.is_admin || e?.kind !== 'camera') return;
        this._sheet = {type: 'picker', target: 'camera', cam: id, group: 'Lights', q: '', back: this._sheet?.type === 'camera' ? this._sheet : null}; return this._render();
      case 'cam-sc-run': {   // as on Home, through the same safety rules: unlocking asks first, a garage or gate opens its panel
        if (!e) return;
        const cam = this._sheet?.type === 'camera' ? this._sheet : null;
        this._haptic();
        if (!e.available) return this._toast(`${e.fullName || e.name} is offline`, 'alert');
        if (e.kind === 'lock') {
          if (e.state !== 'locked') { this._call(lockCalls(e, true)); this._toast(`Locking ${e.fullName}…`, 'lock'); return this._optimistic(id, {state: 'locking'}); }
          this._sensitive(e, 'unlock');
          if (cam && this._sheet?.type === 'confirm') { this._sheet.back = cam; this._render(); }
          return;
        }
        if (e.kind === 'cover' && e.access) { this._openCover(e); if (cam) { this._sheet.back = cam; this._render(); } return; }
        this._toggle(e);
        if (e.kind !== 'cover') this._toast(e.domain === 'scene' ? `${e.name} on` : `${e.name}`, 'sparkle');
        return;
      }
      case 'climate-sc-add': this._sheet = {type: 'picker', target: 'climate', group: 'Lights', q: ''}; return this._render();
      case 'climate-sc-arrange': this._go('climate'); this._arrange = 'climate-sc'; this._html = null; return this._render();
      case 'pgroup': this._sheet = {...this._sheet, group: el.dataset.g, q: ''}; return this._render();
      case 'pick': {
        if (this._sheet?.target === 'pgbutton') {   // one choice: picking it sets it and closes the picker
          const before = this._profile.pgButton, next = pgFromPick(id, PAGES.map(([k]) => k));
          this._sheet = null; this._haptic();
          await this._save({pgButton: next});
          return this._toast(`PG button: ${pgLabel(this._model, this._profile, this._tabs())}`, 'check', () => this._save({pgButton: before}));
        }
        if (this._sheet?.target === 'feed') return this._act({dataset: {act: 'feed-dev', v: id}});   // the News Feed's devices (230)
        if (this._sheet?.target === 'safetymon') {   // 257
          const list = (this._profile.safetyIgnored || []).filter(x => this._model.entities[x]);
          return this._save({safetyIgnored: list.includes(id) ? list.filter(x => x !== id) : [...list, id]});
        }
        if (this._sheet?.target === 'lightmon') {
          const list = (this._profile.lightsIgnored || []).filter(x => this._model.entities[x]);
          return this._save({lightsIgnored: list.includes(id) ? list.filter(x => x !== id) : [...list, id]});
        }
        if (this._sheet?.target === 'clock') {
          const acts = clockActionItems(this._ctx()).map(x => x.id), had = acts.includes(id);
          if (!had && acts.length >= CLOCK_MAX_ACTIONS) return this._toast(`Up to ${CLOCK_MAX_ACTIONS} quick actions · remove one first`, 'alert');
          return this._save({clock: {...this._profile.clock, actions: had ? acts.filter(x => x !== id) : [...acts, id]}});
        }
        if (this._sheet?.target === 'bell') {   // 179
          const d = this._profile.doorbell, list = d.buttons.filter(x => this._model.entities[x]), had = list.includes(id);
          if (!had && list.length >= BELL_MAX) return this._toast(`Up to ${BELL_MAX} doorbell buttons · remove one first`, 'alert');
          return this._save({doorbell: cleanDoorbell({...d, buttons: had ? list.filter(x => x !== id) : [...list, id]})});
        }
        if (this._sheet?.target === 'camera') {
          const cam = this._sheet.cam, list = camScIds(this._ctx(), cam), had = list.includes(id);
          if (!this._hass.user?.is_admin) return;
          if (!had && list.length >= CAM_SC_MAX) return this._toast(`Up to ${CAM_SC_MAX} on a camera · remove one first`, 'alert');
          await this._store.setCamShortcuts(cam, had ? list.filter(x => x !== id) : [...list, id]);
          return this._render();
        }
        if (this._sheet?.target === 'climate') {
          const list = this._profile.climateShortcuts.filter(x => this._model.entities[x]), had = list.includes(id);
          if (!had && list.length >= CLIMATE_SC_MAX) return this._toast(`Up to ${CLIMATE_SC_MAX} on the Climate page · remove one first`, 'alert');
          return this._save({climateShortcuts: had ? list.filter(x => x !== id) : [...list, id]});
        }
        const list = this._profile.shortcuts;
        return this._save({shortcuts: list.includes(id) ? list.filter(x => x !== id) : [...list, id]});
      }
      case 'rename': this._sheet = {type: 'item', id, section: this._sheet?.section || null, back: this._sheet?.back || null, tile: this._sheet?.tile, haName: this._haName(id), renaming: true, haRenamable: this._haRenamable(id), haDevice: this._haDeviceOf(id)}; return this._render();
      case 'ha-rename': {   // 203: an administrator writes the typed name into Home Assistant, after asking
        const name = this.shadowRoot.querySelector('[data-alias-input]')?.value.trim().slice(0, 100), was = this._haName(id);
        if (!name || !this._haRenamable(id)) return;
        const devId = this.shadowRoot.querySelector('[data-am-device]:checked')?.value || null, dev = devId && this._haDeviceOf(id)?.id === devId ? this._haDeviceOf(id) : null;
        if (name === was && !dev) return this._toast('That’s already its name in Home Assistant', 'check');
        this._sheet = {type: 'confirm', ic: 'pencil', title: `Rename in Home Assistant?`, detail: `“${was}” becomes “${name}” for everyone: every display, and Home Assistant itself. Automations keep working; its ID stays ${id}.`, ok: 'Rename', haRename: {id, name, device: dev ? dev.id : null}, back: this._sheet};
        if (dev) this._sheet.detail += ` Its device “${dev.name}” takes the name too; the device’s ID stays the same.`;
        return this._render();
      }
      case 'alias-save': {   // 4.1.0: Rename's Apply change to: this display, every display of this login, or Home Assistant itself
        const scope = this.shadowRoot.querySelector('input[name=am-scope]:checked')?.value || 'local';
        if (scope === 'ha') return this._act({dataset: {act: 'ha-rename', id}});
        if (scope === 'all') return this._aliasAll(id, this.shadowRoot.querySelector('[data-alias-input]')?.value.trim().slice(0, 60) || '');
        return this._setAlias(id, this.shadowRoot.querySelector('[data-alias-input]')?.value.trim());
      }
      case 'hide-all': return this._hideAll(el.dataset.sec, id);
      case 'fav-scope': if (!this._hass.user?.is_admin || this._profile.locked) return; this._sheet = {type: 'fav-scope', back: this._sheet}; return this._render();
      case 'fav-scope-item': {   // a favorite's Every display page, back to the list
        const tid = el.dataset.id, ent = this._model.entities[tid];
        if (!ent) return;
        this._sheet = {type: 'item', id: tid, section: 'shortcuts', haName: this._haName(tid), sub: 'sync', back: this._sheet};
        return this._render();
      }
      case 'prop-all': return this._propAll(el.dataset.prop, el.dataset.fid || id, el.dataset.on != null ? el.dataset.on === '1' : undefined);   // 4.1.0: Every display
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
      // Tiles (3.0): screens, tiles and Add a card.
      case 'tiles-open': return this._tilesOpen(id, el.dataset.room);
      case 'tiles-screen': this._tileScreen(+el.dataset.v); return this._render();
      case 'sc-page': {   // a dot under a phone's shortcut pages: slide to that page
        const box = this.shadowRoot.querySelector('[data-sc-pages]'), i = +el.dataset.v;
        if (box) box.scrollTo({left: i * box.clientWidth, behavior: this._motion().mode === 'on' ? 'smooth' : 'auto'});
        return;
      }
      case 'tile-change': {   // Change camera / Change media player, from a tile's menu: the cards of its kind, and a pick swaps it in
        const [screen, i] = el.dataset.v.split(':').map(Number), it = tilesNow(this._ctx()).screens[screen]?.items[i], c = it && cardOf(it.card, m);
        if (!c) return;
        this._sheet = {type: 'tile-add', screen, kind: c.kind, q: '', change: el.dataset.v, title: c.id === 'camera' ? 'Change camera' : 'Change media player'};
        return this._render();
      }
      case 'tile-change-do': {
        const s = this._sheet; if (s?.type !== 'tile-add' || !s.change || !id) return;
        const [screen, i] = s.change.split(':').map(Number);
        this._sheet = null; this._haptic();
        return this._tileEdit('change', {screen, i, card: id});
      }
      case 'tile-size': { const [screen, i] = el.dataset.v.split(':').map(Number); return this._tileEdit('size', {screen, i, size: el.dataset.z}); }
      case 'tile-move': { const [screen, i] = el.dataset.v.split(':').map(Number), to = el.dataset.to != null ? +el.dataset.to : null, now = tilesNow(this._ctx());
        const args = {screen, i, by: +el.dataset.by || 0, to, grid: now.grid}, card = now.screens[screen]?.items[i]?.card;
        // Earlier and Later put the screen in reading order first, so the menu follows the tile to its new place in the list
        if (this._sheet?.tile) this._sheet = to != null ? null : {...this._sheet, tile: `${screen}:${Math.max(0, TILE_EDITS.move(now.screens, args)[screen].items.findIndex(x => x.card === card))}`};
        return this._tileEdit('move', args, to != null ? `Moved to ${now.screens[to]?.name}` : null); }
      case 'tile-photo-every': { const id = el.dataset.id; return this._tilePhotoMove(id, !tilePhotoOf(this._profile.tilePhotos, this._store.household().tilePhotos, id)?.every); }
      case 'tile-photo-off': return this._tilePhotoMove(el.dataset.id, null);
      case 'tile-pic': {   // a tile's own photo (GitHub #50): Default, Off, or Custom (opens the file picker; the upload saves it)
        const [screen, i] = el.dataset.v.split(':').map(Number), z = el.dataset.z;
        if (z === 'custom') { this.shadowRoot.querySelector(`[data-tile-own="${el.dataset.v.replace(/[^\d:]/g, "")}"]`)?.click(); return; }
        return this._tileEdit('photo', {screen, i, photo: z === 'off' ? 'off' : null, focus: z === 'off' ? null : undefined});
      }
      case 'tile-pic-focus': { const [screen, i] = el.dataset.v.split(':').map(Number), f = el.dataset.f.split(',').map(Number); return this._tileEdit('photo', {screen, i, focus: f}); }
      case 'tile-wx': { const [screen, i] = el.dataset.v.split(':').map(Number), it = tilesNow(this._ctx()).screens[screen]?.items[i]; return this._tileEdit('wx', {screen, i, on: !clockWx(cleanTiles(this._profile.tiles), it)}); }   // 201
      case 'tile-line': { const [screen, i] = el.dataset.v.split(':').map(Number); return this._tileEdit('line', {screen, i, line: el.dataset.z}); }   // 219
      case 'tile-bg': case 'tile-digits': { const [screen, i] = el.dataset.v.split(':').map(Number), op = a === 'tile-bg' ? 'bg' : 'digits'; return this._tileEdit(op, {screen, i, [op]: el.dataset.z}); }   // 218
      case 'tile-noread': { const [screen, i] = el.dataset.v.split(':').map(Number), it = tilesNow(this._ctx()).screens[screen]?.items[i]; return this._tileEdit('noRead', {screen, i, off: !it?.noRead}); }
      case 'tile-keep': { const [screen, i] = el.dataset.v.split(':').map(Number), it = tilesNow(this._ctx()).screens[screen]?.items[i]; return this._tileEdit('keep', {screen, i, keep: !it?.keep}); }
      case 'tile-remove': { const [screen, i] = el.dataset.v.split(':').map(Number), now = tilesNow(this._ctx()), it = now.screens[screen]?.items[i]; this._sheet = null;
        return it ? this._tileEdit('remove', {screen, i}, `Removed ${cardName(this._ctx(), it.card)}`) : undefined; }
      case 'tile-arrange': this._sheet = null; this._go('home'); this._arrange = 'tiles'; this._html = null; return this._render();
      case 'tile-add': this._sheet = {type: 'tile-add', screen: +el.dataset.v || 0, q: ''}; return this._render();
      case 'tile-add-kind': if (this._sheet?.type === 'tile-add') this._sheet = {...this._sheet, kind: el.dataset.v || null, q: ''}; return this._render();
      case 'tile-add-card': if (this._sheet?.type === 'tile-add') this._sheet = {...this._sheet, card: id || null, size: null, swap: null}; return this._render();
      case 'tile-add-size': if (this._sheet?.type === 'tile-add') this._sheet = {...this._sheet, size: el.dataset.v, swap: null}; return this._render();
      case 'tile-add-to': if (this._sheet?.type === 'tile-add') this._sheet = {...this._sheet, to: el.dataset.v === 'new' ? -1 : +el.dataset.v, swap: null, at: null}; return this._render();
      case 'tile-move-cell': {   // 5.0.2 (GitHub #82): a tap on an empty place in the tile menu's picture moves the tile there; the menu stays
        const [screen, i] = el.dataset.v.split(':').map(Number), spots = tileMoveSpots(this._ctx(), tilesNow(this._ctx()), screen, i, el.dataset.z.split(',').map(Number));
        return spots ? this._tileEdit('places', {screen, spots}) : undefined; }
      case 'tile-add-cell': if (this._sheet?.type === 'tile-add') this._sheet = {...this._sheet, at: el.dataset.v.split(',').map(Number)}; return this._render();
      case 'tile-add-swap': if (this._sheet?.type === 'tile-add') this._sheet = {...this._sheet, swap: +el.dataset.v}; return this._render();
      case 'tile-add-live': { const s = this._sheet, live = this._profile.liveCameras || [], on = el.dataset.v === '1';
        if (s?.type !== 'tile-add') return; return this._save({liveCameras: on ? [...new Set([...live, s.card])] : live.filter(x => x !== s.card)}); }
      case 'tile-add-do': {
        const s = this._sheet;
        if (s?.type !== 'tile-add' || !s.card) return;
        const ctx = this._ctx(), now = tilesNow(ctx); let screens = now.screens, screen = s.to ?? s.screen ?? 0;
        if (screen < 0 || screen >= screens.length) { screens = TILE_EDITS.addScreen(screens, {}); screen = screens.length - 1; }
        const size = el.dataset.z, swap = el.dataset.swap != null ? +el.dataset.swap : null, at = el.dataset.at ? el.dataset.at.split(',').map(Number) : null;
        screens = TILE_EDITS.add(pinScreen(screens, screen, now.grid), {screen, card: s.card, size, swap, keep: true, at});   // the others stay where they are   // a card someone adds is always shown: nothing that comes forward covers it
        const seen = [...new Set([...(cleanTiles(this._profile.tiles).seen || []), ...CARD_REG.map(c => c.id)])];   // what the Add panel has shown here: nothing is New any more
        this._sheet = null; this._born = s.card; this._haptic();
        if (screen !== (this._tilePage || 0)) this._tilePage = screen;
        const patch = tilesPatch(this._profile, now.cls, screens);
        await this._save({tiles: {...patch.tiles, seen}});
        requestAnimationFrame(() => { this._tileScreen(screen, false); const t = [...this.shadowRoot.querySelectorAll('.tt[data-key]')].find(x => x.dataset.key === `tt-${s.card}`); t?.classList.add('born'); });
        return;
      }
      case 'tiles-set': { const k = el.dataset.k, t = cleanTiles(this._profile.tiles), v = el.dataset.v;
        if (k === 'roomPhoto') return this._save(photoLinkPatch(this._profile, v === 'photo'));   // 3.7.1: linked with Rooms' Photos
        return this._save({tiles: {...t, [k]: ['urgent', 'finished', 'clockSec'].includes(k) ? v === 'true' : v}}); }
      case 'tiles-layouts': {   // GitHub #46: Same at every size keeps what this window shows now as the one layout; Each size its own starts from it
        const now = tilesNow(this._ctx()), t = cleanTiles(this._profile.tiles), one = el.dataset.v === 'one';
        if (one === (t.layouts === 'one')) return;
        this._toast(one ? 'Every size now shows this layout' : 'Each window size can now have its own layout', 'check', () => this._save({tiles: t}));
        return this._save({tiles: {...t, layouts: one ? 'one' : 'each', sets: one ? {[now.cls]: now.screens} : t.sets}});
      }
      case 'tiles-start': { const ctx = this._ctx(), now = tilesNow(ctx), was = now.screens, next = startScreens(ctx, el.dataset.v, now.cls, now.grid);
        this._toast(el.dataset.v === 'one' ? 'Started from one screen' : 'Started from three screens', 'check', () => this._save(tilesPatch(this._profile, now.cls, was)));
        this._tilePage = 0; const patch = tilesPatch(this._profile, now.cls, next); return this._save({tiles: {...patch.tiles, start: el.dataset.v}}); }
      case 'tiles-screen-add': return this._tileEdit('addScreen', {});
      case 'tiles-screen-remove': { const i = +el.dataset.v, n = tilesNow(this._ctx()).screens[i]?.name; this._tilePage = 0; return this._tileEdit('removeScreen', {screen: i}, `Removed ${n}`); }
      case 'tiles-screen-move': return this._tileEdit('moveScreen', {screen: +el.dataset.v, by: +el.dataset.by});
      case 'tiles-screen-name': return this._tileEdit('renameScreen', {screen: +el.dataset.v, name: el.dataset.name});
      case 'watch-got': { const w = watchingNow(this._ctx()).find(x => x.key === id); if (!w) return; this._haptic(); await this._store.setWatchCleared(watchClearPatch(this._store.household(), w)); return this._render(); }
      case 'classic-add': this._sheet = {type: 'classic-add'}; return this._render();
      // Home Assistant cards (3.1.0): the editor (new, from Add a card, or an existing one), its preview, saving and deleting.
      case 'hacard-menu': return this._openMenu(id, el.dataset.sec);
      case 'hacard-new': {
        const page = haPageOf(this._profile, haPageKey(el.dataset.page || haCardOf(this._profile, id)?.page || ''))?.id || null;   // a page's Add a card, or Add another from one of its cards
        if ((page ? pageHaCards(this._profile, page) : homeHaCards(this._profile)).length >= MAX_HA_CARDS) return this._toast(`${page ? 'A page' : 'Home'} can have ${MAX_HA_CARDS} Home Assistant cards · delete one first`, 'layout', null, 4000);
        const back = this._sheet?.type === 'tile-add' ? this._sheet : null;
        this._sheet = {type: 'hacard-edit', id: null, name: '', yaml: 'type: ', shown: null, back, page};
        return this._render();
      }
      case 'hacard-edit': {
        const c = haCardOf(this._profile, id);
        if (!c) return;
        this._sheet = {type: 'hacard-edit', id: c.id, name: c.name, yaml: c.yaml, shown: c.yaml, back: null, page: c.page || null, fill: c.fill, scale: c.scale};
        return this._render();
      }
      case 'hacard-fill':
      case 'hacard-scale': {
        const s = this._sheet;
        if (s?.type !== 'hacard-edit') return;
        const root = this.shadowRoot, pick = a === 'hacard-fill' ? {fill: !!el.dataset.v} : {scale: Number(el.dataset.v) || undefined};
        this._sheet = {...s, ...pick, yaml: root.querySelector('[data-ha-yaml]')?.value ?? s.yaml, name: root.querySelector('[data-ha-name]')?.value ?? s.name};
        return this._render();
      }
      case 'hacard-preview':
      case 'hacard-save': {
        const s = this._sheet;
        if (s?.type !== 'hacard-edit') return;
        const root = this.shadowRoot, yaml = root.querySelector('[data-ha-yaml]')?.value ?? s.yaml, name = (root.querySelector('[data-ha-name]')?.value ?? s.name).trim().slice(0, 60);
        const r = haConfig(yaml);
        if (a === 'hacard-preview' || r.error) { this._sheet = {...s, yaml, name, shown: yaml}; return this._render(); }
        const list = this._profile.haCards || [], cid = s.id || newHaId(list), page = s.id ? haCardOf(this._profile, haKey(s.id))?.page : s.page, card = {id: cid, name, yaml, ...(page ? {page, ...haLook(s)} : {})};
        const haCards = s.id ? list.map(c => (c.id === s.id ? card : c)) : [...list, card];
        if (s.id) { this._sheet = null; this._toast('Card saved', 'check'); return this._save({haCards}); }
        if (page) { this._sheet = null; this._toast(`${haCardName(card, r.config)} added to ${haPageOf(this._profile, haPageKey(page))?.name || 'the page'}`, 'check'); return this._save({haCards}); }
        // A new one: on Tiles, choose its size and screen next; on Classic and phones it goes last on Home (shown again if they were hidden).
        const tiles = this._layoutInfo?.name !== 'phone' && tilesOn(this._profile, this._layoutInfo);
        this._sheet = tiles ? {...(s.back || {type: 'tile-add', screen: this._tilePage || 0, q: ''}), card: haKey(cid), size: null, swap: null} : null;
        if (!tiles) this._toast(`${haCardName(card, r.config)} added to Home`, 'check');
        return this._save({haCards, ...(tiles ? {} : hidePatch(this._profile, HOME_CARDS, 'card.hacards', false))});
      }
      // Copy from a dashboard (item 86): the editor as it is goes in `back`, so Close returns to it with what was typed.
      case 'hacard-copy': {
        const s = this._sheet;
        if (s?.type === 'hacard-copy') { this._sheet = {...s, path: undefined, cards: null}; return this._render(); }   // its back arrow: the list again
        if (s?.type !== 'hacard-edit') return;
        const root = this.shadowRoot, back = {...s, yaml: root.querySelector('[data-ha-yaml]')?.value ?? s.yaml, name: root.querySelector('[data-ha-name]')?.value ?? s.name};
        const sheet = this._sheet = {type: 'hacard-copy', dashes: null, path: undefined, cards: null, back};
        this._render();
        let dashes;
        try { dashes = haDashboards(await this._hass.connection.sendMessagePromise({type: 'lovelace/dashboards/list'})); } catch { dashes = 'error'; }
        if (this._sheet !== sheet) return;
        this._sheet = {...sheet, dashes};
        return this._render();
      }
      case 'hacard-copy-dash': {
        const s = this._sheet;
        if (s?.type !== 'hacard-copy') return;
        const path = el.dataset.v || null, sheet = this._sheet = {...s, path, title: el.dataset.name || 'Dashboard', cards: null};
        this._render();
        let cards;
        try { cards = haDashCards(await this._hass.connection.sendMessagePromise(haDashMessage(path))); }
        catch (err) { cards = {error: err?.code === 'config_not_found' ? 'Home Assistant makes this dashboard by itself, so it has no cards of its own to copy. Take control of it in Home Assistant (its ⋮ → Edit dashboard) and its cards show here.' : 'Home Assistant didn’t give this dashboard’s cards. Try again, or paste the YAML instead.'}; }
        if (this._sheet !== sheet) return;
        this._sheet = {...sheet, cards};
        return this._render();
      }
      case 'hacard-copy-pick': {
        const s = this._sheet, cfg = s?.type === 'hacard-copy' && s.cards?.all?.[+el.dataset.v];
        if (!cfg) return;
        const yaml = haCopyYaml(cfg);
        this._sheet = {...s.back, yaml, shown: yaml, err: null};
        this._toast('Card copied · check the preview, then save', 'copy');
        return this._render();
      }
      // Pages of Home Assistant cards (item 119): made, renamed and deleted on the display; their cards are in haCards with `page`.
      case 'hacard-move': {
        const c = haCardOf(this._profile, id);   // on its page, or among Home's cards (GitHub #52)
        if (!c) return;
        if (!c.page) { const mv = this._haHomeMove(this._ctx(), id), patch = mv.swap?.(Number(el.dataset.v)); this._sheet = null; return patch ? this._save(patch) : this._render(); }   // item 229
        const all = [...(this._profile.haCards || [])], same = x => (x.page || '') === (c.page || ''), mine = all.filter(same), at = mine.indexOf(c), to = at + Number(el.dataset.v);
        if (to < 0 || to >= mine.length) return;
        [mine[at], mine[to]] = [mine[to], mine[at]];
        let i = 0;
        this._sheet = null;
        return this._save({haCards: all.map(x => (same(x) ? mine[i++] : x))});
      }
      case 'cpage-new':
        if ((this._profile.haPages || []).length >= MAX_HA_PAGES) return this._toast(`A display can have ${MAX_HA_PAGES} pages of cards · delete one first`, 'layout', null, 4000);
        this._sheet = {type: 'hapage-edit', id: null, name: '', icon: 'layout'};
        return this._render();
      case 'cpage-edit': {
        const pg = haPageOf(this._profile, haPageKey(id));
        if (!pg) return;
        this._sheet = {type: 'hapage-edit', id: pg.id, name: pg.name, icon: pg.icon};
        return this._render();
      }
      case 'cpage-icon': {
        const s = this._sheet;
        if (s?.type !== 'hapage-edit') return;
        this._sheet = {...s, icon: el.dataset.v, name: this.shadowRoot.querySelector('[data-hp-name]')?.value ?? s.name};
        return this._render();
      }
      case 'cpage-save': {
        const s = this._sheet;
        if (s?.type !== 'hapage-edit') return;
        const name = (this.shadowRoot.querySelector('[data-hp-name]')?.value ?? s.name).trim().slice(0, 30) || 'My page', pages = this._profile.haPages || [];
        this._sheet = null;
        if (s.id) { this._toast('Page saved', 'check'); return this._save({haPages: pages.map(x => (x.id === s.id ? {...x, name, icon: s.icon} : x))}); }
        const pid = newHaId(pages, Math.random, 'p');
        this._save({haPages: [...pages, {id: pid, name, icon: s.icon}]});
        this._toast(`${name} added · add its first card`, 'check');
        return this._go(haPageKey(pid));
      }
      case 'cpage-delete': {
        const pg = haPageOf(this._profile, haPageKey(id));
        if (!pg) return;
        const before = {haPages: this._profile.haPages, haCards: this._profile.haCards, pageOrder: this._profile.pageOrder, defaultPage: this._profile.defaultPage};
        this._sheet = null;
        if (this._view === haPageKey(pg.id)) this._view = startPage({...this._profile, defaultPage: this._profile.defaultPage === haPageKey(pg.id) ? 'home' : this._profile.defaultPage});
        this._toast(`${pg.name} deleted`, 'trash', () => this._save(before));
        return this._save({haPages: before.haPages.filter(x => x.id !== pg.id), haCards: (before.haCards || []).filter(c => c.page !== pg.id)});
      }
      case 'hacard-delete': {
        const before = this._profile.haCards || [], c = haCardOf(this._profile, id);
        if (!c) return;
        this._sheet = null;
        this._toast(`${haCardName(c, haConfig(c.yaml).config)} deleted`, 'trash', () => this._save({haCards: before}));
        return this._save({haCards: before.filter(x => x.id !== c.id)});
      }
      case 'arrange-done': this._arrange = null; this._html = null; return this._render();
      case 'alarms': return this._openAlarms(id);
      case 'hide-item': {
        const sec = el.dataset.sec, name = itemName(m, id, this._hass.states);
        // A menu's Hide goes back a step; a badge while arranging leaves the popup it's in open (5.0.2, GitHub #85: a room's panel closed)
        this._sheet = this._sheet?.type === 'hidden' || el.classList?.contains('rm') ? this._sheet : this._sheet?.back || null;
        if (sec === 'ann' && this._sheet?.type === 'ann-pick') this._sheet = {...this._sheet, ids: this._sheet.ids.filter(x => x !== id)};   // hidden from the picker: no longer ticked there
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
        if (sec?.startsWith('camsc:')) {
          const cam = `camera.${sec.slice(6)}`, before = camScIds(this._ctx(), cam), next = before.filter(x => x !== id);
          if (!this._hass.user?.is_admin) return this._render();
          if (next.length < 2) this._arrange = null;
          await this._store.setCamShortcuts(cam, next);
          this._toast(`${name} removed from ${itemName(m, cam)}`, 'check', async () => { await this._store.setCamShortcuts(cam, before); this._render(); });
          return this._render();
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
          this._toast(`${name} removed from favorites`, 'check', () => this._save({shortcuts: before}));
          return this._save({shortcuts});
        }
        if (sec === 'ann') {   // a speaker hidden on the Announce page: off the page, out of what's ticked, and sent nothing from here
          const sp = this._ann.info?.speakers.find(x => x.id === id), nm = this._profile.aliases[id] || sp?.name || name, last = this._profile.announceLast;
          const ids = last?.kind === 'pick' ? last.ids.filter(x => x !== id) : null;
          this._toast(`${nm} hidden from Announcements`, 'eyeoff', () => this._save(hidePatch(this._profile, sec, id, false)));
          return this._save({...hidePatch(this._profile, sec, id, true), ...(ids ? {announceLast: ids.length ? {...last, ids} : null} : {})});
        }
        this._toast(sec === 'players' ? `${name} is off on this display` : `${name} hidden from ${sectionLabel(m, sec)}`, 'eyeoff', () => this._save(hidePatch(this._profile, sec, id, false)));
        return this._save(hidePatch(this._profile, sec, id, true));
      }
      case 'unhide-item': return this._save(hidePatch(this._profile, el.dataset.sec, id, false));
      case 'unhide-all': return this._showAll(el.dataset.sec, id);
      case 'show-hidden': this._sheet = {type: 'hidden', ...(el.dataset.sec.includes(',') ? {sections: el.dataset.sec.split(',')} : {section: el.dataset.sec}), back: ['history', 'camera'].includes(this._sheet?.type) ? this._sheet : null}; return this._render();
      case 'light-sheet': this._sheet = {type: 'light', id, section: null, back: this._sheet?.back || null}; return this._render();
      case 'color': {
        // Color & effects from a light's hold menu: straight to the color controls. From a tile in a room panel, close back to that panel.
        if (!e) return;
        const back = ['room', 'item'].includes(this._sheet?.type) ? this._sheet : this._sheet?.back || null;   // 4.1.0: from the Action Menu, Back returns to it
        const sec = el.closest('[data-sec]')?.dataset.sec || null;
        this._sheet = {type: 'light', id, section: sec && sec.startsWith('room:') ? sec : null, back, tab: el.dataset.v || 'color'};
        this._haptic();
        return this._render();
      }
      case 'ltab': this._sheet = {...this._sheet, tab: el.dataset.v, back: this._sheet}; return this._render();   // Presets & effects: a page of its own, Back to the colors
      case 'hs': return this._setColor(e, +el.dataset.h, +el.dataset.s);
      case 'fx-run': {   // a light's effect, preset or color as a shortcut (lightfx.js)
        const fx = m.fxItem?.(id), light = fx && m.entities[fx.light];
        if (!light?.available) return;
        this._toast(fx.name, 'sparkle');
        if (fx.kind === 'color') return this._setColor(light, fx.h, fx.s);
        this._haptic();
        if (fx.kind === 'effect') { this._call(effectCalls(light, fx.value)); return this._optimistic(light.id, {on: true, effect: fx.value}); }
        this._call(presetCalls(fx.sel, fx.value));
        return this._optimistic(light.id, {on: true, presetSelect: {...light.presetSelect, current: fx.value}});
      }
      case 'effect': this._call(effectCalls(e, el.dataset.v)); this._haptic(); return this._optimistic(id, {on: true, effect: el.dataset.v});
      case 'lpreset': {
        this._call(presetCalls(el.dataset.sel, el.dataset.v));
        this._haptic();
        if (e?.presetSelect) this._optimistic(id, {on: true, presetSelect: {...e.presetSelect, current: el.dataset.v}});
        return;
      }
      case 'fan-sheet': this._sheet = {type: 'fan', id, section: null, back: this._sheet?.back || null}; return this._render();
      case 'fan-speed': {
        const v = +el.dataset.v, pv = v ? {on: true, preset: null, percentage: e.speeds ? Math.round(v * 100 / e.speeds) : e.percentage} : {on: false};
        if (this._askChange(e, fanSpeedCalls(e, v), pv)) return;
        this._call(fanSpeedCalls(e, v));
        this._haptic();
        return this._optimistic(id, v ? {on: true, preset: null, percentage: e.speeds ? Math.round(v * 100 / e.speeds) : e.percentage} : {on: false});
      }
      case 'fan-preset': if (this._askChange(e, fanPresetCalls(e, el.dataset.v), {on: true, preset: el.dataset.v})) return;
        this._call(fanPresetCalls(e, el.dataset.v)); this._haptic(); return this._optimistic(id, {on: true, preset: el.dataset.v});
      case 'fan-osc': if (this._askChange(e, fanOscillateCalls(e, !e.oscillating), {oscillating: !e.oscillating})) return;
        this._call(fanOscillateCalls(e, !e.oscillating)); this._haptic(); return this._optimistic(id, {oscillating: !e.oscillating});
      case 'fan-dir': if (this._askChange(e, fanDirectionCalls(e, el.dataset.v), {direction: el.dataset.v})) return;
        this._call(fanDirectionCalls(e, el.dataset.v)); this._haptic(); return this._optimistic(id, {direction: el.dataset.v});
      case 'ask-first': {   // the hold menu's Ask before running (3.1.0): the menu stays open, its tick flips
        if (!e) return;
        const before = this._profile.askFirst || [], on = !before.includes(id);
        await this._save({askFirst: on ? [...before, id] : before.filter(x => x !== id)});
        if (e.kind === 'cover') return this._toast(on ? `${e.name} asks before it opens` : `${e.name} opens without asking`, on ? 'shield' : 'check');
        if (on && this._sheet?.id === id) this._sheet.asked = true;   // 176: turned on from its own popup, which stays free until it closes
        if (e.kind === 'light' || e.kind === 'fan' || e.kind === 'switch') return this._toast(on ? `${e.name} asks before switching` : `${e.name} switches at a tap again`, on ? 'shield' : 'check');
        return this._toast(on ? `${e.name} asks before it runs` : `${e.name} runs at a tap again`, on ? 'shield' : 'check');
      }
      case 'fav': return this._fav(el.dataset.scope || 'home', id, el.dataset.on !== '1');   // 4.1.0: a star, membership only
      case 'shortcut-toggle': {
        // One Home Assistant hides has to be read before it can be a shortcut: it's added by hand, in no room.
        if (!e && !this._profile.placed[id] && this._hass.states[id]) await this._save({placed: {...this._profile.placed, [id]: ''}});
        if (!this._model.entities[id] && !this._model.fxItem?.(id)) return;
        const before = this._profile.shortcuts, had = before.includes(id), name = itemName(this._model, id);
        if (!had && before.length >= 24) return this._toast('There’s room for 24 favorites. Remove one first.', 'alert');
        this._toast(had ? `${name} removed from favorites` : `${name} added to favorites`, 'check', () => this._save({shortcuts: before}));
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
      case 'wr-show-card': {   // a card for one wrestling show (3.0.0), from a promotion's menu or Settings → Sports
        const mine = this._profile.wrShows || [], k = el.dataset.v;
        return this._save({wrShows: mine.includes(k) ? mine.filter(x => x !== k) : [...mine, k]});
      }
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
        if (el.dataset.k === 'effects') return this._save({effects: el.dataset.v === 'true'});   // 4.1.0: this device's own (OWN_FIELDS)
        if (el.dataset.k === 'roomTiles') {   // 3.7.1: Photos is linked with Home's Room photos (and turns on the other photos)
          const v = ['large', 'short', 'photos'].includes(el.dataset.v) ? el.dataset.v : 'large';
          if (v === 'photos') return this._save(photoLinkPatch(this._profile, true));
          if (roomPhotosOn(this._profile)) return this._save({...photoLinkPatch(this._profile, false), roomTiles: v});
        }
        if (el.dataset.k === 'timeZone') { await this._save({timeZone: el.dataset.v}); this._followZone(); return this._loadEvents(); }   // days now start at another midnight (3.5.0)
        if (el.dataset.k === 'hideSidebar') { const on = el.dataset.v === 'true'; await this._save({hideSidebar: on}); this._sidebarAsked = null; return this._sidebarSync(!on); }
        if (el.dataset.k === 'statusOpen' && el.dataset.v === 'false') { const c = this._ctx(); this._attn ||= createAttention(); seenAll(this._attn, homeIssueList(c), +c.now); }
        if (el.dataset.k === 'locked') {
          const on = el.dataset.v === 'true';
          if (on) { this._arrange = null; this._section = null; }
          this._toast(on ? 'Interface lock is on · turn it off here any time' : 'Interface lock is off', on ? 'lock' : 'unlock');
          return this._save({locked: on});
        }
        if (['mediaAdd', 'confirmSecurity', 'showIds', 'navScroll', 'timersOn', 'accentSliders', 'climateOpen', 'statusCard', 'statusOpen', 'statusAuto', 'agendaOpen', 'shortcutsOpen', 'houseOpen', 'roomOpen', 'peopleOpen', 'energyOpen', 'shadesOpen', 'mediaOpen', 'mediaByRoom', 'roomsGray', 'photoNames', 'roomPopPhoto', 'roomActivity', 'airTips', 'clockWeather', 'roomCamera', 'cameraOpen', 'sportsOpen', 'sportsLogos', 'sportsTeamTracker', 'sportsWrestling', 'sounds', 'choresMine'].includes(el.dataset.k)) return this._save({[el.dataset.k]: el.dataset.v === 'true'});
        if (el.dataset.k === 'skin') return this._pickSkin(el.dataset.v);
        if (el.dataset.k === 'alarm') return this._save({alarm: el.dataset.v || null});
        if (el.dataset.k === 'energy') return this._save({energy: el.dataset.v || null});   // the Energy card switch: 'auto', or off   // the Alarm clock switch: 'off', or back to Automatic
        return this._save({[el.dataset.k]: ['idleHome', 'popupClose', 'carLow', 'announceClear'].includes(el.dataset.k) ? +el.dataset.v : el.dataset.v});
      case 'clock': this._haptic(); if (this._sheet?.type === 'more') this._sheet = null; return this._openClock({tapped: true, kind: el.dataset.v || null});   // data-v: a Preview of that saver
      case 'saver': { const [op, i] = (el.dataset.op || '').split(':'); return this._save({saver: saverPatch(this._profile.saver, op, {kind: el.dataset.v, i: +i, saver: el.dataset.s, k: el.dataset.k, v: el.dataset.v, by: +el.dataset.by || 0, today: svTodayText()})}); }
      case 'saver-video-clear': { const was = lookOf({p: this._profile}, 'custom').video;
        await this._save({saver: saverPatch(this._profile.saver, 'look', {saver: 'custom', k: 'video', v: null})});
        if (was) this._hass.connection.sendMessagePromise({type: 'media_source/local_source/remove', media_content_id: was}).catch(() => {});   // the file goes too
        return; }
      case 'clock-exit': return this._closeClock();
      case 'bug-report': this._sheet = {type: 'bug-report', text: this._bugReport()}; return this._render();   // 177: a preview first
      case 'copy-id': {   // the ID at the bottom of the press-and-hold menu
        const ok = await copyText(el.dataset.v);
        if (ok) return this._toast('Copied', 'check', null, 1500);
        const r = document.createRange(), sel = getSelection();   // no clipboard at all: select it, for the device's own Copy
        r.selectNodeContents(el); sel.removeAllRanges(); sel.addRange(r);
        return this._toast('Couldn’t copy here · it’s selected', 'alert');
      }
      // Timers (core/timers.js): the Timer popup, its custom length, starting one, and a running timer's buttons.
      case 'timer-open': this._clockTab = 'timer'; this._sheet = {type: 'timer', min: this._sheet?.type === 'timer' ? this._sheet.min : 10}; return this._render();
      // The clock's popup (3.1.0): a tap on the clock opens the tab used last (Timer at first), and the stopwatch's buttons.
      case 'clock-tools': {
        const tab = this._clockTab === 'timer' && this._profile.timersOn === false ? 'alarm' : this._clockTab || (this._profile.timersOn === false ? 'alarm' : 'timer');
        return this._act({dataset: {act: tab === 'alarm' ? 'alarms-open' : tab === 'stopwatch' ? 'sw-open' : 'timer-open'}});
      }
      case 'sw-open': this._clockTab = 'stopwatch'; this._alarmRecStop(false); this._sheet = {type: 'stopwatch'}; return this._render();
      case 'sw-go': this._haptic(); return this._swSet(swToggle(this._swGet()));
      case 'sw-lap': this._haptic(); return this._swSet(swLap(this._swGet()));
      case 'sw-reset': return this._swSet(swReset());
      case 'clock-timer': this._closeClock(); this._sheet = {type: 'timer', min: 10}; return this._render();
      case 'timer-min': if (this._sheet?.type === 'timer') this._sheet = {...this._sheet, min: Math.min(1439, Math.max(1, (this._sheet.min || 10) + +el.dataset.v)), name: this.shadowRoot.querySelector('[data-timer-name]')?.value || ''}; return this._render();
      case 'timer-start': return this._startTimer(+el.dataset.v);
      case 'timer-ctl': return this._timerCtl(id, el.dataset.src, el.dataset.v);
      case 'clock-lights-off': {
        const room = this._profile.room, r = roomOffCalls(m, room, m.rooms[room]?.lights || [], m.rooms[room], heldOutIds(this._profile, m));
        this._haptic();
        if (!r.count) return this._toast(r.kept ? `Nothing turned off · ${r.kept} left on, not in All off` : 'The lights are already off', 'power');
        this._call(r.calls);
        for (const id2 of r.calls.flatMap(c => c.data.entity_id)) this._optimistic(id2, {on: false});
        return this._toast(`Turned off ${r.count} light${r.count === 1 ? '' : 's'}`, 'power', () => this._call(r.undo));
      }
      case 'clock-actions': this._sheet = {type: 'picker', target: 'clock', group: 'Scripts', q: ''}; return this._render();
      case 'pg-change': this._sheet = {type: 'picker', target: 'pgbutton', group: PG_LEAD, q: ''}; return this._render();
      case 'clock-photo-clear': { const was = this._profile.clock.photo;
        await this._save({clock: {...this._profile.clock, photo: null}});
        return this._toast('Background cleared', 'check', was ? () => this._save({clock: {...this._profile.clock, photo: was}}) : null); }
      case 'clock-set': {
        const k = el.dataset.k, v = ['idle', 'textOpacity'].includes(k) ? +el.dataset.v : ['photoLook', 'shiftWhat', 'timeSize', 'pos', 'face', 'dial'].includes(k) ? el.dataset.v : el.dataset.v === 'true';
        this._save({clock: {...this._profile.clock, [k]: v, ...(k === 'tapClose' ? {tapV: 1} : {})}});
        return this._syncNative();
      }
      case 'set-open': { if (this._sheet?.type === 'check') this._sheet = null; const r = this._openSection(el.dataset.v || null); if (el.dataset.sub) this._openSub(el.dataset.sub); return r; }   // data-sub: a page inside it (230: Calendar → News Feed)
      case 'set-sub': return this._openSub(el.dataset.v || null);
      case 'set-info': this._setInfo = this._setInfo === el.dataset.v ? null : el.dataset.v; return this._render();   // 4.1.0: a row's ⓘ (src/ui/setshell.js)
      case 'disp-open': await this._store.load(); this._dispAsk = null; if (this._view === 'settings' && this._section === 'device') return this._openSub('displays'); this._sheet = {type: 'displays'}; return this._render();   // 182; 4.1.0: a page in This Device
      case 'disp-link': { const ok = await copyText(setupLink(window.location, this._profile.id)); return this._toast(ok ? 'Setup link copied · open it on the new device, signed in as you' : 'Couldn’t copy the link', ok ? 'check' : 'alert'); }
      case 'disp-del': {   // 4.1.0: administrators only, asked first, and checked again against Home Assistant's newest copy
        const admin = !!this._hass.user?.is_admin, id = el.dataset.v, row = displayRows(this._store.all(), this._profile.id).find(r => r.id === id);
        if (!admin) return this._toast('Only an administrator can delete a display', 'lock');
        if (!row || !canDelete(row)) return this._toast('Only a display no device uses can be deleted', 'alert');
        if (this._dispAsk !== id) { this._dispAsk = id; return this._render(); }
        const ok = await this._store.forget(id, {admin, unused: true});
        this._dispAsk = null;
        this._toast(ok ? `${row.name} deleted` : 'That display couldn’t be deleted · a device may be using it now', ok ? 'check' : 'alert');
        return this._render();
      }
      case 'disp-cancel': this._dispAsk = null; return this._render();
      case 'check-open': this._sheet = {type: 'check'}; return this._render();   // 180: run only when asked
      case 'check-fix': {
        const plan = this._checkPlan(), patch = missingPatch(this._profile, plan.profile, PORTABLE_KEYS.filter(k => k !== 'name'));
        await this._save(patch);
        return this._toast(`Removed ${plan.gone.length} missing ${plan.gone.length === 1 ? 'item' : 'items'}`, 'check');
      }
      case 'ha-away': this._sheet = {type: 'hacards'}; return this._render();
      case 'set-find': {
        // A search result: open its section, then bring the setting into view and mark it for a moment.
        const label = el.dataset.label;
        this._openSection(el.dataset.v);
        if (el.dataset.sub) this._openSub(el.dataset.sub);   // 4.1.0: a setting on a page inside the section
        if (!label) return;
        const view = this.shadowRoot.getElementById('view');
        const hit = [...view.querySelectorAll('.set-row > div > b, .pgs-gh h3, .card-h h3, .pgs-nav > b')].find(b => b.textContent.replace(/\s+/g, ' ').trim() === label);
        const row = hit?.closest('.set-row, .pgs-gh, .card-h, .pgs-nav');
        if (!row) return;
        row.scrollIntoView({block: 'center'});
        row.classList.add('set-hit');
        setTimeout(() => row.classList.remove('set-hit'), 1800);
        return;
      }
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
        const on = !hasService(this._profile, el.dataset.v), own = haPageOf(this._profile, el.dataset.v);
        if (own) return this._save({haPages: this._profile.haPages.map(x => (x.id === own.id ? {...x, off: !on} : x))});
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
      case 'export-tab': return this._export('tab');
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
        const patch = {...setupPatch(s), ...(s.edit || s.upgrade ? {} : newDisplayPatch(s, this._profile)), ...(s.draft ? quickPatch(s.draft) : {})}, name = m.rooms[patch.room]?.name;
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
    this._bindTips(root);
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
      if (tapEndsArrange({arrange: this._arrange, sheet: this._sheet, inView: !!ev.target.closest('#view'), onSomething: !!ev.target.closest('[data-move],[data-act],button,input,select,textarea,a,label,[role=button]')})) { this._arrange = null; this._html = null; this._haptic(); return this._render(); }   // empty space ends move mode
      if (this._setInfo && !ev.target.closest('.pgs-i,.pgs-help')) { this._setInfo = null; this._render(); }   // a tap anywhere else closes an open ⓘ
      const practice = ev.target.closest('[data-lesson]');
      if (practice) return this._setLesson(lessonTap(this._lesson, practice.dataset.lesson));   // a tap on the tutorial's lamp or fan, or Enter
      const el = ev.target.closest('[data-act]');
      const inTile = el?.closest('.tile[data-tile],.tt[data-tile]');
      // Device tiles handle their own taps; a lock's, a door's or a washer's tile (data-act, no data-tile) acts here. GitHub #64: so does a
      // button inside a Tiles tile (a garage's Close), which the tile's gestures leave alone (_down).
      if (!el || (inTile && !el.classList.contains('rm') && !(inTile.matches('.tt') && el !== inTile && el.matches('button')))) return;
      if (ev.target.closest('.vrow') && !el.closest('.vrow')) return;   // a volume slider inside a card that's a button itself
      // A menu row that acts on the item closes the menu (Rename/Move/Hide manage the sheet themselves; 5.1.0, GitHub #85: Hide on every display too,
      // which stepped back twice, past a room's panel).
      // 4.1.0: a row marked data-stay (a switch, a choice, a star, an effect, a row that opens a page) says so itself.
      if (el.closest('.actions-list') && !el.classList.contains('gsw') && !el.hasAttribute('data-stay') && !['rename', 'icon-open', 'ann-rename', 'move', 'hide-item', 'hide-all', 'tile-size', 'tile-move', 'tile-keep', 'tile-pic', 'tile-pic-focus', 'color', 'light-sheet', 'fan-sheet', 'lesson-pick', 'place-open', 'car-row-rename', 'car-card', 'car-menu', 'team-rename', 'team-open', 'reading-rooms', 'contact-open', 'volume-from-open', 'hacard-copy-dash', 'hacard-copy-pick'].includes(el.dataset.act) && !(this._sheet?.type === 'found' && ['shortcut-toggle', 'unhide-item', 'place-undo'].includes(el.dataset.act))) this._sheet = this._sheet?.back || null;
      this._act(el);
    });
    root.addEventListener('keydown', ev => {
      if (ev.key === 'Escape' && this._setInfo) { const id = this._setInfo; this._setInfo = null; this._render(); this.shadowRoot.querySelector(`.pgs-i[data-v="${id.replace(/"/g, "")}"]`)?.focus(); return; }
      // 4.1.0: Escape closes the open popup, as its X does (a field's own Escape, such as a search, stays its own).
      if (ev.key === 'Escape' && this._sheet && !ev.defaultPrevented && !ev.target.matches?.('input[type=search]')) { ev.preventDefault(); this._act({dataset: {act: 'close-sheet'}}); return; }
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches(':is(div,span)[role=button][data-act]')) { ev.preventDefault(); this._act(ev.target); return; }
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('.tt[data-tile]')) { ev.preventDefault(); const e = this._model.entities[ev.target.dataset.tile]; if (e) this._toggle(e); return; }
      if (ev.target.matches?.('.am-range,[data-cpick]') && this._amKey(ev)) return;   // 4.1.0: the Action Menu's sliders
      // The keyboard's menu key, or Shift+F10, opens the Action Menu of what has focus, as a long press would (4.1.0: anything held, not only tiles).
      if ((ev.key === 'ContextMenu' || (ev.key === 'F10' && ev.shiftKey)) && ev.target.matches('.tt[data-tile],.tt[data-hold],.tile[data-tile],[data-hold]') && !ev.target.closest('#sheet-root .sheet')) {
        ev.preventDefault(); this._openMenu(ev.target.dataset.tile || ev.target.dataset.hold, ev.target.dataset.sec); return;
      }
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
      if (ev.key === 'Enter' && ev.target.matches('[data-ann-groupname]')) this.shadowRoot.querySelector('[data-act=ann-group-save]')?.click();
      if (ev.key === 'Enter' && ev.target.matches('[data-ptz-input]')) this.shadowRoot.querySelector('[data-act=ptz-add-save]')?.click();
      if (ev.key === 'Enter' && ev.target.matches('[data-helper-input]')) ev.target.closest('.am-hedit')?.querySelector('[data-act^=helper-]')?.click();
      if (ev.key === 'Enter' && ev.target.matches('[data-alias-input]')) this.shadowRoot.querySelector('[data-act=alias-save]')?.click();
      if (ev.key === 'Enter' && ev.target.matches('[data-space-name]')) this.shadowRoot.querySelector('[data-act=space-name-save]')?.click();
    });
    root.addEventListener('contextmenu', ev => {
      if (this._edgeDown && Date.now() - (this._lastTouch || 0) < 3000) return ev.preventDefault();   // a system swipe's press (item 100)
      // The lesson's lamp: a right-click, or the keyboard's menu key, opens its menu too (a finger's long press is timed in _down).
      if (ev.target.closest('[data-lesson]')) { ev.preventDefault(); if (!this._g?.lesson && this._lesson?.step === 'hold') this._act({dataset: {act: 'lesson-open'}}); return; }
      // 4.1.0: a right-click on anything that holds opens its Action Menu at once, as a long press does (not inside Home Assistant's own cards).
      const held = !this._arrange && !this._setup && !ev.target.closest('.ha-host') && ev.target.closest('.tile[data-tile]:not(.unavail),.tt[data-tile],[data-hold]');
      if (held && !(this._profile.locked && held.dataset.hold && isLockedHold(held.dataset.hold)) && (held.dataset.tile ? this._model.entities[held.dataset.tile] : true)) {
        ev.preventDefault();
        const g = this._g;
        if (g && !g.held) { clearTimeout(g.hold); this._rise(g); g.spot?.remove(); this._g = null; }
        this._heldAt = Date.now();
        if (this._sheet?.type === 'item' && this._sheet.id === (held.dataset.tile || held.dataset.hold)) return;   // the long press already opened it
        this._haptic();
        return this._openMenu(held.dataset.tile || held.dataset.hold, held.dataset.sec);
      }
      if (ev.target.closest('.tile,.tt,.sc,[data-hold],[data-move]')) ev.preventDefault();
      // A right-click on an open part of Home: Add a card, as a hold does (3.0).
      else if (this._g?.spot) ev.preventDefault();   // a finger's long press: the hold already running opens Add a card
      else if (this._view === 'home' && !this._profile.locked && !this._arrange && !this._setup && !this._lesson && ev.target.closest('#view') && !ev.target.closest('button,input,select,textarea,a,label,[data-act]')) {
        ev.preventDefault();
        this._addFromSpot({spot: this._spot(ev), screen: +(ev.target.closest('[data-screen]')?.dataset.screen || this._tilePage || 0)});
      }
    });
    root.addEventListener('pointerdown', ev => { this._lastTouch = Date.now(); zoomPress(this._zoom ||= {}, ev.target); this._down(ev); });
    root.addEventListener('click', ev => { if (!ev.detail) zoomPress(this._zoom ||= {}, ev.target); }, true);   // Enter or Space on a focused button
    root.addEventListener('submit', ev => {
      const mf = ev.target.closest('[data-msg-form]');
      if (mf) { ev.preventDefault(); return this._msgSend(mf); }
      const fa = ev.target.closest('[data-fam-add]'), fc = ev.target.closest('[data-fam-comment]');
      if (fa || fc) {
        ev.preventDefault();
        const input = (fa || fc).querySelector('input'), text = input.value, list = (fa || fc).dataset[fa ? 'famAdd' : 'famComment'];
        if (!text.trim()) return;
        input.value = '';
        return this._famAs(list, (who, note) => {
          const item = fc && this._famItem(list, fc.dataset.uid);
          const calls = fa ? familyAddCalls(list, text, {who, note}) : item ? familyCommentCalls(list, item, text, who) : [];
          if (calls.length) { this._call(calls); this._haptic(); }
        });
      }
    });
    root.addEventListener('pointermove', ev => this._move(ev));
    root.addEventListener('pointerup', ev => this._up(ev));
    root.addEventListener('pointercancel', () => this._cancel());
    // 5.1.2: no native drag anywhere in PG Dash (Home Assistant's own cards keep theirs). A press on the Media page's artwork let Android's
    // WebView lift a copy of the picture, a system drag that could leave the whole screen ignoring touches once the finger lifted. The
    // images and links are undraggable in CSS and markup too; this catches the rest. A drag that never starts cuts no press short, so a
    // tap or a hold on the artwork goes on as usual (a drag that did start ends the press through pointercancel, in _cancel()).
    root.addEventListener('dragstart', ev => { if (!ev.target.closest?.('.ha-host')) ev.preventDefault(); });
    // A phone's shortcut pages (3.7.4): the dots follow a swipe the same way, and the page in view is kept for the next redraw.
    root.addEventListener('scroll', ev => {
      const box = ev.target;
      if (!box?.matches?.('[data-sc-pages]') || !box.clientWidth) return;
      const i = Math.round(box.scrollLeft / box.clientWidth);
      if (i === (this._scPage || 0)) return;
      this._scPage = i;
      for (const b of box.parentElement.querySelectorAll('.sc-dot')) b.toggleAttribute('aria-current', +b.dataset.v === i);
    }, true);
    // Tiles (3.0): the screen names follow a swipe. The one in view is marked as the screens slide, without drawing the page again.
    root.addEventListener('scroll', ev => {
      const box = ev.target;
      if (!box?.matches?.('[data-tt-pages]') || !box.clientWidth) return;
      const i = Math.round(box.scrollLeft / box.clientWidth);
      if (i === (this._tilePage || 0)) return;
      this._tilePage = i;
      for (const b of this.shadowRoot.querySelectorAll('.tt-tabs [data-act="tiles-screen"]')) {
        const on = +b.dataset.v === i;
        b.toggleAttribute('aria-current', on); b.setAttribute('aria-selected', String(on));
      }
    }, true);
    root.addEventListener('input', ev => {
      const t = ev.target;
      if (t.matches('[data-picker-search]')) {
        this._sheet = {...this._sheet, q: t.value};
        const tg = this._sheet.target;
        if (tg === 'camera') { root.querySelector('[data-picker-list]').innerHTML = pickerList(this._model, camScIds(this._ctx(), this._sheet.cam), this._sheet.group, t.value, this._profile.showIds, 'camera'); return; }
        if (tg === 'safetymon') { root.querySelector('[data-picker-list]').innerHTML = pickerList(this._model, this._profile.safetyIgnored, this._sheet.group, t.value, this._profile.showIds, 'safetymon'); return; }
        if (tg === 'lightmon') { root.querySelector('[data-picker-list]').innerHTML = pickerList(this._model, this._profile.lightsIgnored, this._sheet.group, t.value, this._profile.showIds, 'lightmon'); return; }
        if (tg === 'pgbutton') { const pk = pgPicker(this._ctx(), this._tabs()); root.querySelector('[data-picker-list]').innerHTML = (t.value || this._sheet.group !== pk.leadGroup ? '' : pk.lead) + pickerList(this._model, pk.chosen, this._sheet.group, t.value, this._profile.showIds, 'pgbutton'); return; }
        root.querySelector('[data-picker-list]').innerHTML = (tg === 'clock' && !t.value ? clockPicker(this._model, this._profile).lead : '') + pickerList(this._model, tg === 'clock' ? clockActions(this._profile.clock) : tg === 'climate' ? this._profile.climateShortcuts : this._profile.shortcuts, this._sheet.group, t.value, this._profile.showIds, tg === 'climate' ? 'climate' : tg === 'clock' ? null : 'shortcuts');
      } else if (t.matches('[data-ra-search]') && this._sheet?.type === 'room-activity') {   // item 165: only the list redraws, so the box keeps its place
        this._sheet = {...this._sheet, q: t.value, more: 0};
        const list = root.querySelector('[data-ra-list]');
        if (list) list.innerHTML = roomActivityList(this._ctx(), this._sheet, this._hist.get(this._activityKey(this._sheet)));
      } else if (t.matches('[data-player-search]')) {
        this._sheet = {...this._sheet, q: t.value};
        root.querySelector('[data-player-list]').innerHTML = addPlayersList(this._ctx(), t.value);
      } else if (t.matches('[data-ann-text]')) {
        this._ann = {...this._ann, text: t.value};   // no redraw while typing: the count and Send follow it here
        const n = t.value.trim().length, b = root.querySelector('[data-act=ann-say]:not([data-force])'), c = t.closest('.ann-text')?.querySelector('.hint');
        if (b) b.disabled = !n || !!this._ann.busy || !this._annTargets().ids.length;
        if (c) c.textContent = `${t.value.length} / ${t.maxLength}`;
      } else if (t.matches('[data-ann-search]')) {
        this._sheet = {...this._sheet, q: t.value};
        root.querySelector('[data-ann-list]').innerHTML = annPickList(this._ann.info ? this._annInfo().speakers : [], new Set(this._sheet.ids), t.value.trim().toLowerCase(), {p: this._profile, arrange: this._arrange});
      } else if (t.matches('[data-chore-name], [data-chore-time], [data-chore-who]') && this._sheet?.type === 'chores' && this._sheet.draft) {
        const k = t.matches('[data-chore-name]') ? 'name' : t.matches('[data-chore-time]') ? 'time' : 'who';
        this._sheet = {...this._sheet, draft: {...this._sheet.draft, [k]: t.value || (k === 'name' ? '' : null)}};
        if (k === 'name') { const b = root.querySelector('[data-act=chore-save]'); if (b) b.disabled = !t.value.trim() || !this._sheet.draft.days.length; }
      } else if (t.matches('[data-alarm-message]') && this._sheet?.type === 'alarms' && this._sheet.draft) {
        this._sheet = {...this._sheet, draft: {...this._sheet.draft, message: t.value}};   // no redraw while typing: Save follows here
        const b = root.querySelector('[data-act=alarm-save]');
        if (b) b.disabled = !t.value.trim() || !alarmRings(this._sheet.draft);
      } else if (t.matches('[data-alarm-time], [data-alarm-name], [data-alarm-person]') && this._sheet?.draft) {
        const k = t.matches('[data-alarm-time]') ? 'time' : t.matches('[data-alarm-name]') ? 'name' : 'person';
        this._sheet = {...this._sheet, draft: {...this._sheet.draft, [k]: k === 'person' ? t.value || null : t.value}};
        if (k === 'time') this._render();   // Save follows the time
      } else if (t.matches('[data-ann-vlang]') && this._sheet?.type === 'ann-voice') {
        this._sheet = {...this._sheet, language: t.value, result: null};
        this._render();
      } else if (t.matches('[data-ann-vol]')) {   // the volume bar: the number follows the thumb; the choice is kept on release
        const n = root.querySelector('[data-ann-volnum]');
        if (n) n.textContent = `${t.value}%`;
        this._ann = {...this._ann, volume: +t.value};
      } else if (t.matches('[data-ann-groupname]')) {
        this._ann = {...this._ann, groupName: t.value};
      } else if (t.matches('[data-ann-setname]')) {
        this._sheet = {...this._sheet, name: t.value};
      } else if (t.matches('[data-setup-name]')) {
        if (this._setup) this._setup = {...this._setup, deviceName: t.value};   // no redraw while typing: only Next follows it
        const go = root.querySelector('.setup .go');
        if (go) go.disabled = !t.value.trim();
      } else if (t.matches('[data-setup-space]')) {
        if (this._setup) this._setup = {...this._setup, spaceName: t.value};   // kept for Finish; no redraw while typing
      } else if (t.matches('[data-tile-q]')) {
        this._sheet = {...this._sheet, q: t.value};
        root.querySelector('[data-tile-list]').innerHTML = tileAddList(this._ctx(), this._sheet);
      } else if (t.matches('[data-laundry-search]') && this._sheet?.type === 'laundry-add') {
        this._sheet = {...this._sheet, q: t.value};
        root.querySelector('[data-laundry-list]').innerHTML = laundryAddList(this._laundryCands(), t.value);
      } else if (t.matches('[data-protect-q]')) {   // 4.1.0: Protected status's search; only the list redraws, so typing keeps its place
        this._protectQ = t.value;
        const sel = root.querySelector('select[data-protect=status]');
        if (sel) sel.innerHTML = protectStatusOptions(this._hass.states, cleanProtect(this._profile.protect), this._regMap.map, t.value, this._protectAll);
      } else if (t.matches('[data-space-search]')) {
        this._sheet = {...this._sheet, q: t.value};
        root.querySelector('[data-space-list]').innerHTML = spaceAddList(this._ctx(), this._sheet);
      } else if (t.matches('[data-set-search]')) {
        // Settings search (GitHub #14): the index is read once per saved profile, then each key only filters it.
        this._setQ = t.value;
        const ctx = this._ctx(), q = t.value.trim();
        if (q && this._setIdx?.of !== this._profile) this._setIdx = {of: this._profile, idx: settingsIndex(ctx)};
        const res = root.querySelector('[data-set-results]'), groups = root.querySelector('[data-set-groups]');
        res.hidden = !q; groups.hidden = !!q;
        res.innerHTML = q ? settingsResults(ctx, this._setIdx.idx, t.value) : '';
      } else if (t.matches('[data-find-search]')) {
        this._findQ = t.value;
        root.querySelector('[data-find-list]').innerHTML = findList(this._ctx(), t.value);
      }
    });
    root.addEventListener('change', ev => {
      const t = ev.target;
      if (t.matches('select[data-seg]')) { const o = t.selectedOptions[0]; if (o) this._act(o); return; }   // 4.1.0: a choice row drawn as a select runs its button's action
      if (t.matches('[data-export-id]')) { this._sheet = {...this._sheet, id: t.value}; this._render(); }
      if (t.matches('[data-ann-vol]')) { this._ann = {...this._ann, volume: +t.value}; this._render(); }   // the volume bar let go: the quick buttons follow
      else if (t.matches('[data-tile-name]')) this._act({dataset: {act: 'tiles-screen-name', v: t.dataset.tileName, name: t.value}});
      else if (t.matches('[data-timer-helper]') && this._sheet?.type === 'timer') { this._sheet = {...this._sheet, helper: t.value}; this._save({timerLast: t.value}); }   // 5.0.2 (#83): remembered per display
      else if (t.matches('[data-set=room]')) this._save({room: t.value || null});   // None: a phone with no Home room
      else if (t.matches('[data-set=alarm]')) this._save({alarm: t.value || null});
      else if (t.matches('[data-set=energy]')) this._save({energy: t.value || 'auto'});
      else if (t.matches('[data-set=homeCamera]')) this._save({...(t.value === 'off' ? {} : {homeCamera: t.value || null}), ...hidePatch(this._profile, HOME_CARDS, 'card.camera', t.value === 'off')});   // Off hides the card; a camera shows it
      else if (t.matches('[data-set=timer]')) this._save({timer: t.value || null});
      else if (t.matches('[data-set=weather],[data-set=inside]')) this._setSource(t.dataset.set, t.value);
      else if (t.matches('[data-set=alarmPanel]')) this._save({alarmPanel: t.value || null});
      else if (t.matches('[data-set=choresList]')) this._save({choresList: t.value || null});
      else if (t.matches('[data-set=deviceSize]')) this._save({deviceSize: t.value});
      else if (t.matches('[data-set=perf]')) this._save(perfPatch(this._profile, t.value));   // Performance mode (232)
      else if (t.matches('[data-set=rest]')) this._save({rest: +t.value || 0});
      else if (t.matches('[data-set=defaultPage]')) this._save({defaultPage: t.value});
      else if (t.matches('[data-set=pageHelper]')) this._save({pageHelper: t.value || null});
      else if (t.matches('[data-saver-rule]')) { const [i, k] = t.dataset.saverRule.split(':'); this._save({saver: saverPatch(this._profile.saver, 'rule', {i: +i, k, v: t.type === 'checkbox' ? t.checked : t.value, today: svTodayText()})}); }
      else if (t.matches('[data-disp-name]')) { const id = t.dataset.dispName, name = t.value.trim().slice(0, 40); if (!name) return this._render(); if (id === this._profile.id) this._save({name}); else this._store.rename(id, name).then(() => this._render()); }   // 182
      else if (t.matches('[data-protect]')) {   // 4.1.0: Protect This House's mode, script or scene, status and protected value
        const k = t.dataset.protect, cur = cleanProtect(this._profile.protect), v = t.value.trim();
        const next = {...cur, [k]: k === 'mode' ? (v === 'custom' ? 'custom' : undefined) : v || undefined};
        if (k === 'status' && v !== cur.status) delete next.when;   // another entity's states differ
        this._save({protect: cleanProtect(next)});
      }
      else if (t.matches('[data-bell]')) {   // 178; 243: the Interface lock keeps the doorbell as it is (administrators only once 181 comes)
        if (this._profile.locked) { this._toast('Interface lock is on · turn it off in Settings to change this', 'lock', null, 4000); this._render(); }
        else this._save({doorbell: cleanDoorbell({...this._profile.doorbell, [t.dataset.bell]: t.value || null})});
      }
      else if (t.matches('[data-clock]')) { this._save({clock: {...this._profile.clock, [t.dataset.clock]: t.value}}); this._syncNative(); }
      else if (t.matches('[data-set=person]')) this._save({person: t.value || null});
      else if (t.matches('[data-set=name]')) this._save({name: t.value.trim() || 'Display', deviceName: t.value.trim() || null});   // on a synced device, its own
      else if (t.matches('[data-sched]')) this._save({themeSchedule: editRule(this._profile.themeSchedule, +t.dataset.sched, t.dataset.f, t.value)});
      else if (t.matches('[data-set=themeHelper]')) this._save({themeSchedule: {...normalizeSchedule(this._profile.themeSchedule), helper: t.value || null}});
      else if (t.matches('[data-set=spaceName]')) this._save(spaceNamePatch(this._profile, t.value));
      else if (t.matches('[data-bd]')) this._save({birthdays: editBirthday(this._profile.birthdays, t.dataset.bd, t.dataset.f, t.value)});
      else if (t.matches('[data-bd-photo]')) { this._bdayPhoto(t.dataset.bdPhoto, t.files?.[0]); t.value = ''; }
      else if (t.matches('[data-flat-photo]')) { this._flatPhoto(t.files?.[0]); t.value = ''; }
      else if (t.matches('[data-saver-video]')) { this._saverVideoUp(t.files?.[0]); t.value = ''; }
      else if (t.matches('[data-clock-photo]')) { this._flatPhoto(t.files?.[0], t.dataset.clockPhoto === 'custom' ? 'custom' : true); t.value = ''; }
      else if (t.matches('[data-tile-photo]')) { this._tilePhoto(t.dataset.tilePhoto, t.files?.[0]); t.value = ''; }
      else if (t.matches('[data-tile-own]')) { this._tileOwnPhoto(t.dataset.tileOwn, t.files?.[0]); t.value = ''; }
      else if (t.matches('[data-car-photo]')) { this._carPhoto(t.dataset.carPhoto, t.files?.[0]); t.value = ''; }
      else if (t.matches('[data-set=bdayCalendar]')) { this._save({birthdays: {...normalizeBirthdays(this._profile.birthdays), calendar: t.value || null}}); this._loadBdayEvents(); }
    });
  }

  /**
   * What's being held sinks in a little until the finger lifts or wanders. A quick tap never gets this far, so it moves nothing.
   * An animation rather than a class, so a render in the middle of a hold doesn't undo it.
   */
  /**
   * A slide along a speaker's tile (3.0): left turns it down, right up (or down and up, when this display dims up and down). A slider
   * moves from where it was, not to the finger, so starting at the edge never jumps it; it's sent as it moves, at most three times a
   * second, and once more at the end. A player with only up and down gets one step for each 36 pixels. Returns whether it's a slide.
   */
  _volSlide(g, ev) {
    const V = g.vol, ud = g.h.closest('.tiles-home')?.dataset.dim === 'up', dx = ev.clientX - g.sx, dy = ev.clientY - g.sy, along = ud ? -dy : dx, across = ud ? dx : dy;
    if (!V.on) {
      if (Math.abs(along) <= 8 || Math.abs(along) <= Math.abs(across)) return false;
      V.on = g.moved = true; clearTimeout(g.hold); this._rise(g);
      try { g.h.setPointerCapture(V.pid); } catch { /* pointer already gone */ }
      g.h.classList.add('tt-voling'); this._drag = true;
    }
    const bar = g.h.querySelector('.tt-vol'), b = bar?.querySelector('b');
    if (V.kind === 'level') {
      V.val = clamp01(V.start + along / (ud ? V.rect.height : V.rect.width));
      bar?.style.setProperty('--vol', V.val.toFixed(3));
      if (b) b.textContent = `${Math.round(V.val * 100)}%`;
      if (Date.now() - V.last > 330) { V.last = Date.now(); this._call(volumeCalls(V.e, V.val)); }
    } else {
      const n = Math.trunc(along / 36);
      while (V.sent !== n) { const up = n > V.sent; V.sent += up ? 1 : -1; this._call(volumeStepCalls(V.e, up)); this._haptic(); }
      if (b) b.textContent = n > 0 ? 'Volume up' : n < 0 ? 'Volume down' : 'Volume';
    }
    return true;
  }
  /** The slide has ended: the last level is sent, and the bar shows it a moment longer before it fades. */
  _volDone(g) {
    const V = g.vol;
    this._drag = false; this._heldAt = Date.now();   // the click after a slide is not a tap
    g.h.classList.remove('tt-voling');
    if (V.kind === 'level' && V.val != null) { this._call([...volumeCalls(V.e, V.val), ...(V.e.muted ? muteCalls(V.e, false) : [])]); this._optimistic(V.e.id, {volume: Math.round(V.val * 100) / 100, muted: false}); }
    this._volShow = {id: g.h.dataset.hold, step: V.kind === 'step' ? V.sent : null};
    clearTimeout(this._volT); this._volT = setTimeout(() => { this._volShow = null; this._render(); }, 1100);
    this._haptic(); this._render();
  }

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
    if (ev.target.closest?.('.ha-host')) return;   // a Home Assistant card's own touches are its own (3.1.0); its menu is on the strip above
    this._edgeDown = ev.pointerType === 'touch' && inGestureStrip({y: ev.clientY, height: innerHeight, dockBottom: this._dockBottom(ev)});   // the system's swipes start here (item 100)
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
    // 4.1.0: the Action Menu's sliders are the same, drawn sideways; only their track takes a finger, so the rest of the row still scrolls.
    const vs = ev.target.closest('.vslider') || ev.target.closest('.am-track')?.closest('.am-range');
    if (vs) {
      vs.setPointerCapture(ev.pointerId);
      this._drag = true;
      const horiz = vs.classList.contains('am-range');
      this._g = {vs, horiz, id: vs.dataset.vs, e: this._model.entities[vs.dataset.vs], rect: (horiz ? vs.querySelector('.am-track') : vs).getBoundingClientRect(),
        unit: vs.dataset.unit || null, min: +vs.dataset.min, max: +vs.dataset.max, ustep: +vs.dataset.step || 1, w: vs.dataset.w || null};
      return this._move(ev);
    }
    // The color wheel (4.1.0): around for hue, out from the middle for saturation; the color is sent once the finger lifts.
    const wh = ev.target.closest('[data-wheel]');
    if (wh) {
      try { wh.setPointerCapture(ev.pointerId); } catch { /* pointer already gone */ }
      this._drag = true;
      this._g = {wh, id: wh.dataset.wheel, hue: +wh.dataset.h, sat: +wh.dataset.s, rect: wh.getBoundingClientRect()};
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
      this._holdAfter(g, () => {
        if (g.moved) return;
        g.held = true; this._haptic(); this._arrange = 'dock'; this._sheet = null; this._render();
        // The same finger can go straight on to drag the icon it held.
        const mv = [...this.shadowRoot.querySelectorAll('.rail [data-move]')].find(x => x.dataset.move === id);
        if (mv && this._g === g) { this._rise(g); this._heldAt = Date.now(); this._g = {mv, sx: g.sx, sy: g.sy, pid: ev.pointerId}; }
      });
      this._g = g;
      return this._sink(g, nb);
    }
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
      this._holdAfter(g, () => { if (g.moved || this._lesson?.step !== 'hold') return; g.held = true; this._act({dataset: {act: 'lesson-open'}}); });
      return this._sink(g, pl);
    }
    const tile = ev.target.closest('.tile[data-tile],.tt[data-tile]');
    if (tile && !tile.classList.contains('unavail') && !(tile.matches('.tt') && ev.target.closest('button'))) {
      const e = this._model.entities[tile.dataset.tile];
      if (!e) return;
      const g = {tile, e, sx: ev.clientX, sy: ev.clientY, rect: tile.getBoundingClientRect(), pid: ev.pointerId, moved: false, drag: false, held: false};
      this._holdAfter(g, () => {
        if (g.moved) return;
        g.held = true;
        this._haptic();
        this._openMenu(e.id, tile.dataset.sec);
      });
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
      // Home: a blue circle with a + grows under the finger (3.0), and Add a card zooms out of it. It needs Animation on; without it the menu just opens.
      const home = this._view === 'home' && !this._profile.locked;
      if (home) g.spot = this._spot(ev);
      g.screen = +(ev.target.closest('[data-screen]')?.dataset.screen || this._tilePage || 0);
      this._holdAfter(g, () => { if (g.moved) return; g.held = true; this._haptic(); if (home) return this._addFromSpot(g); this._openMenu(`page.${this._view}`); });
      this._g = g;
      this._sink(g, ev.target.closest('.card,.cam'));
      return;
    }
    if (h && !(h.matches('.card:not(.a-people):not(.car),.tt') && ev.target.closest('button,input,select')) && !ev.target.closest('.vrow')) {   // a car's card holds from any of its parts   // a card's own buttons, and volume, get tapped quickly or leaned on: never a hold. Family is nearly all photos, so holding one counts
      const g = {h, sx: ev.clientX, sy: ev.clientY, moved: false, held: false};
      // A speaker or TV's tile (3.0): a slide along it turns the volume, its slider where it has one, else volume up and down.
      if (h.matches('.tiles-home .tt.tt-pl.canvol') && !this._arrange && !ev.target.closest('button')) {
        const e = this._model.entities[h.dataset.hold], v = e && volumePlayer(this._model, e), kind = v?.available ? volumeControl(v).kind : null;
        if (kind) g.vol = {e: v, kind, start: v.volume ?? 0, rect: h.getBoundingClientRect(), pid: ev.pointerId, sent: 0, last: 0};
      }
      this._holdAfter(g, () => {
        if (g.moved) return;
        g.held = true;
        this._haptic();
        this._openMenu(h.dataset.hold, h.dataset.sec);
      });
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
    if (g.vol && this._volSlide(g, ev)) return;
    // A finger that wanders (a scroll, a swipe) is not a hold.
    if (g.h) { if (Math.abs(ev.clientX - g.sx) > 10 || Math.abs(ev.clientY - g.sy) > 10) { g.moved = true; clearTimeout(g.hold); this._rise(g); g.spot?.remove(); } return; }
    if (g.wh) {
      const r = g.rect, x = ev.clientX - (r.left + r.width / 2), y = ev.clientY - (r.top + r.height / 2);
      g.hue = Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360) % 360;
      g.sat = Math.min(100, Math.round(Math.hypot(x, y) / (r.width / 2) * 100));
      g.moved = true;
      return this._amColor(g.hue, g.sat);
    }
    if (g.vs && g.unit) {   // 4.1.0: a slider in kelvin or degrees: the value snaps to its steps as it moves, and is sent once it's let go
      const v = clamp01((ev.clientX - g.rect.left) / g.rect.width), val = this._amSnap(g, g.min + v * (g.max - g.min));
      g.vs.style.setProperty('--v', (val - g.min) / ((g.max - g.min) || 1));
      g.vs.setAttribute('aria-valuenow', val);
      g.vs.querySelector('.val').textContent = this._amUnitText(g.e, g.unit, val);
      g.val = val;
      return;
    }
    if (g.vs) {
      const v = g.horiz ? clamp01((ev.clientX - g.rect.left) / g.rect.width) : clamp01(1 - (ev.clientY - g.rect.top) / g.rect.height), pct = Math.round(v * 100);
      g.vs.style.setProperty('--v', v);
      if (g.horiz) g.vs.setAttribute('aria-valuenow', pct);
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
      this._amColor(g.hue, g.sat, false);
      return;
    }
    const dx = ev.clientX - g.sx, dy = ev.clientY - g.sy;
    // A shade's tile follows the display's swipe direction: left to right (as lights and fans) or up and down. One that can't be set
    // part way still takes a swipe: towards open (right, or up) opens it, the other way closes it.
    const tl = g.tile.closest('.tiles-home'), ud = tl ? tl.dataset.dim === 'up' : g.e.kind === 'cover' && this._profile.coverSwipe === 'updown', along = ud ? dy : dx, across = ud ? dx : dy;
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
    if (g.vol?.on) return this._volDone(g);
    if (g.h) {
      clearTimeout(g.hold);
      if (g.spot && !g.held) g.spot.remove();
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
    if (g.vs && g.unit) {
      this._drag = false;
      if (g.val != null) this._amUnitSet(this._model.entities[g.id], g.unit, g.w, g.val);
      return this._haptic();
    }
    if (g.vs) {
      this._drag = false;
      const e = this._model.entities[g.id];
      if (e?.kind === 'fan' && g.step != null) {
        if (this._askChange(e, fanSpeedCalls(e, g.step), g.step ? {on: true, preset: null, percentage: Math.round(g.step * 100 / e.speeds)} : {on: false})) return;
        this._call(fanSpeedCalls(e, g.step));
        this._optimistic(e.id, g.step ? {on: true, preset: null, percentage: Math.round(g.step * 100 / e.speeds)} : {on: false});
      } else if (e?.kind === 'cover') { if (g.val != null) this._setCover(e, g.val); }
      else if (e && g.val != null) { if (this._askChange(e, brightnessCalls(e, g.val), g.val ? {on: true, brightness: g.val} : {on: false})) return; this._call(brightnessCalls(e, g.val)); this._optimistic(e.id, g.val ? {on: true, brightness: g.val} : {on: false}); }
      return this._haptic();
    }
    if (g.cp) {
      this._drag = false;
      if (g.moved) this._setColor(this._model.entities[g.id], g.hue, g.sat);
      return;
    }
    if (g.wh) {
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
      else if (this._askChange(g.e, g.e.kind === 'light' ? brightnessCalls(g.e, g.val) : fanSpeedCalls(g.e, g.val), g.e.kind === 'light' ? {on: true, brightness: g.val} : {on: true, percentage: Math.round(g.val * 100 / g.e.speeds)})) return;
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
      g.tiles = !!el.parentElement.dataset.section?.startsWith('tiles:');   // a tile has a place on its grid: _moveTile
      g.scroller = g.tiles ? null : row || scrollerOf(el);
      if (row) row.style.scrollSnapType = 'none';   // snapping would undo the scroll at its ends while the icon is dragged
      if (g.scroller) g.raf = requestAnimationFrame(() => this._autoScroll(g));
    }
    if (g.tiles) return this._moveTile(g, x, y);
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
        if (this._profile.animations && this._profile.effects !== false) o.animate([{translate: `${(a.left - b.left) / z}px ${(a.top - b.top) / z}px`}, {translate: '0 0'}], {duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)'});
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

  /**
   * Arranging Tiles (GitHub #35): the held tile follows the finger, a placeholder shows the place it will drop into, and only the tiles
   * it would cover move (dropTile), each to the place it left or the nearest free one. Sizes never change. Where nothing fits, the
   * placeholder turns amber and a drop there changes nothing.
   */
  _moveTile(g, x, y) {
    const el = g.mv, page = el.parentElement, z = this._layoutInfo?.zoom || 1;
    if (!g.tt) {
      const els = [...page.children].filter(c => c.hasAttribute('data-move')), grid = tilesNow(this._ctx()).grid;
      const tiles = els.map(c => [c.dataset.move, ['l', 'w'].find(k => c.classList.contains(`tt-${k}`)) || 's', false, c.dataset.at ? c.dataset.at.split(',').map(Number) : null]);
      const cs = getComputedStyle(page), pad = parseFloat(cs.paddingLeft) * z, gx = parseFloat(cs.columnGap) * z, gy = parseFloat(cs.rowGap) * z;
      const cell = (px, py) => { const r = page.getBoundingClientRect();
        return [Math.floor((px - r.left - pad + gx / 2) / ((r.width - 2 * pad + gx) / grid.cols)), Math.floor((py - r.top - pad + gy / 2) / ((r.height - 2 * pad + gy) / grid.rows))]; };
      const i = els.indexOf(el), spots = placeTiles(tiles, grid), c0 = cell(g.sx, g.sy);
      const ghost = document.createElement('div');
      ghost.className = 'tt-ghost';
      page.append(ghost);
      g.tt = {els, tiles, grid, cell, i, spots, now: spots, ghost, off: spots[i] ? [c0[0] - spots[i][0], c0[1] - spots[i][1]] : [0, 0], key: ''};
    }
    const t = g.tt;
    // Over a screen's name or dot, or the + (GitHub #49): the drop moves the tile there, and the tiles here go back to their places.
    const tab = this.shadowRoot.elementsFromPoint(x, y).map(o => o.closest?.('.tt-tabs [data-act=tiles-screen], .tt-tabs .tt-tab-new')).find(Boolean) || null;
    const to = tab && (tab.dataset.v === 'new' ? 'new' : +tab.dataset.v !== +page.dataset.screen ? +tab.dataset.v : null);
    if (to !== (t.to ?? null)) {
      this.shadowRoot.querySelectorAll('.tt-tabs .drop').forEach(o => o.classList.remove('drop'));
      if (to != null) { tab.classList.add('drop'); this._haptic(); }
      t.to = to;
      t.ghost.hidden = to != null;
    }
    if (to != null) {
      el.style.translate = 'none';
      const r = el.getBoundingClientRect();
      el.style.translate = `${(x - g.ox - r.left) / z}px ${(y - g.oy - r.top) / z}px`;
      return;
    }
    const c = t.cell(x, y), at = [c[0] - t.off[0], c[1] - t.off[1]], key = at.join(',');
    if (key !== t.key) {
      t.key = key;
      const res = dropTile(t.tiles, t.i, at, t.grid), next = res || t.spots;
      t.res = res;
      t.ghost.classList.toggle('no', !res);
      const [w, h] = tileDims(t.tiles[t.i][1]);
      t.ghost.style.gridArea = tileSpot(res ? res[t.i] : [Math.max(0, Math.min(t.grid.cols - w, at[0])), Math.max(0, Math.min(t.grid.rows - h, at[1]))], t.tiles[t.i][1]);
      const moved = t.els.map((o, k) => (k !== t.i && next[k] && String(next[k]) !== String(t.now[k]) ? [o, o.getBoundingClientRect(), k] : null)).filter(Boolean);
      for (const [o, , k] of moved) o.style.gridArea = tileSpot(next[k], t.tiles[k][1]);
      for (const [o, a] of moved) {
        const b = o.getBoundingClientRect();
        if (this._profile.animations && this._profile.effects !== false) o.animate([{translate: `${(a.left - b.left) / z}px ${(a.top - b.top) / z}px`}, {translate: '0 0'}], {duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)'});
      }
      if (moved.length) this._haptic();
      t.now = next;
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
    this._heldAt = Date.now();   // the click after a drop isn't a tap on the empty space it ended over
    const parent = el.parentElement, section = parent.dataset.section;
    const ids = [...parent.children].filter(c => c.hasAttribute('data-move')).map(c => c.dataset.move);
    this._html = null;
    this._sheetHtml = null;
    if (section === 'shortcuts') {
      const rest = this._profile.shortcuts.filter(id => !ids.includes(id));   // ones not on screen keep their place at the end
      return this._save({shortcuts: [...ids, ...rest]});
    }
    if (section?.startsWith('tiles:')) {   // Tiles, arranging one screen: every tile keeps the place the drop left it in (GitHub #35)
      const t = g.tt;
      t?.ghost.remove();
      if (t && t.to != null) {   // dropped on another screen's name or the + (GitHub #49): its first free place there, same size and settings
        const si = +section.slice(6), now = tilesNow(this._ctx()), i = +t.tiles[t.i][0].split(':')[1], card = now.screens[si]?.items[i]?.card;
        let screens = now.screens, to = t.to;
        if (to === 'new') { screens = TILE_EDITS.addScreen(screens, {}); to = screens.length - 1; }
        if (!card || to === si || !screens[to]) return this._render();
        screens = TILE_EDITS.move(screens, {screen: si, i, to});
        this._tilePage = to;
        this._toast(`Moved ${cardName(this._ctx(), card)} to ${screens[to].name}`, 'check', () => this._save(tilesPatch(this._profile, now.cls, now.screens)));
        return this._save(tilesPatch(this._profile, now.cls, screens)).then(() => requestAnimationFrame(() => this._tileScreen(to, false)));
      }
      if (!t?.res) return this._render();   // no room there: everything goes back
      const si = +section.slice(6), now = tilesNow(this._ctx()), spots = [];
      t.tiles.forEach((x, k) => { spots[+x[0].split(':')[1]] = t.res[k]; });
      return this._save(tilesPatch(this._profile, now.cls, TILE_EDITS.places(now.screens, {screen: si, spots})));
    }
    if (section?.startsWith('camsc:')) {   // a camera's shortcuts, as dropped: every display
      const cam = `camera.${section.slice(6)}`, all = camScIds(this._ctx(), cam);
      if (!this._hass.user?.is_admin) return this._render();
      return this._store.setCamShortcuts(cam, [...ids, ...all.filter(id => !ids.includes(id))]).then(() => this._render());
    }
    if (section === 'ann-groups') {   // the Announce page's saved groups, as dropped: every display
      const sets = this._store.household().announceSets || [], by = new Map(sets.map(g => [g.id, g]));
      return this._store.setAnnounceSets([...ids.map(x => by.get(x)).filter(Boolean), ...sets.filter(g => !ids.includes(g.id))]).then(() => this._render());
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

  // A long press's timer. It opens nothing once the touch has ended or been replaced, the page has changed, the app is in the
  // background, or the timer comes back late (Android holds timers while another app is open, and lets them run on return).
  // A press where the system's swipes start (the screen's bottom strip, or under a bottom dock) holds for nothing (item 100), and a
  // timer that runs out after the window lost its focus (Recents, the notification shade) opens nothing either.
  _holdAfter(g, fn) {
    if (this._edgeDown) return;
    const view = this._view, at = Date.now();
    g.hold = setTimeout(() => {
      if (this._g !== g || this._view !== view || document.hidden || document.hasFocus?.() === false || Date.now() - at > HOLD_MS + 1000) { if (this._g === g) this._dropTouch(); return; }
      fn();
    }, HOLD_MS);
  }

  // The bottom edge of a dock that lies along the screen's bottom, for a press on the page (a popup's own rows don't count).
  _dockBottom(ev) {
    if (ev.target.closest?.('#sheet-root')) return null;
    const pg = this.shadowRoot.querySelector('.pg');
    if (pg?.dataset.dock !== 'bottom') return null;
    const r = this.shadowRoot.querySelector('.rail')?.getBoundingClientRect();
    return r?.height ? r.bottom : null;
  }

  // Ends a touch the system took over without telling the page.
  /** 225: a tap, key or wheel on this device since the last check is real use; the screensaver, an idle page or a timer never is. */
  _markUse() {
    const t = this._touchedAt;
    if (!t || t <= (this._usedMarked || 0)) return;
    this._usedMarked = t;
    this._store.markUse?.(t);
  }

  _dropTouch() { if (this._g && !this._g.held) this._cancel(); }

  _cancel() {
    const g = this._g;
    this._g = null;
    this._rise(g);
    if (g?.knob) return this._dialEnd(g);   // a change made before the cancel is still sent
    if (g?.sheet) return this._sheetDrop(g, false);
    if (g?.mv) return this._dropItem(g);
    if (g?.hold) clearTimeout(g.hold);
    if (g?.vol?.on) return this._volDone(g);
    if (g?.spot && !g.held) g.spot.remove();   // Android cancels a long touch partway: the + circle goes with it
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
