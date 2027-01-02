// PG Dash additions on top of the demo styles: first run, settings controls, picker search, HA icons.
import {DEMO_CSS} from './demo-styles.js';
import {PHONE_CSS} from './phone-styles.js';
import {CLOCK_CSS} from './clock-styles.js';
import {SAVER_CSS} from './saver-styles.js';
import {NAV_CSS} from './nav-styles.js';
import {FEED_CSS} from './newsfeed.js';
import {STARSHIP_CSS} from './starship-styles.js';
import {SYNTHWAVE_CSS} from './synthwave-styles.js';
import {FLAT_CSS} from './flat-styles.js';
import {POPUP_CSS} from './popup-styles.js';
import {TILE_CSS} from './tile-styles.js';
import {WXSKY_CSS} from './wxsky.js';
import {BDAY_CSS} from './birthday.js';
import {UPDATE_CSS} from './update.js';
import {VEHICLES_CSS} from './vehicles.js';
import {COVERS_CSS} from './covers.js';
import {SPORTS_CSS} from './sports.js';
import {ANNOUNCE_CSS} from './announce.js';
import {BELL_CSS} from './doorbell.js';
import {CHECK_CSS} from './backup.js';
import {DISPLAYS_CSS} from './displays.js';
import {ALARMS_CSS} from './alarms.js';
import {FAMILY_CSS} from './family.js';
import {HA_STYLES} from './hacards.js';
import {CAL_EXTRA_STYLES} from './calendar.js';
import {REMOTE_CSS} from './media.js';
import {MX_CSS} from './media-styles.js';
import {SETTINGS_CSS} from './settings-styles.js';
import {ACTION_MENU_CSS} from './actionmenu-styles.js';

