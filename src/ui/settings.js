// Settings for this display: an overview that lists every section with its current state, and one page per section (SETTINGS_PAGES).
// Device holds what applies to the whole display; Pages & features has one section for each part of the dashboard with settings
// of its own. Wide screens show the list and the open section side by side; the rest show one at a time, with Back.
import {PERF_MODES, REST_CHOICES, perfOf, restOf} from '../core/motion.js';
import {doorbells, customBellChoices, BELL_SECS, BELL_MAX} from '../core/doorbell.js';
import {CAP_ALERTS_URL, CAP_ALERTS_HACS} from '../core/wxalerts.js';
import {tilesSettings, tilesNow} from './tiles.js';
import {cleanTiles, tilesOn} from '../core/tileset.js';
import {annSettings, annCanWord} from './announce.js';
import {familySettings} from './family.js';
import {familyListIds, choresListId} from '../core/family.js';
import {SAVER_NAMES} from '../core/saver.js';
import {compareVersions} from '../core/selfupdate.js';
import {CAL_PALETTE, CAL_COLOR_NAMES} from '../core/calcolors.js';
import {halfFallsBack} from '../core/units.js';
import {isPowerSensor, hasRates, ENERGY_HOURS} from '../core/energy.js';
import {MAX_BIRTHDAYS, SPAN_NAMES, birthdayDate, namesText} from '../core/birthday.js';
import {backupCard} from './backup.js';
import {icon} from './icons.js';
import {CAR_STATS} from './vehicles.js';
import {esc} from './html.js';
import {hiddenGroup, showAllOk, itemName, sectionLabel} from './arrange.js';
import {homeKind, homeCards, homeHaIds} from '../core/homelayout.js';
import {HOME_CARDS, arranged, hiddenIn} from '../core/arrange.js';
import {HOME_CARD_INFO} from './cards.js';
import {showsCard, showsStatus, hasCard, homeCardName, sourceChoices, homeRoomId, homeCamId} from './home.js';
import {allTeams, sportsSources} from '../core/sports.js';
import {wrestlingStatus} from '../core/wrestling.js';
import {allFeeds, feedShows, removedName, FEED_CATS, FEED_SPEEDS} from '../core/newsfeed.js';
import {FEED_CAT_NAMES} from './newsfeed.js';
import {spaceNameInput} from './spaces.js';
import {pageLayoutRow} from './pages.js';
import {FILE_SKINS, SEASON_SKINS, INSPIRED_SKINS} from '../core/themefile.js';
import {pageHaCards, haPageKey, MAX_HA_PAGES} from '../core/hacards.js';
import {HA_PAGE_NOTES, haPageAsk, ISSUES_URL} from './hacards.js';
import {PAGES, PRESETS, pageEntry, COVER_NAMES, SERVICES, SKINS, MODE_SKINS, IDLE_CHOICES, POPUP_CHOICES, hasService, enabledPages, orderedPages, startPage, DOCKS, dockOf, dockPair, CLIMATE_SC_MAX} from '../core/profiles.js';
import {floorRooms, roomOn, quickGroups} from '../core/quick.js';
import {homePlayers} from '../core/players.js';
import {colorFor} from './home.js';
import {clockCard, clockSwitch, clockHeadAction} from './clock.js';
import {quickCard, pageName} from './quick.js';
import {pgSettingsRow} from './pgbutton.js';
import {alarmModes, ALARM_MODES} from '../core/actions.js';
import {protectTargets, protectChosen, cleanProtect, armModes, armMode, PROTECT_RUN, PROTECT_STATUS, protectedValue, protectStatus} from '../core/protect.js';
import {reading} from './history.js';
import {findPage} from './finder.js';
import {contactList, CONTACT_WORDS} from '../core/finder.js';
import {MONTH_NAMES, WEEKDAY_NAMES, NTH_NAMES, MAX_THEME_RULES, rangeText} from '../core/schedule.js';
import {OS_NAMES, TYPE_NAMES, sizeInfo, sizesFor, hasDevice, SIZE_HELP} from '../core/device.js';
import {displaysPane} from './displays.js';
import {integrationRow} from './integ.js';
import {zYear} from '../core/zone.js';
import {shellPage} from './setshell.js';

const LAYOUT_CHOICES = [['auto', 'Auto'], ['wide', 'Wide'], ['compact', 'Compact'], ['mini', 'Mini'], ['portrait', 'Portrait'], ['phone', 'Phone']];
// Each theme's accents as its swatches show them: the same six names, tuned to the theme (flat-styles.js and demo-styles.js).
const ACCENTS = {
  flat: {blue: '#3b82f6', sky: '#38bdf8', mint: '#34d399', iris: '#818cf8', coral: '#fb7185', amber: '#f59e0b'},
  get christmas() { return this.flat; },
  get winter() { return this.flat; },
  get spring() { return this.flat; },
  get summer() { return this.flat; },
  get fall() { return this.flat; },
  get halloween() { return this.flat; },   // a seasonal theme is Flat underneath, with Flat's accents
  studio: {blue: '#6b9bff', sky: '#5cb8ff', mint: '#3fe0b0', iris: '#9b8cff', coral: '#ff7a59', amber: '#ffb340'},
};
// Background tints for the flat theme. Auto follows the time of day (night, dawn, day, dusk), as before.
const TINT_SWATCHES = {auto: 'conic-gradient(#3b3f8f,#b0603a,#2f7a8a,#7a3d8f,#3b3f8f)', red: '#d9505e', green: '#3fae72', blue: '#4a86e0', purple: '#9a63d8', neutral: '#8a8f99'};
const ACCENT_LABELS = {blue: 'Blue', sky: 'Sky', mint: 'Mint', iris: 'Iris', coral: 'Coral', amber: 'Amber'};
// 4.1.0: Flat's Color, in everyday words (flat-styles.js: Neutral keeps one accent; By kind gives each page and kind of device its own hue).
const COLOR_HELP = 'Choose one accent color for the whole dashboard (Neutral), or let device types use their own colors (By kind), such as amber for lights, teal for fans and violet for media. Your background stays neutral.';
const TINT_NAMES = {auto: 'Time of day', red: 'Red', green: 'Green', blue: 'Blue', purple: 'Purple', neutral: 'Neutral'};
// The themes, each with a small drawing of its Home page.
export const SKIN_INFO = {
  flat: ['Flat', 'Calm and neutral, with your accent and springy motion · light or dark', `<rect width="160" height="84" fill="#09090b"/><g fill="#26262b"><rect x="6" y="23" width="10" height="6" rx="3"/><rect x="6" y="34" width="10" height="6" rx="3"/><rect x="6" y="45" width="10" height="6" rx="3"/></g><rect x="6" y="8" width="10" height="10" rx="3" fill="#3b82f6"/><g fill="#141417" stroke="#2a2a30" stroke-width=".8"><rect x="24" y="8" width="38" height="68" rx="8"/><rect x="67" y="8" width="50" height="68" rx="8"/><rect x="122" y="8" width="32" height="68" rx="8"/></g><rect x="29" y="15" width="24" height="9" rx="2" fill="#f4f4f5"/><rect x="72" y="15" width="40" height="15" rx="3" fill="#3a2f1c"/><rect x="72" y="15" width="22" height="15" rx="3" fill="#a77a32"/><g fill="#1c1c20"><rect x="72" y="34" width="40" height="15" rx="3"/><rect x="72" y="53" width="40" height="15" rx="3"/><rect x="127" y="15" width="22" height="12" rx="3"/><rect x="127" y="31" width="22" height="12" rx="3"/></g><rect x="127" y="60" width="22" height="9" rx="4.5" fill="#f4f4f5"/>`],
  studio: ['Studio', 'Frosted glass over a slowly shifting background · light or dark', `<rect width="160" height="84" fill="#141a26"/><g fill="#8fa3c4"><rect x="6" y="8" width="10" height="10" rx="3"/><rect x="6" y="23" width="10" height="6" rx="3"/><rect x="6" y="34" width="10" height="6" rx="3"/><rect x="6" y="45" width="10" height="6" rx="3"/></g><g fill="#2a3242"><rect x="24" y="8" width="38" height="68" rx="7"/><rect x="67" y="8" width="50" height="68" rx="7"/><rect x="122" y="8" width="32" height="68" rx="7"/></g><rect x="29" y="15" width="24" height="9" rx="2" fill="#f5f6f8"/><rect x="71" y="15" width="42" height="15" rx="4" fill="#d1973f"/><g fill="#3d4759"><rect x="71" y="34" width="42" height="15" rx="4"/><rect x="71" y="53" width="42" height="15" rx="4"/><rect x="126" y="15" width="24" height="12" rx="4"/><rect x="126" y="31" width="24" height="12" rx="4"/></g>`],
  starship: ['Starship', 'Blocks of color on black · always dark', `<rect width="160" height="84" fill="#000"/><path d="M4 20V14a7 7 0 0 1 7-7h7v13z" fill="#fc9"/><g fill="#99c"><rect x="4" y="22" width="14" height="10"/><rect x="4" y="46" width="14" height="10"/></g><rect x="4" y="34" width="14" height="10" fill="#f90"/><path d="M4 58h14v19h-7a7 7 0 0 1-7-7z" fill="#c9c"/><path d="M24 77V15a8 8 0 0 1 8-8h30v4H32a3 3 0 0 0-3 3v63z" fill="#c9c"/><path d="M67 77V15a8 8 0 0 1 8-8h42v4H75a3 3 0 0 0-3 3v63z" fill="#f90"/><path d="M122 77V15a8 8 0 0 1 8-8h24v4h-24a3 3 0 0 0-3 3v63z" fill="#99c"/><rect x="34" y="17" width="22" height="9" fill="#fc9"/><rect x="77" y="17" width="38" height="14" fill="#f90"/><g fill="#33334a"><rect x="77" y="35" width="38" height="14"/><rect x="77" y="53" width="38" height="14"/><rect x="132" y="17" width="22" height="11"/><rect x="132" y="32" width="22" height="11"/></g>`],
  synthwave: ['Synthwave', 'Neon over a sunset and a moving grid · always dark', `<rect width="160" height="84" fill="#2a0c55"/><rect y="34" width="160" height="16" fill="#8f2480"/><circle cx="80" cy="38" r="19" fill="#ff8a5c"/><path d="M60 37h40M60 42h40M60 47h40" stroke="#8f2480" stroke-width="1.6"/><rect y="50" width="160" height="34" fill="#16032f"/><path d="M0 50h160M0 54h160M0 60h160M0 69h160M80 50v34M72 50 48 84M88 50l24 34M62 50-12 84M98 50l74 34M50 50-70 84M110 50l120 34" stroke="#ff38aa" stroke-width=".9" fill="none"/><g fill="#1b0a38" fill-opacity=".86" stroke="#05d9e8" stroke-width="1"><rect x="24" y="8" width="38" height="68" rx="5"/><rect x="67" y="8" width="50" height="68" rx="5" stroke="#ff4fa5"/><rect x="122" y="8" width="32" height="68" rx="5"/></g><rect x="5" y="9" width="12" height="10" rx="3" fill="#ff4fa5"/><rect x="29" y="15" width="24" height="9" rx="2" fill="#4fe9f5"/><rect x="72" y="15" width="40" height="15" rx="4" fill="#a03a78"/><g fill="#43286a"><rect x="72" y="34" width="40" height="15" rx="4"/><rect x="72" y="53" width="40" height="15" rx="4"/><rect x="127" y="15" width="22" height="12" rx="4"/><rect x="127" y="31" width="22" height="12" rx="4"/></g>`],
  christmas: ['Christmas', 'Flat with pine and berry colors, twinkling lights around the edge and optional snow · light or dark', `<rect width="160" height="84" fill="#0d1512"/><g fill="#1d2a24"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/><rect x="10" y="50" width="140" height="22" rx="4"/></g><path d="M2 4Q22 10 42 4T82 4T122 4T160 4" fill="none" stroke="#2f5d3f" stroke-width="1.5"/><g><circle cx="12" cy="7" r="2.2" fill="#ff5a5f"/><circle cx="32" cy="7" r="2.2" fill="#ffd166"/><circle cx="52" cy="7" r="2.2" fill="#4cc9f0"/><circle cx="72" cy="7" r="2.2" fill="#7bd389"/><circle cx="92" cy="7" r="2.2" fill="#ff5a5f"/><circle cx="112" cy="7" r="2.2" fill="#ffd166"/><circle cx="132" cy="7" r="2.2" fill="#4cc9f0"/><circle cx="152" cy="7" r="2.2" fill="#7bd389"/></g><g fill="#fff" opacity=".55"><circle cx="30" cy="30" r=".9"/><circle cx="120" cy="24" r=".9"/><circle cx="64" cy="62" r=".9"/><circle cx="140" cy="60" r=".9"/></g>`],
  winter: ['Winter', 'Flat on a snowy night: mountains, pines and gently falling snow · light or dark', `<rect width="160" height="84" fill="#0a1220"/><circle cx="136" cy="10" r="4" fill="#dfe7ff" opacity=".7"/><path d="M0 62L22 44L36 54L58 34L80 52L98 40L122 56L140 42L160 52V84H0z" fill="#1c2a40"/><path d="M0 70Q40 60 80 68T160 66V84H0z" fill="#2c3d58"/><g fill="#060b13"><path d="M14 76l5-14 5 14z"/><path d="M21 76l4-10 4 10z"/><path d="M128 76l5-15 5 15z"/><path d="M136 76l4-10 4 10z"/></g><path d="M0 78Q50 72 100 77T160 76V84H0z" fill="#8fa3c2"/><g fill="#1a2232"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g><g fill="#fff" opacity=".7"><circle cx="40" cy="52" r="1"/><circle cx="96" cy="8" r=".9"/><circle cx="78" cy="58" r="1.1"/><circle cx="150" cy="30" r=".9"/><circle cx="6" cy="32" r=".9"/></g>`],
  spring: ['Spring', 'Flat with blossoming branches, a green meadow and drifting petals · light or dark', `<rect width="160" height="84" fill="#0d1416"/><path d="M0 66Q40 56 80 64T160 60V84H0z" fill="#243f33"/><path d="M0 74Q50 68 100 73T160 72V84H0z" fill="#2f5a41"/><g fill="#1a1d22"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g><path d="M0 4Q20 8 34 2M10 6Q18 14 30 14" stroke="#5a3d38" stroke-width="1.6" fill="none"/><g fill="#f7c4d2"><circle cx="14" cy="6" r="2.4"/><circle cx="26" cy="4" r="2.2"/><circle cx="30" cy="13" r="2.4"/><circle cx="20" cy="12" r="1.8"/></g><g fill="#f7c4d2" opacity=".8"><circle cx="44" cy="52" r="1.2"/><circle cx="120" cy="50" r="1.2"/><circle cx="94" cy="58" r="1"/></g>`],
  summer: ['Summer', 'Flat over a summer meadow: a shimmering sun by day, fireflies at night · light or dark', `<rect width="160" height="84" fill="#dcebf4"/><circle cx="150" cy="4" r="22" fill="#ffe7a8" opacity=".7"/><circle cx="150" cy="4" r="10" fill="#fff3cf"/><path d="M0 64Q40 54 80 62T160 58V84H0z" fill="#b9cf98"/><path d="M0 72Q50 66 100 71T160 70V84H0z" fill="#8bb062"/><circle cx="122" cy="58" r="9" fill="#7aa055"/><rect x="121" y="60" width="2" height="10" fill="#6a8a48"/><g fill="#fff"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g>`],
  fall: ['Fall', 'Flat with wooded ridges in rust and amber, and leaves drifting down · light or dark', `<rect width="160" height="84" fill="#140d09"/><path d="M0 62Q40 50 80 60T160 54V84H0z" fill="#5b2c15"/><g fill="#7a3a1a"><circle cx="20" cy="58" r="6"/><circle cx="30" cy="56" r="7"/><circle cx="130" cy="54" r="7"/><circle cx="142" cy="56" r="6"/></g><path d="M0 76Q50 70 100 75T160 74V84H0z" fill="#22140c"/><g fill="#1a1d22"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g><g><path d="M40 52l3 2-3 2-3-2z" fill="#df8a2b"/><path d="M110 60l3 2-3 2-3-2z" fill="#c4521f"/><path d="M78 50l2.5 2-2.5 2-2.5-2z" fill="#e6b43c"/></g>`],
  halloween: ['Halloween', 'Flat on a stormy moonlit night: an old house on the hill, ghosts, strolling skeletons, bats, a winking jack-o’-lantern and the odd flash of lightning · light or dark', `<rect width="160" height="84" fill="#100a17"/><circle cx="136" cy="12" r="7" fill="#f6e4bd" opacity=".85"/><path d="M0 64Q40 52 80 62T160 56V84H0z" fill="#3a2446"/><path d="M96 58v-10h-3l9-9 7 7v-4h3v12z" fill="#3a2446"/><rect x="99" y="51" width="2.4" height="3" fill="#ffc35c"/><path d="M0 76Q50 70 100 75T160 74V84H0z" fill="#07050b"/><g fill="#1a1d22"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g><ellipse cx="24" cy="78" rx="6" ry="4.4" fill="#c9580f"/><ellipse cx="34" cy="79" rx="4" ry="3" fill="#c9580f"/><path d="M60 50l3-2 1 1.6 1-1.6 3 2-3-.6-1 1.2-1-1.2z" fill="#050308"/>`],
  datarain: ['Data Rain', 'Green on black, with streams of glowing code pouring down behind the cards and fading out, like a 90s cyber-thriller · always dark', `<rect width="160" height="84" fill="#010604"/><g fill="#1fae55"><rect x="4" y="0" width="3" height="40" opacity="0.5"/><rect x="16" y="20" width="3" height="50" opacity="0.7"/><rect x="30" y="8" width="3" height="30" opacity="0.4"/><rect x="44" y="40" width="3" height="44" opacity="0.6"/><rect x="80" y="30" width="3" height="40" opacity="0.5"/><rect x="96" y="2" width="3" height="28" opacity="0.7"/><rect x="118" y="36" width="3" height="48" opacity="0.6"/><rect x="134" y="10" width="3" height="40" opacity="0.5"/><rect x="148" y="44" width="3" height="36" opacity="0.7"/><rect x="62" y="50" width="3" height="34" opacity="0.5"/></g><g fill="#c8ffd9"><rect x="16" y="68" width="3" height="3"/><rect x="44" y="82" width="3" height="2"/><rect x="96" y="28" width="3" height="3"/><rect x="134" y="48" width="3" height="3"/></g><g fill="#06180d"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g><rect x="10" y="50" width="140" height="22" rx="4" fill="#06180d"/><rect x="16" y="20" width="18" height="4" rx="2" fill="#22e36b"/>`],
  sakura: ['Dead End ’77', 'A wet city street at night: buzzing neon, falling rain, a fire in a barrel, a smoker’s glowing cigarette and windows going dark · always dark', `<image width="160" height="84" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCABpAMgDASIAAhEBAxEB/8QAGgAAAwEBAQEAAAAAAAAAAAAAAgMEAAEFBv/EADkQAAICAQMCBAMGAwcFAAAAAAECAxEAEiExBEETIlFhBTJxFEKBkaHBIzOxFTRSgtHh8AY1Q3Jz/8QAGAEAAwEBAAAAAAAAAAAAAAAAAAECAwT/xAAiEQEBAQEBAAEEAgMAAAAAAAAAARECIRIDIjFRQWEEgaH/2gAMAwEAAhEDEQA/APivJN1S1ek/nnZ4vDYgmwd1PrmgOrq1o6fNvXbL5ImMY1qNiGDqLokemResrSc/KV5JUgAZ1I9bhAee+HQ8MWPp7nCoxwkn5pNh7DvloIYgsdPHAykxFIu9gWDiowA+lwQ3pWMUP4Yo2KoqfS8BJoAoMIBNemDemJD64/QvhULuj5Tziv8AwqpHOw9sCD4ZdgBQ2vfGp0oNapAL7DMgAkpv8OUoRyrADtS7jA4neBY11KxJBrfFqLA4vfLerYSQeVWG45FZ58baW344wFOjKoKJre86sw31foMUwNWtUM7FpOnVGW5sDv6Y9Th0biQGhxnTQ5NYiBtMgP4Y2cA16+2VL4QJWZWoGhisMox35w4UYGyNsX5BWk+mGqgDzGr4xrOoNHESUXJBsYfgOOAGNG85mrNiNgCeBedIIAJHOVdKoKHav3zsvTuxBJAA7VjwkYonc1mygdOLN7e2bDA3TgHqQeASDzxnpo5EQprFDb/Ke+eGG0nymsdH1LIK7d6OZdc6247+LRoXKqdh3/1zBhJKGPyjYbemdQAqwjYC9rbbOkeGVpSNtr+uWgcwBniIIPO/44tnaOFdO4N3hNZmB2BHtWE+lYyGNbHThT5/DMFliDgV3FnjAEhVo2IOqM3dXv7jOlSekUDat/64tWPlZ7Ngb98R30U0jCXXsxYWfzzL1ki1pA2wzCCa4b1xU8JikK1WOUrzeTB1EkrorkVd4tlVgCOd7GDCf4o23zviee68pI5wSdBGGXTVFnC36c4lgY37qRweMr6SnVwHF6hQ9bu8n6g/xb1cgHfetsX8nnhcfKgDe8qETMSWG2TRnSQ9XpN1lEfUs7sGAW12+uXEOqmkVnTYBNXXbJ4ywlDX5mP55X1C6Y2N1XpjlCMjUSVU1hRRFm8wNY6JUjjDs/zYc5CRit9WwIOGBNMoVqArHr08egX3AzQRmi0q7KLBOBO6yFdJNAbjD+wZIy9OtAeY8DND1gYVIPMTQoZMzs+m6AUbE5gxuyQNO4HY4tGPTEYvgZsijmlEusterkVmytGEGA6LSj7DFAb59F/YKL0H2tepCJenzgghvShv+OePLEUk0uQfesw57nX4a9cXn8pSb+mEsrqKB29DvjBEfmXzAHjAEdMNWw9ctBiOGK2jBuxA5xs1ujXW22FDGVbxGjO96R6d8QZT5gAK3wUdpI6attu4zJGG6cnbyx3zxucWs6FNBHasYsgWIrsS6aQR9ci66OLz/wAFXnO+5H652YFurKmirLY9ts4v8yx6+mFNa9dTH5U3/LCDuef7TiPT5gDangjfOEKyKCAHBNnLpykkqITsdIJ3Hc3nnOjCWwb82xOVLrDrnBa2jIZDupwXt6JB+UV71tjAtpYOqtztXrgqb2HNVWNDircTeowAN79M9SP4T1bfD26kQHwd/NkEkTwldQrWNQ+mHyl/A+NjEEG+KPIzvbSSTve+UJDAwiafqiA961VN0rj88B16XRIsfis9+RmO1X3H0w0YnCjvVYZkBRUNUvA9cOJ4ooZFeFXZx5Xb7v0x7fEyGtI4Y/IUAVRwf3w2jGWWTqpTH08UkligijMvw7qpImm8IBFuyzgcc7ZPF1KwMWicq3Fj0wz1qlQNLnnvhdHhSR6maiq6R3vf6ZRH08OuMyzsFIYkKu4O9DfEHqizMQlA9rrFtK+q6G2FExV1UcaTOOlkkMdAnUd+N+PfNkXiuWLaudjtmwgfSn4keukVDGIvMv3gR3zy5omPWzbmSmoGu15P08xE437jf88sQyATyDfUfT3zLnj43xve/lPUqoCjWOGPBxJQ6wOQCectiFbWtOTQ+pxTJXUkE6vm3HfYZqyxyPrQ9I7eTsCP3xUvT6I2dXBANUecDwSkia12LVlPVJSMVZiL774tGftLAgkYU1MOx75RJGylHYXGu23bIlDE7cjKYurlgbckA8jn+uKxfHUk9MUkrdmvW86zRtE0hNyAHf1xi9b0Xn/hFbutvy4/HABSRSQgIO30wkV11+qQ3VapA2mgBWCm7XqDemYxLqVbILeozngkNdg0eO5x+MdtPUr4L6l82rY+nOBDWpSd9xfvvnZlIQeGCAOcqhjgX4fI7SXMK0rsO++Tbi5NuFD4hKsRiDtovi8mZ9TWP6ZnBoMTyPTNGhc96y5MZ22hJc74O/r+uXu3TjpTCIv4oa/EvkelZL4VGmBB98JdFhBHuM1D1xxjo0V4xscYeJ9KAMoJv2xklAHvhpFqPGPgi2YkAgUcamrxvKtigK+uByJ0VRqJX5cGU3YUbDvl/UQDTpB8w3O2+TSwkRk70B32vfEdmeJACSQO2bHxKEktjuBxmxllKR4y97qf0y9ZQIY1O/mordA7bZ5iRsx249cdqKxIWAJB4OSqVfDcYjdgF8S0v7ykH+mZhc44u3H6DIG6iQquhtN7ELt+mPhcyKql6YhgT3F1/phh6PqPNNAAe92fwwpZRK8ip/LGwNcn1xRNSsgdSwB07bcHE9K9HR2JB/I4pPBb6YiaGeqoi8Gfzuo9q2GaRim3+LbY5xN54/S8F7PjgDAQDsdheej0EAbpFOsrd9sDqJlSMalJJFCsl+2MkXhJ5QPvVvjZ5h87IvUxlpFOk7kZ0NDI6BHUsX7nfJ43SV41dmUHawuwGWpH0MBQLM7yA2AaFe+KnE5i8pUUSHa6IO2AiDwXBrVq2OaCT+KolJC0TqUbispk+zlC0Uh8TnRVj/bGU/YZ0VkiCEMa32qjmggOjVR4IrJWkk8HnbXZPvl/26VYoKRD5SDtz9fxw9LypxGwfUQeNsp8NuqJZ2ZpzvqJ7en1xH2p3+HEFVLDy6u9XjourdIIisSs3ltr53wDn2R2J8pvGydOscDAkDQp1OcDqfiXUM8R8FE0tfHzexyPrOpkkgCufmOMjemm1CUWipoCgHkkcHPS+GdM+7aCIiobUTyRnl9KUHhmRginkkbD03z6het+FQ9AYo+tgL0L359s5vrfU6nnMd3+Pxxu9V8z8RmJkpHYFdxXfJz1DzKbO971hzv4sskisWsWMSE8qSIRprzex9835rl7ntsMRbf6LmzISGBUWNs2F0TDeldVRwis5I+UDjffFBGk6cso2Qm+Ko4DLoKvCWonjupz0PEd/h8hkFSu1MaoN/vjiajhSLwUZwCST2zMFRJGiUg0K9vXMiMpB8QoPQA/tjdKsf7wx+t4sPfEccgXyndfUjcZyFtMgII4POUnp4w2ssw3uxmiTpxKqgO7HYbjf2xkFo9UPi6rQEAkDcf83w5enMbI8LeIpXUCB/zfD8aJWOmA33s4sdSa2ijHpiXkJdn3VlaieTzgqsug1GxB4OknK5eqPZ6B9s3jnwFIkYk89gMabEqRz7sqNQ5sY09NIqpKisXJN7Z3xZWAUEc7G985J4h0KfLpHOCWaKWrKqhHrQ/fDhgBcUTZAJ4N4lGbVpG+WdEXaYAOFNir/fC+Q57XOo6MwqVcoSTdiTjGaOnAB3Wt+bGWfG1lEij7SjjTyFGedrIXc6m9QuLj7pp9Sc3FS9NEfhTSrC2rVp10d/2wTOUhiVQF2HC1wcE1/ZJYxi/Eotoa+PW6yCad1ChQVAHfHyVWTTO7o1WVa/lyLqUkoOwOnizjJHd4w6kBgK0b733GDL08qAICXFg0gsDHbCyuFzJ0zgA0ukb/AK4hxSjb8ceU8OJxJ4gcm1HYi+fri3VytUbHtin9Ku/yKNCViJOlTZ1VfHYZp2RI/CjsgHkjBahHHWvUOb4H0wEjeStAJJJ2GGFvmG9LOYhIDwy7fXNm8OOGRVc21bmth+GbATW6aQpud17+2Om6okV2HAuhiIOT/wChzS844muiZzwBv7XjVkcRkSLd8ENRxcX3cOT5/wAMDAjMkgZSP81HFK1soOwwm/mDFr8wwI8m92JJzgBPbteCvy40fIfpk1vxPAGQgbpfvhr1DeDoAAGAeDg/dxxn1XRNJq22GMSZ3ZddkXuBttiR8wwxzlYjTDGgJOonmt8Pp4Yy41mxfriTjuj/AJuKzwS+rvisfQCRPsladO5O2/5Z5pkReD+We1/1H/eY/wD5jPAl7Yvp37dV9SfdVPjj7KV8Q/Nemz/TFGUUODXrifufjgZUTap8VWPmJ+tZx5I1UUXu73xPphTfKuAlPikdkZUc0WvzGsvljnTpgTFGPU6uPzzzIP5b/UZ9L8a/7Umc31Os6k/bt+hz8uOrb+Hz8h8RF1+ZgPxr0vGxTQQRv4ShioAJqtR7/hiD8kf/AD1wB/LGdEjktulySmSRnbcsc2cbg/XNjQ//2Q=="/><g fill="#17141e" opacity=".75"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g><rect x="16" y="20" width="18" height="4" rx="2" fill="#ff4a52"/>`],
  beach: ['Beach House', 'Sea and sand: a dune with a cottage and a lighthouse, waves rolling in and the odd gull · light or dark', `<rect width="160" height="84" fill="#c6e6f2"/><rect y="48" width="160" height="36" fill="#3ea6c0"/><circle cx="124" cy="14" r="7" fill="#fffbe8"/><g stroke="#fff" stroke-linecap="round" fill="none" opacity=".8"><path d="M20 56h12M70 60h16M120 55h10M40 64h18"/></g><path d="M0 84V72Q40 64 80 70T160 68V84z" fill="#ecdcbc"/><path d="M122 68V62l6-4 6 4v6z" fill="#ecdcbc"/><g fill="#ffffff"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g><rect x="16" y="20" width="18" height="4" rx="2" fill="#0d9488"/>`],
  lodge: ['Mountain Lodge', 'Warm timber colors and snow-capped ranges at dusk, a lit lodge on the ridge and valley mist · always dark', `<rect width="160" height="84" fill="#1e1a33"/><rect y="40" width="160" height="44" fill="#9a5634"/><path d="M0 60L24 34L40 48L66 22L90 46L110 30L136 50L160 36V84H0z" fill="#5c5a7a"/><path d="M66 22l-6 7 6-2 5 3z" fill="#e6e8f4"/><path d="M0 70Q40 62 80 68T160 64V84H0z" fill="#0b0a0c"/><rect x="104" y="64" width="12" height="6" fill="#0b0a0c"/><rect x="106" y="66" width="3" height="2" fill="#ffc46b"/><rect x="111" y="66" width="3" height="2" fill="#ffc46b"/><g fill="#2a1e15"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g>`],
  chalet: ['Ski Chalet', 'A cozy chalet: log walls, a window onto the slopes with snow falling, and a crackling fire · always dark', `<rect width="160" height="84" fill="#4a2e1a"/><g fill="#5a3a22"><rect y="2" width="160" height="10" rx="5"/><rect y="14" width="160" height="10" rx="5"/><rect y="26" width="160" height="10" rx="5"/><rect y="38" width="160" height="10" rx="5"/><rect y="50" width="160" height="10" rx="5"/><rect y="62" width="160" height="10" rx="5"/><rect y="74" width="160" height="10" rx="5"/></g><rect x="20" y="6" width="44" height="34" fill="#1a2c4a" stroke="#3a2212" stroke-width="3"/><path d="M21 34L38 20L50 28L63 18V39H21z" fill="#dfe8f4"/><rect x="116" y="56" width="36" height="28" fill="#55504a"/><path d="M124 84V70q10-8 20 0v14z" fill="#120a06"/><path d="M128 84q2-10 6-12q4 4 6 12z" fill="#ff8a30"/><g fill="#2b1c12"><rect x="84" y="14" width="66" height="30" rx="4"/><rect x="10" y="50" width="96" height="22" rx="4"/></g>`],
  hyperspace: ['Hyperspace', 'A space battle over a planet: lasers firing from the ships at random, twinkling stars, flickering engines and smoke from the fires · always dark', `<image width="160" height="84" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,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"/><g fill="#0a1020" opacity=".75"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g><rect x="16" y="20" width="18" height="4" rx="2" fill="#4cc3ff"/>`],
  command: ['Command Center', 'Six heroes in their colors before a glowing tube: liquid rising in it, glowing rings, chasing lamps and consoles blinking at random · always dark', `<image width="160" height="84" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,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"/><g fill="#0c1030" opacity=".75"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g><rect x="16" y="20" width="18" height="4" rx="2" fill="#ef3b3b"/>`],
  kaiju: ['Kaiju Alert', 'A city burning at night under a giant creature, sweeping searchlights, embers, ash and an emergency ticker · always dark', `<image width="160" height="84" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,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"/><rect y="78" width="160" height="6" fill="#120404"/><rect y="78" width="44" height="6" fill="#d61f1c"/><g fill="#1d1311" opacity=".75"><rect x="10" y="14" width="66" height="30" rx="4"/><rect x="84" y="14" width="66" height="30" rx="4"/></g><rect x="16" y="20" width="18" height="4" rx="2" fill="#ff5a1f"/>`],
};
// The theme list: a small drawing beside each name, in three groups. Everyday is open; the others fold, unless they hold the theme
// chosen (ctx.thOpen: the groups opened or closed by a tap, for this visit). The chosen theme opens in place with its own settings.
const EVERYDAY_SKINS = ['flat', 'studio', 'beach', 'lodge', 'chalet'];   // Starship and Synthwave are listed with the inspired themes; Beach House, Mountain Lodge and Ski Chalet here since 2.25.8
const SKIN_GROUPS = [['everyday', 'Everyday', EVERYDAY_SKINS], ['seasonal', 'Seasonal', SEASON_SKINS], ['inspired', 'Inspired', SKINS.filter(k => !EVERYDAY_SKINS.includes(k) && !SEASON_SKINS.includes(k))]];
function skinPicker(ctx, {opts = true} = {}) {
  const cur = ctx.p.skin, previewing = ctx.skinNow?.by === 'preview' ? ctx.skinNow.skin : null;
  const item = k => {
    const [name, note, art] = SKIN_INFO[k], on = cur === k, cut = note.lastIndexOf(' · ');
    const about = cut < 0 ? note : note.slice(0, cut);   // the light-or-dark tag after the name was removed in 2.25.11
    const more = on && opts ? skinOptions(ctx) : '';
    return `<div class="th-item${on ? ' on' : ''}"><div class="th-head"><button class="th-row" data-act="set" data-k="skin" data-v="${k}" aria-pressed="${on}"><svg class="pv" viewBox="0 0 160 84" aria-hidden="true">${art}</svg>
        <span class="th-txt"><b>${name}</b><small>${about}</small></span>${on ? icon('check') : ''}</button>
        ${on ? '' : `<button class="chip th-try" data-act="th-preview" data-v="${k}" aria-label="Preview ${name} for 10 seconds"${previewing === k ? ' aria-pressed="true"' : ''}>${previewing === k ? 'Showing' : 'Preview'}</button>`}</div>${more ? `<div class="th-more">${more}</div>` : ''}</div>`;
  };
  return SKIN_GROUPS.map(([id, title, ks]) => {
    const open = ctx.thOpen?.[id] ?? (id === 'everyday' || ks.includes(cur));
    return `<div class="th-group${open ? ' open' : ''}"><button class="th-fold" data-act="th-group" data-v="${id}" aria-expanded="${open}"><span class="sect-t">${title}</span><small>${ks.length} themes${ks.includes(cur) ? ` · ${SKIN_INFO[cur][0]}` : ''}</small>${icon(open ? 'up' : 'down')}</button>
      ${open ? `<div class="th-list" role="group" aria-label="${title} themes">${ks.map(item).join('')}</div>` : ''}</div>`;
  }).join('');
}
const idleLabel = s => (!s ? 'Off' : s < 60 ? `${s} s` : `${s / 60} min`);

function personRow(m, p) {
  if (!m.people.length) return '';
  return `<div class="set-row"><div><b>Primary user</b><span>Personalizes the Home greeting</span></div>
    <select class="field" data-set="person"><option value="">Nobody</option>${m.people.map(x => `<option value="${esc(x.id)}" ${x.id === p.person ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>`;
}

const seg = (k, cur, choices) => `<div class="seg">${choices.map(([v, n]) => `<button data-act="set" data-k="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${n}</button>`).join('')}</div>`;

/** A switch for one Home feature; `v` is what a tap saves. The feature's own options show under it only while it's on. */
const homeSwitch = (k, on, v, name, note) => `<div class="set-row inline"><div><b>${name}</b><span>${note}</span></div>
          <button class="set-switch" data-act="set" data-k="${k}" data-v="${v}" role="switch" aria-checked="${on}" aria-label="${name}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`;
// Home's Energy card (2.38.0): on, it reads the Energy dashboard's power sensors (Automatic) or one power sensor picked here.
function energyRow({p, states, energy, layout}, list = false) {
  const sensors = Object.keys(states).filter(id => id.startsWith('sensor.') && isPowerSensor(states[id])), auto = hasRates(energy?.rates);
  if (!sensors.length && !auto) return '';
  const on = !!p.energy, name = id => `${states[id].attributes.friendly_name || id}${states[id].state === 'unavailable' ? ' (offline)' : ''}`;
  const where = !homeKind(layout?.name) ? ` · the ${LAYOUT_NAMES[layout?.name] || 'current'} layout has no room for it on Home; other layouts show it` : '';
  const note = !on ? 'Off · Home shows no Energy card' : p.energy !== 'auto' ? `Home shows this sensor’s power now and over the last ${ENERGY_HOURS} hours${where}` : auto ? `From HA’s Energy dashboard · now and last ${ENERGY_HOURS} h${where}` : 'Choose a sensor: Home Assistant’s Energy dashboard has no power sensors yet';
  const head = list ? showRow(`data-act="set" data-k="energy" data-v="${on ? '' : 'auto'}" data-key="hcs-energy"`, on, 'Energy', {ic: 'bolt'}) : homeSwitch('energy', on, on ? '' : 'auto', 'Energy', on ? 'Home shows the power the house is using' : note);
  return `${head}${list && on ? '<div class="hc-opts">' : ''}
    ${on ? `<div class="set-row sub-row"><div><b>Power sensor</b><span>${esc(note)}</span></div>
    <select class="field" data-set="energy" aria-label="Power sensor"><option value="auto" ${p.energy === 'auto' ? 'selected' : ''}>Automatic (Energy dashboard)</option>${sensors.sort((a, b) => name(a).localeCompare(name(b))).map(id => `<option value="${esc(id)}" ${id === p.energy ? 'selected' : ''}>${esc(name(id))}</option>`).join('')}</select></div>` : ''}${list && on ? '</div>' : ''}`;
}
function alarmRow(m, p, states) {
  const all = Object.keys(states).filter(id => /^sensor\.[\w]*next_alarm$/.test(id) && states[id].attributes?.device_class === 'timestamp');
  if (!all.length) return '';
  const inRoom = new Set(m.rooms[p.room]?.alarms || []);
  const sorted = [...all].sort((a, b) => (inRoom.has(b) - inRoom.has(a)) || a.localeCompare(b));
  const label = id => `${states[id].attributes.friendly_name || id}${states[id].state === 'unavailable' ? ' (offline)' : ''}`;
  const on = p.alarm !== 'off';
  return `${homeSwitch('alarm', on, on ? 'off' : '', 'Alarm clock', on ? 'Home shows the next alarm' : 'Off · Home shows no next alarm')}
    ${on ? `<div class="set-row sub-row"><div><b>Whose alarm</b><span>${p.alarm ? 'The next alarm from this phone or tablet' : 'Automatic · picked for this display'}</span></div>
    <select class="field" data-set="alarm" aria-label="Whose alarm"><option value="">Automatic</option>${sorted.map(id => `<option value="${esc(id)}" ${id === p.alarm ? 'selected' : ''}>${esc(label(id))}</option>`).join('')}</select></div>` : ''}`;
}

// Where this display's Timer button starts a timer: automatic, the kiosk (only while it can start timers), or a timer helper.
function timerSourceRow(ctx) {
  const {p, states} = ctx, ks = !!ctx.ksTimers?.canStart;
  const helpers = Object.keys(states).filter(id => /^timer\.\w+$/.test(id) && (id === p.timer || !ctx.timerHidden?.has(id))).sort((a, b) => (states[a].attributes?.friendly_name || a).localeCompare(states[b].attributes?.friendly_name || b));
  if (!helpers.length && !ks && !p.timer && p.timersOn !== false) return '';
  const opt = (v, n) => `<option value="${esc(v)}" ${v === p.timer ? 'selected' : ''}>${esc(n)}</option>`;
  const gone = p.timer && p.timer !== 'kiosk' && !states[p.timer] ? opt(p.timer, `${p.timer} (missing)`) : '';
  const note = !p.timer ? (ks ? 'Automatic · this display’s own timers' : 'Automatic · the first free timer helper')
    : p.timer === 'kiosk' ? (ks ? 'This display’s own timers, which ring here' : 'This display’s own timers · not available now, so a timer helper is used')
    : 'Starts this timer helper, or another free one while it’s running';
  const on = p.timersOn !== false;
  return `${homeSwitch('timersOn', on, !on, 'Timer', on ? 'Timer button and countdowns, on Home and the screen saver' : 'Off · no Timer button, and timers don’t show on this display')}
    ${on ? `<div class="set-row sub-row"><div><b>Starts on</b><span>${note}</span></div>
    <select class="field" data-set="timer" aria-label="Where timers start"><option value="">Automatic</option>${ks || p.timer === 'kiosk' ? opt('kiosk', 'This display (its kiosk app)') : ''}${helpers.map(id => opt(id, states[id].attributes?.friendly_name || id)).join('')}${gone}</select></div>` : ''}`;
}

const sizeWords = z => `${z.label} (${z.range.replace(/^[ABU]/, c => c.toLowerCase())})`;

// The device profile in words: ['Android', 'Tablet', 'Medium (10–11″)']. Unanswered questions are null.
function deviceWords(p) {
  const z = sizeInfo(p.os, p.deviceSize);
  return [OS_NAMES[p.os] || null, TYPE_NAMES[p.deviceType] || null, z ? sizeWords(z) : null];
}

/**
 * This device: what was chosen in setup. Change opens the same questions, without the Home room. The size of a tablet, or the
 * resolution of a computer's screen, can also be changed right here.
 */

export const LAYOUT_NAMES = Object.fromEntries(LAYOUT_CHOICES);

/**
 * About, laid out to be screenshotted for support: what someone chose and what PG Dash detected are kept apart, since a
 * mismatch between them is often the answer. It names no rooms, people or addresses.
 */
/**
 * Software update, first in About: where PG Dash stands with the Marketplace's update entity (updateStatus()), Check now
 * (homeassistant.update_entity, `_checkUpdate()` in src/index.js), Update now (the Home notice's What's new and Install), and
 * Home Assistant's own update dialog. Checking and installing are for administrators.
 */
export function updateCard({p, version, updStatus: u, updCheck: c, admin}) {
  // Installed in Home Assistant, but this page still runs the old copy: Refresh now blinks until the page runs the new one.
  const stale = !!u?.installed && !u.installing && compareVersions(version, u.installed) < 0;
  const fresh = stale ? `<div class="set-row inline upd-row"><div><b role="status">PG Dash ${esc(u.installed)} is installed</b><span>This display still runs ${esc(version)} · Refresh now to start the new version</span></div><div class="upd-btns"><button class="chip lit upd-blink" data-act="refresh-page">${icon('refresh')}Refresh now</button></div></div>` : '';
  const ago = c?.at ? Math.floor((Date.now() - c.at) / 60000) : null, checked = ago == null ? '' : ` · checked ${ago < 1 ? 'just now' : ago < 60 ? `${ago} min ago` : ago < 1440 ? `${Math.floor(ago / 60)} h ago` : 'over a day ago'}`;
  const ha = u ? `<button class="chip" data-act="more" data-id="${esc(u.id)}">${icon('info')}Review Changes</button>` : '';
  let row;
  if (!u) row = `<div class="set-row inline"><div><b>Updates</b><span>Not installed from the Marketplace · install it there for updates</span></div></div>`;   // 4.1.0: the version has its own row above
  else if (!admin) row = `<div class="set-row inline"><div><b>${u.ready ? `PG Dash ${esc(u.version)} is ready` : `PG Dash (Next) ${esc(u.installed || version)}`}</b><span>An administrator checks for and installs updates</span></div></div>`;
  else {
    const [b, note] = u.installing ? [`Installing PG Dash ${esc(u.version)}…${u.percent != null ? ` ${u.percent}%` : ''}`, 'Every display reloads onto it at a quiet moment']
      : u.ready ? [`PG Dash ${esc(u.version)} is ready`, `You have ${esc(u.installed)}${checked}`]
        : u.unknown ? ['Home Assistant can’t tell right now', `You have ${esc(version)}${checked}`]
          : ['PG Dash is up to date', `You have ${esc(u.installed || version)}${checked}`];
    const check = `<button class="chip" data-act="update-check"${c?.busy ? ' disabled aria-busy="true"' : ''}>${icon('refresh')}${c?.busy ? 'Checking…' : 'Check for updates'}</button>`;
    const go = u.ready ? '<button class="chip lit" data-act="update-notes">' + icon('download') + 'Update now</button>' : '';
    row = `<div class="set-row inline upd-row"><div><b role="status">${b}</b><span>${note}</span></div><div class="upd-btns">${u.installing ? '' : go || check}${ha}</div></div>`;
  }
  return `<section class="card" data-key="update-card">
        <div class="card-h"><h3>PG Dash software update</h3></div>
        <div class="set-row"><div><b>PG Dash version</b><span>${esc(version)}</span></div></div>
        ${fresh}${stale && !u.ready ? '' : row}
        ${setToggle('updateNotice', p.updateNotice, 'Update notice on Home Page', 'Admins: “PG Dash is ready” on Home · Later hides it until the next')}
      </section>`;
}

function aboutCard(ctx, full = false) {
  const {m, p, layout, version, browser, detected: d} = ctx;
  const [os, type, size] = deviceWords(p), kv = rows => `<div class="kv">${rows.map(([k, v]) => `<span>${k}</span><b>${esc(v)}</b>`).join('')}</div>`;
  const mineRows = [['PG Dash version', `PG Dash (Next) ${version}`], ['Active layout', `${LAYOUT_NAMES[layout.name]}${layout.tiny ? ' (short screen)' : ''} · ${p.layout === 'auto' ? 'chosen automatically' : 'set in Layout & Pages'}`]], mine = kv(mineRows);
  const setup = kv([['System', os || 'Not answered'], ['Device type', type || 'Not answered'], [p.os === 'computer' ? 'Resolution' : 'Model or size', size || (p.deviceType === 'phone' ? 'Not asked for phones' : 'Not answered')]]);
  const seen = kv([...(d ? [['System', OS_NAMES[d.os] || 'Unknown'], ...(d.screen ? [['Screen', d.screen.join(' × ')]] : []), ['Viewport', `${d.width} × ${d.height} at ${d.ratio}×`]] : []), ['Dashboard area', `${layout.width} × ${layout.height}${layout.zoom === 1 ? '' : ` at ${Math.round(layout.zoom * 100)}%`}`],
          ...(d ? [['Orientation', d.width > d.height ? 'Landscape' : 'Portrait']] : []), ['Browser', browser ? `${browser.name}${browser.version ? ` ${browser.version}` : ''}` : 'Unknown']]);
  const dashRows = [['Display ID', p.id], ['Found', `${Object.keys(m.rooms).length} rooms · ${Object.values(m.entities).filter(e => e.kind === 'light').length} lights · ${m.players.length} players · ${m.shortcuts.length} favorites`], ['Made by', '© 2026 Power Geek Technologies · MIT license']], dash = kv(dashRows);
  const support = `<section class="card about" data-key="about">
        <div class="card-h"><h3>Support information</h3><span class="sub">Screenshot this card when asking for help</span></div>
        ${mine}<div class="sect-t">Selected in setup</div>${setup}<div class="sect-t">Detected on this device</div>${seen}<div class="sect-t">This dashboard</div>${dash}
      </section>`;
  if (full) return `${updateCard(ctx)}${support}${haCard(ctx)}${githubCard()}${tutorialCard()}${supportCard()}`;
  const part = (t, k, body) => `<section class="card about" data-key="about-${k}"><div class="card-h"><h3>${t}</h3></div>${body}</section>`;
  if (ctx.sub === 'support') return part('Selected in setup', 'setup', setup) + part('Detected on device', 'seen', seen)
    + part('This dashboard', 'dash', `${kv([...mineRows, ...dashRows])}<p class="set-note">Screenshot this page when asking for help. It names no rooms, people or addresses.</p>`);
  if (ctx.sub === 'ha') return haCard(ctx, true);
  // 4.1.0 (the approved redesign): Support information and Home Assistant on pages of their own; Help right above Support (2026-12-28).
  return `${updateCard(ctx)}${setCard('Support information', subRow('support', 'Support information', 'Device & dashboard'), {key: 'about-support'})}${setCard('Home Assistant', subRow('ha', 'Home Assistant', 'System information'), {key: 'about-ha'})}${githubCard()}${tutorialCard()}${supportCard()}`;   // Software update first; Help right above Support (2026-12-28)
}

/**
 * Home Assistant, last in About: its versions and address (haInfoRows() in src/core/hainfo.js), and a way into its
 * Settings for displays in kiosk mode, where HA's sidebar is hidden. Settings opens in a pop-up, like Repairs, so closing
 * it comes back here. Only administrators can open HA's Settings or read the Supervisor, so others see Core only.
 */
export function haCard({haInfo, admin}, bare = false) {
  const rows = haInfo?.length ? haInfo : [['Core', 'Unknown']], kv = `<div class="kv">${rows.map(([k, v]) => `<span>${k}</span><b>${esc(v)}</b>`).join('')}</div>`;
  const open = admin ? `<div class="set-row inline"><div><b>Home Assistant Settings</b><span>HA’s Settings here, for kiosk displays</span></div><button class="chip" data-act="ha-page" data-path="/config">${icon('settings')}Open</button></div>`
    : '<p class="set-note">An administrator sees the Supervisor, operating system and address here, and can open Home Assistant’s Settings.</p>';
  return `<section class="card about" data-key="ha-card">
        <div class="card-h"><h3>${bare ? 'System' : 'Home Assistant'}</h3></div>
        ${kv}${open}
      </section>`;
}

/** 4.1.0: what Copy diagnostic details' ⓘ says. It's what bugReport() gathers (src/core/bugreport.js): nothing is ever sent by itself. */
const DIAG_HELP = 'Prepares troubleshooting details: PG Dash and Home Assistant versions, layout, browser and screen, what’s switched on, device counts and recent errors. Names, entity IDs and addresses are removed as far as PG Dash can. Review it first, then paste it into a GitHub issue if you choose; nothing is sent automatically.';
/** Last in About (item 141): the Power Geek Tech website (234), PG Dash's repository, and a way to report a bug as a new GitHub issue. */
export const REPO_URL = ISSUES_URL.replace(/\/issues$/, '');
export const ORG_URL = REPO_URL.replace(/\/[^/]+$/, '');
/** 234: the project owner's website, first in the card. */
export const SITE_URL = 'https://powergeektech.net';
export const githubCard = () => `<section class="card" data-key="github-card">
        <div class="card-h"><h3>Power Geek Tech</h3></div>
        <div class="set-row gh-row site-row"><div><b>Power Geek Tech website</b><span>PG Dash, Power Geek Tech’s other projects, and ways to support them</span></div>
          <div class="set-links gh-links"><a class="chip" href="${SITE_URL}" target="_blank" rel="noopener">${icon('pg')}<span>powergeektech.net</span></a></div></div>
        <div class="set-row gh-row"><div><b>PG Dash on GitHub</b><span>The code, the changelog and the guides</span></div>
          <div class="set-links gh-links"><a class="chip" href="${REPO_URL}" target="_blank" rel="noopener">${icon('github')}<span><span class="gh-long">Open on </span>GitHub</span></a><a class="chip" href="${ISSUES_URL}/new" target="_blank" rel="noopener">${icon('alert')}<span>Report<span class="gh-long"> a</span> bug</span></a><a class="chip" href="${ORG_URL}" target="_blank" rel="noopener">${icon('github')}<span>Other Apps</span></a></div></div>
        <div class="set-row gh-row bug-row"><div><b>Copy diagnostic details</b><span>${DIAG_HELP}</span></div>
          <div class="set-links"><button class="chip bug-chip" data-act="bug-report">${icon('copy')}<span>Copy details</span></button></div></div>
      </section>`;

/** The very bottom of About: a thank-you, and Ko-fi and Patreon for anyone who'd like to support PG Dash. */
export const KOFI_URL = 'https://ko-fi.com/powergeektech', PATREON_URL = 'https://www.patreon.com/c/powergeektech';
// Item 154: drawn here in the look of Ko-fi's and Patreon's own buttons (their marks from Simple Icons, CC0), since not every
// install can load outside pictures. Ko-fi's blue (#72A5F2) and dark (#202020) from its brand palette; Patreon's mark unaltered, in white on black.
const KOFI_MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#202020" d="M11.351 2.715c-2.7 0-4.986 .025-6.83 .26C2.078 3.285 0 5.154 0 8.61c0 3.506 .182 6.13 1.585 8.493c1.584 2.701 4.233 4.182 7.662 4.182h.83c4.209 0 6.494-2.234 7.637-4a9.5 9.5 0 0 0 1.091-2.338C21.792 14.688 24 12.22 24 9.208v-.415c0-3.247-2.13-5.507-5.792-5.87c-1.558-.156-2.65-.208-6.857-.208M11.351 4.662c4.208 0 5.09 .052 6.571 .182c2.624 .311 4.13 1.584 4.13 4v.39c0 2.156-1.792 3.844-3.87 3.844h-.935l-.156 .649c-.208 1.013-.597 1.818-1.039 2.546c-.909 1.428-2.545 3.064-5.922 3.064h-.805c-2.571 0-4.831-.883-6.078-3.195c-1.09-2-1.298-4.155-1.298-7.506c0-2.181 .857-3.402 3.012-3.714c1.533-.233 3.559-.26 6.39-.26M17.898 6.949c-.416 0-.65 .234-.65 .546v2.935c0 .311 .234 .545 .65 .545c1.324 0 2.051-.754 2.051-2s-.727-2.026-2.052-2.026"/><path fill="#FF5E5B" d="M7.507 7.131c-1.818 0-3.013 1.48-3.013 3.142c0 1.533 .858 2.857 1.949 3.897c.727 .701 1.87 1.429 2.649 1.896a1.47 1.47 0 0 0 1.507 0c.78-.467 1.922-1.195 2.623-1.896c1.117-1.039 1.974-2.364 1.974-3.897c0-1.662-1.247-3.142-3.039-3.142c-1.065 0-1.792 .545-2.338 1.298c-.493-.753-1.246-1.298-2.312-1.298"/></svg>';
const PATREON_MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M22.957 7.21c-.004-3.064-2.391-5.576-5.191-6.482-3.478-1.125-8.064-.962-11.384.604C2.357 3.231 1.093 7.391 1.046 11.54c-.039 3.411.302 12.396 5.369 12.46 3.765.047 4.326-4.804 6.068-7.141 1.24-1.662 2.836-2.132 4.801-2.618 3.376-.836 5.678-3.501 5.673-7.031Z"/></svg>';
export const supportCard = () => `<section class="card" data-key="support-card">
        <div class="card-h"><h3>Support PG Dash</h3></div>
        <p class="set-note">PG Dash is free, and it’ll stay that way. If it has earned a spot on your wall and you’d like to help keep new features coming, a coffee on Ko-fi or a Patreon membership goes a long way. Either way, thanks for using it.</p>
        <div class="sup-links"><a class="sup-btn kofi" href="${KOFI_URL}" target="_blank" rel="noopener">${KOFI_MARK}Support me on Ko-fi</a><a class="sup-btn patreon" href="${PATREON_URL}" target="_blank" rel="noopener">${PATREON_MARK}Become a member</a></div>
      </section>`;

// ── building blocks ──

const setCard = (title, body, {sub = '', key = '', end = ''} = {}) => `<section class="card"${key ? ` data-key="${key}"` : ''}>
        ${title || end ? `<div class="card-h"><h3>${title}</h3>${sub ? `<span class="sub">${sub}</span>` : ''}${end ? `<span class="end">${end}</span>` : ''}</div>` : ''}
        ${body}
      </section>`;
/** An on/off setting saved under its own name in the profile. */
const setToggle = (k, on, name, note) => `<div class="set-row inline"><div><b>${name}</b><span>${note}</span></div>
          <button class="set-switch" data-act="set" data-k="${k}" data-v="${!on}" role="switch" aria-checked="${on}" aria-label="${name}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`;
/** A row that only says something: a name and its value. */
const infoRow = (name, note) => `<div class="set-row"><div><b>${esc(name)}</b><span>${esc(note)}</span></div></div>`;
/** A row that is itself a switch: a page, a room, a thermostat, a list. `attrs` says what a tap does. */
const showRow = (attrs, on, name, {ic = '', label = name} = {}) => `<button class="page-row" ${attrs} role="switch" aria-checked="${on}" aria-label="${esc(label)}">${ic ? `<span class="ic">${icon(ic)}</span>` : ''}<b>${esc(name)}</b><span class="switch ${on ? 'on' : ''}"><i></i></span></button>`;
const pageRow = (p, k, name) => showRow(`data-act="toggle-page" data-v="${k}"`, hasService(p, k), name, {ic: pageEntry(k, p)[2], label: `${pageName(k, p)} page`});
const itemRow = (i, name, attrs = '') => showRow(`${attrs} data-act="show-tap" data-k="item" data-sec="${esc(i.sec)}" data-id="${esc(i.id)}" data-key="show-${esc(i.id)}"`, i.on, name);
const onOf = items => `${items.filter(i => i.on).length} of ${items.length}`;

/** The first card of a feature with a page of its own: whether this display shows that page, and its layout. */
const pageRows = (ctx, k) => `<div class="page-list">${pageRow(ctx.p, k, `Show ${pageName(k, ctx.p)} page`)}</div>
        ${hasService(ctx.p, k) ? pageLayoutRow(ctx, k, undefined, k === 'media' ? MEDIA_LAYOUT_HELP : '') : `<p class="set-note">Off on this display. Its settings are kept for when it’s back on.</p>`}`;
const pageCard = (ctx, k, more = '') => setCard('Page', pageRows(ctx, k) + more, {key: `page-${k}`});
const MEDIA_LAYOUT_HELP = 'Rearrange the large player and Media Players sections on this page. Reset restores the standard arrangement.';

/** The devices of one kind with their switches, as Quick Setup lists them, whether or not their page is on now. */
const featureItems = (m, p, key) => quickGroups({...p, services: [...SERVICES]}, m).find(g => g.key === key)?.items || [];

/** What's hidden in some of the dashboard's sections, each with Show. `kinds`: sections, or their names without the room or floor; null for all. */
function hiddenLists(p, kinds = null) { return Object.keys(p.hidden || {}).map(sec => [sec, sec === HOME_CARDS ? hiddenIn(p, sec).filter(x => x !== 'card.status') : p.hidden[sec]]).filter(([sec, ids]) => ids.length && (!kinds || kinds.includes(sec) || kinds.includes(sec.split(':')[0]))); }
const hiddenTotal = lists => lists.reduce((n, [, ids]) => n + ids.length, 0);
/**
 * What's hidden from one page (punch list 60): a single row with its count, and Show opens the same Hidden list a page's
 * own Hidden chip does, with only these sections. The full list is in Hidden Items; nothing hidden, no row.
 */
function hiddenRow(p, kinds) {
  const lists = hiddenLists(p, kinds), n = hiddenTotal(lists);
  return n ? `<div class="set-row inline"><div><b>Hidden on this page</b><span>${itemCount(n)} on this display · all of them are also in Hidden Items</span></div>
          <button class="chip" data-act="show-hidden" data-sec="${esc(lists.map(([sec]) => sec).join(','))}">${icon('eyeoff')}Show (${n})</button></div>` : '';
}
function hiddenCard(p, kinds) {
  const row = hiddenRow(p, kinds);
  return row ? setCard('Other', row, {key: 'hidden-here'}) : '';
}

/** Which page each kind of hidden section belongs to, for Hidden Items' headings. Anything else is under Other. */
const HIDDEN_PAGE = {'home-cards': 'home', shortcuts: 'home', room: 'rooms', scenes: 'rooms', rooms: 'rooms', climate: 'climate', sensors: 'climate', thermostats: 'climate', 'climate-sc': 'climate',
  players: 'media', cameras: 'security', locks: 'security', 'doors-out': 'security', 'doors-in': 'security', safety: 'security', security: 'security', ptz: 'security', ptzp: 'security',
  todos: 'tasks', cars: 'vehicles', 'car-read': 'vehicles', 'car-ctl': 'vehicles', teams: 'sports', ann: 'announce'};
export const hiddenPageOf = sec => HIDDEN_PAGE[sec.split(':')[0]] || 'other';

// ── the sections ──

// Regional formats: each follows Home Assistant until this display chooses its own.
function formatsCard({p, units, autoUse24, zones}) {
  const ha = units?.ha, haTime = autoUse24 == null ? '' : autoUse24 ? ' (24-hour)' : ' (12-hour)';
  // 3.5.0, GitHub #38: Automatic follows the Time zone choice in the Home Assistant user's profile
  const z = zones || {}, here = z.device ? ` (${z.device})` : '', house = z.ha ? ` (${z.ha})` : '';
  const zoneLine = z.same ? `Same as Home Assistant${here}`
    : p.timeZone === 'ha' ? `Home Assistant’s${house} on this display`
    : p.timeZone === 'device' ? `This device’s${here} on this display`
    : `Follows your Home Assistant profile: ${z.server ? `Home Assistant’s${house}` : `this device’s${here}`}`;
  return setCard('Regional formats', `<div class="set-row"><div><b>Temperature</b><span>${p.unitTemp === 'auto' ? `Follows Home Assistant${ha ? ` (°${ha})` : ''}` : ha && p.unitTemp !== ha ? `Converted on this display · Home Assistant keeps °${ha}` : 'On this display only'}</span></div>${seg('unitTemp', p.unitTemp, [['auto', 'Home Assistant'], ['F', '°F'], ['C', '°C']])}</div>
        <div class="set-row"><div><b>Time</b><span>${p.timeFormat === 'auto' ? `Follows Home Assistant${haTime}` : 'On this display only'}</span></div>${seg('timeFormat', p.timeFormat, [['auto', 'Home Assistant'], ['12', '12-hour'], ['24', '24-hour']])}</div>
        <div class="set-row"><div><b>Time zone</b><span>${zoneLine}</span></div>${seg('timeZone', p.timeZone, [['auto', 'Automatic'], ['device', 'This device'], ['ha', 'Home Assistant']])}</div>
        <div class="set-row"><div><b>Measurements</b><span>Wind, pressure, visibility, rain${p.unitMeasure === 'auto' ? ' · follow Home Assistant' : ''}</span></div>${seg('unitMeasure', p.unitMeasure, [['auto', 'Home Assistant'], ['imperial', 'Imperial'], ['metric', 'Metric']])}</div>`, {key: 'formats-card'});
}

const LOCK_NOTE = 'Stops moving, renaming, hiding and adding · everything still works · isn’t security: anyone can turn it off';
const lockCard = p => setCard('Interface', `${setToggle('locked', p.locked, 'Interface lock', LOCK_NOTE)}
        ${setToggle('showIds', p.showIds, 'Show entity IDs in menus', 'In hold menus and lists, e.g. light.kitchen_island · tap to copy')}
`, {key: 'lock-card'});
const tutorialCard = () => setCard('Help', `<div class="set-row inline"><div><b>Dashboard Tutorial</b></div><button class="chip" data-act="lesson-open-again">${icon('hand')}Start</button></div>`, {key: 'help-card'});

/** Custom (no single room): its name, and Add devices. Home shows the card once either is set; until then it looks as before. */
function spaceRows(p) {
  const n = p.spaces?.[0]?.items.length || 0;
  return `<div class="set-row"><div><b>What should this be called?</b><span>The name under “This room” on Home</span></div>${spaceNameInput(p.spaces?.[0]?.name || '', 'data-set="spaceName"')}</div>
        <div class="set-row inline"><div><b>Devices</b><span>${n ? `${n} on the card` : 'None yet · lights, fans, switches, shades, locks, doors and windows from any room'}</span></div><button class="chip" data-act="space-add">${icon('plus')}Add devices</button></div>`;
}

function devicePage(ctx) {
  const {m, p, layout, detected} = ctx;
  if (ctx.sub === 'hardware') return hardwarePage(ctx);
  if (ctx.sub === 'size') return sizePage(p, detected);
  if (ctx.sub === 'displays') return displaysPane(ctx.displays || [], {ask: ctx.dispAsk, loc: ctx.loc || (typeof location === 'undefined' ? {origin: '', pathname: '/'} : location), admin: !!ctx.admin});
  const floors = [...m.floors.map(f => [f.name, f.rooms]), ...(m.unassignedRooms.length ? [['Other', m.unassignedRooms]] : [])].filter(([, rs]) => rs.length);
  const done = hasDevice(p), words = deviceWords(p).filter((w, i) => w && !(p.os === 'computer' && i === 1)).slice(0, 2).join(' · ');
  const n = (ctx.displays || []).length;
  return setCard('Display identity', `<div class="set-row"><div><b>Name</b><span>${ctx.sync?.others?.length ? 'This device’s own name, so your synced devices can be told apart' : 'Tells displays apart · e.g. in exports'}</span></div><input class="field" data-set="name" aria-label="Name" value="${esc(p.name)}" maxlength="60"></div>
        <div class="set-row"><div><b>Home room</b><span>${layout.name === 'phone' || p.layout === 'phone' ? (m.rooms[p.room] ? 'Optional on a phone · Home shows no room’s devices; it picks the alarm clock and inside temperature' : 'Optional on a phone · Custom shows a card on Home with devices from any room, once it has a name or a device') : m.rooms[p.room] ? 'Its devices are on Home' : 'Custom · pick devices from any room'}</span></div>
          <select class="field" data-set="room" aria-label="Home room"><option value="" ${m.rooms[p.room] ? '' : 'selected'}>Custom (no single room)</option>${floors.map(([fl, rs]) => `<optgroup label="${esc(fl)}">${rs.map(id => `<option value="${esc(id)}" ${id === p.room ? 'selected' : ''}>${esc(m.rooms[id].name)}</option>`).join('')}</optgroup>`).join('')}</select></div>
        ${m.rooms[p.room] ? '' : spaceRows(p)}
        ${personRow(m, p)}
        ${subRow('hardware', 'System and type', done ? words : 'Not set up yet')}
        ${subRow('displays', 'Displays', n ? `${n} display${n === 1 ? '' : 's'}` : '')}`, {key: 'dev-identity'})
    + setCard('Performance', perfRows(p), {key: 'dev-effects'})
    + lockCard(p)
    + formatsCard(ctx)
    + setCard('Sync', `${syncRow(ctx.sync)}
        <div class="set-row inline dsp-row"><div><b>Setup link</b><span>A link that sets up a new browser with this display</span></div><div class="row-chips"><button class="chip" data-act="disp-open">${icon('tablet')}Manage displays</button><button class="chip" data-act="disp-link">${icon('copy')}Copy setup link</button></div></div>`, {key: 'dev-sync'});
}

/** Approved wording (232, 5.0) for the ⓘ of Performance mode and Rest when idle. */
export const PERF_NOTE = 'Full effects moves everything as designed. Balanced looks the same but rests the moving decoration while nobody is using this display; Low power keeps backgrounds still and drops blur, for older or slower displays.';
export const REST_NOTE = 'With no touch, click or key for this long, the moving background and weather sky hold still until the next touch. Everything else keeps updating.';
/**
 * This Device → Performance (232, 5.0; Enhanced display effects until then): Performance mode, and for Full effects and Balanced,
 * Rest when idle (Full can rest or not; Balanced always rests, so it has no Never). Each synced device keeps its own.
 */
function perfRows(p) {
  const mode = perfOf(p), rest = restOf(p), opt = (v, label, on) => `<option value="${v}" ${on ? 'selected' : ''}>${label}</option>`;
  const rests = REST_CHOICES.filter(m => m || mode === 'full').map(m => opt(m, m ? `After ${m} minutes` : 'Never', m === rest)).join('');
  return `<div class="set-row inline"><div><b>Performance mode</b><span>${PERF_NOTE}</span></div>
          <select class="field" data-set="perf" aria-label="Performance mode">${PERF_MODES.map(([v, label]) => opt(v, label, v === mode)).join('')}</select></div>`
    + (mode === 'low' ? '' : `<div class="set-row inline"><div><b>Rest when idle</b><span>${REST_NOTE}</span></div>
          <select class="field" data-set="rest" aria-label="Rest when idle">${rests}</select></div>`);
}

/**
 * This Device → System and type: what setup asked (Change goes through those questions again), and Model or size, which opens the
 * list of sizes with their examples (4.1.0: the one way to change it, as in the approved design; it saves `deviceSize` as before).
 */
function hardwarePage({p, detected: d}) {
  const done = hasDevice(p), pc = p.os === 'computer', words = deviceWords(p).filter((w, i) => w && !(pc && i === 1));
  const sizes = done && p.deviceType !== 'phone' ? sizesFor(p.os) : [], z = sizes.find(x => x.id === p.deviceSize);
  return setCard('Device', `<div class="set-row inline"><div><b>System and type</b><span>${done ? esc(words.join(' · ')) : 'Not set up yet'}</span></div>
          <button class="chip" data-act="device-edit">${done ? 'Change' : 'Set up'}</button></div>
        ${sizes.length ? subRow('size', 'Model or size', z ? `${z.label} · ${z.range}` : 'Not set', {info: pc ? 'Only used where the browser can’t tell. Text size follows the real screen.' : SIZE_HELP}) : ''}`, {key: 'hw-card'})
    + (d ? setCard('Detected on device', `<div class="set-row"><div><b>System</b><span>${esc(OS_NAMES[d.os] || 'Unknown')}</span></div></div>${d.screen ? `<div class="set-row"><div><b>Screen</b><span>${esc(d.screen.join(' × '))}</span></div></div>` : ''}`, {key: 'hw-detected'}) : '');
}
/** Model or size: every size class for this system, with examples under each (one catalog with setup's, src/core/device.js). */
function sizePage(p, d) {
  const row = z => { const on = z.id === p.deviceSize, tag = d?.os === p.os && d.deviceSize === z.id ? ' · Detected' : '';
    return `<button class="pgs-pick pgs-size" data-act="set" data-k="deviceSize" data-v="${esc(z.id)}" aria-pressed="${on}" data-key="size-${esc(z.id)}"><span class="pgs-pt"><b>${esc(z.label)} · ${esc(z.range)}${tag}</b><small>${esc(z.note)}</small></span><span class="pgs-check" aria-hidden="true">${on ? icon('check') : ''}</span></button>`; };
  return setCard('', sizesFor(p.os).map(row).join(''), {key: 'size-card'});
}

/** Setup's Sync with another (punch list 50): the other devices this display is on, and on a synced one, Stop syncing. */
function syncRow(sync) {
  if (!sync) return '';
  if (!sync.others.length) {
    return `<div class="set-row inline"><div><b>Synced</b><span>${sync.can ? 'Not synced · use another display’s dashboard on this device; that display isn’t changed' : 'Not synced · can share settings once another display is set up'}</span></div>
          ${sync.can ? '<button class="chip" data-act="sync-start">Sync with another</button>' : ''}</div>`;
  }
  const n = sync.others.length, list = sync.others.join(', ');
  return `<div class="set-row inline"><div><b>Synced</b><span>Also on ${n === 1 ? 'one other device' : `${n} other devices`} (${esc(list)}) · a change on one shows on all of them${sync.linked ? ' · Stop syncing keeps a copy here, as a display of its own' : ''}</span></div>
          ${sync.linked ? '<button class="chip" data-act="sync-stop">Stop syncing</button>' : ''}</div>`;
}

// Every page in this display's order, each dragged by its grip. Settings stays last, so it's always in the same place.
/** Pages of Home Assistant cards (item 119): the ones this display has, each opened or set up from here, and Add a page. */
function haPagesCard(p) {
  const pages = p.haPages || [], n = id => pageHaCards(p, id).length;
  const row = pg => `<div class="set-row inline" data-key="hpr-${esc(pg.id)}"><div><b class="hp-rb">${icon(pg.icon)}${esc(pg.name)}</b><span>${n(pg.id) === 1 ? '1 card' : `${n(pg.id)} cards`}${pg.off ? ' · off in Pages' : ''}</span></div>
          <span class="hp-acts"><button class="chip" data-act="nav" data-v="${haPageKey(pg.id)}"${pg.off ? ' disabled' : ''}>Open</button><button class="chip" data-act="cpage-edit" data-id="${esc(pg.id)}">${icon('settings')}Settings</button></span></div>`;
  return setCard('Home Assistant pages', `<p class="set-note">Your own page for any Lovelace card (YAML or copied from a dashboard) · in the dock, this display only · read Good to know first</p>
        ${pages.map(row).join('')}`,
    {sub: pages.length ? `${pages.length} of ${MAX_HA_PAGES}` : 'None yet', key: 'hapages-card', end: pages.length < MAX_HA_PAGES ? `<button class="chip" data-act="cpage-new">${icon('plus')}Add a page</button>` : ''});
}
const haPagesAbout = () => setCard('Good to know', infoList([...HA_PAGE_NOTES, ['Something PG Dash should do itself?', haPageAsk.replace(/^Is it for something PG Dash doesn’t support yet\? /, '')]]), {key: 'hapages-about'});

function pagesCard(p, layout) {
  const name = k => pageName(k, p), phone = layout?.name === 'phone';
  const row = ([k, n, ic]) => `<div class="pg-row by-grip${k === 'home' || hasService(p, k) ? '' : ' off'}" data-move="page.${k}" data-key="pg-${k}"><button class="grip" data-page="${k}" aria-label="Move ${name(k)}: drag, or press the up and down arrow keys">${icon('grip')}</button>${k === 'home'
    ? `<div class="page-row"><span class="ic">${icon(ic)}</span><b>${n}</b><small>Always shown</small></div>` : pageRow(p, k, n)}</div>`;
  const more = phone && !p.navScroll ? ' · over five, the rest go under More' : '';
  return setCard('Navigation', `<p class="set-note">Drag ${icon('grip')} to reorder · switch to turn a page on or off · off pages keep their place${more}</p>
        <div class="page-list pg-order" data-section="pages">${orderedPages(p).map(row).join('')}</div>
        <div class="pg-row"><span class="grip"></span><div class="page-row"><span class="ic">${icon('settings')}</span><b>Settings</b><small>Always last</small></div></div>`,
    {sub: `${enabledPages(p).length} of ${orderedPages(p).length} on this display`, key: 'pages-card', end: p.pageOrder.length ? '<button class="chip ghost" data-act="pages-reset">Reset order</button>' : ''});
}

/** Which rooms this display shows (on Rooms, Climate and Media), then Quick Setup: in Rooms since punch list 60. */
function roomChoice({m, p}) {
  const rooms = Object.keys(m.rooms), on = rooms.filter(id => roomOn(p, m, id)).length;
  const roomRow = id => (id === p.room && roomOn(p, m, id) ? `<div class="page-row" data-key="show-room-${esc(id)}-home"><b>${esc(m.rooms[id].name)}</b><small>Home room</small></div>`
    : showRow(`data-act="show-tap" data-k="room" data-id="${esc(id)}" data-key="show-room-${esc(id)}"`, roomOn(p, m, id), m.rooms[id].name));
  return (rooms.length ? setCard('Rooms on this display', `<p class="set-note">Shown on Rooms, Climate and Media · ${p.rooms === 'all' ? 'new rooms appear by themselves' : 'new rooms stay off'}</p>
        ${floorRooms(m).map(([fid, name, rs]) => `<div data-key="sf-${esc(fid)}"><div class="sect-t">${esc(name)}</div><div class="page-list cols">${rs.map(roomRow).join('')}</div></div>`).join('')}`,
      {sub: `${on} of ${rooms.length} on this display`, key: 'rooms-card', end: `<button class="chip" data-act="show-tap" data-k="rooms">${on === rooms.length ? 'Hide all' : 'Show all'}</button>`}) : '');
}

function navigationPage({m, p, layout, states = {}, tabs = enabledPages(p), sub}) {
  if (sub === 'pages') return pagesCard(p, layout);
  if (sub === 'hapages') return haPagesCard(p) + haPagesAbout();
  if (sub?.startsWith('feed')) return feedSettings({m, p, layout, states, sub});
  const [up, side] = dockPair(p, layout.name), start = startPage(p), now = layout.width > layout.height ? side : up;
  const sides = DOCKS.map(d => [d, d[0].toUpperCase() + d.slice(1)]);
  // 4.1.0: Dock position – Portrait and – Landscape, each with a small outline of the display held that way (decorative).
  const dockRow = (k, title, shape, when) => `<div class="set-row"><div><b><span class="pgs-orient ${shape}" aria-hidden="true"></span>${title}</b><span>While ${when}${k === now ? ' · now' : ''}${k === 'dockPhoneWide' && !p.dockPhoneWide ? ' · as upright until you pick one' : ''}</span></div>
          ${seg(k, k === 'dockPhoneWide' ? dockOf(p, 'phone', true) : p[k], sides)}</div>`;
  const pagesOn = enabledPages(p).length, all = orderedPages(p).length, hp = (p.haPages || []).length;
  return setCard('Layout', `<div class="set-row layout-row"><div><b>Layout</b><span>${p.layout === 'phone' ? 'Phone · one column, five page buttons and back-button support · on this device only' : 'Auto fits size and rotation · Phone for the HA app'}</span></div>${seg('layout', p.layout, LAYOUT_CHOICES)}</div>
        ${dockRow(up, 'Dock position – Portrait', 'up', 'upright')}
        ${dockRow(side, 'Dock position – Landscape', 'wide', 'sideways')}
        ${pgSettingsRow({m, p}, tabs)}
        ${layout.name === 'phone' ? '' : setToggle('hideSidebar', p.hideSidebar, 'Hide Home Assistant’s sidebar', p.hideSidebar ? 'PG Dash takes the full width · Home Assistant’s ☰ button at the top still opens the sidebar' : 'Off · on, PG Dash takes the full width')}
        ${setToggle('navScroll', p.navScroll, 'Scrolling dock', p.navScroll ? 'Phones: slide the dock when it doesn’t all fit' : 'On a phone, the first four page buttons stay put and the rest are under More')}`,
  {sub: `now ${layout.width}×${layout.height}, ${layout.name}${layout.zoom === 1 ? '' : ` · enlarged to ${Math.round(layout.zoom * 100)}%`}`, key: 'nav-layout'})
    + setCard('Pages', `${subRow('pages', 'Visible pages', `${pagesOn} of ${all}`)}
        ${subRow('hapages', 'Pages of Home Assistant cards', hp ? `${hp} of ${MAX_HA_PAGES}` : 'None yet')}
        <div class="set-row"><div><b>Opens on</b><span>${start === p.defaultPage || !p.defaultPage ? 'Opens when the dashboard starts' : `${pageName(p.defaultPage, p)} is off on this display, so ${pageName(start, p)} opens until it’s back on`}</span></div>
          <select class="field" data-set="defaultPage" aria-label="Default page">${enabledPages(p).map(([k, n]) => `<option value="${k}" ${k === start ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="set-row"><div><b>Return to the default page</b><span>${p.idleHome ? `After ${idleLabel(p.idleHome)} without a tap, other pages go back to ${pageName(start, p)}` : 'Stays on the last page'} · screen saver is separate</span></div>
          ${seg('idleHome', p.idleHome, IDLE_CHOICES.map(v => [v, idleLabel(v)]))}</div>
        <div class="set-row"><div><b>Close popups</b><span>${p.popupClose ? `After ${idleLabel(p.popupClose)} without a tap · cameras, voice and typing stay open` : 'Stay open until closed'} · the screen saver closes them too</span></div>
          ${seg('popupClose', p.popupClose, POPUP_CHOICES.map(v => [v, idleLabel(v)]))}</div>
        ${pageHelperRow(p, states)}`, {key: 'nav-pages'})
    + setCard('Along the bottom', subRow('feed', 'News Feed', p.feed?.on ? (feedShows(layout) ? 'On' : 'On · not on this display') : 'Off'), {key: 'nav-feed'});
}

// ── PG News Feed (5.0, item 230): the crawl along the bottom. Its own page here, with pages for its calendars, devices, headlines and
// what's been removed. Built from the shared rows only (docs/SETTINGS-DESIGN-STANDARD.md). ──
const FEED_NOTES = {
  time: 'The time and the date', weather: 'Now, with today’s high and low', alerts: 'Open doors, windows and garage doors, and unlocked locks, as on Home · smoke, CO and leak alarms always show',
  calendar: 'Upcoming events', chores: 'Today’s chores still to do', devices: 'Only the ones you choose, when they’re news', sports: 'Live scores, today’s games and results from the Sports page', rss: 'From feeds Home Assistant reads · none until you choose them',
};
const FEEDREADER_DOCS = 'https://www.home-assistant.io/integrations/feedreader/', FEEDREADER_ADD = 'https://my.home-assistant.io/redirect/config_flow_start/?domain=feedreader';
const FEEDPARSER_REPO = 'https://github.com/custom-components/feedparser', FEEDPARSER_HACS = 'https://my.home-assistant.io/redirect/hacs_repository/?owner=custom-components&repository=feedparser&category=integration';
/** The Feeds page's one explanation in sight while no feed is there yet (230), as Sports keeps its own. */
const FEED_CALLOUT = '<p class="pgs-callout" data-key="feed-callout">Headlines come from news feeds Home Assistant reads, so this display never contacts a news site. Set up Feedreader or Feedparser below, then switch its feeds on here.</p>';
const FEED_WHEN_NAMES = {on: 'When on', open: 'When open', unlocked: 'When unlocked', low: 'Low battery', always: 'Always'};
const feedSwitch = (act, k, on, name, note) => `<div class="set-row inline"><div><b>${esc(name)}</b><span>${note}</span></div>
          <button class="set-switch" data-act="${act}" data-k="${k}" data-v="${!on}" role="switch" aria-checked="${on}" aria-label="${esc(name)}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`;
const feedSeg = (act, k, cur, choices, extra = '') => `<div class="seg">${choices.map(([v, n]) => `<button data-act="${act}" data-k="${k}"${extra} data-v="${esc(v)}" aria-pressed="${String(cur) === String(v)}">${esc(n)}</button>`).join('')}</div>`;

function feedSettings({m, p, layout, states, sub}) {
  const f = p.feed, cats = f.cats || {};
  if (sub === 'feedcals') {
    const own = Array.isArray(f.cals);
    const choice = `<div class="set-row"><div><b>Calendars in the feed</b><span>${own ? 'Its own choice, even calendars that are off on this display' : 'The ones on for this display, as on Home'}</span></div>
      ${feedSeg('feed-cals', 'cals', own ? 'choose' : 'same', [['same', 'Same as Home'], ['choose', 'Choose']])}</div>`;
    const rows = own ? `<div class="page-list">${m.calendars.map(c => { const on = f.cals.includes(c.id);
      return `<button class="page-row cal-row" data-act="feed-cal" data-v="${esc(c.id)}" role="switch" aria-checked="${on}" aria-label="${esc(c.name)} in the News Feed" style="--c:${c.color || colorFor(c.id)}"><span class="ic"><i></i></span><b>${esc(c.name)}</b><span class="switch ${on ? 'on' : ''}"><i></i></span></button>`; }).join('')}</div>` : '';
    return setCard('Calendars', m.calendars.length ? choice + rows : '<div class="empty">Home Assistant has no calendars yet.</div>', {key: 'feed-cals'});
  }
  if (sub === 'feeddevices') {
    const kinds = id => { const d = id.split('.')[0], dc = states[id]?.attributes?.device_class;
      return d === 'lock' ? ['unlocked', 'always'] : d === 'cover' || (d === 'binary_sensor' && ['door', 'window', 'garage_door', 'opening'].includes(dc)) ? ['open', 'always'] : d === 'sensor' ? (dc === 'battery' ? ['low', 'always'] : ['always']) : ['on', 'always']; };
    const rows = f.devices.map(d => `<div class="set-row" data-key="feed-dev-${esc(d.id)}"><div><b>${esc(itemName(m, d.id) || states[d.id]?.attributes?.friendly_name || d.id)}</b><span>${states[d.id] ? esc(p.showIds ? d.id : FEED_WHEN_NAMES[d.when]) : 'Not in Home Assistant now'}</span></div>
      ${feedSeg('feed-dev-when', 'when', d.when, kinds(d.id).map(w => [w, FEED_WHEN_NAMES[w]]), ` data-id="${esc(d.id)}"`)}</div>`).join('');
    const low = f.devices.some(d => d.when === 'low') ? `<div class="set-row"><div><b>Low battery</b><span>Below ${f.battery}%</span></div>${feedSeg('feed-set', 'battery', f.battery, [[10, '10%'], [20, '20%'], [30, '30%']])}</div>` : '';
    return setCard('Devices', `${rows || '<div class="empty">None yet. A device shows in the feed only while it’s news: a light on, a door open, a lock unlocked, a low battery.</div>'}${low}
      <div class="set-row"><div><b>Choose devices</b><span>${f.devices.length} chosen</span></div><button class="btn" data-act="feed-dev-add">${icon('plus')}Choose</button></div>`, {key: 'feed-devs'});
  }
  if (sub === 'feedrss') {
    const feeds = allFeeds(states), has = k => feeds.some(x => x.kind === k);
    const rows = feeds.map(x => { const on = f.feeds.includes(x.id);
      return `<button class="page-row" data-act="feed-rss" data-v="${esc(x.id)}" role="switch" aria-checked="${on}" aria-label="${esc(x.name)} in the News Feed"><span class="ic">${icon('news')}</span><b>${esc(x.name)}</b><small>${x.kind === 'feedreader' ? 'Feedreader · newest headline' : 'Feedparser · up to 5'}</small><span class="switch ${on ? 'on' : ''}"><i></i></span></button>`; }).join('');
    return setCard('Feeds', feeds.length ? `<div class="page-list">${rows}</div>` : `${FEED_CALLOUT}<div class="empty">Home Assistant doesn’t read any news feeds yet.</div>`, {key: 'feed-rss'})
      + setCard('Integrations', integrationRow('Feedreader', FEEDREADER_DOCS, FEEDREADER_ADD, `${has('feedreader') ? '' : 'Not set up · '}Built into Home Assistant, nothing to install. Add it once for each feed, with the feed’s web address. Home Assistant checks every feed once an hour, and the News Feed shows the newest headline from each.`, {repo: 'Documentation', hacs: 'Add to Home Assistant'})
        + integrationRow('Feedparser', FEEDPARSER_REPO, FEEDPARSER_HACS, `${has('feedparser') ? '' : 'Not installed · '}From HACS. Up to five recent headlines from each feed instead of one, and in Home Assistant you choose how often it checks and can keep or drop headlines by the words in them.`), {key: 'feed-integ'});
  }
  if (sub === 'feedremoved') {
    const rows = [...f.removed].reverse().map(k => { const r = removedName(k, {entityName: id => itemName(m, id) || states[id]?.attributes?.friendly_name || id});
      return `<div class="set-row" data-key="feed-rm-${esc(k.slice(0, 80))}"><div><b>${esc(r.name)}</b><span>${esc(r.what)}</span></div><button class="btn" data-act="feed-restore" data-v="${esc(k)}">Restore</button></div>`; }).join('');
    return setCard('Removed', rows ? `${rows}<div class="set-row"><div><b>Restore everything</b><span>${f.removed.length} removed</span></div><button class="btn" data-act="feed-restore-all">Restore all</button></div>`
      : '<div class="empty">Nothing removed. Hold an item in the feed to remove it from this display.</div>', {key: 'feed-removed'});
  }
  const here = feedShows(layout);
  const top = feedSwitch('feed-set', 'on', f.on, 'News Feed', f.on ? (here ? 'Along the bottom of every page · not on the screen saver' : 'Not shown on phones or Mini displays · on for the rest') : 'Off · time, weather, alerts, events, chores, scores and headlines along the bottom')
    + (f.on ? `<div class="set-row"><div><b>Speed</b><span>With reduced motion or Animations off, one item at a time instead</span></div>${feedSeg('feed-set', 'speed', f.speed, Object.keys(FEED_SPEEDS).map(k => [k, k[0].toUpperCase() + k.slice(1)]))}</div>` : '');
  if (!f.on) return setCard('', top, {key: 'feed-main'});
  const cat = c => feedSwitch('feed-cat', c, cats[c] !== false, FEED_CAT_NAMES[c], FEED_NOTES[c]);
  const rows = FEED_CATS.map(c => cat(c)
    + (c === 'calendar' && cats.calendar !== false && m.calendars.length ? subRow('feedcals', 'Feed calendars', Array.isArray(f.cals) ? `${f.cals.length} chosen` : 'Same as Home') : '')
    + (c === 'devices' && cats.devices !== false ? subRow('feeddevices', 'Feed devices', f.devices.length ? `${f.devices.length} chosen` : 'None') : '')
    + (c === 'rss' && cats.rss !== false ? subRow('feedrss', 'Feeds', f.feeds.length ? `${f.feeds.length} chosen` : 'None') : '')).join('');
  return setCard('', top, {key: 'feed-main'}) + setCard('In the feed', rows, {key: 'feed-cats'})
    + setCard('Removed', subRow('feedremoved', 'Removed from the feed', f.removed.length ? String(f.removed.length) : 'None'), {key: 'feed-rm'});
}

/** Follow a helper, for Default Page (punch list 54): an input_select or input_text an automation sets to a page's name. */
function pageHelperRow(p, states) {
  const name = id => states[id]?.attributes?.friendly_name || id;
  const helpers = Object.keys(states).filter(id => /^input_(select|text)\./.test(id)).sort((a, b) => name(a).localeCompare(name(b)));
  if (!helpers.length && !p.pageHelper) return '';
  const h = p.pageHelper, gone = h && !states[h] ? `<option value="${esc(h)}" selected>${esc(h)} (missing)</option>` : '';
  const note = h ? `When ${esc(name(h))} changes to a page’s name, such as security or Climate, this display opens it, or to a camera’s ID, such as camera.garage, its live view · set it to anything else in between, so the same one can be asked for again` : 'An input_select or input_text set to a page (security) or camera ID opens it here · or ?page=security / ?camera=camera.garage in the address';
  return `<div class="set-row"><div><b>Follow a helper</b><span>${note}</span></div>
          <select class="field" data-set="pageHelper" aria-label="Follow a helper"><option value="">None</option>${gone}${helpers.map(id => `<option value="${esc(id)}" ${id === h ? 'selected' : ''}>${esc(name(id))}</option>`).join('')}</select></div>`;
}

/** The options of a select, `cur` selected. */
const choiceList = (list, cur) => list.map(([v, n]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(n)}</option>`).join('');

/** One end of a rule's range: a date, or the nth weekday of a month. `data-sched` is the rule, `data-f` the part (schedule.js editRule). */
function schedEnd(i, part, e, word) {
  const sel = (f, list, cur, label) => `<select class="field" data-sched="${i}" data-f="${part}.${f}" aria-label="${word}: ${label}">${choiceList(list, cur)}</select>`;
  const months = MONTH_NAMES.map((n, k) => [k + 1, n]);
  return `<div class="sched-end"><span>${word}</span>${sel('kind', [['date', 'Date'], ['nth', 'Weekday']], e.nth == null ? 'date' : 'nth', 'kind')}
    ${e.nth == null ? `${sel('m', months, e.m, 'month')}${sel('d', Array.from({length: 31}, (_, k) => [k + 1, k + 1]), e.d, 'day')}`
    : `${sel('nth', Object.entries(NTH_NAMES).sort((a, b) => (a[0] === '-1') - (b[0] === '-1') || a[0] - b[0]), e.nth, 'which')}${sel('wd', WEEKDAY_NAMES.map((n, k) => [k, n]), e.wd, 'weekday')}<span>of</span>${sel('m', months, e.m, 'month')}`}</div>`;
}

/** Settings → Appearance → Theme schedule: rules in priority order, and a helper that can name the theme. */
function scheduleCard({p, states = {}, skinNow}) {
  const {on = false, rules = [], helper = null} = p.themeSchedule || {}, now = skinNow || {skin: p.skin, by: null, rule: -1};
  const name = k => SKIN_INFO[k]?.[0] || k;
  const helpers = Object.keys(states).filter(id => id.startsWith('input_select.')).sort((a, b) => (states[a].attributes?.friendly_name || a).localeCompare(states[b].attributes?.friendly_name || b));
  const list = rules.map((r, i) => `<div class="sched-rule${now.rule === i ? ' on' : ''}">
      <div class="set-row inline"><div><b>${i + 1}. ${esc(name(r.skin))}${now.rule === i ? ' · today' : ''}</b><span>${esc(rangeText(r))}</span></div>
        <div class="sched-tools"><button class="chip" data-act="sched-move" data-i="${i}" data-v="-1" aria-label="Move up" ${i ? '' : 'disabled'}>${icon('up')}</button><button class="chip" data-act="sched-move" data-i="${i}" data-v="1" aria-label="Move down" ${i < rules.length - 1 ? '' : 'disabled'}>${icon('down')}</button><button class="chip" data-act="sched-move" data-i="${i}" data-v="0" aria-label="Remove">${icon('x')}</button></div></div>
      <div class="sched-edit"><div class="sched-end"><span>Theme</span><select class="field" data-sched="${i}" data-f="skin" aria-label="Theme">${choiceList(SKINS.map(k => [k, name(k)]), r.skin)}</select></div>
        ${schedEnd(i, 'from', r.from, 'From')}${schedEnd(i, 'to', r.to, 'To')}</div></div>`).join('');
  const gone = helper && !states[helper] ? `<option value="${esc(helper)}" selected>${esc(helper)} (missing)</option>` : '';
  const status = now.by === 'pick' ? `Now ${name(p.skin)}, your pick · ${name(now.held)} comes back when the schedule changes`
    : now.by === 'helper' ? `Now ${name(now.skin)}, chosen by ${esc(states[helper]?.attributes?.friendly_name || helper)}`
    : now.by === 'rule' ? `Now ${name(now.skin)}, from rule ${now.rule + 1}` : rules.length || helper ? `No rule today · your theme, ${name(p.skin)}` : '';
  const toggle = `<div class="set-row inline"><div><b>Change the theme by date</b><span>${on ? 'On · the rules below choose the theme by date' : 'Off · turn on for a theme each season'}</span></div>
        <button class="set-switch" data-act="sched-on" data-v="${!on}" role="switch" aria-checked="${on}" aria-label="Theme schedule"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`;
  if (!on) return setCard('Scheduling', toggle, {sub: 'Off'});
  const pick = now.by === 'pick' ? `<div class="set-row"><div><b>Showing your pick, ${esc(name(p.skin))}</b><span>The schedule would show ${esc(name(now.held))} today · it takes over again when its choice changes</span></div><button class="chip" data-act="sched-resume">Back to the schedule</button></div>` : '';
  return setCard('Scheduling', `${toggle}${pick}<div class="set-row"><div><b>Rules</b><span>${rules.length ? 'The first rule that holds today wins · outside every rule, the theme above shows · changes at midnight, Home Assistant’s time' : 'Show another theme on dates you choose, such as Christmas from Dec 1 to Dec 31 · a range can run past New Year, and a holiday can be a weekday, such as the fourth Thursday of November'}</span></div>
        ${rules.length ? '' : '<button class="chip" data-act="sched-defaults">Use the seasonal rules</button>'}${rules.length < MAX_THEME_RULES ? '<button class="chip" data-act="sched-add">Add a rule</button>' : ''}</div>
      ${list}
      ${helpers.length || helper ? `<div class="set-row"><div><b>Follow a helper</b><span>${helper ? 'While its option is a theme’s name (Flat, Winter, Halloween and so on), that theme shows, ahead of the rules · any other option leaves it to them' : 'An input_select whose options are theme names, so automations can choose the theme'}</span></div>
        <select class="field" data-set="themeHelper" aria-label="Follow a helper"><option value="">None</option>${gone}${helpers.map(id => `<option value="${esc(id)}" ${id === helper ? 'selected' : ''}>${esc(states[id].attributes?.friendly_name || id)}</option>`).join('')}</select></div>` : ''}`, {sub: status});
}

/** Settings → Appearance → Birthdays: who to celebrate with the birthday overlay, how long, and a calendar of birthdays. */
function birthdayCard({m, p, states = {}, bday = [], now = new Date()}) {
  const b = p.birthdays || {on: true, list: [], calendar: null}, people = m.people || [];
  const months = MONTH_NAMES.map((n, k) => [k + 1, n]), days = n => Array.from({length: n}, (_, k) => [k + 1, k + 1]);
  const sel = (e, f, list, cur, label) => `<select class="field" data-bd="${e.id}" data-f="${f}" aria-label="${label}">${choiceList(list, cur)}</select>`;
  const rows = b.list.map(e => {
    const who = e.person ? people.find(x => x.id === e.person)?.name || e.person : e.name || 'Someone';
    const on = bday.some(x => x.id === e.id);
    return `<div class="sched-rule bd-row${on ? ' on' : ''}">
      <div class="set-row inline"><div><b>${esc(who)}${on ? ' · celebrating now' : ''}</b><span>${esc(birthdayDate(e))} · ${esc(SPAN_NAMES[e.span])}</span></div>
        <div class="sched-tools"><button class="chip" data-act="bday-del" data-id="${e.id}" aria-label="Remove ${esc(who)}">${icon('x')}</button></div></div>
      <div class="sched-edit">
        <div class="sched-end"><span>Who</span>${sel(e, 'who', [...people.map(x => [x.id, x.name]), ['', 'Someone else (type a name)']], e.person || '', 'Who')}
          ${e.person ? '' : `<input class="field" data-bd="${e.id}" data-f="name" value="${esc(e.name)}" placeholder="Name" maxlength="40" aria-label="Name">`}</div>
        <div class="sched-end"><span>Birthday</span>${sel(e, 'm', months, e.m, 'Month')}${sel(e, 'd', days([31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][e.m - 1]), e.d, 'Day')}
          <input class="field bd-year" data-bd="${e.id}" data-f="year" type="number" inputmode="numeric" min="1900" max="${zYear(now)}" value="${e.year || ''}" placeholder="Year" aria-label="Birth year (optional)"></div>
        <div class="sched-end"><span>Celebrate</span>${sel(e, 'span', Object.entries(SPAN_NAMES), e.span, 'Celebrate')}</div>
        ${e.person ? '' : `<div class="sched-end"><span>Photo</span><label class="chip bd-up">${e.photo ? 'Change photo' : 'Upload a photo'}<input type="file" accept="image/*" data-bd-photo="${e.id}" hidden></label>${e.photo ? `<button class="chip" data-act="bday-photo-del" data-id="${e.id}">Remove photo</button>` : ''}</div>`}
      </div></div>`;
  }).join('');
  const cals = Object.keys(states).filter(id => id.startsWith('calendar.')).sort();
  const sub = bday.length ? `${namesText(bday)} now` : b.list.length ? `${b.list.length} ${b.list.length === 1 ? 'person' : 'people'}` : '';
  return setCard('Celebrations', `<div class="set-row inline"><div><b>Birthday decorations</b><span>${b.on ? 'On birthdays: pennants, balloons, their photo and name on Home and the screen saver' : 'Off · nothing changes on birthdays'}</span></div>
        <button class="set-switch" data-act="bday-set" data-v="${!b.on}" role="switch" aria-checked="${b.on}" aria-label="Birthday decorations"><span class="switch ${b.on ? 'on' : ''}"><i></i></span></button></div>
      ${rows}
      <div class="set-row"><div><b>${b.list.length ? 'Someone else' : 'People'}</b><span>HA people use their name and picture · add anyone else, pets too · this display only</span></div>
        <div class="sched-tools txt">${b.list.length < MAX_BIRTHDAYS ? '<button class="chip" data-act="bday-add">Add someone</button>' : ''}<button class="chip" data-act="bday-preview">Show it now</button></div></div>
      ${cals.length || b.calendar ? `<div class="set-row"><div><b>Birthdays calendar</b><span>All-day events like “Mia’s birthday” · add (2018) for the age</span></div>
        <select class="field" data-set="bdayCalendar" aria-label="Birthdays calendar"><option value="">None</option>${b.calendar && !states[b.calendar] ? `<option value="${esc(b.calendar)}" selected>${esc(b.calendar)} (missing)</option>` : ''}${cals.map(id => `<option value="${esc(id)}" ${id === b.calendar ? 'selected' : ''}>${esc(states[id].attributes?.friendly_name || id)}</option>`).join('')}</select></div>` : ''}`, {sub});
}

/** Flat's and the seasons' Color: neutral or by kind. */
const colorRow = p => (p.skin === 'flat' || SEASON_SKINS.includes(p.skin) ? `<div class="set-row"><div><b>Color</b><span>${COLOR_HELP}</span></div>${seg('flatColor', p.flatColor, [['neutral', 'Neutral'], ['kind', 'By kind']])}</div>` : '');
/** The chosen theme's settings, shown under it in the list: mode, color, accent and background, and whether its file loaded. Its effects all run, moving or still by Animation (This Device). */
function skinOptions({p, states, themeFile}, color = true) {
  const k = p.skin, state = FILE_SKINS.includes(k) ? themeFile?.(k) : 'ready';
  const row = (label, ctl, note = '') => `<div class="set-row"><div><b>${label}</b>${note ? `<span>${note}</span>` : ''}</div>${ctl}</div>`;
  return [
    state === 'failed' ? `<div class="set-row"><div><b>Couldn’t load the theme</b><span>Showing Flat until it does · it comes from beside PG Dash, or from jsDelivr</span></div><button class="chip" data-act="theme-retry" data-v="${k}">Retry</button></div>`
      : state === 'loading' ? row('Loading the theme…', '', 'Showing Flat meanwhile') : '',
    MODE_SKINS.includes(k) ? row('Mode', seg('theme', p.theme, [['auto', 'Auto'], ['dark', 'Dark'], ['light', 'Light']]), p.theme === 'auto' ? (states?.['sun.sun'] ? 'Auto is light from sunrise and dark from sunset' : 'Auto follows Home Assistant’s dark mode until it has sun.sun') : '') : '',
    color ? colorRow(p) : '',
    MODE_SKINS.includes(k) && !INSPIRED_SKINS.includes(k) ? subRow('accent', 'Accent color', '', {key: 'sub-accent'}).replace('<span class="go">', `<span class="pgs-val"><i class="pgs-dot" style="--c:${ACCENTS[k][p.accent] || ACCENTS[k].blue}"></i>${esc(ACCENT_LABELS[p.accent] || 'Blue')}</span><span class="go">`) : '',
    k === 'flat' ? row('Background photo', p.flatPhoto ? '<button class="chip" data-act="flat-photo-clear">Clear background</button>' : `<label class="chip">${icon('upload')}Upload a background photo<input type="file" accept="image/*" data-flat-photo hidden></label>`, p.flatPhoto ? 'Your own photo, behind the cards · the theme’s colors stay the same' : 'From this device, behind the cards · theme colors stay') : '',
    k === 'studio' ? row('Background', `<div class="swatches tints">${Object.entries(TINT_SWATCHES).map(([t, c]) => `<button style="--c:${c}" data-act="set" data-k="tint" data-v="${t}" aria-pressed="${p.tint === t}" aria-label="Background: ${TINT_NAMES[t]}"></button>`).join('')}</div>`, TINT_NAMES[p.tint] + (p.tint === 'auto' ? ' · night, dawn, day and dusk' : '')) : '',
  ].join('');
}

function lookPage(ctx) {
  const {p, states, sub} = ctx, skinNow = ctx.skinNow?.by === 'preview' ? ctx.skinNow.under : ctx.skinNow;
  if (sub === 'theme') return setCard('', `<div class="th-groups">${skinPicker(ctx, {opts: false})}</div>`, {key: 'th-pick'});
  if (sub === 'accent') return accentPage(p);
  if (sub === 'schedule') return scheduleCard({p, states, skinNow});
  if (sub === 'birthdays') return birthdayCard(ctx);
  const {on = false, rules = []} = p.themeSchedule || {}, b = p.birthdays || {on: true, list: []};
  const lite = p.effects === false, held = lite ? `<span class="pgs-val">Held still by Low power</span>` : '';
  return setCard('Theme', `${subRow('theme', 'Theme', SKIN_INFO[p.skin][0], {key: 'sub-theme'}).replace('<b>Theme</b>', `<span class="pgs-thumb sm" aria-hidden="true"><svg viewBox="0 0 160 84">${SKIN_INFO[p.skin][2]}</svg></span><b>Theme</b>`)}${skinOptions(ctx, false)}`, {key: 'look-theme'})
    + (colorRow(p) ? setCard('Colors', colorRow(p), {key: 'look-colors'}) : '')
    + setCard('Effects', `${setToggle('animations', p.animations, 'Animation', esc(ctx.motion?.why || (p.animations ? 'On' : 'Off'))).replace('<button class="set-switch"', `${held}<button class="set-switch"`)}
        ${setToggle('accentSliders', p.accentSliders, 'Accent-colored light sliders', p.accentSliders ? 'Light tiles and sliders fill in the accent color · a color bulb’s own color stays on its icon' : 'Off · each slider in its bulb’s color')}`, {key: 'motion-set'})
    + setCard('Personalization', `${subRow('schedule', 'Theme schedule', on ? `On · ${rules.length} rule${rules.length === 1 ? '' : 's'}` : 'Off')}
        ${subRow('birthdays', 'Birthdays', b.on ? `On${b.list?.length ? ` · ${b.list.length} ${b.list.length === 1 ? 'person' : 'people'}` : ''}` : 'Off')}`, {key: 'look-sched'});
}

/** Appearance → Accent color: the theme's six accents, each as its swatch beside its name. */
function accentPage(p) {
  if (!MODE_SKINS.includes(p.skin) || INSPIRED_SKINS.includes(p.skin)) return setCard('', `<div class="empty">${esc(SKIN_INFO[p.skin][0])} has its own colors, so there’s no accent to choose.</div>`, {key: 'accent-pick'});
  const set = ACCENTS[p.skin];
  return setCard('', Object.entries(set).map(([a, c]) => `<button class="pgs-pick pgs-accent" data-act="set" data-k="accent" data-v="${a}" aria-pressed="${p.accent === a}" data-key="acc-${a}"><span class="pgs-pt"><b><i class="pgs-dot" style="--c:${c}"></i>${ACCENT_LABELS[a]}</b></span><span class="pgs-check" aria-hidden="true">${p.accent === a ? icon('check') : ''}</span></button>`).join(''), {key: 'accent-pick'});
}

function hiddenPage(ctx) {
  const {m, p, household, states, sub} = ctx, all = showAllOk(ctx);
  const lists = hiddenLists(p), pages = [...PAGES.map(([k]) => k), 'other'].map(k => [k, lists.filter(([sec]) => hiddenPageOf(sec) === k)]).filter(([, l]) => l.length);
  const every = household.hidden.length ? `<div class="hidden-list">${household.hidden.map(id => `<div class="gn"><span>${esc(states[id]?.attributes?.friendly_name || id)}</span><button class="chip" data-act="unhide" data-id="${esc(id)}">Show</button></div>`).join('')}</div>` : '';
  // 4.1.0 (the approved redesign): one row per page with something hidden, each opening that page's list (punch list 60's cards).
  if (sub === 'every') return setCard('Hidden items', every || '<div class="empty">Nothing is hidden on every display.</div>', {key: 'hid-every'});
  if (sub) {
    const l = pages.find(([k]) => k === sub)?.[1] || [];
    const head = {home: 'Hidden cards', media: 'Hidden media players', security: 'Hidden devices'}[sub] || (sub === 'rooms' && l.every(([sec]) => sec === 'rooms') ? 'Hidden rooms' : 'Hidden items');
    return setCard(head, l.length ? l.map(([sec, ids]) => hiddenGroup(m, sec, ids, sectionLabel(m, sec) !== (sub === 'other' ? '' : pageName(sub, p)), p.showIds, states, all, p)).join('') : '<div class="empty">Nothing hidden here.</div>', {key: `hid-page-${sub}`});
  }
  return setCard('Hidden on this display', pages.length ? pages.map(([k, l]) => subRow(k, k === 'other' ? 'Other' : pageName(k, p), itemCount(hiddenTotal(l)))).join('')
      : '<div class="empty">Nothing. Press and hold anything on the dashboard and choose Hide to tidy a section. It only hides it there, on this display.</div>', {key: 'hid-pages'})
    + (every ? setCard('Hidden on every display', subRow('every', 'Every display', itemCount(household.hidden.length)), {key: 'hid-every-row'}) : '');
}
const itemCount = n => `${n} item${n === 1 ? '' : 's'}`;

/**
 * Cards on Home (punch list 60): a switch for each of Home's cards, with that card's own options under it, so nothing
 * about one card is anywhere else. Around the house and Shortcuts have cards of their own below. Where the layout is
 * fixed (no Arrange), there are no switches, only the options.
 */
function homeCardsCard(ctx) {
  const {m, p, layout} = ctx, kind = homeKind(layout.name), {ids: players, auto} = homePlayers(ctx), names = players.map(id => m.entities[id].name).join(', ');
  const sw = id => { const on = showsCard(p, id); return showRow(`data-act="${on ? 'hide-item' : 'unhide-item'}" data-sec="${HOME_CARDS}" data-id="card.${esc(id)}" data-key="hcs-${esc(id)}"`, on, homeCardName(ctx, id), {ic: id.startsWith('ha~') ? 'layout' : HOME_CARD_INFO[id][1]}); };   // item 229: each Home Assistant card has its own
  const speakers = layout.name === 'phone' || !m.mediaAll.length ? '' : `<div class="set-row inline"><div><b>Media Players${m.rooms[p.room] ? ` in ${esc(m.rooms[p.room].name)}` : ''}</b><span>${auto ? (m.rooms[p.room] ? 'Automatic · what’s on in the room' : 'None') : esc(names) || 'None'}${m.rooms[p.room] ? layout.name === 'mini' ? ' · the Mini layout has no room for them on Home; other layouts show them' : ' · per Home room' : ''}</span></div><button class="chip" data-act="home-add">${icon('plus')}Choose</button></div>`
    + (layout.name === 'phone' || layout.name === 'mini' ? '' : setToggle('mediaAdd', p.mediaAdd !== false, 'Add a speaker or TV box', p.mediaAdd !== false ? 'While the room has none · hold to hide' : 'Hidden · the room’s lights and shades get its space'));
  // 227: the weather on the Time card, where there is one and a weather service to show.
  const wx = () => (ctx.weather?.entity && layout.name !== 'phone' ? setToggle('clockWeather', !!p.clockWeather, 'Weather on the clock', layout.name === 'mini' ? `${p.clockWeather ? 'On' : 'Off'} · the Mini layout keeps Outside beside the clock; larger screens put it on the Time card` : p.clockWeather ? 'The Outside tile’s sky and temperature, on the Time card. Its place in Weather & climate goes to Inside.' : 'Off · the weather in its own Outside tile') : '');
  const opts = {clock: () => wx() + alarmRow(m, p, ctx.states) + timerSourceRow(ctx), media: () => speakers,
    sports: () => (showsCard(p, 'sports') ? `<div class="set-row inline"><div><b>Teams and shows</b><span>Which ones, and when the card shows</span></div><button class="chip" data-act="set-open" data-v="sports">${icon('settings')}Sports settings</button></div>` : '')};
  if (!kind) {   // fixed layouts: the options that still apply, with no card switches
    const body = opts.clock() + speakers + energyRow(ctx);
    return body ? setCard('On Home', body.replaceAll(' sub-row', ''), {key: 'home-cards-set'}) : '';
  }
  const ids = homeCards(kind).flatMap(id => (id === 'hacards' ? homeHaIds(p) : [id])).filter(id => id !== 'status' && id !== 'sc');   // the standard order; each Home Assistant card where the one card was (item 229)
  // The phone's Home has no Clock card: the next alarm shows in Weather & climate, so the alarm and timer go there.
  if (!ids.includes('clock')) { opts.glance = () => alarmRow(m, p, ctx.states) + timerSourceRow(ctx); delete opts.clock; }
  const row = id => {
    // Energy and the camera have their own way on and off (a sensor, a camera), which also adds or removes the card.
    if (id === 'energy' && (!p.energy || showsCard(p, 'energy'))) return energyRow(ctx, true);
    if (id === 'camera') return homeCamRow(ctx);
    const opt = opts[id]?.() || '';
    return hasCard(ctx, id) ? sw(id) + (showsCard(p, id) && opt ? `<div class="hc-opts">${opt}</div>` : '') : opt.replaceAll(' sub-row', '');
  };
  const body = ids.map(row).join('');
  return body ? setCard(p.homeStyle === 'tiles' ? 'Classic’s cards' : 'Cards', `${p.homeStyle === 'tiles' ? '<p class="hint">Home on Tiles has its own cards (Screens, above). These are for Classic, which this display shows where Tiles doesn’t fit.</p>' : ''}<div class="page-list">${body}</div>`, {sub: `${ids.filter(id => hasCard(ctx, id) && showsCard(p, id)).length} on`, key: 'home-cards-set'}) : '';
}

/** The camera on Home (2.42.0): off, the main view on Security, or one camera. Choosing one puts the card on Home. */
function homeCamRow(ctx) {
  const {m, p, layout} = ctx, cams = m.cameras.filter(id => m.entities[id]);
  if (!homeKind(layout.name) || !cams.length) return '';
  const on = showsCard(p, 'camera') && !!homeCamId(ctx), cur = !on ? 'off' : p.homeCamera && m.entities[p.homeCamera] ? p.homeCamera : '';
  const opt = (v, n) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(n)}</option>`;
  const live = on && (p.liveCameras || []).includes(homeCamId(ctx));
  return `<div class="set-row"><div><b>Camera on Home</b><span>${on ? `${esc(itemName(m, homeCamId(ctx)))} · ${live ? 'live' : 'a snapshot every 10 seconds'} · tap it for live video, hold it for Live view` : 'Off · a camera’s picture in its own card'}</span></div>
    <select class="field" data-set="homeCamera" aria-label="Camera on Home">${opt('off', 'Off')}${opt('', 'Main view on Security')}${cams.map(id => opt(id, itemName(m, id))).join('')}</select></div>`;
}

/**
 * Sports scores (2.42.0): which teams show, every game or only game days, and logos. PG Dash only reads the TeamTracker
 * integration's sensors, and says so here, so no one wonders where the scores come from or what's sent where.
 */
/** Wrestling Tracker isn't in Home Assistant: a button to install it from the Marketplace (Home Assistant opens its install page). */
const WR_INSTALL = 'https://my.home-assistant.io/redirect/hacs_repository/?owner=power-geek-tech&repository=ha-wrestling-tracker&category=integration';
const TT_REPO = 'https://github.com/vasqued2/ha-teamtracker', TT_INSTALL = 'https://my.home-assistant.io/redirect/hacs_repository/?owner=vasqued2&repository=ha-teamtracker&category=integration';
const WR_REPO = 'https://github.com/power-geek-tech/ha-wrestling-tracker';
const extLink = (href, ic, label) => `<a class="chip" href="${href}" target="_blank" rel="noopener">${icon(ic)}${label}</a>`;
/** A "Good to know" card's list (3.0.0): each point a bold lead-in and its words, shared by Sports, Vehicles and Announcements. */
export const infoList = items => `<ul class="set-info">${items.filter(Boolean).map(([lead, text, extra = '']) => `<li><b>${lead}</b> ${text}${extra}</li>`).join('')}</ul>`;
/** Settings → Sports → Good to know (3.0.0): where the scores and shows come from. */
const sportsAbout = () => setCard('', infoList([
  ['Two free integrations.', 'The Sports page and Home’s Sports card are built from TeamTracker and Wrestling Tracker in Home Assistant. Every team and promotion you follow in them shows up by itself.'],
  ['PG Dash only reads them.', 'It installs nothing, gets no scores or shows of its own and sends nothing anywhere. Without either, PG Dash works the same, with no Sports page or card.'],
]), {key: 'sports-about'});
/** Each integration's GitHub page and its Marketplace entry, wherever Sports names them. */
const integrations = (src = {}) => integrationRow('TeamTracker', TT_REPO, TT_INSTALL, `${src.teams ? '' : 'Not installed · '}Live scores, schedules and results from ESPN, one sensor per team`)
  + integrationRow('Wrestling Tracker', WR_REPO, WR_INSTALL, `${src.wrestling ? '' : 'Not installed · '}Upcoming shows, match cards and results from WWE, AEW and more`);
const sportsEnd = src => `${setCard('Integrations', integrations(src), {key: 'sports-integ'})}${setCard('Help', subRow('about', 'Good to know'), {key: 'sports-more'})}`;
/** 4.1.0: the one explanation Sports keeps in sight (approved wording). */
const SPORTS_CALLOUT = '<p class="pgs-callout" data-key="sports-callout">Configure your teams and wrestling promotions in the Home Assistant integration. Once configured, they automatically appear in PG Dash.</p>';

function sportsSettings(ctx) {
  if (ctx.sub === 'about') return sportsAbout();
  const {p, layout, states} = ctx, teams = allTeams(states, p), page = pageCard(ctx, 'sports');
  // Each integration can be switched off on this display (3.0.0), for someone who doesn't follow wrestling or the teams.
  const src = sportsSources(states), srcRows = (src.teams ? setToggle('sportsTeamTracker', p.sportsTeamTracker !== false, 'Show TeamTracker', p.sportsTeamTracker !== false ? 'Your teams’ games, on the Sports page and Home' : 'Off · no teams on this display') : '')
    + (src.wrestling ? setToggle('sportsWrestling', p.sportsWrestling !== false, 'Show Wrestling Tracker', p.sportsWrestling !== false ? 'Your promotions’ shows, on the Sports page and Home' : 'Off · no wrestling on this display') : '')

  if (!teams.length && (ctx.sub === 'teams' || ctx.sub === 'shows')) return setCard('Teams', `${SPORTS_CALLOUT}<div class="empty">No teams or shows yet.</div>`, {key: 'sports-teams'}) + setCard('Integrations', integrations(src), {key: 'sports-integ'});
  if (!teams.length && srcRows) return page + setCard('Sports scores', `${SPORTS_CALLOUT}${srcRows}<div class="empty">Both are off on this display, so there’s no Sports page or card. Switch one on to bring them back.</div>`, {key: 'sports-set'}) + sportsEnd(src);
  if (!teams.length) return page + setCard('Sports scores', `${SPORTS_CALLOUT}<div class="empty">No TeamTracker or Wrestling Tracker sensors yet. Add TeamTracker (one sensor per team) or Wrestling Tracker (your wrestling promotions) in Home Assistant, from the Home Assistant Marketplace, and the Sports page and Home’s Sports card appear.</div>`, {key: 'sports-set'}) + sportsEnd(src);
  // The Sports page (2.48.0) hides teams in its own section, by holding a card; Home's card has the switches below.
  const hid = (p.hidden?.teams || []).filter(id => teams.some(g => g.id === id)).length;
  const pageRow = hasService(p, 'sports') ? `<div class="set-row"><div><b>On the Sports page</b><span>${hid ? `${teams.length - hid} of ${teams.length} teams` : 'Every team'} · hold to rename, move or hide</span></div></div>` : '';
  const off = new Set(p.sportsOff || []), n = teams.filter(g => !off.has(g.id)).length, onHome = showsCard(p, 'sports');
  // Home's own switch for the card is in Home Page → Cards on Home (punch list 60); this says where it is.
  const cardRow = `<div class="set-row inline"><div><b>Sports card on Home</b><span>${onHome ? 'On' : 'Off · the teams below show nowhere until it’s on'} · switched in Home Page</span></div><button class="chip" data-act="set-open" data-v="home">${icon('home')}Home Page</button></div>`;
  const row = g => showRow(`data-act="sports-team" data-v="${esc(g.id)}" data-key="spt-${esc(g.id)}"`, !off.has(g.id), `${g.label || g.team.name || g.team.abbr}${g.league ? ` · ${g.league}` : ''}`, {ic: 'trophy'});
  // Wrestling Tracker (2.49.0): its data status when it isn't fine, and the data source's credit, as it asks.
  const ws = p.sportsWrestling === false ? null : wrestlingStatus(states), wsWords = {loading: 'Loading shows', rate_limited: 'TheSportsDB asked it to slow down; shows will refresh shortly', error: 'Couldn’t reach TheSportsDB', invalid_key: 'The TheSportsDB key in its settings isn’t valid'};
  const wrNote = ws && wsWords[ws.state] ? `<div class="set-note">${icon('alert')} <b>Wrestling Tracker:</b> ${esc(wsWords[ws.state])}${ws.error && ws.state !== 'loading' ? ` · ${esc(ws.error)}` : ''}</div>` : '';
  const credit = teams.find(g => g.kind === 'show' && g.attribution)?.attribution, creditNote = credit ? `<p class="hint">Wrestling: ${esc(credit)}</p>` : '';
  // Cards for single shows (3.0.0): each show a followed promotion has, with a switch that adds a card with only that show.
  const mine = new Set(p.wrShows || []), shows = teams.filter(g => g.kind === 'show' && !g.showKey).flatMap(g => g.catalog.map(c => ({...c, promo: g.team.name})));
  const showRows = shows.length ? `<p class="set-note">Add a card for one show, such as Raw only. The promotion’s own card stays until you hide it.</p>
    <div class="page-list cols">${shows.map(c => showRow(`data-act="wr-show-card" data-v="${esc(c.key)}" data-key="wrs-set-${esc(c.key)}"`, mine.has(c.key), `${c.promo} ${c.label}`, {ic: 'trophy'})).join('')}</div>` : '';
  // 4.1.0 (the approved redesign): Sports cards and Integrations here; the teams, the show cards and Good to know on pages of their own.
  const logos = setToggle('sportsLogos', p.sportsLogos !== false, 'Team logos', 'Team logos and show artwork. Off: each team’s short name on its own color.');
  const integ = setCard('Integrations', `${srcRows}${wrNote}${integrations(src)}`, {key: 'sports-integ'});
  if (ctx.sub === 'teams') return setCard('Teams', `${SPORTS_CALLOUT}${pageRow}`, {key: 'sports-teams'})
    + (homeKind(layout.name) ? setCard('On Home’s Sports card', `${cardRow}<div class="page-list cols">${teams.map(row).join('')}</div>
    <div class="set-row"><div><b>Show games</b><span>${p.sportsWhen === 'gameday' ? 'Only on game days: while a game is on today or just ended' : 'Always: the next, live or latest game'}</span></div>${seg('sportsWhen', p.sportsWhen, [['always', 'Always'], ['gameday', 'Game days']])}</div>`, {key: 'sports-home-set'}) : '')
    + setCard('Integrations', integrations(src), {key: 'sports-integ'});
  if (ctx.sub === 'shows') return showRows ? setCard('Shows', showRows, {key: 'sports-page-set'}) : setCard('Shows', '<div class="empty">No wrestling shows yet.</div>', {key: 'sports-page-set'});
  return page + setCard('Sports cards', `${subRow('teams', 'Teams', some(teams.filter(g => g.kind !== 'show').length, 'team'))}
        ${shows.length ? subRow('shows', 'Wrestling show cards', mine.size ? some(mine.size, 'show') : 'None') : ''}
        ${logos}${creditNote}
        ${homeKind(layout.name) ? openRow('home', 'Sports card on Home', onHome ? 'On' : 'Off') : ''}`, {key: 'sports-set'})
    + integ + hiddenCard(p, ['teams']) + setCard('Help', subRow('about', 'Good to know'), {key: 'sports-more'});
}

/** All secure in Around the house: a row naming what was checked ('row'), or a chip beside the title ('chip', the default since 2.15.8). */
/** 217 (GitHub #73): which of the Alerts page's items Around the house shows beside All secure. They never take its place. */
const houseAlertsRow = p => `<div class="set-row"><div><b>Alerts in the security summary</b><span>Alerts from the Alerts page, shown beside All secure on Home. A security problem, such as a leak sensor that’s offline, always shows.</span></div><div class="seg">${[['off', 'Off'], ['safety', 'Safety sensors only'], ['all', 'All alerts']].map(([v, n]) => `<button data-act="set" data-k="houseAlerts" data-v="${v}" aria-pressed="${(p.houseAlerts || 'safety') === v}">${n}</button>`).join('')}</div></div>`;
const secureRow = p => { const on = p.allSecure === 'row';
  return `<div class="set-row inline"><div><b>Detailed secure status</b><span>${on ? 'When nothing needs attention, Around the house gives All secure a row of its own that says what was checked, such as Doors locked · garage closed' : 'Off · a small All secure chip by the title when all’s well'}</span></div>
          <button class="set-switch" data-act="set" data-k="allSecure" data-v="${on ? 'chip' : 'row'}" role="switch" aria-checked="${on}" aria-label="Detailed secure status"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`; };
/**
 * Classic Home's Room photos (3.7.1): the same setting as Tiles' (`tiles.roomPhoto`), so a display switching styles keeps it. Photo: the
 * Inside reading shows its room's picture. Shortcuts' photos follow Settings → Rooms → Device tiles, as the room's own tiles do.
 */
function classicPhotoRows(p) {
  const on = cleanTiles(p.tiles).roomPhoto === 'photo';
  const seg = `<div class="seg">${[['plain', 'Plain'], ['photo', 'Photo']].map(([v, n]) => `<button data-act="tiles-set" data-k="roomPhoto" data-v="${v}" aria-pressed="${(on ? 'photo' : 'plain') === v}">${n}</button>`).join('')}</div>`;
  return `<div class="set-row"><div><b>Room photos</b><span>${on ? 'Photo: the Inside reading shows its room’s area picture · same as Rooms → Photos' : 'Plain · or the Inside reading with its room’s picture · same as Rooms → Photos'}</span></div>${seg}</div>`
    + (on ? `<div class="set-row inline"><div><b>Gray when the lights are off</b><span>${p.roomsGray ? 'The picture is in gray while all the room’s lights are off · on the Rooms page too' : 'Off · in color · Rooms page too'}</span></div><button class="set-switch" data-act="set" data-k="roomsGray" data-v="${!p.roomsGray}" role="switch" aria-checked="${p.roomsGray}" aria-label="Gray when the lights are off"><span class="switch ${p.roomsGray ? 'on' : ''}"><i></i></span></button></div>` : '');
}

/** Home → Layouts & screens' value: how many screens Tiles has now. */
const screensWord = ctx => some(tilesNow(ctx).screens.length, 'screen');

function homePage(ctx) {
  const {m, p, layout, sub} = ctx, sec = hasService(p, 'security'), tiles = tilesOn(p, layout);
  if (sub === 'layout') return setCard('Appearance', tilesSettings(ctx, 'look'), {key: 'home-look'}) + setCard('Screens', tilesSettings(ctx, 'screens'), {key: 'home-screens'});
  if (sub === 'clock') return setCard('Clock', tilesSettings(ctx, 'clock'), {key: 'home-clock'});
  if (sub === 'cards') return homeCardsCard(ctx) || setCard('', '<div class="empty">This layout has no cards to choose.</div>', {key: 'home-cards-set'});
  if (sub === 'favorites') return setCard('Favorites', `<div class="set-row inline"><div><b>Favorites</b><span>Lights, scenes, scripts and more, one tap away on Home</span></div><span class="row-end">${p.shortcuts.length > 1 ? `<button class="chip" data-act="sc-arrange">${icon('grip')}Arrange</button>` : ''}<button class="chip" data-act="add-sc">${icon('plus')}Choose</button></span></div>
      ${p.shortcuts.length ? `<div class="page-list">${p.shortcuts.filter(id => m.entities[id]).map(id => `<div class="page-row" data-key="fav-${esc(id)}"><b>${esc(itemName(m, id))}</b></div>`).join('')}</div>` : '<div class="empty">No favorites yet.</div>'}`, {key: 'sc-set'});
  if (sub === 'around') return setCard('Status card', `${setToggle('statusCard', p.statusCard, 'Show Around the house', statusNote(p, layout))}${p.statusCard && sec ? secureRow(p) : ''}${p.statusCard && hasService(p, 'alerts') ? houseAlertsRow(p) : ''}${p.statusCard && sec && homeKind(layout.name) ? setToggle('statusAuto', p.statusAuto, 'Open it for something new', p.statusAuto ? 'Opens when something new needs attention, and closes once it’s dealt with' : 'Off · the closed card just updates its count') : ''}
      ${p.statusCard ? subRow('lights', 'Excluded lights', (n => (n ? `${n}` : 'None'))((p.lightsIgnored || []).filter(id => m.entities[id]).length)) : ''}
      ${p.statusCard && (m.safety || []).length ? subRow('safety', 'Excluded safety sensors', (n => (n ? `${n}` : 'None'))(safetyOut(ctx).length), {info: SAFETY_OUT_HELP}) : ''}`, {key: 'status-card'});
  if (sub === 'lights') return lightMonCard(ctx);
  if (sub === 'safety') return safetyMonCard(ctx);
  // 4.1.0 (the approved redesign): the settings used most stay here; screens, the clock tile, cards, favorites and Around the house have pages of their own.
  const kind = homeKind(layout.name), cards = kind ? homeCards(kind, p).filter(id => id !== 'status' && id !== 'sc' && hasCard(ctx, id) && showsCard(p, id)).length : 0;
  const t = cleanTiles(p.tiles);
  const clockName = ['digital', 'stacked'].includes(t.clock) ? 'Digital' : ['plain', 'numerals', 'minimal'].includes(t.clock) ? 'Analog' : 'Bolt';
  return setCard('Layout', tilesSettings(ctx, 'style') + (tiles ? tilesSettings(ctx, 'fx') + subRow('layout', 'Layouts & screens', screensWord(ctx)) + subRow('clock', 'Clock tile', clockName) : classicPhotoRows(p))
      + pageLayoutRow(ctx, 'home', `Fixed in the ${LAYOUT_NAMES[layout.name]} layout · larger screens can rearrange it`), {key: 'home-style'})
    + setCard('On Home', `${homeCardsCard(ctx) ? subRow('cards', tiles ? 'Classic’s cards' : 'Cards on Home', kind ? `${cards} on` : '') : ''}
        ${subRow('favorites', 'Favorites', p.shortcuts.length ? some(p.shortcuts.length, 'favorite') : 'None')}
        ${subRow('around', 'Around the house', p.statusCard ? 'On' : 'Off')}`, {key: 'home-on'})
    + setCard('Rooms', openRow('rooms', 'Room appearance', 'Rooms'), {key: 'home-rooms'})
    + hiddenCard(p, [`room:${homeRoomId(ctx) || p.room}`, `scenes:${p.room}`]);
}

const ROOM_TILE_NOTES = {large: 'Every room gets a large square tile', short: 'Shorter tiles, so more rooms fit on screen',
  photos: 'Area photos on tiles · rooms without one get short tiles'};
// Device tiles (3.7.0, item 111): lights, switches, fans and shades in a room's panel, Home's room card and Custom Home rooms.
const DEVICE_TILE_NOTES = {auto: 'Small on phones and Mini, large on bigger screens', large: 'Large tiles, as before', small: 'Short tiles, so a room’s devices fit without scrolling',
  smallphoto: 'Small · photos show round, Home’s favorites too', photo: 'Large tiles · a device with a photo shows it behind its tile, the rest stay large · Home’s favorites too'};
/** 4.1.0: what Device tiles' ⓘ says, every choice at once (approved: Round is the photo in the icon's place; Photo fills the tile). */
const DEVICE_TILES_HELP = 'Auto: small tiles on compact screens, large tiles on larger screens. Large: spacious full-size tiles. Small: shorter tiles to fit more devices. Round: small tiles with the device’s photo in a circle where the icon normally appears; devices without photos keep their icon. Photo: large tiles use the device’s photo as a background. Hold a light, switch, fan or shade to give it a photo. Also affects Home favorites.';
/** How many rooms with a photo this display keeps in color under Gray when off (GitHub #42). */
const keptColor = (p, m) => (p.roomsColor || []).filter(id => m.rooms[id]?.picture).length;

function roomsPage(ctx) {
  const {m, p, sub} = ctx, photos = p.roomTiles === 'photos';
  if (sub === 'photos') return photoExceptions(m, p);
  if (sub === 'list') return roomChoice(ctx) || setCard('', '<div class="empty">Home Assistant has no areas yet.</div>', {key: 'rooms-card'});
  if (sub === 'laundry') return laundryCard(ctx);
  if (sub === 'quick') return quickCard(m, p);
  // 4.1.0 (the approved redesign): appearance and the room popup here; which rooms, washers and dryers and Quick Setup on pages of their own.
  const rooms = Object.keys(m.rooms), on = rooms.filter(id => roomOn(p, m, id)).length, ex = keptColor(p, m) + noNames(m, p);
  return pageCard(ctx, 'rooms')
    + setCard('Room appearance', `<div class="set-row"><div><b>Room tiles</b><span>${ROOM_TILE_NOTES[p.roomTiles]}</span></div>${seg('roomTiles', p.roomTiles, [['large', 'Large'], ['short', 'Short'], ['photos', 'Photos']])}</div>
        <div class="set-row" data-key="room-line"><div><b>Room line</b><span>${p.roomIcons === 'icons' ? 'Icons with a count for lights on, open doors and what’s playing' : 'Words, such as Door open or 3 lights on'}</span></div>${seg('roomIcons', p.roomIcons, [['text', 'Text'], ['icons', 'Icons']])}</div>
        <div class="set-row" data-key="device-tiles"><div><b>Device tiles</b><span>${DEVICE_TILES_HELP}</span></div>${seg('deviceTiles', p.deviceTiles, [['auto', 'Auto'], ['large', 'Large'], ['small', 'Small'], ['smallphoto', 'Round'], ['photo', 'Photo']])}</div>
        ${photos ? setToggle('roomsGray', p.roomsGray, 'Gray when the lights are off', 'A room’s photo turns gray while all its lights are off. Rooms with no lights stay in color.') : ''}
        ${photos ? setToggle('photoNames', p.photoNames !== false, 'Names on photos', 'The room’s name over its photo. Screen readers always hear it.') : ''}
        ${photos ? subRow('photos', 'Photo exceptions', ex ? `${ex}` : 'None', {info: 'Rooms kept in color, or shown without their name. Hold a room to change it.'}) : ''}`, {key: 'rooms-look'})
    + setCard('Room popup', `${setToggle('roomPopPhoto', p.roomPopPhoto, 'Room photo in the popup', 'The area’s photo behind the popup’s heading.')}
        ${setToggle('roomActivity', p.roomActivity, 'Room activity', 'What happened in the room today, yesterday and this week.')}
        ${setToggle('airTips', p.airTips, 'Airing tips', 'A short tip when a room is stuffy (CO₂), humid or warm and opening a window would help.')}
        ${setToggle('roomCamera', p.roomCamera, 'Room camera', 'A camera button for the room’s live view. Cameras hidden on Security are left out.')}`, {key: 'rooms-popup'})
    + setCard('Rooms & devices', `${subRow('list', 'Rooms on this display', rooms.length ? `${on} of ${rooms.length}` : 'None')}
        ${subRow('laundry', 'Washers & dryers', (n => (n ? some(n, 'appliance') : 'None'))((m.laundry || []).length))}
        ${subRow('quick', 'Quick Setup', p.preset ? PRESETS[p.preset]?.label || '' : '')}${hiddenRow(p, ['rooms'])}`, {key: 'rooms-devices'});
}

/** Rooms → Photo exceptions (4.1.0): rooms kept in color under Gray when off (GitHub #42), and photos shown without their name (3.7.0). */
const noNames = (m, p) => (p.photoNames === false ? 0 : (p.roomsNoName || []).filter(id => m.rooms[id]?.picture).length);
function photoExceptions(m, p) {
  if (p.roomTiles !== 'photos') return setCard('Per-room exceptions', '<div class="empty">These apply when Room tiles is set to Photos.</div>', {key: 'rooms-exceptions'});
  const kept = keptColor(p, m), n = noNames(m, p);
  return setCard('Per-room exceptions', `${p.roomsGray ? `<div class="set-row"><div><b>Kept in color</b><span>${kept ? `${kept} room${kept === 1 ? '' : 's'} · hold a room to change it` : 'None · hold a room to keep it in color'}</span></div></div>` : ''}
      <div class="set-row" data-key="rooms-noname"><div><b>Hidden names</b><span>${n ? `${n} room${n === 1 ? '’s name is' : 's’ names are'} hidden · hold a room to change it` : 'All shown · hold a room to hide one'}</span></div>${n ? '<button class="chip" data-act="room-names-all">Show all names</button>' : ''}</div>`, {key: 'rooms-exceptions'});
}

// Washers and dryers (item 166): the ones found, and the sensors each uses; a tap changes them, Add one PG Dash missed.
function laundryCard({m, p}) {
  const list = m.laundry || [], picks = p.laundryPicks || {};
  const row = a => `<button class="page-row two" data-act="laundry-edit" data-id="${esc(a.id)}" data-key="lr-${esc(a.id)}"><span class="ic">${icon(a.kind)}</span><span class="t"><b>${esc(a.name)}</b><small>${esc([a.label, picks[a.id] ? 'set here' : 'automatic'].join(' · '))}</small></span></button>`;
  return setCard('Appliances', `<p class="set-note">Found by their sensors · tap one to choose its sensors on this display</p>${list.length ? `<div class="page-list cols">${list.map(row).join('')}</div>` : '<div class="empty">None found. Add one if PG Dash missed it.</div>'}`,
    {key: 'laundry-card', end: `<button class="chip" data-act="laundry-add">${icon('plus')}Add</button>`});
}

// 257: smoke, CO, gas and leak sensors left out of Home's alerts on this display (a leak sensor watching a pond's water level, say).
const SAFETY_OUT_HELP = 'Sensors that don’t alert on this display: their alarms don’t turn Home red or the bell, and Home never says All secure while one is going off. The Security page and the Alerts page still list them, nothing changes in Home Assistant, and the News Feed has its own Remove.';
const safetyOut = ({m, p}) => (p.safetyIgnored || []).filter(id => m.entities[id]);
function safetyMonCard(ctx) {
  const {m} = ctx, ids = safetyOut(ctx);
  const row = id => { const e = m.entities[id]; return `<div class="gn ign-row" data-key="smon-${esc(id)}"><span class="st" style="background:var(--track)">${icon(e.deviceClass === 'moisture' ? 'droplet' : 'alert')}</span><span class="ign-t"><b>${esc(itemName(m, id))}</b><small>${esc(m.rooms[e.room]?.name || 'No room')}${e.alarm ? ' · going off now' : ''}</small></span><button class="chip" data-act="safe-include" data-id="${esc(id)}">Restore</button></div>`; };
  return setCard('Safety sensors', `<div class="set-row inline" data-key="safety-monitor"><div><b>Not alerting on this display</b><span>${ids.length ? `${ids.length} sensor${ids.length === 1 ? '' : 's'} not on Home or the bell · Security and Alerts still list ${ids.length === 1 ? 'it' : 'them'}` : 'None · every smoke, CO, gas and leak alarm shows on Home and the bell'}</span></div><button class="chip" data-act="safe-add">${icon('plus')}Add</button></div>
    ${ids.length ? `<div class="hidden-list">${ids.map(row).join('')}</div>` : ''}`, {key: 'safety-card'});
}

// Lights (3.0.6): the lights Around the house leaves out of its lights on, and its popup. Hold a light there to add it here.
function lightMonCard({m, p}) {
  const ids = (p.lightsIgnored || []).filter(id => m.entities[id]);
  const row = id => { const e = m.entities[id]; return `<div class="gn ign-row" data-key="lmon-${esc(id)}"><span class="st" style="background:var(--track)">${icon('bulb')}</span><span class="ign-t"><b>${esc(itemName(m, id))}</b><small>${esc(m.rooms[e.room]?.name || 'No room')}${e.on ? ' · on now' : ''}</small></span><button class="chip" data-act="lon-include" data-id="${esc(id)}">Count again</button></div>`; };
  return setCard('Lights', `<div class="set-row inline" data-key="light-monitor"><div><b>Not counted on Home</b><span>${ids.length ? `${ids.length} light${ids.length === 1 ? '' : 's'} left out of Around the house’s lights on and its popup` : 'None · hold a light in Lights on to leave it out'}</span></div><button class="chip" data-act="lon-add">${icon('plus')}Add</button></div>
    ${ids.length ? `<div class="hidden-list">${ids.map(row).join('')}</div>` : ''}`, {key: 'lights-card'});
}

// Where one of Home's two tiles gets its reading (the same choice as holding the tile).
function sourceRow(ctx, which, k, title, note) {
  const {groups} = sourceChoices(ctx, which), cur = ctx.p[k], opt = x => `<option value="${esc(x.id)}" ${x.id === cur ? 'selected' : ''}>${esc(x.name)} · ${esc(x.sub)}</option>`;
  return `<div class="set-row"><div><b>${title}</b><span>${note}</span></div><select class="field" data-set="${k}" aria-label="${title}"><option value="">Automatic</option>${groups.length > 1 ? groups.map(g => `<optgroup label="${g.title}">${g.items.map(opt).join('')}</optgroup>`).join('') : groups.flatMap(g => g.items).map(opt).join('')}</select></div>`;
}

// Each room's temperature and where it comes from. A tap chooses the sensor (or leaves it automatic).
function readingsCard({m, p}) {
  const rooms = floorRooms(m).flatMap(([, , rs]) => rs), all = Object.values(m.sensors || {}).filter(s => !s.air);
  if (!all.length) return '';
  const row = id => {
    const R = m.rooms[id], src = R.picked.temperature || R.sources.temperature[Math.floor((R.sources.temperature.length - 1) / 2)], skipped = all.filter(s => s.room === id && s.left && s.id !== R.picked.humidity).length;
    const note = R.picked.temperature === 'none' ? 'None · no temperature here' : R.picked.temperature ? `${m.sensors[src]?.fullName || m.sensors[src]?.name || m.weather?.find(w => w.id === src)?.name || src} · chosen here` : src ? R.sources.temperature.length > 1 ? `Automatic · ${R.sources.temperature.length} sensors` : 'Automatic · 1 sensor' : R.offline.temperature.length ? 'Sensor offline' : skipped ? `${itemCount(skipped).replace('item', 'sensor')} left out` : 'No sensor';
    return `<button class="page-row two" data-act="reading-open" data-room="${esc(id)}" data-k="temperature" data-key="rr-${esc(id)}"><span class="t"><b>${esc(R.name)}</b><small>${esc(note)}</small></span><b class="num">${R.temperature == null ? '–' : reading(R.temperature, 'temperature')}</b></button>`;
  };
  return setCard('Temperature sources', `<p class="set-note">Picked for each room, skipping fridges, computers and outdoor ones · tap a room to change it</p><div class="page-list cols">${rooms.map(row).join('')}</div>`, {key: 'readings-card'});
}

function climatePage(ctx) {
  const {m, p, weather, sub} = ctx, items = featureItems(m, p, 'thermostats');
  const capNote = ctx.alertSource && !ctx.alertSource() ? 'Not installed · add it in Devices &amp; services after installing, and pick your country’s service · your location fills in' : 'Official weather warnings, shown in Alerts and on the Weather page';
  if (sub === 'thermostats') return items.length ? setCard('Thermostats', `<div class="page-list cols">${items.map(i => itemRow(i, itemName(m, i.id))).join('')}</div>`, {key: 'thermostats-card'}) : setCard('Thermostats', '<div class="empty">No thermostats in Home Assistant.</div>', {key: 'thermostats-card'});
  if (sub === 'readings') return readingsCard(ctx) || setCard('', '<div class="empty">No temperature sensors found.</div>', {key: 'readings-card'});
  if (sub === 'favorites') return climateScSetting(m, p);
  if (sub === 'alerts') return setCard('Weather integration', integrationRow('CAP Alerts', CAP_ALERTS_URL, CAP_ALERTS_HACS, capNote), {key: 'wx-alerts-how'});
  // 4.1.0 (the approved redesign): one Climate group and one Weather group; lists of thermostats, rooms and favorites on pages of their own.
  const favs = p.climateShortcuts.filter(id => m.entities[id]).length, rooms = floorRooms(m).flatMap(([, , rs]) => rs), picked = rooms.filter(id => m.rooms[id].picked?.temperature).length;
  return setCard('Climate', `${pageRows(ctx, 'climate')}
        ${items.length ? subRow('thermostats', 'Thermostats', onOf(items)) : ''}
        ${stepsRow(m, p)}
        ${Object.values(m.sensors || {}).some(s => !s.air) ? subRow('readings', 'Room readings', picked ? `${picked} chosen here` : 'Automatic') : ''}
        ${sourceChoices(ctx, 'in').groups.length ? sourceRow(ctx, 'in', 'inside', 'Inside temperature', 'The Inside tile on Home') : ''}
        ${subRow('favorites', 'Favorites', favs ? some(favs, 'favorite') : 'None')}`, {key: 'climate-set'})
    + setCard('Weather', `${weather ? `<div class="page-list">${pageRow(p, 'weather', 'Show Weather page')}</div>` : ''}${weather ? sourceRow(ctx, 'out', 'weather', 'Weather source', 'Used for Home, the forecast and the screen saver') : '<p class="set-note">Home Assistant has no weather service yet. Once it has one, Home shows it here.</p>'}
        ${clockSwitch('weather', p.clock.weather, 'Weather on the screen saver', 'The temperature and conditions outside')}
        ${subRow('alerts', 'Weather warnings', ctx.alertSource && !ctx.alertSource() ? 'Not installed' : 'CAP Alerts')}`, {key: 'weather-card'})
    + hiddenCard(p, ['climate', 'sensors', 'climate-sc']);
}

// Shortcuts on the Climate page (2.37.0): a light, switch, fan or shade, for a fan by the thermostat or the shades on a sunny window.
function climateScSetting(m, p) {
  const n = p.climateShortcuts.filter(id => m.entities[id]).length;
  return setCard('Favorites', `<div class="set-row inline"><div><b>On the Climate page</b><span>${n ? `${n} of up to ${CLIMATE_SC_MAX}` : 'A light, switch, fan or shade, one tap away'}</span></div><span class="row-end">${n > 1 ? `<button class="chip" data-act="climate-sc-arrange">${icon('grip')}Arrange</button>` : ''}<button class="chip" data-act="climate-sc-add">${icon('plus')}${n ? 'Choose' : 'Add a shortcut'}</button></span></div>`, {key: 'climate-sc-card'});
}

// Temperature steps: how thermostats show their temperature and setting, and how far a tap or drag moves it. Half degrees can't go
// finer than a thermostat accepts, so one that only takes whole degrees is named.
function stepsRow(m, p) {
  if (!m.climates.length) return '';
  const whole = p.tempStep === 'half' ? m.climates.map(id => m.entities[id]).filter(halfFallsBack).map(e => itemName(m, e.id)) : [];
  const sub = whole.length ? `${whole.join(', ')} ${whole.length === 1 ? 'only takes' : 'only take'} whole degrees, so ${whole.length === 1 ? 'it stays' : 'they stay'} at 1°`
    : 'How thermostats show their temperature, and how far one tap moves it. A thermostat that can’t take half degrees keeps its own step.';
  return `<div class="set-row" data-key="steps-card"><div><b>Temperature steps</b><span>${esc(sub)}</span></div>${seg('tempStep', p.tempStep, [['auto', 'Automatic'], ['whole', 'Whole degrees (68°)'], ['half', 'Half degrees (67.5°)']])}</div>`;
}

// The one list of speakers and TVs: what's on here is what the Media page, Home and the rooms can show.
function mediaPage(ctx) {
  const {m, p, sub} = ctx, items = featureItems(m, p, 'players');
  const label = i => { const name = itemName(m, i.id), room = m.rooms[m.entities[i.id]?.room]?.name; return room && !name.toLowerCase().includes(room.toLowerCase()) ? `${room} · ${name}` : name; };
  if (sub === 'players') return setCard('Media Players', `<p class="set-note">Only the ones switched on show anywhere on this display · hold a name for its ID</p>
        ${items.length ? `<div class="page-list cols">${items.map(i => [i, label(i)]).sort((a, b) => a[1].localeCompare(b[1])).map(([i, name]) => itemRow(i, name, `data-hold="player.${esc(i.id)}"`)).join('')}</div>` : '<div class="empty">None yet. Add one from the full list.</div>'}`,
      {key: 'players-card', end: `<button class="chip" data-act="player-add-open">${icon('plus')}Add</button>`, sub: `${onOf(items)} on`});
  // 4.1.0 (the approved redesign): the page and its layout here, the list of Media Players on a page of its own.
  return setCard('Page', `${pageRows(ctx, 'media')}${m.mediaAll.length ? setToggle('mediaByRoom', p.mediaByRoom, 'Group by room', 'Media Players under their rooms, with any without a room last.') : ''}`, {key: 'page-media'})
    + (m.mediaAll.length ? setCard('Media Players', subRow('players', 'Media Players', onOf(items)) + hiddenRow(p, ['players']), {key: 'media-players'}) : hiddenCard(p, ['players']));
}

// What each door and window sensor counts as. PG Dash goes by the name; a tap corrects it on this display.
function contactsCard({m}) {
  const list = contactList(m);
  return list.length ? setCard('Contacts', `<p class="set-note">Outside doors and windows alert after 10 min open, inside doors never · sorted by name or HA label · tap one to move it</p><div class="page-list cols">${list.map(c => `<button class="page-row two" data-act="contact-open" data-id="${esc(c.id)}" data-key="ct-${esc(c.id)}"><span class="ic">${icon(CONTACT_WORDS[c.kind || 'none'][2])}</span><span class="t"><b>${esc(c.name)}</b><small>${CONTACT_WORDS[c.kind || 'none'][0]}${c.set ? ' · set here' : ''}</small></span></button>`).join('')}</div>`, {key: 'contacts-card'}) : '';
}

// Whether this display asks before sensitive actions, and Security's arm/disarm panel: off unless chosen, and
// offered only for alarm_control_panel entities that can arm.
/**
 * Settings → Security → Doorbell (item 178): this display shows the doorbell's camera when someone rings. Item 243: a Custom
 * doorbell, for a door without a smart one: a contact, motion sensor or button rings it, with the camera chosen for it.
 */
function doorbellCard(ctx) {
  const {m, p} = ctx, d = p.doorbell || {}, reg = ctx.registry || new Map(), bells = doorbells(ctx.states || {}, reg);
  const choices = customBellChoices(ctx.states || {}, reg), custom = d.custom && ctx.states?.[d.custom] ? d.custom : null;
  const cams = (m.cameras || []).map(id => m.entities[id]).filter(Boolean);
  const opt = (v, label, cur) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(label)}</option>`;
  const camSelect = (k, cur, label) => `<select class="field" data-bell="${k}" aria-label="${label}">${opt('', 'Automatic', cur || '')}${cams.map(e => opt(e.id, e.fullName || e.name, cur)).join('')}</select>`;
  const on = `<div class="set-row inline"><div><b>Show the camera when someone rings</b><span>${d.on ? 'On this display, over whatever is showing · only while PG Dash is open here' : bells.length ? 'Off on this display' : 'Off · no smart doorbell found: switch it on to use a contact, motion sensor or button as a custom doorbell'}</span></div>
          <button class="set-switch" data-act="bell-on" role="switch" aria-checked="${!!d.on}" aria-label="Show the camera when someone rings"><span class="switch ${d.on ? 'on' : ''}"><i></i></span></button></div>`;
  if (!d.on) return setCard('Doorbell', on, {key: 'bell-set'});
  const any = bells.length || custom;
  const main = setCard('Doorbell', `${on}
    ${bells.length > 1 ? `<div class="set-row"><div><b>Doorbell</b><span>${d.id ? 'Only this one' : 'Any of them · the latest ring shows'}</span></div><select class="field" data-bell="id" aria-label="Doorbell">${opt('', 'Every doorbell', d.id || '')}${bells.map(b => opt(b.id, b.name, d.id)).join('')}</select></div>` : ''}
    ${bells.length ? `<div class="set-row"><div><b>Camera</b><span>${d.cam ? 'Chosen here' : 'Found by itself: the doorbell’s own, else one in its room'}</span></div>${camSelect('cam', d.cam, 'Doorbell camera')}</div>` : ''}
    ${any ? `<div class="set-row"><div><b>Stays open</b><span>Then the display goes back to where it was · a pin keeps it open</span></div><div class="seg">${BELL_SECS.map(s => `<button data-act="bell-secs" data-v="${s}" aria-pressed="${d.secs === s}">${s < 60 ? `${s} s` : `${s / 60} min`}</button>`).join('')}</div></div>
    <div class="set-row inline"><div><b>Buttons</b><span>${d.buttons?.length ? `${d.buttons.length} of ${BELL_MAX} under the camera · locks and garages ask first` : `Up to ${BELL_MAX} under the camera: a lock, the gate, the porch light`}</span></div><button class="chip" data-act="bell-buttons">${icon('plus')}Choose</button></div>
    <div class="set-row inline"><div><b>Try it</b><span>Shows it now, as a ring would</span></div><button class="chip" data-act="bell-test">${icon('bell')}Try it</button></div>` : ''}`, {key: 'bell-set'});
  // With a smart doorbell found, the empty choice is "Automatic (its name)": the doorbell still rings, nothing else does.
  const auto = bells.length ? `Automatic (${bells.length > 1 ? 'your doorbells' : bells[0].name})` : 'None';
  const trigger = `<div class="set-row"><div><b>Rings from</b><span>${custom ? 'Rings when it turns on, or on each press' : bells.length ? `Automatic: ${bells.length > 1 ? 'your doorbells ring' : 'the doorbell rings'} it · or a sensor for a second door` : 'A contact, motion sensor or button at the door'}</span></div>
      <select class="field" data-bell="custom" aria-label="Custom doorbell">${opt('', auto, custom || '')}${choices.map(g => `<optgroup label="${esc(g.title)}">${g.items.map(x => opt(x.id, x.name, custom)).join('')}</optgroup>`).join('')}</select></div>`;
  const cam = custom ? `<div class="set-row"><div><b>Camera</b><span>${d.customCam ? 'Chosen here' : 'Found by itself: one on the same device, else in its room'}</span></div>${camSelect('customCam', d.customCam, 'Custom doorbell camera')}</div>` : '';
  // Item 243: anyone may choose it on an unlocked display (the Interface lock keeps a kiosk's setting); administrator-only
  // once item 181's shared displays come, as a setting an administrator makes for every device.
  return main + setCard('Custom doorbell', choices.length ? trigger + cam : '<div class="empty">No contact, motion sensor or button in Home Assistant.</div>', {key: 'bell-custom'});
}

function securityPage(ctx) {
  const {m, p, sub} = ctx;
  if (sub === 'protect') return protectPage(ctx);
  if (sub === 'bell') return doorbellCard(ctx);
  if (sub === 'cameras') return camerasCard(ctx) || setCard('', '<div class="empty">No cameras on the Security page.</div>', {key: 'cameras-none'});
  if (sub === 'contacts') return contactsCard(ctx) || setCard('', '<div class="empty">No door or window sensors found.</div>', {key: 'contacts-none'});
  if (sub === 'unwatched') return secureMonCard(ctx) || setCard('Excluded devices', '<div class="empty">None · hold a lock or garage door in Around the house’s Locks &amp; garage popup to leave it out.</div>', {key: 'secure-mon'});
  const panels = m.alarmPanels.map(id => m.entities[id]).filter(e => e && alarmModes(e).length > 1);
  const cur = panels.find(e => e.id === p.alarmPanel), pr = cleanProtect(p.protect), bell = p.doorbell?.on;
  const cams = m.cameras.filter(id => m.entities[id]), live = cams.filter(id => (p.liveCameras || []).includes(id)).length, unw = (p.secureIgnored || []).filter(id => m.entities[id]).length;
  const t = protectTargets(m, p), targets = t.locks.length + t.garages.length + t.shutters.length + t.alarm.length + t.cars.length;
  // 4.1.0: Around the house on Home is set in Home Page only; the shortcut to it that was here is gone.
  return pageCard(ctx, 'security')
    + setCard('Access & protection', `${setToggle('confirmSecurity', p.confirmSecurity, 'Confirm sensitive security actions', p.confirmSecurity ? 'Asks first: unlock, open the garage, arm, disarm' : 'Off · one tap unlocks, opens, arms or disarms. Home Assistant permissions and alarm PINs still apply')}
        ${panels.length ? `<div class="set-row"><div><b>Alarm panel</b><span>${cur ? 'Arm and disarm from the Security page' : 'Hidden · doors, locks and cameras show either way'}</span></div>
          <select class="field" data-set="alarmPanel" aria-label="Alarm panel"><option value="">Off</option>${panels.map(e => `<option value="${esc(e.id)}" ${e === cur ? 'selected' : ''}>${esc(e.fullName)}${e.available ? '' : ' (offline)'}</option>`).join('')}</select></div>` : ''}
        ${targets || pr.mode === 'custom' || ctx.states && Object.keys(ctx.states).some(id => PROTECT_RUN.test(id)) ? subRow('protect', 'Protect This House', pr.mode === 'custom' ? 'Script or scene' : `Built-in · ${protectChosen(m, p).length} included`) : ''}
        ${subRow('unwatched', 'Not watched on Home', unw ? `${unw}` : 'None')}`, {key: 'sec-protection'})
    + setCard('Cameras & entry', `${subRow('bell', 'Doorbell', bell ? 'On' : 'Off')}
        ${subRow('cameras', 'Cameras', cams.length ? `${live} of ${cams.length} live` : 'None')}
        ${subRow('contacts', 'Doors & windows', `${contactList(m).length}`)}`, {key: 'sec-devices'})
    + hiddenCard(p, ['cameras', 'locks', 'doors-out', 'doors-in', 'safety', 'security', 'ptz', 'ptzp']);
}

/**
 * Security → Protect This House (4.1.0): Built-in protection (the 3.1.0 list) or a Home Assistant script or scene, with the status
 * entity that says when the house is protected. Each mode's choices stay saved while the other is on.
 */
function protectPage(ctx) {
  const {p, states = {}} = ctx, c = cleanProtect(p.protect), custom = c.mode === 'custom';
  const mode = `<div class="set-row"><div><b>Mode</b><span>${custom ? 'Runs one Home Assistant script or scene of yours' : 'Locks, closes and arms what’s ticked below'}</span></div>
      <select class="field" data-protect="mode" aria-label="Protect This House mode"><option value="builtin" ${custom ? '' : 'selected'}>Built-in protection</option><option value="custom" ${custom ? 'selected' : ''}>Home Assistant script or scene</option></select></div>`;
  return setCard('Action', mode, {key: 'protect-mode'}) + (custom ? protectCustomCards(states, c, ctx) : protectCard(ctx) || setCard('', '<div class="empty">No locks, garage doors, gates or shutters found.</div>', {key: 'protect-card'}));
}

/** Protected status's list, by kind: the likeliest first (a template binary sensor is what Settings recommends). */
const STATUS_KINDS = [['binary_sensor', 'Binary sensors'], ['input_boolean', 'Toggle helpers'], ['alarm_control_panel', 'Alarm panels'], ['input_select', 'Dropdown helpers'], ['group', 'Groups'], ['select', 'Selects'], ['sensor', 'Sensors'], ['switch', 'Switches']];
const sName = (states, id) => states[id]?.attributes?.friendly_name || id;
/** The entities Protected status can watch. The short list leaves out numeric readings and Home Assistant's own settings, diagnostics
 *  and hidden entities (a real house: 2,300 candidates, too many for one list on an older tablet); `all` brings them back. The one
 *  chosen always stays; `q` filters by name or entity ID. */
export function protectStatusIds(states, c, registry, q = '', all = false) {
  const reg = registry || new Map(), num = id => /^sensor\./.test(id) && states[id].state !== '' && Number.isFinite(Number(states[id].state));
  const usable = id => all || id === c.status || (!reg.get(id)?.entity_category && !reg.get(id)?.hidden && !reg.get(id)?.hidden_by && !num(id));
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), hit = id => id === c.status || words.every(w => `${sName(states, id)} ${id}`.toLowerCase().includes(w));
  return Object.keys(states).filter(id => PROTECT_STATUS.test(id) && usable(id) && hit(id)).sort((a, b) => sName(states, a).localeCompare(sName(states, b)));
}
/** The options of Protected status's list, grouped by kind, the likeliest first. */
export function protectStatusOptions(states, c, registry, q = '', all = false) {
  const stats = protectStatusIds(states, c, registry, q, all), opt = id => `<option value="${esc(id)}" ${id === c.status ? 'selected' : ''}>${esc(sName(states, id))} · ${esc(id)}</option>`;
  const none = q && stats.every(id => id === c.status) ? `<option value="" disabled>No match for “${esc(q)}”${all ? '' : ' · try Show every eligible entity'}</option>` : '';
  return `<option value="" ${c.status ? '' : 'selected'}>Choose…</option>${c.status && !states[c.status] ? `<option value="${esc(c.status)}" selected>${esc(c.status)} (not in Home Assistant)</option>` : ''}${none}`
    + STATUS_KINDS.map(([d, n]) => (l => (l.length ? `<optgroup label="${n}">${l.map(opt).join('')}</optgroup>` : ''))(stats.filter(id => id.startsWith(`${d}.`)))).join('');
}
function protectCustomCards(states, c, ctx) {
  const ids = Object.keys(states), byName = (a, b) => sName(states, a).localeCompare(sName(states, b));
  const runs = ids.filter(id => PROTECT_RUN.test(id)).sort(byName);
  const opt = (id, cur) => `<option value="${esc(id)}" ${id === cur ? 'selected' : ''}>${esc(sName(states, id))} · ${esc(id)}</option>`;
  const missing = (id, list) => (id && !list.includes(id) ? `<option value="${esc(id)}" selected>${esc(id)} (not in Home Assistant)</option>` : '');
  const all = !!ctx.protectAll, q = ctx.protectQ || '', more = protectStatusIds(states, c, ctx.registry, '', true).length - protectStatusIds(states, c, ctx.registry, '', false).length;
  const s = c.status && states[c.status], want = protectedValue(c), st = protectStatus({protect: c}, states, ctx.connected !== false);
  const vals = !c.status ? [] : /^(input_select|select)\./.test(c.status) ? s?.attributes?.options || [] : /^(binary_sensor|input_boolean|switch|group)\./.test(c.status) ? ['on', 'off'] : /^alarm_control_panel\./.test(c.status) ? ['armed_away', 'armed_home', 'armed_night', 'armed_vacation', 'armed_custom_bypass'] : null;
  const whenCtl = !c.status ? '' : vals ? `<select class="field" data-protect="when" aria-label="Protected when"><option value="" ${c.when ? '' : 'selected'} ${vals.includes('on') ? '' : 'disabled'}>${vals.includes('on') ? 'On (default)' : 'Choose…'}</option>${vals.map(v => `<option value="${esc(v)}" ${v === c.when ? 'selected' : ''}>${esc(v)}</option>`).join('')}${c.when && !vals.includes(c.when) ? `<option value="${esc(c.when)}" selected>${esc(c.when)}</option>` : ''}</select>`
    : `<input class="field" data-protect="when" aria-label="Protected when" value="${esc(c.when || '')}" placeholder="State that means protected" maxlength="255">`;
  const ST = {protected: 'Protected', unprotected: 'Not protected', unknown: 'Unknown · counts as not protected', setup: 'Not set up'};
  return setCard('Action', `<div class="set-row"><div><b>Script or scene</b><span>Only this runs · never the built-in list too · it always asks first, and you’re responsible for what it does</span></div>
        <select class="field" data-protect="run" aria-label="Script or scene"><option value="" ${c.run ? '' : 'selected'}>Choose…</option>${missing(c.run, runs)}${runs.map(id => opt(id, c.run)).join('')}</select></div>`, {key: 'protect-run'})
    + setCard('Status', `<p class="set-note">PG Dash watches this all the time, so if someone opens a door afterwards, the button comes back. Best is a template binary sensor in Home Assistant that’s on only while every lock you count is locked, each door and gate is closed and the alarm is armed. A helper works if an automation keeps it up to date from those devices, not only when the script runs. Unknown or unavailable never counts as protected.</p>
        <div class="set-row"><div><b>Protected status</b><span>${c.status ? esc(c.status) : 'An entity whose state says whether the house is protected'}</span></div>
          <select class="field" data-protect="status" aria-label="Protected status">${protectStatusOptions(states, c, ctx.registry, q, all)}</select></div>
        <div class="set-row"><div><b>Find an entity</b><span>Searches the list above by name or entity ID</span></div><label class="search">${icon('search')}<input data-protect-q type="search" placeholder="Name or entity ID" aria-label="Search protected status entities" autocomplete="off" value="${esc(q)}"></label></div>
        <div class="set-row inline"><div><b>Show every eligible entity</b><span>${all ? 'Showing numeric sensors and Home Assistant’s own setting, diagnostic and hidden entities too' : more ? `Adds ${more} numeric, setting, diagnostic or hidden entities the list leaves out` : 'Nothing else to add'}</span></div><button class="set-switch" data-act="protect-all" role="switch" aria-checked="${all}" aria-label="Show every eligible entity"><span class="switch ${all ? 'on' : ''}"><i></i></span></button></div>
        ${c.status ? `<div class="set-row"><div><b>Protected when</b><span>${want ? `The state is exactly “${esc(want)}”` : 'Choose the state that means protected'}</span></div>${whenCtl}</div>
        <div class="set-row"><div><b>Now</b></div><span class="pgs-val">${esc(s ? `${ST[st]} · ${s.state}` : ST[st])}</span></div>` : ''}
        <div class="set-row inline"><div><b>Helpers and templates</b><span>Made in Home Assistant · PG Dash never creates or changes them</span></div><a class="chip" href="/config/helpers" target="_top">${icon('settings')}Open Helpers</a></div>`, {key: 'protect-status'});
}

// Locks & garage (3.1.0): the locks and garage doors Around the house's line leaves out. Hold one in its popup to add it here.
function secureMonCard({m, p}) {
  const ids = (p.secureIgnored || []).filter(id => m.entities[id]);
  if (!ids.length) return '';
  const row = id => { const e = m.entities[id]; return `<div class="gn ign-row" data-key="smon-${esc(id)}"><span class="st" style="background:var(--track)">${icon(e.kind === 'lock' ? 'lock' : 'garage')}</span><span class="ign-t"><b>${esc(itemName(m, id))}</b><small>${esc(m.rooms[e.room]?.name || 'No room')}</small></span><button class="chip" data-act="son-exclude" data-id="${esc(id)}">Watch again</button></div>`; };
  return setCard('Excluded devices', `<p class="set-note">Around the house doesn’t say when these are unlocked or open, and its Lock all leaves them alone. The Security page still shows them. Hold one in Around the house’s Locks &amp; garage popup to add it.</p>
    <div class="hidden-list">${ids.map(row).join('')}</div>`, {key: 'secure-mon'});
}

// Protect This House (3.1.0): what the Security page's button locks, closes and arms on this display. Car locks and the alarm are opt-in.
function protectCard({m, p}) {
  const t = protectTargets(m, p), chosen = new Set(protectChosen(m, p).map(x => x.id)), all = [...t.locks, ...t.garages, ...t.shutters, ...t.alarm, ...t.cars];
  if (!all.length) return '';
  const group = (title, xs, ic) => (xs.length ? `<div class="sect-t">${title}</div><div class="page-list cols">${xs.map(x => showRow(`data-act="protect-pick" data-id="${esc(x.id)}" data-key="prot-${esc(x.id)}"`, chosen.has(x.id), x.name, {ic, label: `Protect This House: ${x.name}`})).join('')}</div>` : '');
  const panel = t.alarm[0] && m.entities[t.alarm[0].id], arm = cleanProtect(p.protect).arm, modes = panel ? armModes(panel) : [], cur = panel ? armMode(panel, arm) : null;
  const armRow = panel && chosen.has(panel.id) && modes.length > 1 ? `<div class="set-row"><div><b>Arm as</b><span>How Protect This House arms ${esc(panel.fullName)}</span></div>
      <div class="seg">${modes.map(st => `<button data-act="protect-arm" data-v="${st}" aria-pressed="${st === cur}">${esc(ALARM_MODES.find(x => x[0] === st)[1])}</button>`).join('')}</div></div>` : '';
  return setCard('Protect This House', `<p class="set-note">One button locks, closes and arms only what’s ticked, and always asks first. Offline, jammed or PIN-protected items are skipped, and it says so.${t.alarm.length ? '' : ' To include the alarm, choose an alarm panel in Security.'}</p>
      ${group('Locks', t.locks, 'lock')}${group('Garage doors &amp; gates', t.garages, 'garage')}${group('Shutters · only ever closed', t.shutters, 'shutter')}${group('Alarm', t.alarm, 'shield')}${armRow}${group('Vehicles', t.cars, 'car')}`,
  {sub: `${chosen.size} of ${all.length} included`, key: 'protect-card'});
}

// Live view or a snapshot, for each camera on the Security page (the same switch as in its press-and-hold menu).
function camerasCard({m, p}) {
  const ids = arranged(p, 'cameras', m.cameras.filter(id => m.entities[id])), live = p.liveCameras || [];
  if (!ids.length) return '';
  return setCard('Layout', `<div class="set-row" data-key="cam-cols"><div><b>Camera columns</b><span>Automatic fits the screen once cameras have the page</span></div>${seg('camCols', p.camCols || 'auto', [['auto', 'Automatic'], ['2', '2'], ['3', '3'], ['4', '4']])}</div>`, {key: 'cameras-layout'})
    + setCard('Live views', `<p class="set-note">On: moving · Off: snapshot every 10 s, lighter on slow displays · a tap opens live video</p>
        <div class="page-list cols">${ids.map(id => showRow(`data-act="cam-live" data-id="${esc(id)}" data-key="scl-${esc(id)}"`, live.includes(id), itemName(m, id), {ic: 'camera', label: `Live view: ${itemName(m, id)}`})).join('')}</div>`,
  {sub: `${ids.filter(id => live.includes(id)).length} of ${ids.length} in live view`, key: 'cameras-card'});
}

/** One calendar's color: the eight swatches, and Automatic (lit when none is chosen). */
function calColorRow(c, chosen) {
  const sw = col => `<button class="cal-sw${col === c.color && chosen ? ' sel' : ''}" data-act="cal-color" data-id="${esc(c.id)}" data-v="${col}" style="--c:${col}" aria-label="${esc(`${CAL_COLOR_NAMES[col]} for ${c.name}`)}" aria-pressed="${col === c.color && !!chosen}"></button>`;
  return `<div class="set-row cal-color" data-key="calc-${esc(c.id)}"><div><b><i class="cal-dot" style="--c:${c.color}"></i>${esc(c.name)}</b><span>${chosen ? CAL_COLOR_NAMES[c.color] : `Automatic · ${CAL_COLOR_NAMES[c.color] || ''}`}</span></div>
    <div class="cal-sws">${CAL_PALETTE.map(sw).join('')}<button class="chip${chosen ? '' : ' lit'}" data-act="cal-color" data-id="${esc(c.id)}" data-v="" aria-pressed="${!chosen}">Automatic</button></div></div>`;
}

// Which calendars this display shows, each with a switch. Off: gone from the Calendar page and Home's Up next.
function calendarPage(ctx) {
  const {m, p, household, sub} = ctx, has = m.calendars.length;
  const off = p.calendarsOff || [], shown = m.calendars.filter(c => !off.includes(c.id)).length;
  if (sub === 'calendars') return setCard('Calendars', has ? `<div class="page-list cols">${m.calendars.map(c => {
          const on = !off.includes(c.id);
          return `<button class="page-row cal-row" data-act="toggle-cal" data-v="${esc(c.id)}" role="switch" aria-checked="${on}" aria-label="${esc(c.name)} calendar" style="--c:${c.color || colorFor(c.id)}"><span class="ic"><i></i></span><b>${esc(c.name)}</b><span class="switch ${on ? 'on' : ''}"><i></i></span></button>`;
        }).join('')}</div>
        <p class="set-note">${hasService(p, 'calendar') ? 'The chips on the Calendar page hide a calendar there only; Home keeps it.' : 'The Calendar page is off on this display, so Home shows no events either. These choices apply when it’s back on.'}</p>`
      : '<div class="empty">Home Assistant has no calendars yet.</div>', {key: 'cal-list'});
  if (sub === 'colors') return setCard('Colors', `<p class="set-note">For every display · Automatic gives each calendar its own color</p>
        ${m.calendars.map(c => calColorRow(c, household?.calColors?.[c.id])).join('')}`, {key: 'cal-colors'});
  if (sub === 'photos') return calPeopleCard(ctx) || setCard('', '<div class="empty">No people in Home Assistant yet.</div>', {key: 'cal-people'});
  // 4.1.0 (the approved redesign): the page's own choices, then the calendars, then what shows elsewhere on the dashboard.
  const x = p.calExtras || {}, colors = Object.keys(household?.calColors || {}).filter(id => m.calendars.some(c => c.id === id)).length;
  const photos = Object.keys(household?.calPeople || {}).filter(id => household.calPeople[id] && m.calendars.some(c => c.id === id)).length;
  return setCard('Page', `${pageRows(ctx, 'calendar')}${has ? calExtraRow('todos', 'To-dos with a due date', x.todos, 'Unfinished to-dos on their due day. Tap one to mark it done.') + calExtraRow('wx', 'Forecast beside each day', x.wx, 'The forecast’s icon and high, as far ahead as it goes.') : ''}`, {key: 'page-calendar'})
    + setCard('Calendars', `${subRow('calendars', 'Calendars', has ? `${shown} of ${m.calendars.length}` : 'None')}
        ${has ? subRow('colors', 'Calendar colors', colors ? `${colors} chosen` : 'Automatic') : ''}
        ${has && m.people?.length ? subRow('photos', 'Calendar photos', photos ? `${photos} assigned` : 'None') : ''}`, {key: 'cal-cals'})
    + setCard('On the dashboard', `${has ? `<div class="set-row" data-key="cal-upnext"><div><b>Date on Home</b><span>${p.upNextDate === 'off' ? 'Just the weekday for this week’s events, as Sun · All day' : `The date after the weekday, as Sun ${p.upNextDate === 'md' ? '12/27' : '27/12'}`}</span></div>
        ${seg('upNextDate', p.upNextDate, [['off', 'Off'], ['md', '12/27'], ['dm', '27/12']])}</div>` : ''}
        ${clockSwitch('events', p.clock.events, 'Upcoming events on the screen saver', 'From the calendars on for this display')}
        ${has ? `<button class="pgs-nav" data-act="set-open" data-v="navigation" data-sub="feed" data-key="open-feed"><b>News Feed</b><span class="pgs-val">${p.feed?.on && p.feed.cats?.calendar !== false ? 'Shows events' : 'Off'}</span><span class="go">${icon('chev')}</span></button>` : ''}`, {key: 'cal-dash'});
}

// The Calendar page's extras (3.1.0, item 85): to-dos on their due days and the forecast beside each day, on this display.
const calExtraRow = (k, name, on, sub) => `<div class="set-row inline"><div><b>${name}</b><span>${sub}</span></div>
    <button class="set-switch" data-act="cal-extra" data-k="${k}" role="switch" aria-checked="${!!on}" aria-label="${name}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`;

// A person's photo for a calendar (item 85), on every display, in place of its color dot.
function calPeopleCard(ctx) {
  const {m, household} = ctx, who = household?.calPeople || {};
  if (!m.people?.length) return '';
  const rows = m.calendars.map(c => {
    const now = who[c.id], chip = (v, label) => `<button class="chip${(now || '') === v ? ' lit' : ''}" data-act="cal-person" data-id="${esc(c.id)}" data-v="${esc(v)}" aria-pressed="${(now || '') === v}">${esc(label)}</button>`;
    return `<div class="set-row cal-color" data-key="calp-${esc(c.id)}"><div><b><i class="cal-dot" style="--c:${c.color}"></i>${esc(c.name)}</b><span>${now ? esc(m.people.find(x => x.id === now)?.name || 'Someone') : 'Its color'}</span></div>
      <div class="cal-sws">${chip('', 'None')}${m.people.map(x => chip(x.id, x.name)).join('')}</div></div>`;
  }).join('');
  return setCard('Photos', `<p class="set-note">Their photo in place of its color · every display</p>${rows}`, {key: 'cal-people'});
}


// Family (3.1.0, was Tasks): its lists are Tasks' switches (section todos), with chores, who's acting and sounds (src/ui/family.js).
function tasksPage(ctx) {
  const {m, p} = ctx;
  const listRows = ids => { const items = featureItems(m, p, 'todos').filter(i => ids.includes(i.id)); return {html: items.map(i => itemRow(i, itemName(m, i.id))).join(''), sub: items.length ? `${onOf(items)} on this display` : ''}; };
  return familySettings(ctx, {setCard, pageCard, listRows, subRow});
}

// The shades page: what it's called (the navigation's name and icon follow), and which way a shade's tile is dragged.
function coversPage(ctx) {
  const {m, p} = ctx, [, name] = pageEntry('covers', p), shades = Object.values(m.entities).filter(e => e.kind === 'cover' && !e.access);
  const names = Object.entries(COVER_NAMES).map(([k, [n, ic]]) => `<button data-act="set" data-k="coversName" data-v="${k}" aria-pressed="${p.coversName === k}">${icon(ic)}${n}</button>`).join('');
  return pageCard(ctx, 'covers', `<div class="set-row"><div><b>Page name</b><span>What you call them · the dock follows</span></div><div class="seg names">${names}</div></div>
      <div class="set-row"><div><b>Swipe direction</b><span>${p.coverSwipe === 'updown' ? 'Up opens, down closes' : 'Right opens, left closes'} · here and on Home · a tap still works</span></div>${seg('coverSwipe', p.coverSwipe, [['across', `${icon('swap')}Left and right`], ['updown', `${icon('updown')}Up and down`]])}</div>`)
    + setCard('Devices', shades.length ? `<div class="set-row inline"><div><b>${shades.length} found</b><span>On Home in their rooms · hold to hide or rename</span></div></div>`
      : '<div class="empty">Home Assistant has no shades, blinds or curtains yet. The page shows up in the dock once it has some.</div>');
}

function vehiclesPage(ctx) {
  const {p, sub} = ctx, cars = ctx.m.cars || [], hidden = new Set((p.hidden?.cars || []).map(x => x.slice(4))), shown = cars.filter(c => !hidden.has(c.id)).length;
  const reads = c => [c.fuel && 'Fuel', c.battery && 'Battery', c.range && 'Range', c.odometer && 'Odometer', c.lock && 'Lock', c.start && 'Remote start', c.climate && 'Climate', c.tires.length && 'Tires', c.where && 'Location'].filter(Boolean).join(' · ') || 'Nothing the page can show yet';
  const carRow = c => { const on = !hidden.has(c.id); return `<div class="set-row inline" data-key="car-${esc(c.id)}"><div><b>${esc(c.name)}</b><span>${esc(reads(c))}</span></div>
    <button class="set-switch" data-act="car-show" data-v="${esc(c.id)}" role="switch" aria-checked="${on}" aria-label="Show ${esc(c.name)}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`; };
  const statRow = ([k, name]) => { const on = !p.carHide.includes(k); return showRow(`data-act="car-stat" data-v="${k}"`, on, name); };
  if (sub === 'cars') return setCard('Cars', cars.length ? cars.map(carRow).join('')
      + (shown > 1 ? `<div class="set-row inline"><div><b>Order</b><span>Drag to reorder, or hold a car</span></div><button class="chip" data-act="car-arrange">${icon('grip')}Arrange</button></div>` : '')
      + '<p class="set-note">Hold a car to rename it or change its photo. Wrong or missing? Fix it in Find a Device.</p>'
      : '<div class="empty">No cars found in Home Assistant. A car shows up once its integration is set up, or when you mark a device as part of a car in Find a Device.</div>', {key: 'cars-card'});
  if (sub === 'card') return setCard('Readings', `<div class="page-list">${CAR_STATS.map(statRow).join('')}</div>`, {key: 'car-stats'});
  if (sub === 'about') return vehiclesAbout(p);
  // 4.1.0 (the approved redesign): the cars and what each card shows on pages of their own; the low level and asking first here.
  const reading = CAR_STATS.filter(([k]) => !p.carHide.includes(k)).length;
  return pageCard(ctx, 'vehicles')
    + setCard('Vehicles', `${subRow('cars', 'Cars', cars.length ? `${shown} of ${cars.length}` : 'None found')}
        ${cars.length ? subRow('card', 'On each card', some(reading, 'reading')) : ''}
        ${cars.length ? `<div class="set-row"><div><b>Low fuel or battery</b><span>Levels below this turn red</span></div>${seg('carLow', p.carLow, [10, 15, 20, 25].map(v => [v, `${v}%`]))}</div>` : ''}`, {key: 'vehicles-set'})
    + setCard('Security', `${openRow('security', 'Sensitive action confirmations', p.confirmSecurity ? 'On' : 'Off')}`, {key: 'vehicles-sec'})
    + setCard('Help', subRow('about', 'Good to know'), {key: 'vehicles-more'});
}

/** The bottom of Settings → Vehicles (3.0.0): where a car's card comes from, and what's worth knowing about it, with whether unlocking asks first. */
const vehiclesAbout = p => setCard('', infoList([
  ['Built from your car’s integration.', 'Such as FordPass, Kia Connect, Hyundai Bluelink, Toyota, BMW or Volvo. PG Dash installs nothing and never talks to your car or its maker: it reads the sensors, locks, switches and buttons the integration gives, so a card shows only what yours reports, and two cars of the same make can show different things.'],
  ['How up to date it is.', 'Only as new as the integration’s last report. Many check in every so often or after a drive, so a reading can be hours old. The card says “Updated” when the car says when it last reported, and “Last change” when it doesn’t, which is only when a reading last moved.'],
  ['PG Dash doesn’t wake the car.', 'Asking a parked car for fresh data can run down its 12-volt battery, so PG Dash never does. Use the integration’s own refresh in Home Assistant if it has one.'],
  ['Unlock, climate and remote start', 'go through the integration to the maker’s service, so they can take a minute, and the car can refuse, for example with a door open or the key inside. The card shows what the car confirms, not just what was asked.'],
  ['Asking first:', `${p.confirmSecurity ? 'unlocking and remote start ask before they’re sent, as Security’s locks do.' : 'unlocking and remote start are sent at a tap, without asking first, as Security’s locks are.'} It’s one setting for both, in Security.`, `<div class="set-links"><button class="chip" data-act="set-open" data-v="security">${icon('shield')}Security settings</button></div>`],
  ['Where it is', 'comes from the integration’s tracker, shown as the Home Assistant zone it’s in, such as Home or Work.'],
  ['Missing a car, or a device that isn’t one?', 'Cars are found by their integration, or by what their sensors measure. Fix one in Find a Device by saying what it is.'],
  ['Photos', 'you add are kept in Home Assistant and show on every display.'],
]), {key: 'vehicles-about'});

function alertsPage(ctx) {
  const {p} = ctx, n = p.ignored.length;
  const row = `<div class="set-row inline"><div><b>Ignored issues</b><span>${n ? `${itemCount(n)} on this display` : 'None · hold an issue to ignore it'}</span></div>${n ? '<button class="chip" data-act="show-ignored">Review</button>' : ''}</div>`;
  if (ctx.sub === 'ignored') return setCard('Issues', row, {key: 'alerts-ignored'});
  // 4.1.0 (the approved redesign): the page here, the ignored issues a page further in.
  return pageCard(ctx, 'alerts') + setCard('Issues', subRow('ignored', 'Ignored issues', n ? itemCount(n) : 'None'), {key: 'alerts-issues'});
}

// What the Around the house switch does here, including the two cases where it's on and Home still doesn't show the card.
function statusNote(p, layout) {
  if (!p.statusCard) return 'Off · turn it on and it comes back the way you left it, open or collapsed';
  if (!showsStatus(p)) return 'Security, Rooms and Media are all off on this display, so it has nothing to show';
  if (layout.name === 'compact' || layout.name === 'mini') return `The ${LAYOUT_NAMES[layout.name]} layout has no room for it · other layouts show it`;
  return 'Needs attention, lights on, what’s playing';
}

// ── the overview ──

const some = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const ifOn = (k, words) => c => (hasService(c.p, k) ? words(c) : 'Page off');
const clockWords = ({p: {clock: c, saver}}) => [SAVER_NAMES[saver?.kind] || 'Night Clock', c.idle ? `after ${c.idle / 60} min` : '', saver?.rules?.length ? 'on a schedule' : ''].filter(Boolean).join(' · ');

/** Every section: its title, icon, page, and a few words on its current state for the overview. */
export const SETTINGS_PAGES = {
  device: ['This Device', 'tablet', devicePage, ({p}) => p.name],
  navigation: ['Layout & Pages', 'layout', navigationPage, ({p}) => `${LAYOUT_NAMES[p.layout]} · ${some(enabledPages(p).length, 'page')} · opens on ${pageName(startPage(p), p)}`],
  look: ['Appearance', 'brush', lookPage, ({p, skinNow, bday}) => [SKIN_INFO[p.skin][0], MODE_SKINS.includes(p.skin) ? {auto: 'Auto', dark: 'Dark', light: 'Light'}[p.theme] : '', (n => n?.by && n.by !== 'pick' ? `${SKIN_INFO[n.skin][0]} today` : '')(skinNow?.by === 'preview' ? skinNow.under : skinNow), bday?.length ? 'Birthday' : ''].filter(Boolean).join(' · ')],
  clock: ['Screen Saver', 'moon', clockCard, clockWords],
  hidden: ['Hidden Items', 'eyeoff', hiddenPage, ({p, household}) => { const n = hiddenTotal(hiddenLists(p)) + household.hidden.length; return n ? itemCount(n) : 'None'; }],
  home: ['Home Page', 'home', homePage, ({p}) => `${some(p.shortcuts.length, 'shortcut')} · Around the house ${p.statusCard ? 'on' : 'off'}`],
  rooms: ['Rooms', 'grid', roomsPage, ({m, p}) => `${some(Object.keys(m.rooms).filter(id => roomOn(p, m, id)).length, 'room')}${hasService(p, 'rooms') ? '' : ' · page off'}`],
  climate: ['Climate & Weather', 'thermo', climatePage, ifOn('climate', ({m, p}) => { const n = featureItems(m, p, 'thermostats').filter(i => i.on).length; return n ? some(n, 'thermostat') : 'Room temperatures'; })],
  covers: ['Shades', 'shade', coversPage, ifOn('covers', ({p}) => (p.coverSwipe === 'updown' ? 'Up and down' : 'Left and right'))],
  media: ['Media', 'music', mediaPage, ifOn('media', ({m, p}) => `${featureItems(m, p, 'players').filter(i => i.on).length} Media Players`)],
  security: ['Security', 'shield', securityPage, ifOn('security', ({p}) => (p.confirmSecurity ? 'Asks before unlocking' : 'Doesn’t ask before unlocking'))],
  calendar: ['Calendar', 'calendar', calendarPage, ifOn('calendar', ({m, p}) => some(m.calendars.filter(c => !(p.calendarsOff || []).includes(c.id)).length, 'calendar'))],
  tasks: ['Family', 'people', tasksPage, ifOn('tasks', ({m, p}) => [some(familyListIds(m, p).length, 'list'), choresListId(m, p) ? 'chores' : ''].filter(Boolean).join(' · '))],
  vehicles: ['Vehicles', 'car', vehiclesPage, ifOn('vehicles', ({m}) => (m.cars?.length ? some(m.cars.length, 'car') : 'No cars found'))],
  sports: ['Sports', 'trophy', sportsSettings, ({p, states}) => { const t = allTeams(states, p), s = sportsSources(states); return !t.length ? (s.teams || s.wrestling ? 'Off on this display' : 'Needs TeamTracker or Wrestling Tracker') : `${some(t.filter(g => !(p.sportsOff || []).includes(g.id)).length, 'team')}${showsCard(p, 'sports') ? '' : ' · off on Home'}`; }],
  announce: ['Announcements', 'megaphone', ctx => annSettings(ctx, {setCard, pageCard, setRow: infoRow, subRow, pageRows}), ({p, annInstalled, annCan}) => (!annInstalled ? 'Needs HA-nnounce' : hasService(p, 'announce') ? annCanWord(annCan) : 'Page off')],
  alerts: ['Alerts', 'bell', alertsPage, ifOn('alerts', ({p}) => (p.ignored.length ? `${p.ignored.length} ignored` : 'Nothing ignored'))],
  find: ['Find a Device', 'search', findPage, () => 'See where something is, or add it'],
  backup: ['Backup & Reset', 'refresh', backupCard, () => 'Refresh · Export · Import'],
  about: ['About', 'info', c => aboutCard(c), ({version, updStatus: u, admin}) => (u?.installed && !u.installing && compareVersions(version, u.installed) < 0 ? `Version ${version} · refresh for ${u.installed}`
    : admin && u?.ready ? `Version ${version} · ${u.version} is ready` : `Version ${version}`)],
};
const SETTINGS_GROUPS = [['This display', ['device', 'navigation', 'look', 'clock', 'hidden']], ['Pages & features', ['home', 'rooms', 'climate', 'covers', 'media', 'security', 'calendar', 'tasks', 'vehicles', 'sports', 'announce', 'alerts']], ['Tools & support', ['find', 'backup', 'about']]];

/**
 * Pages inside a section (4.1.0, the approved redesign): [title, parent page or ''] by section and id. A section's own function draws
 * the page for `ctx.sub`, and a row that opens one is subRow(). Search reads these pages too, so a setting inside one is found.
 */
export const SETTINGS_SUBS = {
  device: {hardware: ['System and type', ''], size: ['Model or size', 'hardware'], displays: ['Displays', '']},
  navigation: {pages: ['Visible pages', ''], hapages: ['Pages of Home Assistant cards', ''], feed: ['News Feed', ''], feedcals: ['Feed calendars', 'feed'], feeddevices: ['Feed devices', 'feed'], feedrss: ['Feeds', 'feed'], feedremoved: ['Removed from the feed', 'feed']},
  look: {theme: ['Theme', ''], accent: ['Accent color', ''], schedule: ['Theme schedule', ''], birthdays: ['Birthdays', '']},
  clock: {saver: ['Screen saver', ''], look: ['Screen saver options', ''], schedule: ['Schedule', ''], nowplaying: ['Now playing', '']},
  security: {protect: ['Protect This House', ''], bell: ['Doorbell', ''], cameras: ['Cameras', ''], contacts: ['Doors & windows', ''], unwatched: ['Not watched on Home', '']},
  home: {layout: ['Layouts & screens', ''], clock: ['Clock tile', ''], cards: ['Cards on Home', ''], favorites: ['Favorites', ''], around: ['Around the house', ''], lights: ['Excluded lights', 'around'], safety: ['Excluded safety sensors', 'around']},
  rooms: {photos: ['Photo exceptions', ''], list: ['Rooms on this display', ''], laundry: ['Washers & dryers', ''], quick: ['Quick Setup', '']},
  climate: {thermostats: ['Thermostats', ''], readings: ['Room readings', ''], favorites: ['Climate favorites', ''], alerts: ['CAP Alerts', '']},
  media: {players: ['Media Players', '']},
  calendar: {calendars: ['Calendars', ''], colors: ['Calendar colors', ''], photos: ['Calendar photos', '']},
  vehicles: {cars: ['Cars', ''], card: ['Vehicle card', ''], about: ['Good to know', '']},
  sports: {teams: ['Teams', ''], shows: ['Wrestling show cards', ''], about: ['Good to know', '']},
  about: {support: ['Support information', ''], ha: ['Home Assistant', '']},
  tasks: {lists: ['To-do lists', ''], chores: ['Chores', ''], people: ['People', ''], activity: ['Activity & sounds', '']},
  announce: {groups: ['Speaker groups', ''], hannounce: ['HA-nnounce settings', '']},
  alerts: {ignored: ['Ignored issues', '']},
  hidden: Object.fromEntries([...PAGES.map(([k, n]) => [k, [`Hidden in ${n === 'Home' ? 'Home Page' : n}`, '']]), ['other', ['Hidden elsewhere', '']], ['every', ['Hidden on every display', '']]]),
};
/** The page a page inside a section goes back to: another one, or '' for the section itself. */
export const subParent = (sec, id) => SETTINGS_SUBS[sec]?.[id]?.[1] ?? '';
/** A row that opens a page inside the section: its name, a few words on what's set, and a chevron. */
export const subRow = (id, name, value = '', {key = '', info = ''} = {}) => (info
  ? `<div class="pgs-nav has-i" data-key="${key || `sub-${esc(id)}`}"><button class="pgs-hit" data-act="set-sub" data-v="${esc(id)}" aria-label="${esc(name)}${value ? `, ${esc(value)}` : ''}"></button><b>${esc(name)}</b><span class="pgs-navnote">${info}</span>${value ? `<span class="pgs-val">${esc(value)}</span>` : ''}<span class="go">${icon('chev')}</span></div>`
  : `<button class="pgs-nav" data-act="set-sub" data-v="${esc(id)}" data-key="${key || `sub-${esc(id)}`}"><b>${esc(name)}</b>${value ? `<span class="pgs-val">${esc(value)}</span>` : ''}<span class="go">${icon('chev')}</span></button>`);
/** A row that opens another section of Settings, such as Home Page's Room appearance opening Rooms. */
export const openRow = (sec, name, value = '') => `<button class="pgs-nav" data-act="set-open" data-v="${esc(sec)}" data-key="open-${esc(sec)}"><b>${esc(name)}</b>${value ? `<span class="pgs-val">${esc(value)}</span>` : ''}<span class="go">${icon('chev')}</span></button>`;

/** 4.1.0: the popups Settings opens (its questions, prompts and lists to choose from), drawn in the approved shell's look while Settings is open. */
export const SETTINGS_SHEETS = new Set(['reset', 'import', 'export', 'check', 'confirm', 'picker', 'add-players', 'laundry-add', 'space-add', 'ann-grp', 'ann-spk', 'bug-report', 'hidden', 'ignored', 'displays', 'timer']);

/** Is there room for the list and the open section side by side? Otherwise each is a screen of its own. */
// The width the Settings window really has: the screen, less the navigation when it stands at one side as a column (a bar at the top or
// bottom takes none of the width) and the page's own padding beside it (nav-styles.js, demo-styles.js `main`).
const DOCK_COL = {wide: 92, compact: 76, mini: 64, portrait: 84, phone: 66}, PAD_SIDE = {wide: 24, compact: 14, mini: 10, portrait: 18, phone: 16}, PAD_BAR = {wide: 40, compact: 28, mini: 20, portrait: 32, phone: 32};
export const settingsRoom = layout => {
  const side = layout.dock === 'left' || layout.dock === 'right';
  return layout.width - (side ? (DOCK_COL[layout.name] || 0) + (PAD_SIDE[layout.name] || 0) : PAD_BAR[layout.name] || 0);
};
// As the approved shell: the list beside the open section from a 611 px screen, where its window (8 px page margin each side) is 595 px
// wide. Here it's the window that counts, so a column of navigation beside it takes its share. Phones and Mini show one at a time.
export const settingsSplit = layout => layout.name !== 'phone' && layout.name !== 'mini' && settingsRoom(layout) >= 595;

// ── Search (GitHub #14, 3.0): every setting's name and note, read from the sections' own markup, so nothing is listed twice ──

const plain = h => String(h).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const ROW_RE = /<div class="set-row[^"]*"[^>]*>\s*<div>\s*<b(?: [^>]*)?>([\s\S]*?)<\/b>(?:\s*<span>([\s\S]*?)<\/span>)?/g, HEAD_RE = /<h3>([\s\S]*?)<\/h3>/g, SUB_RE = /<button class="pgs-nav"[^>]*><b>([\s\S]*?)<\/b>/g;
const sectionName = (id, p) => (id === 'covers' ? pageName('covers', p) : SETTINGS_PAGES[id][0]);

/** Older names a section is still found by: Screen Saver was Clock Mode until 3.0. */
const SECTION_ALSO = {device: 'Enhanced display effects, Performance mode, Low power, rest when idle', clock: 'Clock Mode, screensaver, Night Clock', media: 'Speakers and TVs, speakers, TVs', look: 'Theme, colors, accent'};
/** Older words a page inside a section is found by (4.1.0). */
const SUB_ALSO = {'media/players': 'Speakers & TVs, speakers, TVs', 'device/size': 'Tablet size, iPad model, screen resolution', 'security/protect': 'Lock all, secure the house, script, scene', 'device/displays': 'Delete a display, rename a display, setup link'};

/** Every setting on this display: [{sec, label, note, head}], `head` for a card's title. Built from what each section draws now. */
export function settingsIndex(ctx) {
  const out = [];
  for (const [, ids] of SETTINGS_GROUPS) for (const sec of ids) {
    let html = '';
    try { html = SETTINGS_PAGES[sec][2](ctx); } catch { /* a section that can't draw yet still has its name */ }
    out.push({sec, label: sectionName(sec, ctx.p), note: SECTION_ALSO[sec] || '', head: false, top: true});
    const read = (h, sub) => {
      for (const [, b, n] of h.matchAll(ROW_RE)) out.push({sec, sub, label: plain(b), note: plain(n || ''), head: false});
      for (const [, b] of h.matchAll(SUB_RE)) out.push({sec, sub, label: plain(b), note: '', head: false});
      for (const [, hd] of h.matchAll(HEAD_RE)) out.push({sec, sub, label: plain(hd), note: '', head: true});
    };
    read(html, '');
    for (const [sub, [title]] of Object.entries(SETTINGS_SUBS[sec] || {})) {   // 4.1.0: the pages inside it, each found by its own name too
      let h = '';
      try { h = SETTINGS_PAGES[sec][2]({...ctx, sub}); } catch { /* not drawable yet */ }
      out.push({sec, sub, label: title, note: SUB_ALSO[`${sec}/${sub}`] || '', head: true, page: true});
      read(h, sub);
    }
  }
  return out.filter(x => x.label);
}

/** The settings matching a search, names first: every word must be in the name, its note or its section's name. */
export function searchSettings(index, query, p, max = 40) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const seen = new Set(), hits = [];
  for (const x of index) {
    const name = x.label.toLowerCase(), all = `${name} ${x.note.toLowerCase()} ${sectionName(x.sec, p).toLowerCase()} ${x.sub ? SETTINGS_SUBS[x.sec][x.sub][0].toLowerCase() : ''}`, k = `${x.sec}|${x.sub || ''}|${name}`;
    if (seen.has(k) || !words.every(w => all.includes(w))) continue;
    seen.add(k);
    hits.push({...x, score: (words.every(w => name.includes(w)) ? 0 : 2) + (name.startsWith(words[0]) ? 0 : 1) - (x.top ? 1 : 0)});
  }
  return hits.sort((a, b) => a.score - b.score).slice(0, max);
}

/** The results under Settings' search box. */
export function settingsResults(ctx, index, query) {
  const hits = searchSettings(index, query, ctx.p);
  if (!hits.length) return `<div class="empty">No setting matches “${esc(query.trim())}”.</div>`;
  return `<section class="card set-group"><h2 class="sect-t">${hits.length} setting${hits.length === 1 ? '' : 's'}</h2>${hits.map(x => { const where = [sectionName(x.sec, ctx.p), x.sub && !x.page ? SETTINGS_SUBS[x.sec][x.sub][0] : ''].filter(Boolean).join(' › ');
    return `<button class="set-link" data-act="set-find" data-v="${x.sec}" data-sub="${esc(x.sub || '')}" data-label="${esc(x.top || x.page ? '' : x.label)}"><span class="ic">${icon(SETTINGS_PAGES[x.sec][1])}</span><span class="t"><b>${esc(x.label)}</b><small>${esc(x.top ? 'Section' : `${where}${x.note ? ` · ${x.note}` : ''}`)}</small></span><span class="go">${icon('chev')}</span></button>`; }).join('')}</section>`;
}

function settingsList(ctx, open) {
  const q = ctx.setQ || '';
  return `<label class="search set-search">${icon('search')}<input data-set-search type="search" placeholder="Search settings" aria-label="Search settings" autocomplete="off" value="${esc(q)}"></label>
    <div data-set-results ${q.trim() ? '' : 'hidden'}>${q.trim() ? settingsResults(ctx, ctx.setIndex || settingsIndex(ctx), q) : ''}</div>
    <div data-set-groups ${q.trim() ? 'hidden' : ''}>${settingsGroups(ctx, open)}</div>`;
}

function settingsGroups(ctx, open) {
  return SETTINGS_GROUPS.map(([title, ids]) => `<section class="card set-group" data-key="sg-${ids[0]}"><h2 class="sect-t">${title}</h2>${ids.map(id => {
    const [name, ic, , words] = id === 'covers' ? pageEntry('covers', ctx.p).slice(1).concat(SETTINGS_PAGES[id].slice(2)) : SETTINGS_PAGES[id], shown = id === 'device' && ctx.p.deviceType ? {phone: 'phone', desktop: 'monitor'}[ctx.p.deviceType] || ic : ic;
    return `<button class="set-link" data-act="set-open" data-v="${id}" data-key="sl-${id}" ${open === id ? 'aria-current="page"' : ''}><span class="ic">${icon(shown)}</span><span class="t"><b>${name}</b><small>${esc(words(ctx))}</small></span><span class="go">${icon('chev')}</span></button>`;
  }).join('')}</section>`).join('');
}

/** The approved shell's header: the PG mark, Settings and the display's name, and where the settings are saved. */
const shellTop = ({p, synced}) => `<div class="page-h pgs-top"><span class="pgs-brand" aria-hidden="true">PG</span><div class="pgs-tt"><h1>Settings</h1><span class="sub">${esc(p.name)}</span></div><span class="syncnote">${synced ? 'Saved to Home Assistant' : 'Saved on this display · will sync when Home Assistant is reachable'}</span></div>`;

/**
 * Settings under Interface lock: the switch that turns it off comes first, and everything that would change the dashboard waits behind it.
 * 4.1.0: drawn in the approved shell (its window, header, title and groups), one column, as a section is on a narrow screen.
 */
function lockedSettings(ctx) {
  const html = `${setCard('Interface lock', setToggle('locked', true, 'Interface lock', LOCK_NOTE), {key: 'locked-card'})}
      ${setCard('Help', `<div class="set-row inline"><div><b>Dashboard Tutorial</b></div><button class="chip" data-act="lesson-open-again">${icon('hand')}Start</button></div>
        <div class="set-row inline"><div><b>Refresh the dashboard</b><span>Loads the page again</span></div><button class="chip" data-act="refresh-page">${icon('refresh')}Refresh</button></div>`, {key: 'locked-more'})}
      ${aboutCard(ctx, true).replace(tutorialCard(), '')}`;
  return `<div class="settings-v pgs-shell${ctx.layout && settingsSplit(ctx.layout) ? '' : ' pgs-compact'} view" data-key="settings-locked">${shellTop(ctx)}
    <div class="pgs-body"><h2 class="set-title" tabindex="-1">Interface lock is on</h2><div class="set-col pgs-col">${ctx.plain ? html : shellPage(html, 'locked', ctx.setInfo)}</div></div>
  </div>`;
}

/** `ctx.section`: the open section, or null for the overview (beside it, on a wide screen, the first section). */
export function renderSettings(ctx) {
  if (ctx.p.locked) return lockedSettings(ctx);
  const {p, layout, synced} = ctx, split = settingsSplit(layout), open = SETTINGS_PAGES[ctx.section] ? ctx.section : split ? 'device' : null;
  // `plain` (tests only): the sections' own markup, without the 4.1.0 presentation (setshell.js), which has tests of its own.
  const sub = open && SETTINGS_SUBS[open]?.[ctx.setSub] ? ctx.setSub : null, secTitle = open && sectionName(open, p);
  const page = open && `<div class="set-col pgs-col${open === 'find' ? ' set-wide' : ''}">${(html => (ctx.plain ? html : shellPage(html, sub ? `${open}/${sub}` : open, ctx.setInfo)))(SETTINGS_PAGES[open][2]({...ctx, sub}))}</div>`;
  const title = sub ? SETTINGS_SUBS[open][sub][0] : secTitle, up = sub ? subParent(open, sub) : null, upTitle = up ? SETTINGS_SUBS[open][up][0] : secTitle;
  const head = sub ? '' : open === 'clock' ? clockHeadAction(ctx) : '';
  // The approved shell (reference/approved-settings-demo.html): one framed window, its header (the PG mark, Settings and the display's
  // name), then the sections' list beside the open one, or on a narrow screen the list or the open section alone, with a way back.
  const top = shellTop(ctx);
  const back = sub ? `<button class="pgs-back" data-act="set-sub" data-v="${up}" aria-label="Back to ${esc(upTitle)}">${icon('back')}${esc(upTitle)}</button>`
    : split ? '' : `<button class="pgs-back" data-act="set-open" data-v="" aria-label="Back to Settings">${icon('back')}Settings</button>`;
  const pane = `${back}<h2 class="set-title" tabindex="-1">${esc(title)}${head}</h2>${page}`;
  // pgs-compact: the window is too narrow to split (the approved demo's 610px and under), so rows and previews take its compact sizes
  if (open && !split) return `<div class="settings-v pgs-shell pgs-compact view" data-key="settings-${open}${sub ? `-${sub}` : ''}">${top}
    <div class="pgs-body">${pane}</div>
  </div>`;
  return split ? `<div class="settings-v pgs-shell split view" data-key="settings">${top}
    <div class="set-split"><nav class="set-list" aria-label="Settings sections">${settingsList(ctx, open)}</nav>
      <div class="set-pane" data-key="sp-${open}">${pane}</div></div>
  </div>` : `<div class="settings-v pgs-shell pgs-compact view" data-key="settings">${top}
    <nav class="set-list" aria-label="Settings sections">${settingsList(ctx, null)}</nav>
  </div>`;
}