const EXTRA_CSS = `
.pg{background:var(--amb-base,#0b0d12)}
.pg[data-theme=light]{background:var(--amb-base,#e9e7f0)}
.ambient{position:absolute}
ha-icon{--mdc-icon-size:20px;display:grid;place-items:center}
.sc .ic ha-icon,.pick .ic ha-icon{--mdc-icon-size:19px}
.tile .ic ha-icon{--mdc-icon-size:22px}
.alert{animation:none}
/* ── tabs ── */
.pg[data-layout=wide] .climate{grid-template-columns:var(--cols,1fr 1fr 320px)}
.fanrow{display:flex;align-items:center;gap:12px;margin-top:10px;width:100%;justify-content:center;color:var(--ink2);font-size:13px;font-weight:600}
.fanrow>span{display:flex;align-items:center;gap:6px}.fanrow svg.i{width:16px;height:16px}.fanrow .seg{margin:0}
.media .art{background:var(--track) center/cover no-repeat}
.media .art.ph{display:grid;place-items:center;color:var(--ink3)}.media .art.ph svg.i{width:40%;height:40%}
.bigplayer .bg{background-size:cover;background-position:center}
.bigplayer .art:not(.ph){background:var(--track) center/contain no-repeat}
.bigplayer .art-open{border:0;padding:0;cursor:zoom-in;font:inherit}
.bigplayer .bp-rel{margin-top:6px;color:var(--ink2);font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#sheet-root .sheet.s-artwork{width:min(720px,calc(100% - 40px));height:min(800px,calc(100% - 40px));max-height:none;display:flex;flex-direction:column;align-items:center;gap:14px;padding:18px}
.s-artwork .art-big{display:block;flex:1 1 0;min-height:0;width:100%;object-fit:contain;border-radius:18px}
.s-artwork .art-cap{text-align:center;min-width:0;max-width:100%}
.s-artwork .art-cap b{display:block;font-size:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.s-artwork .art-cap span{color:var(--ink2);font-size:14px}
.s-artwork .art-x{position:absolute;top:10px;right:10px;z-index:1}
.pg[data-layout=phone] #sheet-root .sheet.s-artwork{height:auto;padding-top:56px}
.pg[data-layout=phone] .s-artwork .art-big{flex:none;height:auto;max-height:calc(100vh - 200px);aspect-ratio:1}
.bp-empty{flex:1;display:grid;place-content:center;justify-items:center;text-align:center;gap:14px;color:var(--ink2);font-size:16px;font-weight:550}
.bp-empty>svg.i{width:48px;height:48px;color:var(--ink3)}
.scrub-gap{margin-top:auto}
.volpct{width:44px;text-align:right;font-size:13px;color:var(--ink2);font-weight:600}
.transport button[disabled]{opacity:.3;pointer-events:none}
.player.picked{border-color:rgba(var(--glow),.55);background:rgba(var(--glow),.12)}
.month button.picked:not(.today){background:var(--tile);color:var(--ink);box-shadow:inset 0 0 0 1px var(--stroke-hi)}
.cam .nofeed{position:absolute;inset:0;display:grid;place-items:center;color:rgba(255,255,255,.18)}.cam .nofeed svg.i{width:44px;height:44px}
/* A room's cameras (item 124, 3.7.1): snapshot tiles to pick from, still pictures (no slow zoom) */
/* Announcements' Devices / Rooms (3.7.1): room tiles as on the Rooms page, ticked as a whole */
.seg.ann-view{display:flex;width:-moz-fit-content;width:fit-content;max-width:100%;margin:4px 0 12px}   /* just around its two buttons */
.ann-rooms{margin-top:2px}.ann-rc .row{justify-content:space-between}.ann-rc .ann-box{position:relative;z-index:2}
.ann-rc.sel{outline:2px solid var(--accent);outline-offset:-2px}.ann-rc[disabled]{opacity:.5}
.room-cams{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:12px}
.room-cams .cam{min-height:0!important;aspect-ratio:16/9;width:100%;height:auto!important;grid-column:auto!important;grid-row:auto!important;padding:0;color:inherit;font:inherit}
.room-cams .cam img.feed{width:100%;height:100%;object-fit:cover;animation:none}
.tlist .card-h{min-height:34px}
/* tabs on small screens */
.climate>*,.media>*,.security>*,.cal>*,.tasks>*{min-width:0}
.seg.modes{max-width:100%;overflow-x:auto;scrollbar-width:none}
/* Narrower thermostat cards (portrait, compact): every mode button fits, and setpoints shrink instead of spilling out. */
.pg:not([data-layout=wide]) .tstat .seg.modes{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);width:100%}
.pg:not([data-layout=wide]) .tstat .seg.modes button{padding:0 4px;justify-content:center;gap:4px;min-width:0}
.pg:not([data-layout=wide]) .tstat .sp{min-width:0;padding:6px;gap:2px}
.pg:not([data-layout=wide]) .tstat .sp b{font-size:19px}
.pg:not([data-layout=wide]) .tstat .sp .iconbtn.sm{width:32px;height:32px;flex:none}
.pg:not([data-layout=wide]) :is(.security,.media,.cal){align-items:start}
[data-layout=phone] .climate{grid-template-columns:minmax(0,1fr)}
[data-layout=phone] .navbtn{min-width:0}[data-layout=phone] .navbtn .pill{width:40px}
[data-layout=phone] .page-h .sub{display:none}
:is([data-layout=mini],[data-layout=compact]) .tstat .dial{width:min(230px,100%)}
[data-layout=mini] .tstat .dial{width:min(190px,100%)}
[data-layout=mini] .dial .big{font-size:40px}
/* Thermostats (2.14.5): knobs drag (only they stop the page scrolling), a setpoint about to be sent is underlined, and Phone and Mini fold
   the modes and fan row behind More. The fold is invisible elsewhere. */
.dial .center{pointer-events:none}
.dial .knob{touch-action:none;cursor:grab;outline:none}
.dial .knob:focus-visible{stroke:var(--accent);stroke-width:3;stroke-opacity:.6}
.tstat.wait .sp b,.tstat.wait .dial .lbl{text-decoration:underline dotted;text-underline-offset:4px;text-decoration-thickness:2px}
.tstat .ts-fold{display:contents}
.tstat .ts-more{display:none}
.pg:is([data-layout=phone],[data-layout=mini]) .tstat .ts-more{display:inline-flex;align-self:center;margin-top:10px}
.pg:is([data-layout=phone],[data-layout=mini]) .tstat:not(.open) .ts-fold{display:none}
/* tiny (an Echo Show 5 at 640 × 360): a smaller dial, so the dial, setpoints and More fit on the screen. The bottom of the dial's square is
   empty (the arc stops at 45° below the middle), so the setpoints come up into it. */
.pg[data-tiny] .tstat .dial{width:min(150px,100%);margin-bottom:-22px}
.pg[data-tiny] .dial .big{font-size:32px}
.pg[data-tiny] .dial .act{font-size:10px;margin-bottom:2px}
.pg[data-tiny] .dial .lbl{font-size:11px;margin-top:2px}
.pg[data-tiny] .tstat .ts-more{margin-top:6px}
[data-layout=mini] .bigplayer .art{width:120px;height:120px;border-radius:20px}
:is([data-layout=mini],[data-layout=compact]) .bigplayer h2{font-size:20px}
:is([data-layout=mini],[data-layout=compact]) .bigplayer{min-height:340px}
.pg:not([data-layout=wide]) .bigplayer{min-height:420px}
.player>div span .eq{display:inline-flex;height:11px;vertical-align:-1px}
.cam-stream{position:absolute;inset:0;display:block;pointer-events:none;overflow:hidden}.cam-stream>*{display:block;width:100%;height:100%;--ha-card-border-width:0;--ha-card-border-radius:0}
.cams img.feed{width:100%;height:100%;object-fit:cover;display:block}
.cams[data-n="1"]{grid-template-rows:1fr}
.cams[data-n="2"]{grid-template-rows:1fr 1fr}.cams[data-n="2"] .cam{grid-column:span 2}
.cams[data-n="4"],.cams[data-n="5"]{grid-template-rows:1.3fr 1fr 1fr}
.cams[data-n="4"] .cam:last-child{grid-column:span 2}
.cams[data-n=many]{grid-template-rows:none;grid-auto-rows:minmax(150px,1fr);height:auto;min-height:100%}.cams[data-n=many] .cam:first-child{grid-column:auto}
/* Wide pages are the screen's height and each card scrolls inside itself: so do the cameras, when more than fit (GitHub issue #3). */
.pg[data-layout=wide] .security>.cams[data-n=many]{height:100%;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
/* A set number of columns (3.1.2, GitHub #21): tiles at the camera's 16:9, as many rows as it takes. With the page to itself on a wide
   screen, the tiles are as big as fit both ways (--cc columns, --cr rows), so 9 cameras make a 3×3 that needs no scrolling. */
.cams[data-cols]{grid-template-columns:repeat(var(--cc),minmax(0,1fr));grid-template-rows:none;grid-auto-rows:auto;height:auto;min-height:0;align-content:start}
.cams[data-cols] .cam{grid-column:auto!important;aspect-ratio:16/9;min-height:0;height:auto}
.pg[data-layout=wide] .security>.cams[data-cols]{height:100%;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.pg[data-layout=wide] .security.onlycams{container-type:size}
.pg[data-layout=wide] .security.onlycams>.cams[data-cols]{--cw:min(calc((100cqw - (var(--cc) - 1) * 10px) / var(--cc)),calc((100cqh - (var(--cr) - 1) * 10px) / var(--cr) * 16 / 9));grid-template-columns:repeat(var(--cc),var(--cw));justify-content:center;align-content:center;overflow:hidden}
/* Mini: one column that scrolls. Two cameras side by side across the top, the rest three to a row under them (in this display's order),
   then the locks and the doors and windows. One camera alone is a wide picture of a set height; three are three across. */
.pg[data-layout=mini] .view[data-key=security]{overflow-y:auto;scrollbar-width:none}
.pg[data-layout=mini] .security{grid-template-columns:minmax(0,1fr);height:auto}
.pg[data-layout=mini] .security>.card.scroll{overflow:visible;max-height:none;height:auto;-webkit-mask-image:none;mask-image:none}
.pg[data-layout=mini] .cams{grid-template-columns:repeat(6,minmax(0,1fr));grid-template-rows:none;grid-auto-rows:auto;height:auto;min-height:0;gap:10px}
.pg[data-layout=mini] .cams .cam{grid-column:span 2;aspect-ratio:16/9;min-height:0;height:auto}
.pg[data-layout=mini] .cams:not([data-n="3"]) .cam:nth-child(-n+2){grid-column:span 3}
.pg[data-layout=mini] .cams[data-n="1"] .cam:first-child{grid-column:1/-1;aspect-ratio:auto;height:240px}
.pg[data-tiny] .cams{gap:8px}
.pg[data-tiny] .cams[data-n="1"] .cam:first-child{height:170px}
.security.nocams{grid-template-columns:minmax(0,640px)}
.alarmseg{margin:0 0 14px;width:100%;display:flex}.alarmseg button{flex:1}
.sect-count{display:flex;justify-content:space-between;align-items:baseline}.sect-count span{text-transform:none;letter-spacing:0;font-weight:700;color:var(--warn);font-size:12.5px}
.sec-fold{width:100%;align-items:center;min-height:36px;padding:0;background:none;border:0;font:inherit;font-size:12px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3);text-align:left;cursor:pointer}
.sec-fold b{font:inherit}.sec-fold i{display:flex;align-items:center;gap:8px;font-style:normal}.sec-fold svg.i{width:16px;height:16px}.sec-fold .n{color:var(--ink3)}.sec-fold i .n{font-weight:600}
.sect-btn{display:flex;width:100%;justify-content:space-between;align-items:baseline;text-align:left;background:none;border:0;cursor:pointer;font:inherit}
.sect-btn span{text-transform:none;letter-spacing:0;font-weight:600;color:var(--accent);font-size:12.5px}
.lockrow.opening.ok .ic{color:var(--good);background:color-mix(in srgb,var(--good) 12%,transparent)}
.lockrow.opening.open .ic{color:var(--warn);background:color-mix(in srgb,var(--warn) 20%,transparent)}
.lockrow.opening.open.bad{border-color:color-mix(in srgb,var(--bad) 45%,var(--stroke));background:color-mix(in srgb,var(--bad) 8%,var(--tile))}
.lockrow.opening.open.bad .ic{color:var(--bad);background:color-mix(in srgb,var(--bad) 18%,transparent)}
.lockrow.opening.open span{color:var(--ink)}
.lockrow.opening.unknown .ic{color:var(--ink3,var(--ink2));background:var(--track);opacity:.75}
.lockrow .open-for{margin-left:auto;flex:none;padding:4px 10px;border-radius:999px;font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--warn);background:color-mix(in srgb,var(--warn) 16%,transparent)}
.lockrow.bad .open-for{color:var(--bad);background:color-mix(in srgb,var(--bad) 16%,transparent)}
.cal .page-h .end,.page-h .end{display:flex;gap:8px;align-items:center}
.pg[data-layout=wide] .tasks{grid-template-columns:repeat(var(--n,3),minmax(0,1fr))}
.tadd{display:flex;gap:8px;margin:0 0 8px}.tadd .field{flex:1;min-width:0;height:40px}
.task[disabled]{cursor:default}
.tasks-empty{display:flex;gap:22px;align-items:flex-start;max-width:720px}
.tasks-empty h2{margin:4px 0 8px;font-size:20px}.tasks-empty p{margin:0;color:var(--ink2);line-height:1.5;font-size:14.5px}
/* alarm row is a button that opens Kiosk Satellite's alarms */
button.alarm{width:100%;text-align:left;color:inherit;font:inherit;transition:transform .3s var(--spring),background .2s}
.alarm .go{margin-left:auto;color:var(--ink3);display:grid}.alarm .go svg.i{width:18px;height:18px}
/* shortcuts: edit mode drag-to-move */
.chip.sc-more{height:40px!important;margin:-10px 0;padding:0 14px!important;color:var(--ink)}
.pg[data-layout=mini] .chip.sc-more{height:34px!important;margin:-8px 0 -4px}
.chip.sc-more .i{color:var(--accent)}
.sc-card.editing .shortcuts{margin:-12px;padding:12px}
/* ── shared press-and-hold: what's held sinks in a little (_sink in index.js). A tap doesn't move it, so nothing here uses :active. ── */
.chip[data-hold]:active{transform:none}
/* ── shared press-and-hold: arranging any section (wiggle, drag, hide badge, grip) ── */
.wiggle{animation:wig .32s ease-in-out infinite alternate}
.wiggle:nth-child(2n){animation-delay:-.16s}
/* what wiggles has no blur of its own, nor anything in it (GitHub #17): a blurred backdrop on something turning is redrawn every frame */
.pg .wiggle,.pg .wiggle *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
/* big cards and list rows bob instead of tilting (tilted thin borders shimmer); rows dragged by their grip bob too, so everything being arranged moves */
.cam.wiggle,.rc.wiggle{animation-name:wig-s}
@keyframes wig-s{from{transform:translateY(-1px)}to{transform:translateY(1px)}}
.rail .navbtn.wiggle{animation:wig-d .16s ease-in-out infinite alternate}.rail .navbtn.wiggle:nth-child(2n){animation-delay:-.08s;animation-direction:alternate-reverse}
@keyframes wig-d{from{transform:rotate(-4deg) translateY(-1px)}to{transform:rotate(4deg) translateY(1px)}}
.wiggle.by-grip{animation-name:wig-s}
[data-move]{position:relative;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}
.pg[data-layout] [data-move]:not(.by-grip){touch-action:none}   /* a phone's own tile and button rules would let the page scroll instead */
[data-move].by-grip{touch-action:pan-y;cursor:default}
[data-move] .rm{position:absolute;top:-7px;left:-7px;width:24px;height:24px;border-radius:50%;background:var(--bad);color:#fff;display:grid;place-items:center;z-index:3;box-shadow:0 2px 8px rgba(0,0,0,.4);cursor:pointer}
[data-move] .rm svg.i{width:14px;height:14px;stroke-width:3}
.tile[data-move] .rm,.cam[data-move] .rm,.rc[data-move] .rm{top:7px;left:7px}
.grip{margin-left:auto;width:44px;height:44px;margin-right:-6px;display:grid;place-items:center;color:var(--ink2);touch-action:none;cursor:grab;flex:none}
.grip svg.i{width:22px;height:22px}
.lifting{animation:none!important;scale:1.04;transition:scale .2s var(--spring),box-shadow .2s;z-index:20;box-shadow:0 18px 40px -12px rgba(0,0,0,.6)!important;cursor:grabbing}
.tiles.arranging{overflow-y:auto;max-height:none;padding:8px;margin:-8px}
.arrange-bar{position:absolute;z-index:55;left:50%;bottom:22px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:8px 8px 8px 18px;border-radius:30px;
  background:var(--glass-solid);border:1px solid var(--stroke-hi);box-shadow:0 18px 50px -12px rgba(0,0,0,.6);white-space:nowrap;max-width:calc(100% - 24px)}
.arrange-bar>span{display:flex;align-items:center;gap:10px;min-width:0;overflow:hidden}
.arrange-bar>span svg.i{width:18px;height:18px;color:var(--accent);flex:none}
.arrange-bar b{font-size:14.5px;font-weight:650}
.arrange-bar small{font-size:12.5px;color:var(--ink2);font-weight:550;overflow:hidden;text-overflow:ellipsis}
.arrange-bar .chip{height:38px}
[data-layout=portrait] .arrange-bar,[data-layout=phone] .arrange-bar{bottom:96px}
[data-layout=phone] .arrange-bar small,[data-layout=mini] .arrange-bar small{display:none}
.menu-gap{height:6px}
.menu-id{display:block;margin:12px auto 0;max-width:100%;padding:4px 8px;background:none;border:0;border-radius:8px;font:inherit;font-size:12px;line-height:1.3;color:var(--ink2);text-align:center;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text;cursor:copy}
.row-id{flex:1 1 0;min-width:0;max-width:42%;contain:inline-size;text-align:right;font:400 11px/1.3 ui-monospace,Menlo,Consolas,monospace;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-user-select:text;user-select:text}
.gpick>.row-id{grid-column:2/-1;max-width:none;margin:2px 0 0;text-align:left}.hidden-list .gn>.row-id~button{margin-left:12px}
.pick>span:has(>.row-id){flex:1 1 auto;min-width:0}.pick>span>.row-id{display:block;max-width:none;margin-top:2px;text-align:left;white-space:normal!important;overflow-wrap:anywhere}
.rs-lines .page-row{flex-wrap:wrap}.rs-lines .page-row>.row-id{order:9;flex-basis:100%;max-width:none;margin:0;text-align:left}
[data-layout=phone] .pick,[data-layout=mini] .pick,[data-tiny] .pick,[data-layout=phone] .hidden-list .gn,[data-layout=mini] .hidden-list .gn,[data-tiny] .hidden-list .gn{flex-wrap:wrap}
[data-layout=phone] .pick>.row-id,[data-layout=mini] .pick>.row-id,[data-tiny] .pick>.row-id{order:9;flex-basis:100%;max-width:none;margin:-4px 0 0 50px;text-align:left}
.pg .gpick>.row-id{margin-left:0}
[data-layout=phone] .hidden-list .gn>.row-id,[data-layout=mini] .hidden-list .gn>.row-id,[data-tiny] .hidden-list .gn>.row-id{order:9;flex-basis:100%;max-width:none;margin:-6px 0 0;text-align:left}
[data-layout=portrait] #toasts,[data-layout=phone] #toasts{bottom:96px}
[data-arranging] #toasts{bottom:90px}
[data-arranging][data-layout=portrait] #toasts,[data-arranging][data-layout=phone] #toasts{bottom:164px}
/* upright, with the navigation at the top; the bottom is the default (the other positions are in nav-styles.js) */
[data-dock=top]:is([data-layout=portrait],[data-layout=phone]) .rail{top:14px;bottom:auto}
[data-dock=top]:is([data-layout=portrait],[data-layout=phone]) #view>.view{padding-top:86px;padding-bottom:24px}
[data-dock=top][data-layout=phone] #view>.view{padding-top:68px}
[data-dock=top]:is([data-layout=portrait],[data-layout=phone]) .arrange-bar{bottom:18px}
[data-dock=top]:is([data-layout=portrait],[data-layout=phone]) #toasts{bottom:24px}
[data-dock=top][data-arranging]:is([data-layout=portrait],[data-layout=phone]) #toasts{bottom:90px}
.tools .chip svg.i{width:16px;height:16px}
/* press-and-hold options */
.actions-list{display:flex;flex-direction:column;gap:8px}
.actions-list .gn{width:100%;text-align:left;font:inherit;font-size:15px;font-weight:600;color:inherit;transition:transform .3s var(--spring)}
.gsw-t{display:flex;flex-direction:column;gap:2px;min-width:0}.gsw-t b{font-weight:600}.gsw-t small{font-size:12.5px;font-weight:500;color:var(--ink2)}
.gn.gsw>.switch{flex:none;margin-left:auto}
/* A room card's line: at most two lines; what's open comes first, in Security's colors */
.rc .rc-line{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.rc .rc-line i{font-style:normal}
.rc .rc-open{font-weight:650;white-space:nowrap}.rc .rc-open svg.i{width:1.15em;height:1.15em;vertical-align:-.2em;margin-right:3px}
.rc .rc-open.bad{color:var(--bad)}.rc .rc-open.warn{color:var(--warn)}
.rc .rc-open.tip{font-weight:600;color:var(--ink2);white-space:normal}
.rc .rc-line.icons{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center}.rc .rc-ic{display:inline-flex;align-items:center;gap:3px;white-space:nowrap;font-weight:650}.rc .rc-ic svg.i{width:1.3em;height:1.3em;margin:0;vertical-align:0}.rc .rc-ic i{font-style:normal}
.rs-title .rs-tip{display:block;margin-top:2px;font-size:13px;color:var(--ink2)}.rs-tip svg.i{width:1.1em;height:1.1em;vertical-align:-.2em;margin-right:4px}
/* Appearance → Accent-colored light sliders: lights fill in the accent; the bulb's color stays on its icon and color button */
.pg[data-sliders=accent] .lt{--tglow:var(--glow)!important}
.pg[data-sliders=accent] .tile.lt.on .ic{color:rgb(var(--bulb))}
.pg:not([data-layout=phone]) #sheet-root .sheet.s-camera{width:min(980px,calc(100% - 48px))}.cv{position:relative;display:block;width:100%;aspect-ratio:16/9;max-height:calc(100vh - 230px);margin-top:14px;border-radius:var(--r-lg);overflow:hidden;background:#111;border:1px solid var(--stroke)}.cv .feed{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.cv .nofeed{position:absolute;inset:0;display:grid;place-items:center;color:rgba(255,255,255,.18)}.cv .nofeed svg.i{width:56px;height:56px}.cv::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 60%,rgba(0,0,0,.6));pointer-events:none}.cv .lbl{position:absolute;left:16px;bottom:14px;z-index:2;color:#fff;font-weight:600;font-size:16px}.cv[data-st=offline] .feed,.cv[data-st=offline] .cam-stream{display:none}.cv[data-st=nostream] .cam-stream,.cv[data-st=nolink] .cam-stream{visibility:hidden}.cv-st{position:absolute;z-index:2;top:12px;left:12px;display:flex;align-items:center;gap:7px;height:26px;padding:0 11px;border-radius:13px;background:rgba(0,0,0,.72);color:#fff;font-size:12.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase}.cv-st i{width:9px;height:9px;border-radius:50%;background:var(--st);box-shadow:0 0 0 2px color-mix(in srgb,var(--st) 30%,transparent)}.cv[data-st=live] .cv-st i{animation:cvpulse 1.6s ease-in-out infinite}@keyframes cvpulse{50%{opacity:.35}}[data-st=connecting]{--st:#4da3ff}[data-st=stalled]{--st:#ffb02e}[data-st=nostream]{--st:#b9a4ff}[data-st=nolink]{--st:#ff7a2e}[data-st=offline]{--st:#8d95a3}[data-st=live]{--st:#ff4d4d}.cv-ic{background:color-mix(in srgb,var(--st) 18%,transparent);color:var(--st)}.cv-word{font-weight:600;color:var(--st)}.pg[data-motion=still] .cv[data-st=live] .cv-st i{animation:none}.cv-ptz .sect-t{margin-top:18px}.pg:not([data-layout=phone]):not([data-layout=portrait]) #sheet-root .sheet.s-camera:has(.has-side){width:min(1180px,calc(100% - 48px))}.pg:not([data-layout=phone]):not([data-layout=portrait]) .cv-body.has-side{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,280px);gap:20px;align-items:start}.pg:not([data-layout=phone]):not([data-layout=portrait]) .has-side .cv-side>:first-child>.sect-t:first-child{margin-top:14px}.cv-chips{margin-top:0;padding-top:8px}.cv-chips .chip small{font-weight:500;opacity:.7}.cv-more{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.cv-more:empty{display:none}.cv-track{margin-top:14px}.cv-sc .sect-t{margin-top:18px}.pg:not([data-layout=phone]):not([data-layout=portrait]) .has-side .cv-side .csc-list{grid-template-columns:minmax(0,1fr)}.cv-sc .csc-list{padding-top:8px}.cv-sc .sc{width:100%}.cv-side{min-width:0}.cv-err{display:flex;align-items:center;gap:6px;color:var(--warn)}.cv-err svg.i{width:16px;height:16px;flex:none}
.cam .ts.live{display:flex;align-items:center;gap:6px;letter-spacing:.04em;top:8px;left:8px;right:auto;height:22px;padding:0 9px;border-radius:11px;background:rgba(0,0,0,.72);opacity:1}.cam[data-move] .ts.live{display:none}.cam .ts.live i{width:8px;height:8px;border-radius:50%;background:#ff4d4d;box-shadow:0 0 0 2px rgba(255,77,77,.25)}.pg[data-motion=on]:not([data-sheet]):not([data-clock]) .cam .ts.live i{animation:livedot 1.6s ease-in-out infinite alternate}@keyframes livedot{to{opacity:.3}}
.rename{display:flex;gap:10px}.rename .field{flex:1;min-width:0}
.hint{color:var(--ink2);font-size:13px;margin:10px 2px 0}
.linkbtn{font:inherit;color:var(--accent);background:none;border:0;padding:0;cursor:pointer;font-weight:600}
/* overflow:clip, not hidden: a focused input must never scroll the whole dashboard sideways */
.pg,.pg .ui,.pg .app,.pg main{overflow:clip}
.ct-sw{grid-template-columns:repeat(5,52px);justify-content:start}
/* rows size to their content: never squeeze a 2-line shortcut or a tile's status line */
.sc-card .shortcuts{grid-auto-rows:max-content}
.ha-away{display:flex;align-items:center;gap:8px;width:100%;margin-top:auto;padding:9px 12px;border:1px solid rgba(var(--glow),.45);border-radius:var(--r-md,14px);background:rgba(var(--glow),.14);color:var(--accent);font:inherit;font-size:13px;font-weight:600;text-align:left;cursor:pointer;flex:none}.ha-away>b{flex:none;font-weight:700}
.a-sc .shortcuts+.ha-away{margin-top:10px}
.av-read{display:flex;gap:16px;align-items:stretch;margin-top:16px}.av-read>div{flex:1;display:flex;flex-direction:column;gap:4px;padding:14px 16px;border-radius:var(--r-lg,18px);background:var(--track)}
.av-read small{color:var(--ink2);font-size:13px}.av-read b{font-size:34px;font-weight:700;line-height:1.1}
.av-step{display:flex;align-items:center;justify-content:space-between;gap:10px}.av-step .iconbtn[disabled]{opacity:.35}
.av-note{display:flex;gap:8px;align-items:center;margin:14px 0 0;color:var(--warn)}.av-note svg{width:18px;height:18px;flex:none}
.av-batt{display:flex;align-items:center;gap:12px;margin-top:16px}.av-bar{flex:1;height:10px;border-radius:5px;background:var(--track);overflow:hidden}.av-bar i{display:block;height:100%;background:var(--good)}
.av-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.av-acts{flex-wrap:wrap}
.tile.apl-warn small{color:var(--warn)}
.ic-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:8px;margin-top:16px;max-height:min(46vh,420px);overflow-y:auto;overscroll-behavior:contain}
.ic-pick{display:grid;place-items:center;aspect-ratio:1;border-radius:14px;border:1px solid var(--stroke);background:var(--tile);color:var(--ink);cursor:pointer;padding:0}
.ic-pick svg,.ic-pick ha-icon{width:24px;height:24px;--mdc-icon-size:24px}.ic-pick.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,transparent);color:var(--accent)}
.ic-mdi{display:flex;gap:8px;align-items:center;margin-top:8px}.ic-mdi .search{min-width:0}.ic-mdi ha-icon{--mdc-icon-size:20px;flex:none}
.ha-away svg{width:16px;height:16px;flex:none}
.hac-sheet{display:flex;flex-direction:column;gap:12px}.hac-sheet .hacard{margin:0}
.pg:not([data-layout=phone]) #sheet-root .sheet.s-hacards{width:min(760px,calc(100% - 48px))}
.pg[data-layout=compact] .home.cmp-ha .cmp-left{grid-area:room;display:flex;flex-direction:column;gap:var(--gap,14px);min-height:0}
.pg[data-layout=compact] .home.cmp-ha .cmp-left>.a-room{flex:0 1 auto;max-height:62%;min-height:0}
.pg[data-layout=compact] .home.cmp-ha .cmp-left>.a-hacards{flex:1 1 0;min-height:180px;overflow:auto;display:flex;flex-direction:column;gap:var(--gap,14px)}.ha-away span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* Item 57: every shortcut the same size whatever its name: a 34px icon, 8px, and two 17px lines (cut short after that) make 100px.
   Mini and phone shortcuts are one row each: two 15px lines fit in Mini's 44px. */
.pg:not([data-layout=mini]):not([data-layout=phone]) .sc-card .sc:not(.add){min-height:100px}
.pg:not([data-layout=mini]):not([data-layout=phone]) .sc-card .sc>span:last-child{line-height:17px}
.pg[data-layout=mini] .sc-card .sc>span:last-child{line-height:15px}
.pg[data-layout=compact] .roomcard .tiles{grid-auto-rows:minmax(106px,auto)}
.pg[data-layout=compact] .tile .ic{width:36px;height:36px}
.pg[data-layout=wide] .roomcard .tiles{grid-auto-rows:minmax(118px,168px);flex:1;max-height:360px}
.empty{color:var(--ink2);font-size:14px;padding:6px 2px}

/* first run */
.setup{height:100%;display:grid;place-items:center;overflow:auto;scrollbar-width:none}
.setup .card{width:min(860px,100%);padding:28px}
.setup:has(.twin){align-content:center;gap:14px}
.setup .twin{border:1px solid rgba(var(--glow),.45)}
.setup .twin h2{margin:0;font-size:21px;font-weight:650}
.setup .twin .setup-nav{position:static;margin-top:14px;flex-wrap:wrap}
.setup h1{margin:0;font-size:30px;font-weight:650;letter-spacing:-.03em}
.setup p{margin:6px 0 18px;color:var(--ink2);font-size:15px}
.setup p.setup-warn{display:flex;gap:10px;align-items:flex-start;margin:-6px 0 16px;padding:10px 12px;border-radius:14px;background:color-mix(in srgb,var(--warn) 16%,transparent);color:var(--ink)}
.setup p.setup-warn>svg{flex:none;width:18px;height:18px;margin-top:1px;color:var(--warn)}
.setup .floor-t{font-size:12px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3);margin:16px 0 8px}
.setup .pickrooms{display:flex;flex-wrap:wrap;gap:8px}
.setup .pickrooms .chip{height:44px;padding:0 18px;font-size:14.5px}
.setup .pickrooms .chip.custom{height:auto;min-height:52px;padding:7px 18px;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;text-align:left}
.setup .pickrooms .chip.custom small{font-size:12px;font-weight:500;opacity:.75}
.setup .space-name{display:grid;gap:6px;margin:12px 0 4px;max-width:420px;font-size:13.5px;color:var(--ink2)}
.tile.lk.bad .ic,.tile.op.bad .ic{color:var(--bad)}.tile.lk.ok .ic,.tile.op.ok .ic{color:var(--good)}
.space-kinds{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
.pg .space-kinds .chip[aria-pressed=true]{background:rgba(var(--glow),.2);border-color:rgba(var(--glow),.6);color:var(--accent)}
.setup .chip[aria-pressed=true]{background:rgba(var(--glow),.2);border-color:rgba(var(--glow),.6);color:var(--accent)}
.pg[data-setup] .rail{display:none}
.pg[data-setup] .app{grid-template-columns:minmax(0,1fr)!important}
.pg[data-setup] main{padding:16px!important}
.pg[data-setup] #view>.view{padding-bottom:0;height:100%;min-height:0}
.setup .card{margin:auto}
.dchoices{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.dchoice{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px;min-height:150px;padding:18px 12px 14px;border-radius:var(--r-lg);background:var(--tile);border:1.5px solid var(--stroke-hi);color:var(--ink);font:inherit;text-align:center}
.dchoice:active{background:var(--tile-press)}
.dchoice-wrap{display:flex;flex-direction:column;gap:8px}.dchoice-wrap>.dchoice{flex:1}
.sync-del{align-self:center}.sync-del.ask{color:var(--bad);border-color:currentColor}
.dchoice svg.i{width:40px;height:40px;margin-bottom:8px;color:var(--ink2)}
.dchoice svg.dev{width:100%;max-width:120px;height:72px;margin-bottom:6px;fill:var(--track);stroke:var(--ink2);stroke-width:1.2;stroke-linecap:round}
.dchoices.sizes .dchoice{padding-top:30px}   /* the widest drawings stay clear of the Detected tag */
.dchoice svg.dev text{fill:var(--ink2);stroke:none;font:700 6px var(--font);text-anchor:middle}
.dchoice[aria-pressed=true] svg.dev text{fill:var(--accent)}
.dchoice b{font-size:16px;font-weight:650}
.dchoice .rng{font-size:13.5px;font-weight:600;color:var(--ink2)}
.dchoice small{font-size:12.5px;line-height:1.3;color:var(--ink2)}
.dchoice .tag{position:absolute;top:8px;right:8px;padding:2px 8px;border-radius:9px;background:rgba(var(--glow),.2);color:var(--accent);font-size:11px;font-style:normal;font-weight:600}
.dchoice[aria-pressed=true]{border-color:rgba(var(--glow),.8);background:rgba(var(--glow),.14)}
.dchoice[aria-pressed=true] svg{color:var(--accent);stroke:var(--accent)}
/* the buttons stay in view while a long list of rooms scrolls under them */
.setup-nav{position:sticky;bottom:0;z-index:1;display:flex;gap:8px;margin-top:22px}
.setup .pickrooms~.setup-nav{margin:14px -12px -12px;padding:12px;border-radius:24px;background:var(--glass-solid)}
.setup-nav .chip{height:44px;padding:0 18px;font-size:14.5px}
.setup-nav .go{margin-left:auto;min-width:96px;max-width:100%;justify-content:center;overflow:hidden}
.setup-nav:has(.go-t){flex-wrap:wrap}   /* 3.8.1: a long Sync with <name> takes a row of its own rather than lose the name */
.setup-nav .go-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}   /* 3.8.1: Sync with <name> on a narrow screen */
.setup-nav .go[disabled]{opacity:.4;pointer-events:none}
/* Quick Setup: the presets, and the review's on/off chips (a check or a plus says which, beside the color) */
.dchoices.presets{grid-template-columns:repeat(4,minmax(0,1fr))}
.pg[data-layout=portrait] .dchoices.presets{grid-template-columns:1fr 1fr}
.quick~.setup-nav{margin:14px -12px -12px;padding:12px;border-radius:24px;background:var(--glass-solid)}
.q-h{display:flex;align-items:center;gap:4px 10px;flex-wrap:wrap;min-height:44px;margin:18px 0 4px}
.q-h:first-child{margin-top:0}
.q-h h2{margin:0;font-size:18px;font-weight:650}
.q-h>span,.q-sub{font-size:13.5px;color:var(--ink2)}
.setup .qall{height:44px;padding:0 16px;font-size:13.5px}
.q-h .qall{margin-left:auto}
.setup .pickrooms .qt{padding:0 12px 0 16px;gap:8px;max-width:100%}
.qt>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.qt svg.i{flex:none;width:18px;height:18px}
.qt[aria-pressed=false]{color:var(--ink2)}
.qt.own small{font-size:12px;color:var(--ink2)}
.q-note{display:flex;gap:10px;align-items:flex-start;margin-top:12px;padding:10px 14px;border-radius:16px;background:var(--tile);font-size:13.5px;color:var(--ink2)}
.q-note svg.i{flex:none;width:18px;height:18px;color:var(--warn)}
.q-group{margin-bottom:8px}
.q-group .page-row{width:100%;padding:6px 14px;border:0}
.q-group .page-row svg.i{flex:none;width:18px;height:18px;color:var(--ink2)}
.q-items{padding:10px 0 8px}
.q-items .qall{margin-top:8px}
/* a phone has no bar to clear during setup, and its smaller chips are for pages, not questions */
.pg[data-setup][data-layout=phone] #view>.view{padding-bottom:var(--sab)}
.pg[data-layout=phone] .setup .chip{height:44px}
/* short screens (Echo Show 5) and phones: the question fits with less around it */
.pg[data-setup]:is([data-layout=mini],[data-layout=phone]) main{padding:8px!important}
.pg:is([data-layout=mini],[data-layout=phone]) .setup .card{padding:16px}
.pg:is([data-layout=mini],[data-layout=phone]) .setup h1{font-size:22px}
.pg:is([data-layout=mini],[data-layout=phone]) .setup p{font-size:13.5px;margin:4px 0 12px}
.pg[data-layout=mini] .dchoice{min-height:0;padding:12px 8px 10px}
.pg[data-layout=mini] .dchoices.sizes .dchoice{padding-top:26px}
.pg[data-layout=mini] .dchoice svg.i{width:30px;height:30px;margin-bottom:4px}
.pg[data-layout=mini] .dchoice svg.dev{height:52px;margin-bottom:2px}
.pg[data-layout=mini] .dchoices+.setup-nav{margin-top:12px}
.pg[data-layout=phone] .dchoices{grid-template-columns:1fr}
.pg:is([data-layout=portrait],[data-layout=phone]) .dchoices.sizes{grid-template-columns:1fr 1fr}
.pg[data-layout=phone] .dchoice{min-height:0}

/* Default spacing from the device profile (densityFor in core/device.js). Standard, the usual case, has no rules. */
.pg[data-density=tight]{--gap:10px}
.pg[data-density=tight] .view .card{padding:14px}
.pg[data-density=tight] .roomcard .tiles{gap:8px!important}
.pg[data-density=roomy]{--gap:18px}
.pg[data-density=roomy] .view .card{padding:24px}
.pg[data-density=roomy] .roomcard .tiles{gap:14px!important}
.pg[data-density=roomy] .roomcard .tile{min-height:84px}

/* Home's Status card: the chevron's tap area is 44px, set into the card's padding so the title row stays its usual height */
.st-h .fold{flex:none;display:grid;place-items:center;width:44px;height:44px;margin:-12px -10px -12px auto;border-radius:14px;color:var(--ink2)}
.st-h .fold:active{background:var(--tile-press)}
.st-ok{flex:none;display:inline-flex;align-items:center;gap:4px;min-height:30px;margin:-6px 0 -6px auto;padding:0 9px 0 7px;border-radius:15px;background:color-mix(in srgb,var(--good) 16%,transparent);color:var(--good);font:inherit;font-size:12.5px;font-weight:600;white-space:nowrap}
.st-ok svg.i{width:16px;height:16px;stroke-width:2.2}
.st-ok:active{background:color-mix(in srgb,var(--good) 26%,transparent)}
.st-ok+.fold{margin-left:0}
.st-h:has(>.st-ok){container-type:inline-size}
.st-h:has(>.st-ok) h3{flex:none;white-space:nowrap}
@container (max-width:300px){.st-ok{padding:0 7px}.st-ok>span{display:none}}   /* a narrow card: the shield alone (its label still says All secure) */
.st-h:has(>.st-ok) .sub{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.home .folded .card-h{margin-bottom:0}
.fold-n{display:grid;place-items:center;min-width:24px;height:24px;padding:0 7px;border-radius:12px;background:var(--accent);color:var(--accent-ink);font-size:13.5px;font-weight:750}
.fold-n[hidden]{display:none}
.chip.lit{color:var(--accent);border-color:rgba(var(--glow),.55);background:rgba(var(--glow),.14)}
.sheet-h .end{display:flex;gap:8px;align-items:center;flex:none}
.pg[data-layout=mini] .bigplayer .groups{gap:6px}
.pg[data-layout=mini] .bigplayer .groups .chip{height:34px;padding:0 8px;font-size:12px;gap:4px}
.pg[data-layout=mini] .bigplayer .groups .pc{max-width:80px}
/* Settings → Pages: each row with a grip that moves it in the dock */
.pg-row{display:flex;align-items:center;gap:4px;border-radius:16px}
.pg-row .page-row{flex:1;min-width:0}
.pg-row .grip{margin:0 0 0 -6px;background:none;border:0;border-radius:12px;padding:0}
.pg-row.off .page-row>:is(.ic,b){opacity:.55}
.pg[data-layout] .pg-row .grip{touch-action:none}   /* a phone's buttons otherwise let the page scroll */
.pg-row.lifting{background:var(--glass-solid);scale:1.01}
.pg-order+.pg-row{margin-top:6px}
.set-note .i{width:16px;height:16px;vertical-align:-3px}
.gpick{display:grid;grid-template-columns:38px minmax(0,1fr) 28px;align-content:start;cursor:pointer}
.gpick.self{cursor:default}
.gpick>.vrow{grid-column:1/-1}
.a-people{grid-area:people;flex:none}
.a-shades{grid-area:shades;flex:none}
.a-energy{grid-area:energy;flex:none}
/* 2.42.0: Speakers & TVs, a camera and Sports scores, each a Home card of its own. Theme colors only; nothing moves. */
.a-media{grid-area:media;flex:none}
.a-media>.home-media>.np:first-child{margin-top:4px}
.a-camera{grid-area:camera;flex:none}.a-hacards{grid-area:hacards;flex:none}.a-ha{flex:none}
.a-camera .card-h{margin-bottom:10px}
.cam.hcam{display:block;width:100%;aspect-ratio:16/9;max-height:340px;padding:0;cursor:pointer;color:inherit;font:inherit}
.cam.hcam .feed{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.a-sports{grid-area:sports;flex:none}
.sp-list{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.sp-row{display:flex;flex-direction:column;gap:6px;width:100%;padding:10px 12px;border-radius:var(--r-md);border:1px solid var(--stroke);background:var(--tile);color:inherit;font:inherit;text-align:left;cursor:pointer}
.sp-row.sp-now{border-color:rgba(255,77,77,.4)}
.sp-line{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px}
.sp-side{display:flex;align-items:center;gap:8px;min-width:0}
.sp-side:last-child{flex-direction:row-reverse}
.sp-side b{font-size:15px;font-weight:650;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp-side.lost{opacity:.55}
.sp-logo{flex:none;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:var(--track)}
.sp-logo img{width:100%;height:100%;object-fit:contain}
.sp-logo.none{width:12px;height:12px;margin:0 4px;background:var(--c,var(--ink3))}
.sp-logo.none img{display:none}
.sp-score{display:flex;align-items:baseline;gap:6px;font-size:24px;font-weight:650;letter-spacing:-.02em;line-height:1}
.sp-score i{font-style:normal;font-weight:400;color:var(--ink3)}
.sp-vs{font-size:12px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:var(--ink3)}
.sp-st{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;font-size:12.5px;font-weight:550;color:var(--ink2);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp-st em{font-style:normal;color:var(--ink3)}.sp-st em::before{content:'·';margin-right:6px}
.sp-line.wr-line{display:flex;justify-content:center}.wr-line .sp-side{flex:0 1 auto;flex-direction:row}
.sp-dot{flex:none;width:8px;height:8px;border-radius:50%;background:#ff4d4d;box-shadow:0 0 0 2px rgba(255,77,77,.25)}
.a-energy .card-h{margin-bottom:8px}
.en-now{display:flex;align-items:baseline;gap:6px;background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer;text-align:left}
.en-now b{font-size:30px;font-weight:650;letter-spacing:-.02em;line-height:1}
.en-now span{font-size:15px;font-weight:600;color:var(--ink3)}
.en-body{display:flex;align-items:flex-end;gap:16px}.en-left{flex:none;min-width:0}.en-plot{flex:1;min-width:0}
.en-by{display:flex;flex-direction:column;gap:3px;margin-top:6px;font-size:12.5px;color:var(--ink2)}
.en-by span{display:inline-flex;align-items:center;gap:5px}.en-by svg.i{width:15px;height:15px}
.en-graph{display:block;width:100%;height:52px;overflow:visible}
.en-line{fill:none;stroke:var(--accent);stroke-width:2;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.en-area{fill:var(--accent);opacity:.14}
.en-axis{display:flex;justify-content:space-between;margin-top:4px;font-size:11px;font-weight:550;color:var(--ink3)}
.csc-side{display:flex;flex-direction:column;gap:var(--gap);min-height:0;min-width:0}
.csc-side>.card.scroll{flex:1;min-height:0}
.csc{flex:none}
.csc .card-h{margin-bottom:10px}
.csc-list{grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}
.csc .sc{flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;min-height:52px;padding:8px 10px 8px 8px;font-size:13.5px}
.csc .sc .ic{width:34px;height:34px;border-radius:11px}
/* A light's effect, preset or color as a shortcut (item 55): the light's name on one line, the setting under it, so neither cuts the other off */
.sc>span.fx-l{display:block;min-width:0;max-width:100%}.sc .fx-l>b,.sc .fx-l>small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sc .fx-l>b{font-weight:inherit}
.csc .sc>span:last-child{min-width:0}.csc .sc b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.csc .sc small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg:is([data-layout=portrait],[data-layout=compact],[data-layout=mini]) .climate>.csc-side{grid-column:1/-1}
.a-shades .tiles{grid-auto-rows:104px}
/* Item 57: the name on one line and the status on one, so neither runs past the tile's bottom edge */
.a-shades .tile b{margin-top:6px}
.a-shades .tile>span:last-child{min-width:0}
.a-shades .tile :is(b,small){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.st-h .end+.fold{margin-left:2px}
.a-shades .card-h .sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
/* Weather & climate: outside and inside as two matching tiles. Each shows what it is and its icon, the temperature, then two lines. */
.a-glance{grid-area:glance;flex:none}
.pg[data-layout] .view .a-glance{padding:12px}
/* Portrait: the card is as tall as the clock card beside it; the Outside and Inside tiles fill it instead of leaving a gap (3.0.0). */
.pg[data-layout=portrait] .view .a-glance{display:flex;flex-direction:column}.pg[data-layout=portrait] .view .a-glance>.gtiles{flex:1}
.gtiles{display:flex;gap:10px}
.a-glance .alarm{margin-top:10px}
.gt{--c:var(--cool);flex:1 1 0;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"l i" "t t" "d d";align-items:center;align-content:space-between;gap:0 6px;padding:13px 14px 14px;border-radius:20px;border:1px solid var(--stroke);text-align:left;color:inherit;font:inherit;background:linear-gradient(155deg,color-mix(in srgb,var(--c) 17%,transparent),transparent 70%),var(--tile)}
.gt.in{--c:var(--accent)}
.gl{grid-area:l;font-size:13px;font-weight:600;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gi,.gi>span,.gi .dual{display:flex;align-items:center}
.gi{grid-area:i;height:26px}.gi svg.i{width:26px;height:26px;stroke-width:1.5}.gi .dual svg.i{width:20px;height:20px}
.gi .h{color:var(--heat)}.gi .c{color:var(--cool)}.gi .dim{opacity:.45}
.gv{grid-area:t;font-size:44px;font-weight:300;letter-spacing:-.03em;line-height:1;margin:10px 0 9px}
.gd{grid-area:d;min-width:0;font-size:13px;line-height:1.45;color:var(--ink2)}
.gd>*{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gd>b{color:var(--ink);font-weight:600}
.pg:not([data-layout=phone]) .gdo{display:none}   /* a narrow tile: the lit flame or snowflake says it */
.pg:is([data-layout=wide],[data-layout=compact]) .gt{padding:11px 12px 12px;border-radius:18px}
.pg:is([data-layout=wide],[data-layout=compact]) .gv{font-size:38px;margin:7px 0}
.pg[data-layout=compact] .gv{font-size:30px;margin:4px 0}
/* Mini: one strip beside the clock: a small Outside or Inside above the icon and temperature */
.pg[data-layout=mini] .view .a-glance{padding:6px;display:flex}
.pg[data-layout=mini] .gtiles{flex:1;gap:6px}
.pg[data-layout=mini] .gt{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:0 8px;padding:2px 8px;border-radius:14px}
.pg[data-layout=mini] .gl{flex:0 0 100%;text-align:center;font-size:11px;line-height:12px}
.pg[data-layout=mini] .gi{height:22px}
.pg[data-layout=mini] .gd{display:none}
.pg[data-layout=mini] .gv{order:2;font-size:22px;font-weight:400;margin:0}
.pg[data-layout=mini] .gi svg.i{width:22px;height:22px}.pg[data-layout=mini] .gi .dual svg.i{width:15px;height:15px}
.pg[data-layout=mini] .hero{min-width:0}.pg[data-layout=mini] .hero-sub{min-width:0}.pg[data-layout=mini] .date{overflow:hidden;text-overflow:ellipsis}
/* the menu that chooses a tile's source */
.src-list{display:flex;flex-direction:column;gap:8px}.src-list .sect-t{margin:10px 2px 0}
.src-list .pick{width:100%;color:inherit;font:inherit;cursor:pointer}
.src-acts{margin:0 0 14px}
.pg:is([data-layout=compact],[data-layout=mini]) .a-people{display:none!important}
/* no shortcuts yet: one wide button */
.sc.add.first{grid-column:1/-1;flex-direction:row;gap:8px;min-height:72px;font-size:16px;font-weight:650;color:var(--ink)}
.sc.add.first .i{width:20px;height:20px;color:var(--accent)}
:is(.a-agenda,.sc-card).folded{min-height:0!important}
.pg[data-layout=portrait] :is(.a-agenda,.sc-card).folded{align-self:start}   /* two share a row there */
.roomcard.folded{flex:none}
/* An arrangement of one's own (Home layout, landscape): any cards can share a column, so each keeps a usable height and a full column scrolls. */
.home.own .col{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;margin:-12px;padding:12px}
.home.own .col>.card{flex-shrink:0!important}
/* 2.42.0: with more cards, a standard wide column scrolls too once it's full, instead of drawing one card over another. Shortcuts and the room still give up their space first. */
.pg[data-layout=wide] .home:not(.own) .col{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;margin:-12px;padding:12px}
/* GitHub #54: Chrome lets no wheel past a box with overflow:auto and overscroll-behavior:contain, even one with nothing to scroll, so over a card the mouse moved nothing and only the gaps scrolled Home Assistant's page. With a mouse, a page's boxes hand the wheel on; touch screens (no pull-to-refresh behind a list) and popups keep it. */
@media (hover:hover) and (pointer:fine){.pg #view,.pg #view *{overscroll-behavior:auto!important}}
.pg[data-layout=wide] .home .col>.a-status{flex-shrink:0}
/* Classic's chores and to-do cards (3.2.0): at most 360px each, scrolling inside; the room card keeps its full height beside them, and the column scrolls */
.pg[data-layout=wide] .home .col:has(>.h-fam)>:not(.h-fam){flex-shrink:0}.pg[data-layout=wide] .home .col:has(>.h-fam)>.a-room{flex:1 0 auto}.pg[data-layout=wide] .home .col>.h-fam{flex:0 0 auto;max-height:360px}
.home.own .roomcard:not(.folded){min-height:330px}
.home.own .a-agenda:not(.folded){min-height:220px}
.home.own .a-sc:not(.folded,.none){min-height:230px}
/* Arranging Home: cards as equal blocks in their columns */
.homearr{display:flex;flex-direction:column}
.hcols{flex:1;min-height:0;display:grid;gap:var(--gap);padding-bottom:84px}
.hcols[data-n="3"]{grid-template-columns:repeat(3,minmax(0,1fr))}
.hcols[data-n="2"]{grid-template-columns:repeat(2,minmax(0,1fr))}
.hcols[data-n="4"]{grid-template-columns:repeat(4,minmax(0,1fr))}
.pg[data-layout=wide] .hcols{overflow-y:auto;scrollbar-width:none;margin:0 -10px;padding:10px 10px 84px}
.pg:not([data-layout=wide]) .homearr{height:auto;min-height:100%}
.pg:not([data-layout=wide]) .hcols{flex:1 0 auto}
.pg[data-layout=mini] .hcard{height:60px;gap:8px;padding:0 10px}
.pg[data-layout=mini] .hcard .ic{width:34px;height:34px}
.pg[data-layout=mini] .hcard b{font-size:13.5px}
/* A page in an arrangement of its own (pagegrid.js). Landscape tablets: columns as tall as the page, each scrolling if its blocks don't fit. Elsewhere the page scrolls. */
.pgrid{display:grid;gap:var(--gap);align-items:start}
.pcol{display:flex;flex-direction:column;gap:var(--gap);min-width:0}
.pcol.full{grid-column:1/-1}
.pgrid.floors .floor{margin-bottom:6px}
.pg .pgrid .month{max-width:470px;margin-inline:auto;width:100%}
.pg[data-layout=wide] .pgrid:not(.floors){align-items:stretch;grid-template-rows:minmax(0,1fr)}
.pg[data-layout=wide] .pgrid:not(.floors)>.pcol{min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;margin:-12px;padding:12px}
.pg[data-layout=wide] .pgrid .pcol>.card{flex:1 0 auto}
.pg[data-layout=wide] .pgrid .pcol>.card.scroll{flex:1 1 auto;height:auto;min-height:130px}   /* a short list stays short beside something that can use the room */
.pg[data-layout=wide] .pgrid .pcol>.card.scroll:is(:has(~.cams),.cams~*){flex-grow:0;-webkit-mask-image:none}
.pg[data-layout=wide] .pgrid .pcol>.cams{flex:1 0 330px;height:auto}
.pg[data-layout=wide] .pgrid .pcol>.bigplayer{min-height:440px}
.pg[data-layout=wide] .pgrid .tstat:not(:only-child) .dial{width:min(210px,100%)}
.pg[data-layout=wide] .pgrid .tstat:not(:only-child) .dial .big{font-size:42px}
.sec-hero:not(:first-child){margin-top:20px}
.sec-hfold{margin-left:auto;flex:none;align-self:center;width:36px;height:36px;margin-right:-10px;background:none!important;border:0!important;box-shadow:none!important;color:var(--ink3)}.sec-hfold svg.i{width:16px;height:16px}   /* the lists' own chevron (.sec-fold) */
.sec-all{display:flex;margin:8px 0 0 auto}   /* GitHub #62: Close all under Shutters */
.sec-protect{width:100%;justify-content:center;margin:0 0 14px}
.sec-pnote{display:flex;align-items:center;gap:6px;margin:-6px 0 12px;font-size:13px;color:var(--ink2)}.sec-pnote svg.i{width:15px;height:15px;flex:none;color:var(--warn)}.sec-pset{margin:-4px 0 14px}.sec-protect[disabled]{opacity:.6}.sec-protect svg.i{width:18px;height:18px}   /* Protect This House (3.1.0) */
.sec-hero:last-child{margin-bottom:0}   /* collapsed: only the shield line */
.alerts-v .pgrid{flex:1;min-height:0}
.hs-top{flex:none;margin-bottom:var(--gap)}
.hcols[data-n="1"]{width:min(560px,100%);margin:0 auto}
.hcol{display:flex;flex-direction:column;gap:12px;padding:12px;border-radius:var(--r-xl);border:1.5px dashed var(--stroke-hi);min-height:120px}
.hcard{display:flex;align-items:center;gap:14px;height:86px;flex:none;padding:0 16px;border-radius:var(--r-lg);background:var(--glass-solid);border:1px solid var(--stroke-hi)}
.hcard.wiggle{animation-name:wig-s}
.hcard .ic{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;flex:none;background:rgba(var(--glow),.16);color:var(--accent)}
.hcard b{font-size:16px;font-weight:650;min-width:0;overflow:hidden;text-overflow:ellipsis}
.hcard .gp{margin-left:auto;color:var(--ink3);display:grid}
.pg:is([data-layout=portrait],[data-layout=phone]) .hcols{padding-bottom:70px}
.row-end{display:flex;gap:8px;flex:none}
/* Media: shuffle and repeat beside the transport, a position bar to drag, and volume in the list */
.transport{align-items:flex-start}
.transport>.iconbtn{margin-top:11px}
.mode{display:grid;justify-items:center;gap:5px;width:76px;margin-top:11px;color:var(--ink2);background:none;border:0;font:inherit}
.mode small{font-size:11.5px;font-weight:600;white-space:nowrap}
.mode.on{color:var(--accent)}
.mode.on .iconbtn{background:rgba(var(--glow),.22);color:var(--accent);box-shadow:inset 0 0 0 1.5px var(--accent)}
.mode:active .iconbtn{transform:scale(.9)}
.groups .pc{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bigplayer{overflow:clip} /* its blurred artwork is larger than the card: hidden would still let focus scroll it */
/* Now playing, centered (3.10.0, item 138): the Media page's large player and the player popup put the artwork on top, then the
   title, the buttons, position, transport and volume, all centered. Mini (and tiny) keep the artwork beside the title, so the
   transport stays on a 480px screen. */
.pg:not([data-layout=mini]) .bp-top{flex-direction:column;align-items:center;text-align:center;gap:18px}
.pg:not([data-layout=mini]) .bp-top .meta{width:100%;padding-bottom:0;display:flex;flex-direction:column;align-items:center}
.pg:not([data-layout=mini]) .bp-top .meta .eyebrow,.pg:not([data-layout=mini]) .bigplayer>.eyebrow{align-self:center}
.pg:not([data-layout=mini]) .bigplayer h2{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;max-width:100%}
.pg:not([data-layout=mini]) .bigplayer .groups{justify-content:center}
.pg:not([data-layout=mini]) .bigplayer .scrub{padding-top:18px}
.pg[data-layout=wide] .bigplayer .art{width:clamp(160px,calc(100vh - 560px),300px);height:clamp(160px,calc(100vh - 560px),300px)} /* wide fills the screen's height: shorter screens get smaller artwork, so the volume stays in the card */
.pg[data-layout=wide] .bigplayer.bp-fit .art{width:var(--bp-art);height:var(--bp-art)} /* 5.0.3: fitBigPlayer() measures what's left, the News Feed and the browser's bars included */
.pg:is([data-layout=compact],[data-layout=portrait]) .bigplayer .art{width:220px;height:220px;border-radius:24px}
.pg:not([data-layout=mini]) .sheet.s-player.sp-fit .bigplayer .art{width:var(--sp-art);height:var(--sp-art);aspect-ratio:auto;flex:none} /* 3.10.1: fitPlayerSheet() sizes the popup's artwork so it never scrolls */
.player{cursor:pointer}
.player>.vrow{grid-column:2/-1;margin-top:-6px}
.player>.vrow .chip{height:38px}
.mpick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.pg[data-layout=phone] .mpick{grid-template-columns:minmax(0,1fr)}
.pg[data-layout=phone] .transport{gap:8px}
.pg[data-layout=phone] .mode{width:66px}

/* settings */
/* The list of sections: the whole page on narrow screens, the left side on wide ones. */
.set-list{display:grid;grid-auto-rows:max-content;grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr));gap:var(--gap);align-items:start}
.set-group.card{padding:14px 10px 8px}
/* The search and its results span the page; the groups are the list's own grid items, so they share its gap and columns. */
.set-list>:is(.set-search,[data-set-results]){grid-column:1/-1}
[data-set-results]:not([hidden]){display:grid;gap:var(--gap)}
[data-set-groups]:not([hidden]){display:contents}
.set-search{margin:0 0 12px}.set-hit{animation:sethit 1.8s ease-out}@keyframes sethit{0%,40%{background:rgba(var(--glow),.22)}100%{background:transparent}}
.set-group .sect-t{margin:0 10px 6px}
/* A "Good to know" card: a plain list, each point a bold lead-in; its links sit under the point they belong to. */
.set-info{margin:2px 0 4px;padding-left:20px;display:grid;gap:10px;font-size:14px;line-height:1.45;color:var(--ink2)}.set-info li::marker{color:var(--ink3)}.set-info b{color:var(--ink);font-weight:600}.set-info .set-links{margin:8px 0 0}
.set-links{display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 10px}.set-links a{text-decoration:none}.set-links a.chip{color:inherit}
/* About: GitHub's buttons beside its description (the description wraps first), and Ko-fi's and Patreon's own-style buttons, centered */
.pg .gh-row{flex-wrap:nowrap}.pg .gh-row>div:first-child{flex:1 1 0;min-width:0}.gh-links{margin:0;flex-wrap:nowrap;gap:6px}.gh-links .chip{padding:0 12px;gap:6px}
.sup-links{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin:8px 0 12px}
.sup-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-width:230px;height:48px;padding:0 22px;border-radius:12px;font-size:15px;font-weight:700;letter-spacing:0;text-transform:none;text-decoration:none;box-shadow:0 2px 6px rgba(0,0,0,.25);transition:opacity .2s}
.sup-btn:active{opacity:.85}.sup-btn svg{width:24px;height:24px;flex:none}
.sup-btn.kofi{background:#72a5f2;color:#202020}.sup-btn.patreon{background:#000;color:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25),inset 0 0 0 1px rgba(255,255,255,.2)}
.set-link{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:7px 10px;border-radius:16px;color:var(--ink);text-align:left;font:inherit}
.set-link:active{background:var(--tile-press)}
.set-link .ic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--track);color:var(--ink2)}
.set-link .ic svg.i{width:19px;height:19px}
.set-link .t{flex:1;min-width:0}
.set-link b{display:block;font-size:15px;font-weight:600}
.set-link small{display:block;margin-top:1px;font-size:12.5px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.set-link .go{flex:none;display:grid;color:var(--ink3)}.set-link .go svg.i{width:18px;height:18px}
.set-link[aria-current=page]{background:var(--tile)}
.set-link[aria-current=page] .ic{background:rgba(var(--glow),.2);color:var(--accent)}
.set-h.page-h{align-items:center;gap:12px}
.set-h .iconbtn{flex:none}
:is(.set-h h1,.set-title){outline:0}
.settings-v:not(.split)>.set-col{max-width:820px}
.settings-v.split{display:flex;flex-direction:column;overflow:hidden;padding-bottom:0}
.split>.page-h{flex:none}
.set-split{flex:1;min-height:0;display:grid;grid-template-columns:minmax(290px,330px) minmax(0,1fr);gap:var(--gap)}
.split .set-list{grid-template-columns:minmax(0,1fr)}
.split .set-list,.set-pane{min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding-bottom:20px;align-content:start}
.set-pane .set-col{max-width:860px}
/* item 156: a pane 1200 px or wider (desktops) shows the section's cards in two columns instead of one 860 px column; a card never splits */
.set-pane{container-type:inline-size}
@container (min-width:1200px){.set-pane .set-col{display:block;columns:2;column-gap:var(--gap);max-width:none}.set-pane .set-col>*{break-inside:avoid;margin:0 0 var(--gap)}.set-pane .set-col>.set-sect{break-after:avoid}}
/* item 156: short screens (under 820 px tall, Mini too): a smaller head, tighter rows and cards, so more of each section fits */
@media (max-height:820px){.pg:not([data-layout=phone]) .settings-v .page-h{margin:0 4px 10px}.pg:not([data-layout=phone]) .settings-v .page-h h1{font-size:26px}
.pg:not([data-layout=phone]) .set-title{margin:0 6px 8px;font-size:19px}
.pg:not([data-layout=phone]) .settings-v .set-col{gap:10px}.pg:not([data-layout=phone]) .settings-v .card{padding:14px}
.pg:not([data-layout=phone]) .settings-v .set-row{padding:9px 0}.pg:not([data-layout=phone]) .settings-v .page-row{min-height:42px;padding-top:3px;padding-bottom:3px}.pg:not([data-layout=phone]) .settings-v .page-list{gap:4px}.pg:not([data-layout=phone]) .settings-v .pg-row{margin-top:4px}.pg:not([data-layout=phone]) .settings-v .set-search{margin-bottom:8px}}
.set-title{margin:4px 6px 14px;font-size:22px;font-weight:650;letter-spacing:-.02em;line-height:1.1}
.set-note{margin:10px 4px 2px;font-size:13px;line-height:1.4;color:var(--ink2)}
.card-h+.set-note{margin:-4px 0 12px}
.set-row.sub-row,.hc-opts{margin-left:6px;padding-left:14px;border-left:2px solid var(--stroke)}   /* a switch's own options, shown while it's on; .hc-opts: a Home card's, in Cards on Home */
.set-val{margin-left:auto;font-size:14.5px;font-weight:600}
.settings-v .page-row{width:100%}
.settings-v .card-h{flex-wrap:wrap;gap:2px 10px}.settings-v .card-h h3{white-space:nowrap}
.set-col .card>.set-row:first-child,.set-col .card-h+.set-row{border-top:0;padding-top:0}
.set-col .card>.set-row:last-child{padding-bottom:0}
.set-col .card-h+.set-row{padding-top:2px}
.set-row.inline{flex-wrap:nowrap}.set-row.inline>div:first-child{min-width:0}
.set-row.ce-allday{border-top:0}   /* 3.7.1: no line under the calendar choices in New event */
.sched-rule{margin:4px 0 10px;padding:2px 0 10px 14px;border-left:2px solid var(--stroke)}.sched-rule.on{border-left-color:var(--accent)}   /* Theme schedule: one rule; today's has the accent */
.sched-tools{display:flex;gap:6px;flex:none}.sched-tools .chip{width:40px;padding:0;justify-content:center}.sched-tools .chip:disabled{opacity:.35}
.sched-tools.txt{flex-wrap:wrap;justify-content:flex-end}.sched-tools.txt .chip{width:auto;padding:0 14px;white-space:nowrap}
.sched-edit{display:flex;flex-direction:column;gap:8px}
.sched-end{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.sched-end>span{font-size:13.5px;color:var(--ink2)}.sched-end>span:first-child{min-width:44px}.sched-end .field{min-width:0;padding-left:12px}
.settings-v .seg button{height:40px}.settings-v .swatches button{width:40px;height:40px}
.settings-v .backup-list b{color:var(--ink);font-size:14.5px}
.page-list.cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(250px,100%),1fr))}
.page-list.cols .page-row{min-width:0}.page-row>b:first-child{padding-left:6px}
.page-list.cols b{min-width:0;overflow:hidden;text-overflow:ellipsis}
.empty .chip{margin:10px 4px 0;vertical-align:middle}
/* Find a Device, and rows with a second line */
.find-box{margin:12px 0 14px}.sheet .seg+.players-pick{margin-top:12px}.pick.say .t small{white-space:normal;overflow:visible;-webkit-line-clamp:none;display:block;line-height:1.35}
.place-ha{margin-bottom:12px}.find-dev{margin-top:10px}.find-dev .players-pick{max-height:none;overflow:visible}
.find-list .pick .st{background:none;color:var(--ink3)}.find-list .find-on .st{color:var(--good)}.find-list .find-add .st{color:var(--accent)}
.find-why{margin-top:0}.find-often{margin:2px 0 4px}
/* 191: Find a Device fills the pane, and its results are one- or two-line rows, several across on a wide screen */
#sheet-root .bug-pre{white-space:pre-wrap;word-break:break-word;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;background:var(--track);border-radius:12px;padding:12px 14px;margin:0 0 12px;max-height:50vh;overflow:auto;user-select:text}
.set-pane .set-col.set-wide{max-width:none;columns:auto}
.find-list .players-pick{grid-template-columns:repeat(auto-fill,minmax(min(100%,380px),1fr));max-height:none;overflow:visible;gap:6px}
.find-list .pick.find-row{min-height:0;padding:8px 10px;gap:10px;border-radius:14px}
.find-list .find-row .ic{width:30px;height:30px;flex:none}
.find-list .find-row .t{min-width:0}
.find-list .find-row .find-l1{display:flex;align-items:baseline;gap:8px;min-width:0}
.find-list .find-row .find-l1 b{flex:none;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.find-list .find-row .find-l1 .row-id{flex:1 1 auto;min-width:0;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.find-list .find-row .t small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.find-fullid{display:block;width:100%;margin:14px 0 6px;padding:14px;font-size:15px;background:var(--track);border-radius:12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink);text-align:left;word-break:break-all;white-space:normal}
.find-by{margin:0 0 10px}.find-by>[data-v=""]{flex:0 0 44px}.find-bh{display:flex;align-items:center;gap:8px;width:100%;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;min-height:40px;padding:0}.find-bh .n{margin-left:auto}.find-bh svg{width:16px;height:16px;flex:none}.find-minor{margin-top:14px}
.find-filters{display:flex;gap:8px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;margin:0 0 10px;padding-bottom:2px}.find-filters::-webkit-scrollbar{display:none}.find-filters>.chip{flex:none;white-space:nowrap}.find-filters .chip[aria-pressed=true]{background:rgba(var(--glow),.2);border-color:rgba(var(--glow),.6);color:var(--accent)}.find-filters .n{margin-left:6px;opacity:.7;font-variant-numeric:tabular-nums}.find-fsep{flex:none;width:1px;align-self:stretch;margin:6px 2px;background:var(--track)}.find-newnote{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}.find-newnote small{color:var(--ink3);flex:1 1 220px}
.find-seltools{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}.find-seltools small{color:var(--ink3);flex:1 1 220px}.find-seltools .primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}.find-list .find-pick .st{border:1.5px solid var(--ink3);border-radius:6px;width:22px;height:22px}.find-list .find-pick.sel .st{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}.find-cant{opacity:.5}.find-list .find-cant .st{visibility:hidden}
.find-selbar{position:sticky;bottom:0;z-index:2;display:flex;align-items:center;gap:10px;margin-top:12px;padding:10px 12px;border-radius:14px;background:var(--glass-solid);border:1px solid var(--stroke-hi)}.find-selbar>span{flex:1;font-weight:600}.find-selbar .btn svg{width:18px;height:18px;margin-right:6px;vertical-align:-3px}
.page-row.two .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;padding-left:6px}.page-row.two .t>*{padding:0;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.page-row.two>b.num{flex:none;font-size:16px;font-weight:600;padding-right:6px}
.rs-lines{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(240px,100%),1fr));gap:8px}.rs-lines .page-row{position:relative;min-width:0}.rs-lines .page-row small{color:var(--ink2);font-size:14px}.rs-lines .page-row.lit small{color:var(--accent);font-weight:600}
.vslider[data-vs^='cover.'] .val{font-size:21px}
.cover-btns{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.cover-btns .btn[disabled]{opacity:.4}
.cover-asks{margin:0 0 10px}p.cover-asks{display:flex;align-items:center;gap:6px;color:var(--ink2)}p.cover-asks svg.i{width:15px;height:15px;flex:none}
/* Interface lock: ways into adding and arranging aren't shown */
.pg[data-locked] [data-act=add-sc],.pg[data-locked] [data-act=home-add],.pg[data-locked] [data-act=home-room-open],.pg[data-locked] [data-act=space-add],.pg[data-locked] [data-act=show-hidden],.pg[data-locked] [data-act=show-ignored]{display:none}
.lock-on{display:flex;gap:14px;align-items:flex-start;margin-bottom:16px}.lock-on .ic{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:rgba(var(--glow),.16);color:var(--accent)}.lock-on b{display:block;font-size:17px}.lock-on div>span{font-size:14px;line-height:1.45;color:var(--ink2)}
/* The Dashboard Tutorial */
.lesson h1{outline:0}.lesson .lesson-skip{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:4px 8px;margin:14px 0 0;text-align:center}.lesson-skip small{color:var(--ink3)}.lesson-menu .gn .st{margin-left:0}
.lesson .setup-nav{flex-wrap:wrap}.lesson .card{width:min(620px,100%)}.lesson p{line-height:1.5;margin:10px 0}.lesson .eyebrow{margin-bottom:4px}
.lesson-stage{display:grid;place-items:center;padding:10px 0}.lesson-lamp{width:min(230px,80%);touch-action:pan-y;text-align:left;font:inherit;color:inherit;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.lesson-stage.two{grid-template-columns:repeat(2,minmax(0,230px));justify-content:center;gap:12px}.lesson-stage.two .lesson-lamp{width:100%}.lesson .lesson-say{min-height:3em;text-align:center}.lesson-menu .gn{flex-wrap:wrap}.lesson-menu .gn[aria-pressed=true]{border-color:rgba(var(--glow),.6)}.lesson-menu .note{flex-basis:100%;margin:0;padding-left:46px;text-align:left;white-space:normal}
.lesson-art{width:min(320px,100%);height:auto;fill:var(--track);stroke:none}.lesson-art .pg0{fill:none;stroke:var(--stroke-hi);stroke-width:2}.lesson-art .cd{fill:var(--tile-press)}.lesson-art .rg{fill:rgba(var(--glow),.25)}.lesson-art .dt{fill:var(--accent)}
.pg:is([data-layout=mini],[data-layout=phone]) .lesson p{font-size:14px;margin:6px 0}.pg[data-layout=mini] .lesson-menu{display:grid;grid-template-columns:1fr 1fr}.pg[data-layout=mini] .lesson-art{width:200px}.pg[data-layout=mini] .lesson .lesson-say{min-height:0}
/* Theme picker: each theme drawn small, in its own colors whichever one is in use */
/* Settings → Appearance: the theme list. A row is a small drawing, the name and a line about it; the chosen one opens with its settings. */
.th-groups{display:flex;flex-direction:column;gap:4px;padding-top:2px}
.th-fold{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:4px 4px 4px 2px;border-radius:10px;color:var(--ink3);text-align:left;font:inherit}
.th-fold .sect-t{margin:0}.th-fold small{font-size:12.5px;color:var(--ink3)}.th-fold svg.i{margin-left:auto;width:18px;height:18px}
.th-group.open{padding-bottom:8px}
.th-head{display:flex;align-items:center;gap:8px;padding-right:10px}
.th-head .th-row{flex:1;min-width:0}
.th-try{flex:none}.chip.th-try{background:none;box-shadow:inset 0 0 0 1px var(--stroke);color:var(--ink2);font-size:12.5px}.chip.th-try[aria-pressed=true]{color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.th-list{display:flex;flex-direction:column;gap:6px}
.th-item{border-radius:14px;border:1px solid transparent;transition:background .2s,border-color .2s}
.th-item.on{background:var(--tile);border-color:color-mix(in srgb,var(--accent) 55%,transparent)}
.th-row{flex:1;display:flex;align-items:center;gap:14px;width:100%;min-height:64px;padding:8px 12px 8px 8px;border-radius:13px;color:var(--ink);text-align:left;font:inherit}
.th-row:active{background:var(--tile-press)}
.th-row .pv{flex:none;width:92px;height:48px;border-radius:8px;box-shadow:0 0 0 1px var(--stroke)}
.th-txt{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.th-txt b{display:flex;align-items:baseline;gap:8px;font-size:14.5px;font-weight:600}

.th-txt small{font-size:12.5px;line-height:1.35;color:var(--ink2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.th-item.on .th-txt small{display:block}
.th-row>svg.i{flex:none;width:18px;height:18px;stroke-width:2.6;color:var(--accent)}
.th-more{margin:0 12px;padding:2px 0 6px;border-top:1px solid var(--stroke)}
.th-more>.set-row:first-child{border-top:0}
.set-col>.set-sect{margin:10px 4px -4px}
.pg[data-layout=phone] .th-row .pv,.pg[data-layout=tiny] .th-row .pv{width:76px;height:40px}
.settings-v{height:100%;overflow-y:auto;scrollbar-width:none;padding-bottom:24px}
.field{height:44px;border-radius:14px;padding:0 14px;background:var(--tile);border:1px solid var(--stroke-hi);color:var(--ink);font:inherit;font-size:14.5px;font-weight:550;min-width:220px;max-width:100%}
select.field{appearance:none;-webkit-appearance:none;padding-right:36px;background-image:linear-gradient(45deg,transparent 50%,var(--ink2) 50%),linear-gradient(135deg,var(--ink2) 50%,transparent 50%);background-position:calc(100% - 20px) 19px,calc(100% - 15px) 19px;background-size:5px 5px;background-repeat:no-repeat}
select.field option,select.field optgroup{background:var(--glass-solid);color:var(--ink)}
.set-row{flex-wrap:wrap}
.set-row>div:first-child{min-width:180px;flex:1}
.hidden-list{display:flex;flex-direction:column;gap:8px}
.hidden-list .gn>button{margin-left:auto}
.lon{display:flex;flex-direction:column;gap:6px}
.lon-all{align-self:flex-start;margin:0 0 4px}
.lon-all+.ph-rows{margin-top:8px}
.lon-h{margin:10px 2px 2px;font-size:13px;font-weight:600;color:var(--ink2)}
.lon-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:8px}
.lon-t{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:8px 4px 7px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);color:inherit;font:inherit;text-align:center;cursor:pointer}
.lon-t .ic{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--track);color:var(--ink2)}
.lon-t.on .ic{background:rgba(var(--glow),.18);color:var(--accent)}
.son-t.on .ic{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)}
.lon-t b{max-width:100%;font-size:12.5px;font-weight:600;line-height:1.2;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.lon-t small{font-size:11px;color:var(--ink3)}
.lon-t[aria-disabled]{opacity:.5;cursor:default}
.lon-left{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.set-col{display:flex;flex-direction:column;gap:var(--gap);min-width:0}
.page-list{display:flex;flex-direction:column;gap:6px;margin-top:4px}
.page-row{display:flex;align-items:center;gap:12px;min-height:52px;padding:6px 10px 6px 8px;border-radius:16px;background:var(--tile);text-align:left;color:var(--ink);font:inherit}
.page-row .ic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;background:var(--track);color:var(--ink2);flex:none}
.page-row .ic svg.i{width:18px;height:18px}
.page-row b{font-size:14.5px;font-weight:600;flex:1}
.page-row small{font-size:12.5px;color:var(--ink3);text-align:right}
.page-row[aria-checked=true] .ic{background:rgba(var(--glow),.16);color:var(--accent)}
.page-row .switch{flex:none}
.kv{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;font-size:13.5px;color:var(--ink2)}
.kv b{color:var(--ink);font-weight:600}

.about .sect-t{margin:14px 0 6px}
.about .kv{grid-template-columns:118px minmax(0,1fr)}
.about .kv b{overflow-wrap:anywhere}

/* picker */
.picker-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.picker-top .seg{flex:none}
/* A popup's tabs over its list (device pickers, a light's White/Color/Effects, a player's browse sources): more than fit stay on one
   line and slide sideways on their own; the list below only scrolls up and down. Popup and phone styles wrap other choice rows, not these. */
.seg:is(.picker-tabs,.ltabs,.bsrc){display:inline-flex;flex-wrap:nowrap;max-width:100%;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain;touch-action:pan-x}
.seg:is(.picker-tabs,.ltabs,.bsrc)::-webkit-scrollbar{display:none}
.seg:is(.picker-tabs,.ltabs,.bsrc) button{flex:none;white-space:nowrap}
.search{flex:1;min-width:200px;display:flex;align-items:center;gap:8px;height:44px;padding:0 14px;border-radius:14px;background:var(--tile);border:1px solid var(--stroke-hi)}
.search input{flex:1;background:none;border:0;outline:0;color:var(--ink);font:inherit;font-size:14.5px;min-width:0}
.search svg.i{width:18px;height:18px;color:var(--ink3)}
.picker{max-height:min(420px,calc(var(--pg-h,800px) / var(--z,1) - 260px));overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}
.pick small{max-width:100%}

/* sheets */
#sheet-root .sheet{max-height:calc(100% - 40px)}
.pg[data-kb]:not([data-layout=phone]) #sheet-root .sheet{top:calc((100% - var(--kb,0px)) / 2);max-height:calc(100% - 40px - var(--kb,0px))}   /* 190: centered in what the keyboard leaves */
/* GitHub #41: the popup's floating Close, once it's scrolled past its heading (sheetFloatX). Sticky with no height, so nothing moves. */
#sheet-root .sheet-fx{position:sticky;top:10px;height:0;z-index:9;display:flex;justify-content:flex-end;pointer-events:none;opacity:0;transition:opacity .18s}
#sheet-root .sheet-fx.has-back{justify-content:space-between}   /* 194: Back on the left, X on the right */
.sheet-h.has-back>.sheet-back{flex:none}
.sheet-h.sheet-h-bare{margin-bottom:6px}
#sheet-root .sheet[data-scrolled] .sheet-fx{opacity:1}
#sheet-root .sheet.s-artwork>.sheet-fx{display:none}
#sheet-root .sheet[data-scrolled] .sheet-fx>button{pointer-events:auto}
#sheet-root .sheet-fx>button{background:rgba(18,20,26,.78);color:#fff;border:1px solid rgba(255,255,255,.18);box-shadow:0 6px 18px -6px rgba(0,0,0,.6)}
.sheet .tools{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}
/* 5.1.2: nothing in PG Dash drags natively (a press on artwork lifted a copy of it on Android, and the screen then ignored touches); Home Assistant's own cards keep theirs */
.pg :is(img,a){-webkit-user-drag:none;-webkit-touch-callout:none}.pg .ha-host :is(img,a){-webkit-user-drag:auto;-webkit-touch-callout:default}
.np .art{background-size:cover;background-position:center}
.np .art.ph{display:grid;place-items:center;color:var(--ink2)}
.np .art.ph::after{display:none}
.tile .pct:empty{display:none}
.av{background-size:cover;background-position:center}
.syncnote{font-size:12px;color:var(--ink3);margin-left:auto}

/* Section 3: color, fans and the room panel */
.tile .pct{margin-left:auto}
.sc{position:relative}
.lpane{min-width:0}
.ltabs{margin:0 0 14px}
.ltabs button{height:38px}
.levels{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.levels .chip{height:40px;padding:0 16px}
.ct-sw.swatches{grid-template-columns:repeat(auto-fill,44px);gap:10px;margin:0 0 6px}
.cpick{--v:0;--h:30;position:relative;height:44px;border-radius:22px;margin-top:12px;touch-action:none;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18)}
.cpick.hue{background:linear-gradient(90deg,hsl(0,100%,50%),hsl(60,100%,50%),hsl(120,100%,50%),hsl(180,100%,50%),hsl(240,100%,50%),hsl(300,100%,50%),hsl(360,100%,50%))}
.cpick.sat{background:linear-gradient(90deg,#fff,hsl(var(--h),100%,50%))}
.cpick i{position:absolute;top:50%;left:calc(18px + var(--v) * (100% - 36px));width:32px;height:32px;margin:-16px 0 0 -16px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 8px rgba(0,0,0,.5);pointer-events:none}
.cpick.hue i{background:hsl(var(--h),100%,50%)}
.cpick.sat i{background:transparent}
.fx{display:flex;gap:8px;flex-wrap:wrap}
.fx .chip{height:40px}
.fx.scroll.long{max-height:212px;overflow-y:auto;scrollbar-width:thin;align-content:flex-start;padding:2px}
.sect-t .n{margin-left:8px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--ink3)}
.iconbtn.fanic.on svg{animation:spin calc(2.4s / var(--spd,1)) linear infinite}
.room-panel{display:flex;flex-direction:column;gap:6px}
.room-panel .rs-group+.rs-group{margin-top:10px}
.room-panel .tiles{gap:10px}
.room-panel .tile{min-height:104px}
.room-panel .rscenes{margin-top:0;padding-top:0}
.rscenes .chip[aria-pressed=true]{background:rgba(var(--glow),.2);border-color:rgba(var(--glow),.6);color:var(--accent)}   /* 192: a toggle helper that's on */
.room-panel .np{margin-top:0}
.room-panel .more-off{margin-top:10px;height:40px}
/* Room photo in the popup (item 120): the room's picture behind the heading only, out to the popup's edges (the sheet clips it, so no
   sideways scrolling), under a fixed scrim; drawn once, no blend or filter. Its text and buttons go white on dark glass in every theme. */
#sheet-root .sheet.s-room{overflow-x:hidden}
#sheet-root .s-room::before{z-index:3}
.sheet-h.rs-ph{position:relative;--ink:#fff;--ink2:rgba(255,255,255,.86);--ink3:rgba(255,255,255,.7);color:#fff;text-shadow:0 1px 5px rgba(0,0,0,.6)}
.sheet-h.rs-ph>.tt-rph{position:absolute;left:-60px;right:-60px;top:-60px;bottom:-10px;z-index:0;pointer-events:none;display:block;overflow:hidden;background:#2a2d33}
.sheet-h.rs-ph>.tt-rph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.sheet-h.rs-ph>.tt-rph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.5),rgba(0,0,0,.62))}
.sheet-h.rs-ph>:not(.tt-rph){position:relative;z-index:1}
.sheet-h.rs-ph h2,.sheet-h.rs-ph span,.sheet-h.rs-ph .rs-read button{color:#fff}
.sheet-h.rs-ph .rs-title>span,.sheet-h.rs-ph .rs-h{color:rgba(255,255,255,.86)}
.sheet-h.rs-ph :is(.iconbtn,.chip){background:rgba(18,20,24,.55)!important;color:#fff!important;border-color:transparent!important;box-shadow:none;text-shadow:none}
.pg #sheet-root .sheet-h.rs-ph{margin-bottom:22px}
/* Room activity (item 122): rows under a heading per day */
.ra-tools{display:flex;flex-direction:column;gap:8px;margin-top:12px}.ra-search{width:100%;flex:none}.ra-chips{display:flex;gap:6px;flex-wrap:wrap}.ra-chips .chip{flex:none}
.ra-count{margin:8px 0 0;color:var(--ink2);font-size:13px}.ra-run .ra-w>span{color:var(--ink2)}
.ra-body{display:flex;flex-direction:column;gap:6px;max-height:min(56vh,460px);overflow-y:auto;overscroll-behavior:contain}
.ra-day{margin:8px 0 2px}.ra-day:first-child{margin-top:0}
.ra-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.ra-row{display:grid;grid-template-columns:auto auto minmax(0,1fr);align-items:center;gap:10px;padding:9px 12px;border-radius:14px;background:var(--tile)}
.ra-ic{display:flex;color:var(--ink2)}.ra-ic svg{width:18px;height:18px}
.ra-t{font-size:13px;color:var(--ink2);white-space:nowrap}
.ra-run-li{display:flex;flex-direction:column;gap:4px}
button.ra-run{grid-template-columns:auto auto minmax(0,1fr) auto;width:100%;text-align:left;font:inherit;color:inherit;border:0;cursor:pointer}
button.ra-run>svg.i{width:16px;height:16px;color:var(--ink2);transform:rotate(90deg)}button.ra-run.open>svg.i{transform:rotate(-90deg)}
.ra-sub{list-style:none;margin:0 0 0 34px;padding:2px 0 4px 12px;border-left:2px solid var(--stroke);display:flex;flex-direction:column;gap:4px;font-size:13.5px}
.ra-sub li{display:flex;gap:10px;color:var(--ink2)}.ra-sub li>span:last-child{color:var(--ink)}
.ra-w{font-size:14px;min-width:0;overflow-wrap:anywhere}.ra-w b{font-weight:650}.ra-w>span{color:var(--ink2)}
.s-room-activity .more-off{margin-top:10px}
.tile .ic{flex:none}
/* Home's room card holds every device: compact tiles past six, and the tile area scrolls when they don't fit */
.roomcard{min-height:0}
.roomcard .tiles{min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;align-content:start}
/* Rows give a little (112px down to 106px) when the card is short, e.g. with two players below; only past that does the area scroll */
.roomcard .tiles.many{grid-auto-rows:minmax(106px,112px)!important;max-height:none!important;flex:0 1 auto;gap:10px}
.roomcard .tiles.many .tile{min-height:0;padding:8px 12px}
.roomcard .tiles.many .tile .ic{width:34px;height:34px}
.roomcard .tiles.many .tile .ic svg.i{width:19px;height:19px}
.roomcard .tiles.many .tile b{margin-top:4px;font-size:14px;line-height:1.2;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.roomcard .tiles.many .tile .pct{font-size:17px}
[data-layout=phone] .room-panel .tiles{grid-template-columns:repeat(2,1fr)!important}
/* Home room card in portrait and landscape (Follow-up 3; very short mini screens keep their own tiles): shorter light and fan tiles, so more controls fit above the fold.
   Icon on the left; the name across the top (up to two lines); status, level and the color button below it.
   The whole tile still takes taps, holds and sideways drags.
   Every row is 76px, whatever the text (item 57): a name of up to two 18px lines, 2px, and a 16px status line fit inside it. */
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tiles,.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tiles.many{grid-auto-rows:76px!important;gap:10px}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"ic b b" "ic s pct";align-items:center;align-content:center;column-gap:10px;row-gap:2px;height:76px;min-height:0;padding:10px 12px}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile>.top,.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile>span:last-child{display:contents}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile .ic{grid-area:ic;width:36px;height:36px}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile .ic svg.i{width:20px;height:20px}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile b{grid-area:b;margin:0;font-size:15px;line-height:18px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile small{grid-area:s;margin:0;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile .pct{grid-area:pct;margin:0;line-height:16px;font-size:15px;font-weight:650}
/* With a level to show (a dimmed light, or any drag), the level takes the status word's place: the fill shows it too,
   and the group or effect name is still in the light's panel */
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile:is(.lvl,.dragging) small{display:none}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile:is(.lvl,.dragging) .pct{grid-column:2/4;grid-row:2;justify-self:start}
/* A fan's status line already names its speed; its level shows only while dragging */
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile.fan:not(.dragging) .pct{display:none}
/* Landscape: as many columns as keep a tile about as wide as it is in portrait */
.pg:is([data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tiles{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))!important}
/* Room panels with Settings → Rooms → Room tiles on Short: the same short tiles as Home's room card, on every layout */
/* 5.1.2: Home's room card with Device tiles → Small: a room panel's small tile (68 px, its type), in as many columns as fit (three on a
   tablet's room card), so the lights take fewer rows. A long name wraps to two lines and the row grows to fit. */
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tiles.ts-s{grid-auto-rows:minmax(68px,max-content)!important;gap:8px;grid-template-columns:repeat(auto-fill,minmax(140px,1fr))!important}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tiles.ts-s .tile{height:auto;min-height:68px}
.pg[data-layout=phone] .phone-home .roomcard .tiles.ts-s .tile{min-height:68px;padding:10px 12px}
.pg .tiles.dt-s{grid-auto-rows:max-content!important}
.pg .tiles.dt-s .tile{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"ic b b" "ic s pct";align-items:center;align-content:center;column-gap:10px;row-gap:2px;min-height:68px;padding:10px 12px}
.pg .tiles.dt-s .tile>.top,.pg .tiles.dt-s .tile>span:last-child{display:contents}
.pg .tiles.dt-s .tile .ic{grid-area:ic;width:36px;height:36px}
.pg .tiles.dt-s .tile .ic svg.i{width:20px;height:20px}
.pg .tiles.dt-s .tile b{grid-area:b;margin:0;font-size:15px;line-height:1.2;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.pg .tiles.dt-s .tile small{grid-area:s;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg .tiles.dt-s .tile .pct{grid-area:pct;margin:0;font-size:15px;font-weight:650;line-height:17px}   /* item 140: no taller than the status line, so a tile keeps its height on and off */
.pg .tiles.dt-s .tile:is(.lvl,.dragging) small{display:none}
.pg .tiles.dt-s .tile:is(.lvl,.dragging) .pct{grid-column:2/4;grid-row:2;justify-self:start}
.pg .tiles.dt-s .tile.fan:not(.dragging) .pct{display:none}
/* Players on Home and in room panels: transport, then volume and Browse along the bottom */
.home-media{display:flex;flex-direction:column;gap:8px;flex:none}
.home-media.none{margin-top:12px}
.hm-h{display:flex;align-items:center;justify-content:space-between;margin:8px 2px 4px;flex:none;font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3)}
.hm-h .chip{height:28px;padding:0 11px;font-size:12.5px;letter-spacing:0;text-transform:none}
.hm-h .chip svg.i{width:15px;height:15px}
.home-media .np{margin-top:0}
.np{position:relative}
.np.idle .art.ph{opacity:.6}
.hm-h+.home-media .np:first-child{margin-top:0}
.vrow{display:flex;align-items:center;gap:8px;min-width:0}
.vrow>svg.i{width:18px;height:18px;color:var(--ink2);flex:none;margin:0 6px}
.vrow .hslider{height:32px;border-radius:16px;touch-action:pan-y}
.vrow .hslider i{border-radius:16px}
.vrow .hslider.muted i{opacity:.35}
.vrow .volpct{font-size:12.5px;color:var(--ink2);min-width:46px;text-align:right;flex:none}
.vrow .vlabel{font-size:13px;color:var(--ink2);font-weight:600;min-width:58px;text-align:center}
.vrow.step{flex:0 1 auto}
/* whose volume it is, when a TV shows its sound bar's */
.vrow .vfrom{flex:0 1 auto;min-width:0;max-width:38%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:600;color:var(--ink2)}
.vrow.big .vfrom{font-size:14px}
[data-layout=mini] .player .vfrom{display:none}   /* no room beside the slider; the large player says it */
.vrow .iconbtn.sm{flex:none}
.vmute.on{color:var(--warn,#e5534b)}
/* Player rows (Home, room panels): a thin music-app volume bar with a round knob; the touch area stays 28px tall */
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider{height:28px;background:none;border-radius:0;overflow:visible}
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider::before{content:"";position:absolute;left:0;right:0;top:50%;height:4px;margin-top:-2px;border-radius:2px;background:var(--stroke-hi)}
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider i{inset:auto;left:0;right:0;top:50%;height:4px;margin-top:-2px;border-radius:2px;opacity:1}
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider::after{content:"";position:absolute;top:50%;left:calc(var(--v) * 100%);width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:var(--ink);box-shadow:0 1px 4px rgba(0,0,0,.35);transition:transform .15s var(--ease)}
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider.dragging::after{transform:scale(1.3)}
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider.muted i,:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider.muted::after{opacity:.4}
:is(.np,.player,.gpick) .vrow .iconbtn.sm{width:32px;height:32px}:is(.np,.player,.gpick) .vrow .iconbtn.sm svg.i{width:17px;height:17px}
.scrub .hslider{touch-action:pan-y}
.vrow.big .hslider{height:40px;border-radius:20px}.vrow.big .hslider i{border-radius:20px}
.vrow.big .iconbtn.sm{width:44px;height:44px}
.vrow.big .volpct{font-size:14px}
.bigplayer .vol{min-height:40px}
.bigplayer .vrow.big:not(.step){flex:1}
.np-add{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:var(--r-lg);border:1.5px dashed var(--stroke-hi);color:var(--ink2);text-align:left;background:transparent}
.np-add>svg.i{width:22px;height:22px;flex:none;color:var(--accent)}
.np-add b{display:block;font-size:14.5px;color:var(--ink)}
.np-add small{display:block;font-size:12px;color:var(--ink3)}
.home-media.arranging .np{grid-template-columns:48px 1fr}
[data-layout=mini] :is(.home-media,.hm-h){display:none}
/* Home's room card with devices and several players: both share the height and scroll on their own, so the players never cover the devices (issue 8) */
.pg:not([data-layout=phone]):not([data-layout=mini]) .roomcard>.tiles{flex:1 1 auto;min-height:min(96px,100%)}
.pg[data-layout] .roomcard.no-media>.tiles{max-height:none}   /* the Add a speaker or TV box was hidden: the tiles take its space */
.pg:not([data-layout=phone]):not([data-layout=mini]) .roomcard:has(>.tiles) .home-media{flex:0 4 auto;min-height:120px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
/* Choosing Home players */
.players-pick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-height:min(460px,calc(var(--pg-h,800px) / var(--z,1) - 220px));overflow:auto}
.players-pick .sect-t{grid-column:1/-1;margin:8px 2px 0}
.players-pick .sect-t:first-child{margin-top:0}
.pick[disabled]{opacity:.45}
.players-pick .pick{width:100%;color:inherit;font:inherit;cursor:pointer}.players-pick .pick .t{min-width:0;flex:1}
.players-pick .pick small.eid{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;white-space:normal;overflow-wrap:anywhere}
.pick-foot{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.rs-media{display:flex;flex-direction:column;gap:8px}.rs-media .sect-t{margin-bottom:0}.rs-media .more-off{align-self:flex-start}
.player-info{margin-bottom:14px}.player-info .set-note{margin:0 0 10px}.player-info>.set-note:last-child{margin:10px 0 0}
.eid-row{display:flex;flex-direction:column;gap:3px;padding:10px 12px;border-radius:12px;background:var(--tile);border:1px solid var(--stroke)}.eid-row+.eid-row{margin-top:6px}
.eid-row code{font:500 13px/1.35 ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text}.eid-main code{font-size:16px;color:var(--accent)}.eid-row small{color:var(--ink3);font-size:12px}
[data-layout=phone] .players-pick{grid-template-columns:minmax(0,1fr)}
/* The media browser */
#sheet-root .sheet.browse-sheet{width:min(880px,calc(100% - 60px));height:min(640px,calc(100% - 60px));display:flex;flex-direction:column}
.browse-sheet .sheet-h{flex:none}
.browse-sheet .bsrc{flex:none;margin:0 0 12px;align-self:flex-start;max-width:100%;overflow-x:auto}
.browse-sheet .bbody{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.blist{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.bitem{display:flex;align-items:center;gap:6px;padding-right:8px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);min-width:0}
.bitem.dim{opacity:.5}
.bmain{flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:8px;text-align:left}
.bmain .bt{width:56px;height:56px;border-radius:10px;flex:none;background:var(--track) center/cover no-repeat;display:grid;place-items:center;color:var(--ink2)}
.bmain .bt svg.i{width:24px;height:24px}
.bmain .bx{min-width:0;flex:1}
.bmain b{display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bmain small{display:block;font-size:12px;color:var(--ink3);text-transform:capitalize}
.bmain .go{color:var(--ink3);flex:none}.bmain .go svg.i{width:18px;height:18px}
.bitem .bplay{flex:none}
.pg:is([data-layout=phone],[data-layout=portrait]) .blist{grid-template-columns:1fr}
.pg:is([data-layout=mini],[data-layout=phone],[data-layout=compact]) #sheet-root .sheet.browse-sheet{width:calc(100% - 24px);height:calc(100% - 24px)}
/* Up next doesn't scroll by itself where the page does: a swipe over it moves the page. On a wide Home nothing else moves and
   the card's height is fixed, so there the list scrolls, as Shortcuts does, and every event can be reached. */
.a-agenda .agenda{flex:1;min-height:0;overflow:hidden;flex-wrap:wrap;align-content:flex-start}
.a-agenda .agenda>*{width:100%;flex:none}
.pg[data-layout=wide] .a-agenda .agenda{flex-wrap:nowrap;overflow-y:auto;scrollbar-width:none;overscroll-behavior:contain}
/* A wide Home's first column can leave Up next less than one event's height (a running timer makes the clock card taller): the
   next event alone shows, on one line, so nothing is cut in half. */
.pg[data-layout=wide] .a-agenda .agenda{container-type:size}
@container (max-height:54px){.a-agenda .ev{padding-block:5px}.a-agenda .ev>div>span,.a-agenda .ev~.ev{display:none}}
@media (prefers-reduced-motion: reduce){.iconbtn.fanic.on svg,.tile.fan.on .ic svg{animation:none}}

/* Section 7: people, the expanded forecast and calendar choices */
/* Family photos fill the card: as large as fit in one row, up to a size that suits the layout, and no smaller than a finger needs (more then go on a second row). */
.people{--min:44px;--max:64px;--gap-av:14px;flex-wrap:wrap;justify-content:space-evenly;gap:12px var(--gap-av);padding:3px;container-type:inline-size}
.pg[data-layout=wide] .people{--min:36px;--gap-av:8px}   /* a narrow column: six still make one row */
.pg[data-layout=portrait] .people{--max:104px;--gap-av:20px}
.people .av{--av:clamp(var(--min),calc((100cqw - (var(--n,5) - 1)*var(--gap-av))/var(--n,5) - 1px),var(--max));flex:none;width:44px;height:44px;width:var(--av);height:var(--av);font-size:calc(var(--av)*.36)}
.people .av i{width:max(14px,calc(var(--av)*.22));height:max(14px,calc(var(--av)*.22))}
.a-people .card-h{margin-bottom:12px}
.av{--ring:var(--ink3);box-shadow:0 0 0 2.5px var(--ring);background:none;padding:0;border:0;font:inherit;color:#fff;cursor:pointer;flex:none;transition:transform .3s var(--spring)}
.av .ph{position:absolute;inset:0;border-radius:50%;display:grid;place-items:center;background:linear-gradient(140deg,var(--c),color-mix(in srgb,var(--c) 55%,#000)) center/cover no-repeat;transition:filter .3s}
.av .ph[style]{background-size:cover;background-position:center}
.av.away,.av.ring-away{filter:none}
.av.ring-home{--ring:var(--good)}
.av.ring-away{--ring:var(--cool)}
.av.ring-offline{--ring:var(--bad)}
.av.ring-offline .ph{filter:grayscale(1) brightness(.75)}
.av.ring-unknown{--ring:var(--ink3)}
.av i{z-index:1;background:var(--ink3)}
.av i.dot-home{background:var(--good)}.av i.dot-away{background:var(--cool)}
.av.ring-offline i{background:var(--bad)}
.av.ring-unknown i.dot-none{display:none}
.pg[data-theme=light] .av i{border-color:#fff}
.av.big{width:64px;height:64px;font-size:22px;box-shadow:0 0 0 3px var(--ring)}
.av.big i{width:18px;height:18px}
#sheet-root .sheet.person-sheet{width:min(760px,calc(100% - 60px));height:min(640px,calc(100% - 40px));display:flex;flex-direction:column}
.person-sheet .sheet-h,.person-sheet .pstatus,.person-sheet .sheet-actions{flex:none}
.pstatus{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.pchip{--ring:var(--ink3);display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px;border-radius:20px;background:var(--tile);border:1px solid var(--stroke)}
.pchip.ring-home{--ring:var(--good)}.pchip.ring-away{--ring:var(--cool)}.pchip.ring-offline{--ring:var(--bad)}
.pchip i{width:12px;height:12px;border-radius:50%;background:var(--ring)}
.pchip b{font-size:14px;font-weight:600}
.pphone{display:flex;align-items:center;gap:10px;flex:1;min-width:240px;padding:6px 12px 6px 6px;border-radius:16px;background:var(--tile)}
.pphone .ic{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:var(--track);color:var(--ink2);flex:none}
.pphone .ic svg.i{width:17px;height:17px}
.pphone.offline .ic{color:var(--bad);background:color-mix(in srgb,var(--bad) 16%,transparent)}
.pphone b{display:block;font-size:13.5px;font-weight:600}
.pphone span{font-size:12.5px;color:var(--ink2)}
.pring{flex:none;display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:8px 8px 8px 12px;border-radius:16px;background:var(--tile)}
.pring>svg.i{width:20px;height:20px;flex:none;color:var(--ink2)}.pring.on>svg.i{color:var(--accent)}
.pring>div{flex:1;min-width:0}.pring b{display:block;font-size:14px;font-weight:600}.pring span{font-size:12.5px;color:var(--ink2)}
.pring .btn,.pring .chip{flex:none}.pring.on{box-shadow:inset 0 0 0 2px var(--accent)}
.pring-devs{flex:none;display:flex;gap:8px;flex-wrap:wrap;margin:-4px 0 12px}
.players.by-room .pl-room{margin:8px 2px -2px}.players.by-room .pl-room:first-child{margin-top:0}
.ring-spin{display:inline-block;width:16px;height:16px;flex:none;border-radius:50%;border:2.5px solid currentColor;border-right-color:transparent;opacity:.8;animation:ringspin .8s linear infinite}@keyframes ringspin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.ring-spin{animation:none;border-right-color:currentColor;opacity:.5}}
.phint{flex:none;display:flex;gap:8px;align-items:flex-start;margin:-4px 0 12px;font-size:12.5px;color:var(--ink2)}
.phint svg.i{width:15px;height:15px;flex:none;color:var(--warn);margin-top:1px}
.phint b{color:var(--ink);font-weight:600}
.pmap{flex:1;min-height:220px;border-radius:20px;overflow:hidden;background:var(--track);position:relative}
.pmap>*{position:absolute;inset:0;height:100%;display:block}
.pmap.last::after{content:'Last known position';position:absolute;right:10px;top:10px;z-index:500;font-size:12px;font-weight:600;padding:4px 10px;border-radius:12px;background:rgba(0,0,0,.6);color:#fff;pointer-events:none}
.pmap-empty{flex:1;min-height:160px;border-radius:20px;background:var(--tile);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:20px;color:var(--ink2)}
.pmap-empty svg.i{width:30px;height:30px;color:var(--ink3)}
.pmap-empty b{color:var(--ink);font-size:15px}
.pmap-empty span{font-size:13px;max-width:420px}
#sheet-root .sheet.wx-sheet{width:min(980px,calc(100% - 60px));height:min(720px,calc(100% - 40px));display:flex;flex-direction:column}
.wx-sheet .sheet-h{flex:none}
.wbody{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.wtopline{display:grid;grid-template-columns:minmax(220px,.8fr) 2fr;gap:14px;align-items:stretch}
.wxbig{display:flex;align-items:center;gap:16px;padding:16px 18px;border-radius:20px;background:var(--tile)}
.wxbig .wic svg.i{width:58px;height:58px;color:var(--accent)}
.wxbig .wt{font-size:58px;font-weight:300;line-height:1;letter-spacing:-.03em}
.wxbig .wc{font-size:17px;font-weight:600;margin-top:4px}
.wxbig .wsub{font-size:13px;color:var(--ink2);margin-top:3px}
.wstats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.wstat{position:relative;padding:12px 14px;border-radius:18px;background:var(--tile);min-width:0}
.wstat .lbl{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--ink3);font-weight:550}
.wstat .lbl svg.i{width:15px;height:15px}
.wstat .big{display:block;font-size:20px;font-weight:600;margin:6px 0 4px}
.wstat .rows div{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;color:var(--ink2);padding:1px 0}
.wstat .rows b{font-weight:600;color:var(--ink)}
.wstat .compass{position:absolute;right:10px;top:10px;width:40px;height:40px;color:var(--ink3)}
.compass circle{fill:none;stroke:currentColor;stroke-width:1.2}.compass .tick{stroke:currentColor;stroke-width:1.2}
.compass .needle{fill:var(--accent)}
.whours{overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;border-radius:18px;background:var(--tile);padding:6px 0 10px}
.whours .track{position:relative}
.wcurve{display:block}
.wcurve path{fill:none;stroke:var(--accent);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.wcurve circle{fill:var(--accent)}
.hrow{display:flex}
.hr{width:64px;flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12.5px;color:var(--ink2)}
.hr svg.i{width:20px;height:20px;color:var(--ink)}
.hr b{font-size:14px;color:var(--ink);font-weight:600}
.hr small{font-size:11.5px;color:var(--cool);min-height:14px}
.hr.now time{color:var(--accent);font-weight:650}
.wdays{display:flex;flex-direction:column;gap:2px;border-radius:18px;background:var(--tile);padding:6px 14px;container-type:inline-size}
.wday{display:grid;grid-template-columns:minmax(64px,1.1fr) 26px minmax(0,1fr) 48px 40px minmax(40px,2fr) 40px;gap:10px;align-items:center;min-height:42px;font-size:14px}
.wday b{font-weight:600}
button.wday{width:100%;text-align:left;border-radius:10px;padding:0 6px;margin:0 -6px;box-sizing:content-box;color:inherit;font:inherit;cursor:pointer}
button.wday:active{background:var(--track)}
.wxd-top{display:flex;align-items:center;gap:16px;margin:4px 0 14px}
.wxd-top .wic svg.i{width:54px;height:54px}
.wxd-top .wt{font-size:44px;font-weight:600;letter-spacing:-.03em;line-height:1}
.wxd-top .wt small{font-size:22px;color:var(--ink2);font-weight:500}
.wxd-top .wc{color:var(--ink2);font-size:15px;margin-top:4px}
.wxd-sum{margin:0 0 12px;font-size:15px;line-height:1.45;color:var(--ink)}
.wxd-warns{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}
.wxd-warn{--sev:var(--ink2);border-radius:12px;border:1px solid color-mix(in srgb,var(--sev) 45%,var(--stroke));background:color-mix(in srgb,var(--sev) 10%,var(--tile))}
.wxd-warn.sev-extreme,.wxd-warn.sev-severe{--sev:var(--bad)}.wxd-warn.sev-moderate{--sev:var(--warn)}
.wxd-warn-h{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer}
.wxd-warn-h>svg.i{width:20px;height:20px;flex:none;color:var(--sev)}.wxd-warn-h>svg.i:last-child{width:16px;height:16px;color:var(--ink2);margin-left:auto}
.wxd-warn-h span{display:flex;flex-direction:column;min-width:0}.wxd-warn-h b{font-weight:650}.wxd-warn-h small{color:var(--ink2);font-size:12.5px}
.wxd-warn-b{padding:0 14px 12px;font-size:13.5px;line-height:1.5}.wxd-warn-b p{margin:0 0 8px}.wxd-warn-b .sect-t{margin-top:10px}
.wxd-warn-b .src{color:var(--ink2);font-size:12.5px;margin:6px 0 0}.wxd-warn-b a{color:var(--accent)}
.wxd-facts{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;margin-bottom:6px}
.wxd-facts>div{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:12px;background:var(--track);font-size:13.5px;min-width:0}
.wxd-facts svg.i{width:18px;height:18px;color:var(--ink2);flex:none}
.wxd-facts span{color:var(--ink2)}
.wxd-facts b{margin-left:auto;font-weight:650;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wday .ic svg.i{width:22px;height:22px}
.wday .lab{color:var(--ink2);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wday .wet{color:var(--cool);font-size:12.5px;text-align:right;white-space:nowrap}
/* GitHub #25: a narrow card drops the condition's word, then the rain amount, so the high always shows (the icon and the popup keep both). */
@container (max-width:460px){.wday{grid-template-columns:minmax(64px,1fr) 26px 48px 36px minmax(40px,2fr) 36px;gap:8px}.wday .lab{display:none}}
@container (max-width:320px){.wday{grid-template-columns:minmax(56px,1fr) 24px 34px minmax(30px,2fr) 34px}.wday .wet{display:none}}
.wday .lo{color:var(--ink3);text-align:right}
.wday .hi{text-align:right}
.wday .range{position:relative;height:6px;border-radius:3px;background:var(--track)}
.wday .range i{position:absolute;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,var(--cool),var(--heat))}
.wattr{font-size:11.5px;color:var(--ink3);margin:12px 2px 0}
.wx-sheet .sheet-actions{margin-top:12px}
.pg.pg.pg #sheet-root .sheet.wx-sheet.wx-lite{height:auto;max-height:calc(100% - 24px);width:min(720px,calc(100% - 24px))}   /* the short popup beside a Weather page (3.1.0) */
/* the Weather page (3.1.0) */
.wx-page .wtopline{margin-bottom:14px}
.wx-cols{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:14px;align-items:start}
.pg:not([data-layout=wide]) .wx-cols{grid-template-columns:minmax(0,1fr)}
.wx-card{min-width:0}.wx-card .whours,.wx-card .wdays{background:none;padding-left:0;padding-right:0}
.wx-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:12px}.wx-foot .wattr{margin:0}
.wchart{margin:2px 0 10px}
.wchart-plot{position:relative;height:120px}
.wchart-plot svg{display:block;width:100%;height:100%}
.wc-line{fill:none;stroke:var(--accent);stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}
.wc-area{fill:rgba(var(--glow),.14)}
.wc-rain rect{fill:var(--cool);opacity:.45}
.wc-base{stroke:var(--track);stroke-width:1;vector-effect:non-scaling-stroke}
.wcm{position:absolute;transform:translate(-50%,-135%);font-size:12.5px;font-weight:650;white-space:nowrap}.wcm.lo{color:var(--ink2)}
.wchart-x{position:relative;height:16px;font-size:11.5px;color:var(--ink3)}.wchart-x span{position:absolute;transform:translateX(-50%);white-space:nowrap}.wchart-x span:first-child{transform:translateX(-25%)}
.wchart-key{display:flex;gap:14px;font-size:12px;color:var(--ink3);margin-top:4px}.wchart-key span{display:flex;align-items:center;gap:6px}
.wchart-key i{width:12px;height:4px;border-radius:2px;background:var(--accent)}.wchart-key i.k-r{height:10px;width:8px;background:var(--cool);opacity:.6}
.navbtn .pill.wx-temp{font-size:17px;font-weight:650;letter-spacing:-.02em;line-height:1}
.pg[data-layout=phone] .navbtn .pill.wx-temp,.pg[data-layout=mini] .navbtn .pill.wx-temp{font-size:15px}
.cal-color b{display:flex;align-items:center;gap:8px}.cal-color b .cal-dot{width:12px;height:12px;border-radius:50%;background:var(--c);flex:none}.pg .set-row.cal-color{flex-wrap:wrap;row-gap:10px}.cal-sws{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.cal-sw{width:30px;height:30px;border-radius:50%;border:0;padding:0;background:var(--c);cursor:pointer;box-shadow:inset 0 0 0 2px rgba(0,0,0,.15)}
.cal-sw.sel{box-shadow:0 0 0 2px var(--card,#111),0 0 0 4px var(--c)}
.cal-row .ic i{width:14px;height:14px;border-radius:50%;background:var(--c)}
.cal-row[aria-checked=false] .ic i{opacity:.35}
.cal-row[aria-checked=true] .ic{background:color-mix(in srgb,var(--c) 18%,transparent)}
.pg:is([data-layout=mini],[data-layout=phone],[data-layout=compact],[data-layout=portrait]) .wtopline{grid-template-columns:1fr}
.pg:is([data-layout=mini],[data-layout=phone],[data-layout=compact]) #sheet-root .sheet:is(.wx-sheet,.person-sheet){width:calc(100% - 24px);height:calc(100% - 24px)}
.pg:is([data-layout=phone],[data-layout=mini]) .wday{grid-template-columns:minmax(70px,1fr) 24px 40px 36px minmax(50px,1.4fr) 36px}
.pg:is([data-layout=phone],[data-layout=mini]) .wday .lab{display:none}
@media (prefers-reduced-motion: reduce){.av,.av .ph{transition:none}}
/* Alerts (Section 8): the bell above Settings turns red while anything needs attention */
.navbtn.bell.alerting .pill{color:var(--bad);background:color-mix(in srgb,var(--bad) 16%,transparent)}
.navbtn.bell.alerting{color:var(--bad)}
.alerts-v{display:flex;flex-direction:column}
.alerts-v .hs-card{flex:1;min-height:0}
.hs-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:8px}
.hs-row{width:100%;text-align:left;min-width:0;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.hs-row>div{min-width:0;flex:1}
.hs-row b,.hs-row>div>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}
.hs-read{flex:none;margin-left:auto;padding:4px 10px;border-radius:999px;font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--warn);background:color-mix(in srgb,var(--warn) 16%,transparent)}
.hs-row.bad .hs-read{color:var(--bad);background:color-mix(in srgb,var(--bad) 16%,transparent)}
.hs-clear{padding:10px 2px}.hs-clear b{font-size:16px}.hs-clear div div{font-size:13px;color:var(--ink2)}
.hs-hint{margin-top:16px}
.hs-room{display:flex;align-items:baseline;gap:12px;margin:22px 2px 10px}
.hs-card>.hs-room:first-child{margin-top:2px}
.hs-room h3{margin:0;font-size:20px;font-weight:650;letter-spacing:-.01em;color:var(--ink);line-height:1.2}
.hs-room .sect-t{margin:0}
.ign-row .ign-t{display:flex;flex-direction:column;min-width:0;flex:1}
.ign-row .ign-t b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ign-row small{font-size:12.5px;color:var(--ink2);font-weight:500}
.ign-row small.now{color:var(--warn)}
.ign-row>button{flex:none}
[data-layout=phone] .hs-list{grid-template-columns:minmax(0,1fr)}
#sheet-root .sheet.hapage-sheet{width:min(880px,calc(100% - 60px));height:calc(100% - 40px);display:flex;flex-direction:column}
.hapage-sheet .sheet-h{flex:none}
.hapage{flex:1;min-height:0;border-radius:18px;overflow:hidden;background:#111;border:1px solid var(--stroke)}
.hapage iframe{display:block;width:100%;height:100%;border:0}
.pg:is([data-layout=mini],[data-layout=phone],[data-layout=compact]) #sheet-root .sheet.hapage-sheet{width:calc(100% - 24px);height:calc(100% - 24px)}
[data-layout=phone] .alerts-v .page-h .end .chip{padding:0 10px}
/* voice assistant microphone (Section 9): beside the greeting and date, under the clock */
.hero-sub{display:flex;align-items:center;gap:12px}
.hero-txt{flex:1;min-width:0}
.vmic{flex:none;width:48px;height:48px;margin-top:6px}
.vmic svg.i{width:22px;height:22px}
.vmic.mic-on{background:color-mix(in srgb,var(--good) 16%,transparent);border-color:color-mix(in srgb,var(--good) 40%,transparent);color:var(--good)}
.vmic.mic-off{background:color-mix(in srgb,var(--bad) 18%,transparent);border-color:color-mix(in srgb,var(--bad) 45%,transparent);color:var(--bad)}
.vmic.mic-na{color:var(--ink3);border-style:dashed}
[data-layout=compact] .vmic{width:44px;height:44px;margin-top:4px}
[data-layout=mini] .hero-sub{gap:10px}
/* Short screens (Echo Show 5): the whole navigation fits, sharing the height, so Settings is never out of sight. It scrolls only below that. */
.pg[data-layout=mini] .rail>.navbtn.navbtn{flex:0 1 44px;min-height:32px;padding:0;align-content:center}
.pg[data-layout=mini] .rail>.navbtn.navbtn .pill{height:100%;min-height:30px;max-height:36px;align-self:center}
.pg[data-layout=mini] .rail>.logo.logo{flex:none;height:38px;margin-bottom:2px}
/* In a column, the space left over is shared out evenly: above, below and between, however many pages are on. (Margins rather than
   justify-content, so nothing is cut off at the top when it has to scroll.) */
.pg[data-layout=mini]:not([data-bar]) .rail.rail{gap:0;padding:4px 0}
.pg[data-layout=mini]:not([data-bar]) .rail>.spacer.spacer{display:none}
.pg[data-layout=mini]:not([data-bar]) .rail>:is(.logo.logo,.navbtn.navbtn){margin:auto 0 0}
.pg[data-layout=mini]:not([data-bar]) .rail>:last-child:last-child{margin-bottom:auto}
.pg[data-tiny] .rail.rail{padding:4px 0;gap:2px}
.pg[data-tiny] .rail>.logo.logo{height:34px;margin-bottom:0}
.pg[data-tiny] .rail>.spacer.spacer{flex:0 1 0;min-height:0}
[data-layout=mini] .vmic{width:36px;height:36px;margin:0}
[data-layout=mini] .vmic svg.i{width:18px;height:18px}
.sheet .fix{color:var(--ink2);font-size:14.5px;line-height:1.5;margin:4px 2px 14px}
.backup-list .bk{flex:1;min-width:0;display:block}.backup-list .bk b{display:block;font-weight:600}
.backup-list .bk small{display:block;margin-top:2px;font-size:12.5px;font-weight:500;color:var(--ink2)}
.backup-list .danger .st{color:var(--bad)}
.btn.danger{background:var(--bad);border-color:transparent;color:#1a0605}
.btn:disabled{opacity:.55}
.import-error{margin:0 0 14px}
.import-text{display:block;width:100%;height:130px;padding:10px 12px;box-sizing:border-box;resize:none;font:500 13px/1.4 ui-monospace,monospace;text-align:left}
.import-sum{display:grid;grid-template-columns:1fr 1fr;gap:0 24px;margin:0 2px 12px}
.import-sum div{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--stroke);font-size:14.5px;min-width:0}
.import-sum span{color:var(--ink2);flex:none}.import-sum b{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.import-note{display:flex;gap:8px;align-items:flex-start;margin:0 2px 10px}.import-note svg.i{width:16px;height:16px;flex:none;margin-top:1px;color:var(--warn)}
.pg[data-layout=phone] .import-sum{grid-template-columns:1fr}
/* ── Section 10: background tint and motion ── */
/* Flat surfaces: no backdrop blur on the always-visible cards. The wallpaper is already a soft blur, so it looks the
   same, and the drifting background no longer has every card re-blurred each frame (37 → 56 fps on a mid-range Android tablet).
   Sheets, toasts and the scrim keep their blur: they sit over real content, and only for a moment. */
.card,.logo,.rc{backdrop-filter:none;-webkit-backdrop-filter:none}
.pg[data-theme=dark]{--glass:rgba(28,31,40,.58)}
.pg[data-theme=light]{--glass:rgba(255,255,255,.64)}
[data-bar] .rail{backdrop-filter:none;-webkit-backdrop-filter:none;background:color-mix(in srgb,var(--glass-solid) 94%,transparent)}
/* Tints replace the time-of-day colors; each has a dark and a light version. */
.pg[data-tint=red]{--amb-base:#120a0d;--amb1:#4d1822;--amb2:#5c2a1c;--amb3:#3d1433}
.pg[data-tint=green]{--amb-base:#09110d;--amb1:#16432d;--amb2:#28503a;--amb3:#163b40}
.pg[data-tint=blue]{--amb-base:#090e17;--amb1:#1a3768;--amb2:#1b4a6b;--amb3:#262f68}
.pg[data-tint=purple]{--amb-base:#0f0a17;--amb1:#3b1d66;--amb2:#52235f;--amb3:#2a2a6b}
.pg[data-tint=neutral]{--amb-base:#0d0e11;--amb1:#272a32;--amb2:#2c2b31;--amb3:#20252d}
.pg[data-theme=light][data-tint=red]{--amb-base:#f7e4e7;--amb1:#f2a3af;--amb2:#f7bb9f;--amb3:#e5a8cd}
.pg[data-theme=light][data-tint=green]{--amb-base:#e2f2e8;--amb1:#98dbb3;--amb2:#bfe6a0;--amb3:#9dd6d3}
.pg[data-theme=light][data-tint=blue]{--amb-base:#e1ebf8;--amb1:#9bbff3;--amb2:#a3d4ef;--amb3:#b2b9f3}
.pg[data-theme=light][data-tint=purple]{--amb-base:#ece2f8;--amb1:#c4a4f1;--amb2:#e0a6e7;--amb3:#adb2f1}
.pg[data-theme=light][data-tint=neutral]{--amb-base:#e7e9ed;--amb1:#c6cad4;--amb2:#d3d2da;--amb3:#c3c9d4}
.pg[data-theme=light]:not([data-tint=auto]) .blob{opacity:.8}   /* light tints need more color to show */
.swatches{flex-wrap:wrap}
.tints button[aria-pressed=true]{box-shadow:0 0 0 3px var(--glass-solid),0 0 0 5px var(--ink2)}
/* Motion. Changing tint, theme or time of day already cross-fades the wallpaper (1.5 s). Cards rise in, one after
   another, when a page opens. 'lite' (Auto on a slow display) and an open panel hold the wallpaper still. */
.view .card{animation:cardin .4s var(--ease) backwards}
.view .card:nth-child(2){animation-delay:.04s}.view .card:nth-child(3){animation-delay:.08s}
.view .card:nth-child(4){animation-delay:.12s}.view .card:nth-child(n+5){animation-delay:.16s}
/* The wallpaper drift: wider and quicker than the original 38–52 s loop, so it's noticeable without being busy.
   Transform-only, so it's cheap to animate now the cards don't blur it. */
.blob{animation-name:drift2;animation-duration:17s}.b2{animation-duration:21s}.b3{animation-duration:24s}
@keyframes drift2{0%{transform:translate(0,0) scale(1)}50%{transform:translate(10vmax,6vmax) scale(1.15)}100%{transform:translate(-7vmax,11vmax) scale(.9)}}
@keyframes cardin{from{opacity:0;transform:translateY(8px)}}
:is(.pg[data-motion=lite],.pg[data-sheet]) .blob{animation-play-state:paused}
.pg[data-motion=lite] .scrim{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(5,7,12,.7)}   /* slow display: a plain dim behind panels */
.pg[data-motion=lite][data-theme=light] .scrim{background:rgba(30,34,50,.4)}
.pg[data-motion=still] .blob{animation:none}
:is(.pg[data-motion=off],.pg[data-motion=static]) .blob{animation:none}
:is(.pg[data-motion=off],.pg[data-motion=static]) :is(*,*::before,*::after){animation-duration:.01s!important;animation-iteration-count:1!important;animation-delay:0s!important;transition-duration:.01s!important;transition-delay:0s!important}
/* Animations off (low-power mode): fully static and no blur anywhere. The wallpaper blobs become plain radial
   gradients (no 90px blur filter to rasterise), and panels, toasts and badges get solid backgrounds instead. */
.pg[data-motion=static] :is(*,*::before,*::after){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
/* Studio's cards, tiles, logo and rail sit over a soft moving background, where frosting shows hardly at all but costs a re-blur of every card on every frame (2.25.13). The panels that open over content keep it: the background pauses while they're open */
.pg[data-skin=studio] :is(.card,.rc,.logo,.rail){backdrop-filter:none;-webkit-backdrop-filter:none}
.pg[data-motion=static] .blob{filter:none;mix-blend-mode:normal}



.pg[data-motion=static] .scrim{background:rgba(5,7,12,.7)}
.pg[data-motion=static][data-theme=light] .scrim{background:rgba(30,34,50,.4)}
.pg[data-motion=static][data-theme=dark] .sheet{background:#1e212b}
.pg[data-motion=static][data-theme=light] .sheet{background:#fafafc}
/* ── room readings (room panel header) and sensor history ── */
.rt[data-act]{cursor:pointer;border-radius:12px;margin:0 -6px;padding-left:8px;padding-right:8px;transition:background .15s,transform .35s var(--spring)}
.rt[data-act]:active{background:var(--track)}
.sheet-h .rs-read{margin-left:auto;flex:none;display:flex;flex-direction:column;align-items:flex-end;text-align:right}
.sheet-h .rs-read+.end{margin-left:0}
/* Padding with matching negative margins: each reading lines up with the name and its status line, but its tap area is larger. */
.sheet-h .rs-read button{display:block;border-radius:10px;text-align:right;min-width:52px;white-space:nowrap;position:relative}
.sheet-h .rs-read button:active{background:var(--track)}
.sheet-h .rs-t{font-size:23px;font-weight:650;letter-spacing:-.02em;color:var(--ink);line-height:normal;padding:8px 10px 2px;margin:-8px -10px -2px}
.sheet-h .rs-h{color:var(--ink2);font-size:14px;font-weight:500;line-height:normal;padding:2px 10px 10px;margin:-2px -10px -10px}
.hist-sensors{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
.hs-pick{height:40px;max-width:100%;padding:0 14px 0 12px}
.hs-pick svg.i{width:16px;height:16px;flex:none;color:var(--ink3)}
.hs-pick .nm{overflow:hidden;text-overflow:ellipsis;min-width:0}
.hs-pick b{color:var(--ink2);font-weight:600}
.hs-pick[aria-pressed=true]{background:rgba(var(--glow),.18);border-color:rgba(var(--glow),.55);color:var(--ink)}
.hs-pick[aria-pressed=true] svg.i{color:var(--accent)}.hs-pick.hum[aria-pressed=true] svg.i{color:var(--cool)}
.hs-pick.off{color:var(--ink3)}.hs-pick.off b{color:var(--ink3);font-weight:550}
.hs-hidden{height:40px;color:var(--ink2)}
.hist-bar{display:flex;margin-bottom:12px}
.hist-range{margin:0}
.hist-note{display:flex;gap:6px;align-items:center;margin:0 2px 12px}
.hist-note svg.i{width:15px;height:15px;flex:none;color:var(--warn)}
.hstats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:14px}
.hstat{padding:10px 12px;border-radius:16px;background:var(--tile);min-width:0}
.hstat span{display:block;font-size:12px;color:var(--ink3);font-weight:550}
.hstat b{display:block;font-size:20px;font-weight:600;margin-top:2px}
.hchart{position:relative;padding-left:42px;touch-action:pan-y;-webkit-user-select:none;user-select:none;cursor:crosshair}
.hc-plot{position:relative;height:220px}
.hc-plot svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
.hc-grid{fill:none;stroke:var(--ink);stroke-opacity:.1;stroke-width:1}
.hc-line{fill:none;stroke:var(--accent);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.hc-area{fill:var(--accent);fill-opacity:.12}
.hchart.humidity .hc-line{stroke:var(--cool)}.hchart.humidity .hc-area{fill:var(--cool)}
.hc-y{position:absolute;left:0;top:0;width:36px;height:220px}
.hc-y span{position:absolute;right:0;transform:translateY(-50%);font-size:11.5px;color:var(--ink3);white-space:nowrap}
.hc-x{position:relative;height:18px;margin-top:6px}
.hc-x span{position:absolute;top:0;transform:translateX(-50%);font-size:11.5px;color:var(--ink3);white-space:nowrap}
.hc-cur{position:absolute;top:0;bottom:0;width:0;border-left:1.5px dashed var(--ink2);pointer-events:none}
.hc-cur[hidden]{display:none}
.hc-cur i{position:absolute;left:-7px;width:12px;height:12px;margin-top:-6px;border-radius:50%;background:var(--accent);border:2px solid var(--glass-solid)}
.hchart.humidity .hc-cur i{background:var(--cool)}
.hc-read{margin:10px 0 0;font-size:14px;color:var(--ink2);font-weight:550;text-align:center;min-height:20px}
.hist-msg,.hist-empty{min-height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;color:var(--ink2);font-size:14px;padding:20px;border-radius:20px;background:var(--tile)}
.hist-msg b,.hist-empty b{color:var(--ink);font-size:15px}
/* Timers (timers.js): on Home's clock card, and the Timer popup. */
.tm-home{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.tm-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;padding:8px 10px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke)}
.tm-row .ic{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:rgba(var(--glow),.16);color:var(--accent)}
.tm-row.ringing{border-color:rgba(var(--glow),.6)}.tm-row.paused .tm-left{color:var(--ink2)}
.tm-t{min-width:0;display:flex;flex-direction:column}
.tm-t .tm-n{display:block;line-height:1.2;font-size:13px;color:var(--ink2);font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm-left{font-size:20px;font-weight:650}
.tm-left{line-height:1.15}
.tm-bar{display:block;height:4px;margin-top:5px;border-radius:2px;background:linear-gradient(90deg,var(--accent) var(--p),var(--track) var(--p))}
.tm-ctl{display:flex;gap:4px}.tm-plus{font-size:13px;font-weight:700}
.tm-home.tm-chips{flex-direction:row;flex-wrap:wrap;margin-top:0;gap:6px}.pg:not([data-layout=mini]) .tm-home.tm-chips{margin-top:12px}.tm-chip{height:30px;flex:none}.tm-chip .tm-left{font-size:14px;line-height:1}.tm-chip.paused{color:var(--ink2)}
.tm-wash{display:flex;flex-wrap:wrap;gap:6px}.tm-wash>.chip{padding-inline:10px;gap:6px}.tm-chip.tm-done{color:var(--good);background:color-mix(in srgb,var(--good) 16%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--good) 45%,transparent)}.tm-chip>.num{font-weight:700;margin-left:2px}
.tm-home.tm-sheet{margin:0 0 14px}
/* Classic's clock card has a fixed height: its pills stay on one line (sideways if there are many), and on a short screen the time
   and greeting are smaller, so the pills fit inside the card instead of running over the card below (1024x600) */
.pg:not([data-layout=phone]):not([data-layout=mini]) .a-clock .tm-home.tm-chips{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain}
.pg .a-clock .tm-home.tm-chips::-webkit-scrollbar{display:none}
@media (max-height:700px){
  .pg[data-layout=wide] .a-clock.hero{padding:16px 18px 12px}
  .pg[data-layout=wide] .a-clock .clock{font-size:64px}
  .pg[data-layout=wide] .a-clock .greet{font-size:16px;margin-top:4px}
  .pg[data-layout=wide] .a-clock .tm-home.tm-chips{margin-top:8px}
}
.tm-name{width:100%;margin-bottom:12px}
/* The clock's popup (3.1.0): Timer, Alarm and Stopwatch tabs, and the stopwatch. */
.ck-tabs{display:flex;margin:0 0 14px}.ck-tabs button{flex:1;justify-content:center;gap:6px}.ck-tabs button svg{width:17px;height:17px}
.hero[data-act]{cursor:pointer}
.sw-big{text-align:center;font-size:60px;font-weight:650;letter-spacing:-.02em;line-height:1.1;margin:8px 0 16px}
.sw-ctl{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}.sw-ctl .btn{justify-content:center;height:52px;font-size:16px}
.sw-laps{display:flex;flex-direction:column;max-height:220px;overflow:auto;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke)}
.sw-lap{display:grid;grid-template-columns:1fr auto auto;gap:14px;align-items:baseline;padding:9px 14px;font-size:15px}.sw-lap+.sw-lap{border-top:1px solid var(--stroke)}
.sw-lap span{color:var(--ink2)}.sw-lap small{color:var(--ink2);font-size:13px;min-width:64px;text-align:right}.sw-lap.best b{color:var(--good)}.sw-lap.worst b{color:var(--bad)}
[data-layout=mini] .sw-big{font-size:44px;margin:2px 0 10px}[data-layout=mini] .sw-ctl .btn{height:44px}
.tm-presets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:14px}.tm-preset{justify-content:center;height:52px;font-size:16px}
.tm-custom{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.tm-custom b{min-width:92px;text-align:center;font-size:20px}.tm-custom .btn{margin-left:auto}
/* State history (statehistory.js): a lock, garage door, door, window or safety sensor over time. */
.lockrow[data-act]{cursor:pointer}
.sh-sum{margin:0 2px 12px;font-size:17px;font-weight:650;color:var(--ink)}
.sh-bar{position:relative;height:30px;border-radius:10px;overflow:hidden;background:var(--track)}
.sh-bar i{position:absolute;top:0;bottom:0;min-width:2px}
.sh-ok{background:var(--good)}.sh-bad{background:var(--bad)}.sh-warn{background:var(--warn)}.sh-off{background:var(--ink3);opacity:.45}
.sh-bar .sh-ok{opacity:.55}
.sh-key{display:flex;flex-wrap:wrap;gap:6px 14px;margin:4px 2px 14px;font-size:12.5px;color:var(--ink2);font-weight:550}
.sh-key span{display:flex;align-items:center;gap:6px}.sh-key i{width:10px;height:10px;border-radius:3px}
.sh-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;max-height:320px;overflow-y:auto}
.sh-row{display:grid;grid-template-columns:auto auto minmax(0,1fr);align-items:center;gap:10px;padding:9px 12px;border-radius:14px;background:var(--tile)}
.sh-row b{font-size:14.5px;font-weight:650}.sh-row span{font-size:13px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sh-dot{width:10px;height:10px;border-radius:50%}
.sh-foot{display:flex;justify-content:center;margin-top:12px}
.sh-ctl{display:flex;margin:0 0 10px}.sh-ctl .btn{flex:1;justify-content:center;gap:8px}
.status .alert[data-act]{cursor:pointer}
.hist-msg span,.hist-empty span{max-width:440px}
.hist-empty svg.i{width:30px;height:30px;color:var(--ink3)}
.hist-msg .btn{margin-top:6px}
.spin{width:24px;height:24px;border-radius:50%;border:3px solid var(--track);border-top-color:var(--accent);animation:spin 1s linear infinite}
.pg[data-layout=phone] .sheet-h>.rs-read{flex:none}
.pg[data-layout=phone] .sheet-h .rs-t{font-size:20px}
/* A phone's room panel header (3.7.1): the name and its buttons on top, never cut off (a long name wraps), the readings on a line of
   their own under it; no room icon, All off as an icon button. */
.pg[data-layout=phone] .room-sheet .sheet-h{flex-wrap:wrap;row-gap:6px}
.pg[data-layout=phone] .room-sheet .sheet-h>.iconbtn:first-child{display:none}
.pg[data-layout=phone] .room-sheet .rs-title{flex:1 1 0;min-width:0}
.pg[data-layout=phone] .room-sheet .rs-title h2{display:block;white-space:normal;overflow-wrap:anywhere;line-height:1.15}
.pg[data-layout=phone] .room-sheet .rs-title span{display:block;white-space:normal}
.pg[data-layout=phone] .room-sheet .sheet-h>.end{order:1;margin-left:0}
.pg[data-layout=phone] .room-sheet .sheet-h>.rs-read{order:2;flex:1 0 100%;margin-left:0;flex-direction:row;align-items:baseline;justify-content:flex-start;gap:12px;text-align:left}
.pg[data-layout=phone] .room-sheet .sheet-h>.rs-read button{text-align:left;min-width:0}
.pg[data-layout=phone] .room-sheet .rs-off{width:44px;height:44px;padding:0;justify-content:center;border-radius:22px}
.pg[data-layout=phone] .room-sheet .rs-off .lbl{display:none}
/* Item 140: All off's kept space in a room heading while nothing is on: the same size, nothing drawn, not tappable. */
.rs-off.rs-keep{visibility:hidden;pointer-events:none}
.pg[data-layout=phone] .hstats{grid-template-columns:repeat(2,minmax(0,1fr))}
.pg[data-layout=phone] .hist-range{display:flex;width:100%}.pg[data-layout=phone] .hist-range button{flex:1;justify-content:center;height:38px}
.pg[data-layout=phone] .hc-plot,.pg[data-layout=phone] .hc-y{height:180px}
.set-switch{flex:none;display:flex;padding:4px;margin:-4px}.set-switch .switch{display:block;flex:none}
@media (prefers-reduced-motion:reduce){.blob{animation:none}*,*::before,*::after{animation-iteration-count:1!important}}
/* ── layers a theme file draws in (core/themefile.js): the wallpaper and twelve .th-fx layers in .ambient (.th-a to .th-c, .th-i to .th-q), behind the cards, and five more
   (.th-d to .th-h) in .th-front, in front of the cards and under popups, for what trims the screen's edge or passes by in front. None of them takes a tap.
   The core applies the motion rules, so a theme can't forget them: moving only with data-motion=on, still under a panel and in Clock Mode,
   and not at all with Animations off or reduced motion. .th-wall follows them too (2.25.9), for a picture theme that pans on a phone ── */
:where(.ambient,.th-front) :where(.th-wall,.th-fx){position:absolute;inset:0;display:none;pointer-events:none}
.th-front{position:absolute;inset:0;z-index:30;overflow:hidden;pointer-events:none;display:none}
.pg[data-season] .ambient{inset:0}
.pg[data-season] .th-front{display:block}
.pg[data-season][data-bar] .rail{z-index:31}   /* a bar of buttons stays above the trim */
:where(.pg[data-season]) :where(.ambient,.th-front) :where(.th-wall,.th-fx){display:block}   /* no weight, so a theme's own rules always win */
/* pseudo-elements can't go inside :is(), so each gets a selector of its own */
:is(.pg:not([data-motion=on]),.pg[data-sheet],.pg[data-clock]) :is(.th-wall,.th-fx,.th-fx *),:is(.pg:not([data-motion=on]),.pg[data-sheet],.pg[data-clock]) .th-fx::before,:is(.pg:not([data-motion=on]),.pg[data-sheet],.pg[data-clock]) .th-fx::after{animation-play-state:paused!important}
:is(.pg[data-motion=off],.pg[data-motion=static],.pg[data-motion=still]) :is(.th-wall,.th-fx,.th-fx *),:is(.pg[data-motion=off],.pg[data-motion=static],.pg[data-motion=still]) .th-fx::before,:is(.pg[data-motion=off],.pg[data-motion=static],.pg[data-motion=still]) .th-fx::after{animation:none!important}
@media (prefers-reduced-motion:reduce){:is(.th-wall,.th-fx,.th-fx *),.th-fx::before,.th-fx::after{animation:none!important}}
`;

export const CSS = DEMO_CSS + EXTRA_CSS + VEHICLES_CSS + COVERS_CSS + SPORTS_CSS + ANNOUNCE_CSS + BELL_CSS + CHECK_CSS + DISPLAYS_CSS + ALARMS_CSS + FAMILY_CSS + HA_STYLES + CAL_EXTRA_STYLES + REMOTE_CSS + MX_CSS + PHONE_CSS + WXSKY_CSS + UPDATE_CSS + CLOCK_CSS + SAVER_CSS + NAV_CSS + FEED_CSS + FLAT_CSS + SETTINGS_CSS + STARSHIP_CSS + SYNTHWAVE_CSS + TILE_CSS + BDAY_CSS + POPUP_CSS + ACTION_MENU_CSS;   // themes last (the birthday overlay after them: it sits on top of every theme): they repaint everything before them
