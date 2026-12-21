// The Sports page (2.48.0): a card for each team TeamTracker follows, like Climate's thermostats, with the Schedule beside them,
// a game's details on a tap and the standard press-and-hold menu. PG Dash only reads TeamTracker's sensors (src/core/sports.js).
import {icon} from './icons.js';
import {esc, menuIdLine, menuSwitch} from './html.js';
import {arranged} from '../core/arrange.js';
import {itemBits, sectionAttr, settingsLink} from './arrange.js';
import {dealBlocks, padColumns} from '../core/pagelayout.js';
import {pageGrid} from './pagegrid.js';
import {allTeams, pageTeams, scheduleGroups, gameStatus, startsIn, startWord, whenParts, sportsSummary} from '../core/sports.js';
import {homeKind} from '../core/homelayout.js';
import {showsCard} from './home.js';

/** This display's name for a team: the one typed here, or TeamTracker's. */
const sportsName = (p, g) => p?.aliases?.[g.id] || g.team.name || g.team.abbr;
const sportsOrder = p => (sec, ids) => arranged(p || {}, sec, ids);
/** The page's teams for this display. */
export const sportsGames = ctx => pageTeams(ctx.states, ctx.p, sportsOrder(ctx.p));
const scored = g => (g.state === 'IN' || g.state === 'POST') && g.team.score != null && g.opp.score != null;
const sportsColors = g => `--tc:${esc(g.team.color || 'var(--accent)')};--oc:${esc(g.opp.color || 'var(--ink3)')}`;

/**
 * A team's crest: its logo as TeamTracker gives it, drawn as is, or (logos off, none, or it doesn't load) its short name on a
 * circle in its own color.
 */
function sportsBadge(t, logos, cls = '') {
  const c = t.color ? ` style="--c:${esc(t.color)}"` : '', logo = logos && t.logo;
  return `<span class="sp-badge${cls}${logo ? ' has-logo' : ''}"${c}>${logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy" onerror="this.parentNode.classList.remove('has-logo');this.remove()">` : ''}<b>${esc(t.abbr.slice(0, 4))}</b></span>`;
}

/** Both logos, large and faint, behind a card: drawn once, never moving. */
const sportsGhost = (g, logos) => (logos && (g.team.logo || g.opp.logo) ? `<span class="sp-ghost" aria-hidden="true">${[g.team.logo, g.opp.logo].map((l, i) => (l ? `<img class="g${i}" src="${esc(l)}" alt="" loading="lazy" onerror="this.remove()">` : '')).join('')}</span>` : '');

/**
 * The card's face: your team, then the middle, then the other team. The middle is when the game is (the day large, the time under
 * it) until it starts, then the score, with the clock or Final under it. `big` for the details.
 */
function sportsFace(ctx, g, big = false) {
  const p = ctx.p, logos = p.sportsLogos !== false, sc = scored(g), now = ctx.now || new Date();
  const side = (t, other, which, name) => `<div class="sp-team${g.state === 'POST' && other.winner && !t.winner ? ' lost' : ''}">
      ${sportsBadge(t, logos, big ? ' lg' : '')}<b>${esc(name)}${g.ball === which ? '<i class="sp-ball" title="Has the ball"></i>' : ''}</b>
      <small>${esc([t.rank ? `#${t.rank}` : '', t.record].filter(Boolean).join(' · ') || ' ')}</small></div>`;
  let mid;
  if (g.state === 'BYE' || g.state === 'NONE') mid = `<b class="sp-day">${g.state === 'BYE' ? 'Bye week' : 'No game'}</b>`;
  else if (sc) {
    const st = g.state === 'IN' ? g.clock || 'On now' : 'Final';
    mid = `<div class="sp-big num"><span${g.team.score > g.opp.score ? ' class="ahead"' : ''}>${g.team.score}</span><i>–</i><span${g.opp.score > g.team.score ? ' class="ahead"' : ''}>${g.opp.score}</span></div>
      <span class="sp-clock${g.state === 'IN' ? ' on' : ''}">${g.state === 'IN' ? '<i class="sp-dot"></i>' : ''}${esc(st)}</span>`;
  } else {
    const w = whenParts(g, now, ctx.use24);
    mid = `<small class="sp-at">${g.home ? 'vs' : 'at'}</small><b class="sp-day">${esc(w.day)}</b>${w.date ? `<span class="sp-date">${esc(w.date)}</span>` : ''}<span class="sp-time num">${esc(w.time)}</span>`;
  }
  const mine = big ? g.team.name || g.team.abbr : p.aliases?.[g.id] || g.team.name || g.team.abbr;
  return `<div class="sp-face">${side(g.team, g.opp, 'team', mine)}<div class="sp-mid">${mid}</div>${g.state === 'BYE' || g.state === 'NONE' ? '<div></div>' : side(g.opp, g.team, 'opp', g.opp.name || g.opp.abbr)}</div>`;
}

/** Each side's chance of winning, as TeamTracker gives it, in the two teams' colors. */
function sportsOdds(g) {
  if (g.winProb == null) return '';
  const t = Math.round(g.winProb * 100), o = g.oppProb != null ? Math.round(g.oppProb * 100) : 100 - t;
  return `<div class="sp-prob" aria-label="Chance of winning: ${esc(g.team.abbr)} ${t}%, ${esc(g.opp.abbr)} ${o}%"><span>${esc(g.team.abbr)} <b class="num">${t}%</b></span>
    <div class="sp-bar"><i style="flex:${t}"></i><i style="flex:${Math.max(0, o)}"></i></div><span><b class="num">${o}%</b> ${esc(g.opp.abbr)}</span></div>`;
}

/**
 * Under the line: on the left what's next in words (Puck drop in 2 days, the down and distance, how it ended) with the stadium and
 * town; on the right the betting line, the over/under and the channel. A long list of channels stops at two lines.
 */
function sportsFoot(ctx, g) {
  const now = ctx.now || new Date(), line = (cls, text) => (text ? `<span${cls ? ` class="${cls}"` : ''}>${esc(text)}</span>` : '');
  let head, left = [g.venue, g.location], right = [];
  if (g.state === 'PRE') { const soon = startsIn(g, now); head = soon ? `${startWord(g)} ${soon}` : 'Coming up'; right = [['sp-odds', g.odds], ['', g.overUnder != null ? `O/U: ${g.overUnder}` : ''], ['sp-tv', g.tv]]; }
  else if (g.state === 'IN') { head = g.down || (g.period ? `Period ${g.period}` : 'On now'); left = [g.venue]; right = [['sp-tv', g.tv]]; }
  else if (g.state === 'POST') {
    const res = g.team.winner ? 'Won' : g.opp.winner ? 'Lost' : g.team.score != null && g.team.score === g.opp.score ? 'Tied' : 'Final';
    head = `<b class="sp-res-${res.toLowerCase()}">${res}</b>`; right = [['', g.at ? g.at.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'}) : '']];
  } else head = g.state === 'BYE' ? 'Off this week' : 'Nothing scheduled';
  const headHtml = g.state === 'POST' ? head : esc(head);
  return `<div class="sp-foot"><div class="sp-l"><b class="sp-next">${headHtml}</b>${left.map(t => line('', t)).join('')}</div>
    <div class="sp-r">${right.map(([c, t]) => line(c, t)).join('')}</div></div>`;
}

/** One team's card. A tap opens the game's details; hold it for the menu. While arranging it only moves. */
function sportsTeamCard(ctx, g) {
  const b = itemBits(ctx, 'teams', g.id), p = ctx.p, name = sportsName(p, g), live = g.state === 'IN';
  const tap = b.on ? '' : ` data-act="team-open" data-id="${esc(g.id)}" role="button" aria-label="${esc(name)}: game details · hold for the menu"`;
  return `<section class="card sp-card s-${g.state.toLowerCase()}${b.cls}" ${b.attrs}${tap} style="${sportsColors(g)}" data-key="spc-${esc(g.id)}${b.on ? '-mv' : ''}">${b.badge}
    ${sportsGhost(g, p.sportsLogos !== false)}${live ? '<span class="sp-live"><i></i>LIVE</span>' : ''}
    ${sportsFace(ctx, g)}
    ${live && g.lastPlay ? `<p class="sp-play">${esc(g.lastPlay)}</p>` : ''}
    ${live ? sportsOdds(g) : ''}
    ${sportsFoot(ctx, g)}
  </section>`;
}

/** One row of the Schedule: when, the two teams, and the score. Tap for the details, hold for the team's menu. */
function sportsRow(ctx, g) {
  const now = ctx.now || new Date(), sc = scored(g), st = gameStatus(g, now, {use24: ctx.use24}), logos = ctx.p.sportsLogos !== false;
  const hold = ctx.arrange ? '' : ` data-hold="${esc(g.id)}" data-sec="teams"`;
  const res = g.state === 'POST' ? (g.team.winner ? '<em class="w">W</em>' : g.opp.winner ? '<em class="l">L</em>' : '') : '';
  return `<button class="sp-srow s-${g.state.toLowerCase()}" data-act="team-open" data-id="${esc(g.id)}"${hold} data-key="sps-${esc(g.id)}" style="${sportsColors(g)}">
    <span class="sp-when">${g.state === 'IN' ? '<i class="sp-dot"></i>' : ''}${esc([st, g.state === 'POST' && g.at ? g.at.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'}) : '', g.league].filter(Boolean).join(' · '))}</span>
    <span class="sp-who">${sportsBadge(g.team, logos, ' sm')}<b>${esc(g.team.abbr)}</b><i>${g.state === 'BYE' || g.state === 'NONE' ? '' : g.home ? 'vs' : 'at'}</i>${g.state === 'BYE' || g.state === 'NONE' ? `<span class="sp-none">${g.state === 'BYE' ? 'Bye week' : 'Nothing scheduled'}</span>` : `${sportsBadge(g.opp, logos, ' sm')}<b>${esc(g.opp.abbr)}</b>`}</span>
    <span class="sp-res num">${sc ? `${g.team.score}–${g.opp.score}` : g.state === 'PRE' && g.tv ? `<small>${esc(g.tv)}</small>` : ''}${res}</span></button>`;
}

function sportsSchedule(ctx, games) {
  if (!games.length) return '';
  return `<section class="card scroll sp-sched" data-key="sp-sched"><div class="card-h"><h3>Schedule</h3><span class="sub">${games.filter(g => g.state === 'IN').length ? 'Live scores' : 'Your teams'}</span></div>
    <div class="sp-groups">${scheduleGroups(games).map(([k, title, list]) => `<div class="sp-group" data-key="spg-${k}"><div class="rt-floor">${esc(title)}</div>${list.map(g => sportsRow(ctx, g)).join('')}</div>`).join('')}</div></section>`;
}

/** The page's blocks: each team, then the Schedule. */
export function sportsBlocks(ctx) {
  const {p, layout} = ctx, games = sportsGames(ctx), ids = games.map(g => g.id);
  const items = {...Object.fromEntries(games.map(g => [g.id, {name: sportsName(p, g), icon: 'trophy', sec: 'teams', half: layout?.name !== 'phone'}])), 'card.sched': {name: 'Schedule', icon: 'calendar', px: 340}};
  const side = ids.length ? ['card.sched'] : [];
  return {items, std: layout?.name === 'wide' ? padColumns([...dealBlocks(ids, Math.min(ids.length, 2)), ...(side.length ? [side] : [])], 3) : [[...ids, ...side]]};
}

export function renderSports(ctx) {
  const {p} = ctx, all = allTeams(ctx.states), games = sportsGames(ctx), head = sub => `<div class="page-h"><h1>Sports</h1>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</div>`;
  if (!all.length) return `<div class="view" data-key="sports">${head('')}<div class="empty">No TeamTracker sensors in Home Assistant. Add the TeamTracker integration, one sensor per team, and each team gets a card here. ${settingsLink('sports', 'Sports settings')}</div></div>`;
  if (!games.length) return `<div class="view" data-key="sports">${head('')}<div class="empty">Every team is hidden on this display. <button class="chip" data-act="show-hidden" data-sec="teams">${icon('eyeoff')}Hidden (${all.length})</button></div></div>`;
  const sched = sportsSchedule(ctx, games), card = g => sportsTeamCard(ctx, g), byId = new Map(games.map(g => [g.id, g]));
  const own = pageGrid(ctx, 'sports', sportsBlocks(ctx), 'sports', ids => ids.map(id => (id === 'card.sched' ? sched : card(byId.get(id)))).join(''));
  return `<div class="view" data-key="sports">${head(sportsSummary(games, ctx.now || new Date(), {use24: ctx.use24}))}
    ${own || `<div class="sports" data-n="${games.length}"><div class="sp-teams" ${sectionAttr('teams')}>${games.map(card).join('')}</div>${sched}</div>`}</div>`;
}

const sportsHead = (g, title, sub) => `<div class="sheet-h"><span class="iconbtn sp-hic" style="${sportsColors(g)}">${icon('trophy')}</span><div><h2>${esc(title)}</h2><span>${esc(sub)}</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>`;
const sportsGame = (ctx, id) => allTeams(ctx.states).find(g => g.id === id) || null;

/** A game's details (a tap on a team's card or a Schedule row): the score large, then what's going on and where to watch. */
export function teamSheet(ctx, id) {
  const g = sportsGame(ctx, id), p = ctx.p;
  if (!g) return '';
  const now = ctx.now || new Date(), name = sportsName(p, g);
  const when = g.at ? g.at.toLocaleString('en-US', {weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: !ctx.use24}) : '';
  const fact = (ic, k, v) => (v ? `<div class="sp-fact">${icon(ic)}<span>${esc(k)}</span><b>${esc(v)}</b></div>` : '');
  const facts = [fact('calendar', g.state === 'POST' ? 'Played' : 'Starts', when), g.state === 'PRE' ? fact('clock', 'Kickoff', startsIn(g, now)) : '',
    fact('pin', 'Where', [g.venue, g.location].filter(Boolean).join(', ')), fact('tv', 'On', g.tv), g.state === 'IN' ? fact('sparkle', 'Down', g.down) : '',
    g.state === 'PRE' ? fact('sparkle', 'Line', g.odds) : '', g.state === 'PRE' && g.overUnder != null ? fact('sparkle', 'Over/under', String(g.overUnder)) : '',
    g.state === 'IN' && g.timeouts.some(t => t != null) ? fact('clock', 'Timeouts', `${g.team.abbr} ${g.timeouts[0] ?? '–'} · ${g.opp.abbr} ${g.timeouts[1] ?? '–'}`) : ''].join('');
  const onHome = homeKind(ctx.layout?.name) && showsCard(p, 'sports'), off = (p.sportsOff || []).includes(g.id);
  return `${sportsHead(g, `${name} ${g.home ? 'vs' : 'at'} ${g.opp.name || g.opp.abbr}`, [g.league, g.event && g.event !== g.league ? g.event : ''].filter(Boolean).join(' · ') || 'TeamTracker')}
    <div class="sp-board s-${g.state.toLowerCase()}" style="${sportsColors(g)}">${sportsGhost(g, p.sportsLogos !== false)}${sportsFace(ctx, g, true)}${g.state === 'IN' ? sportsOdds(g) : ''}</div>
    ${g.state === 'IN' && g.lastPlay ? `<div class="sect-t">Last play</div><p class="sp-play big">${esc(g.lastPlay)}</p>` : ''}
    ${facts ? `<div class="sp-facts">${facts}</div>` : ''}
    <div class="actions-list">${onHome && !p.locked ? menuSwitch('sports-team', 'home', 'On Home’s Sports card', off ? 'Not on Home' : 'Shows on Home', !off, `data-v="${esc(g.id)}"`) : ''}
      <button class="gn" data-act="more" data-id="${esc(g.id)}"><span class="st" style="background:var(--track)">${icon('settings')}</span>More settings<span>Home Assistant</span></button></div>
    ${p.showIds ? menuIdLine(g.id) : ''}`;
}

/** The press-and-hold menu for a team, like a thermostat's: its game, then Rename, Move, Hide, Home's card and the page's settings. */
export function teamMenuSheet(ctx, s) {
  const g = sportsGame(ctx, s.id), p = ctx.p;
  if (!g) return '';
  const alias = p.aliases?.[g.id], name = sportsName(p, g), haName = g.team.name || g.team.abbr;
  const head = sportsHead(g, name, alias ? `TeamTracker name: ${haName}` : [g.league, g.sport && g.sport.toLowerCase() !== g.league.toLowerCase() ? g.sport[0].toUpperCase() + g.sport.slice(1) : ''].filter(Boolean).join(' · ') || 'Team');
  if (s.renaming) {
    return `${head}<div class="sect-t">Name on this display</div>
      <div class="rename"><input class="field" data-alias-input value="${esc(name)}" maxlength="60" placeholder="${esc(haName)}" autocomplete="off">
        <button class="btn primary" data-act="alias-save" data-id="${esc(g.id)}">Save</button></div>
      <p class="hint">Only this display uses this name. Home Assistant isn't changed.${alias ? ` <button class="linkbtn" data-act="alias-reset" data-id="${esc(g.id)}">Use “${esc(haName)}” again</button>` : ''}</p>`;
  }
  const row = (act, ic, label, sub, attrs = '') => `<button class="gn" data-act="${act}" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub || '')}</span></button>`;
  const id = `data-id="${esc(g.id)}"`, st = gameStatus(g, ctx.now || new Date(), {use24: ctx.use24});
  const own = row('team-open', 'trophy', g.state === 'IN' ? 'Watch the score' : 'Game details', st, id) + row('more', 'settings', 'More settings', 'Home Assistant', id);
  const foot = p.showIds ? menuIdLine(g.id) : '';
  if (p.locked) return `${head}<div class="actions-list">${own}</div><p class="hint">${icon('lock')} Interface lock is on, so this can’t be renamed, moved or hidden. Turn it off in Settings.</p>${foot}`;
  const many = sportsGames(ctx).length > 1, off = (p.sportsOff || []).includes(g.id), onHome = homeKind(ctx.layout?.name) && showsCard(p, 'sports');
  return `${head}<div class="actions-list">${own}<div class="menu-gap"></div>
    ${row('team-rename', 'pencil', 'Rename', alias ? 'Alias set · this display only' : 'On this display only', id)}
    ${many ? row('page-arrange', 'grip', 'Move', 'Adjust the Sports page', 'data-v="sports"') : ''}
    ${onHome ? menuSwitch('sports-team', 'home', 'On Home’s Sports card', off ? 'Not on Home' : 'Shows on Home', !off, `data-v="${esc(g.id)}"`) : ''}
    ${row('hide-item', 'eyeoff', 'Hide', 'From Sports on this display', `${id} data-sec="teams"`)}
    ${row('set-open', 'settings', 'Sports settings', 'Teams, logos and Home’s card', 'data-v="sports"')}
  </div>${foot}`;
}

// The page's styles. Theme colors, plus each team's own color as a thin edge and its badge; nothing moves but the live dot's glow,
// and only with Animation on. Sizes for wide first, then the smaller layouts.
export const SPORTS_CSS = `
.sports{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:var(--gap);height:calc(100% - 58px);min-height:0}
.sports>*{min-width:0}
.sp-teams{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:var(--gap);align-content:start;align-items:start;grid-auto-rows:max-content;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;margin:-12px;padding:12px}
.pg[data-layout=wide] .sports[data-n="1"] .sp-teams,.pg[data-layout=wide] .sports[data-n="2"] .sp-teams{grid-template-columns:repeat(auto-fit,minmax(250px,1fr))}
.pg:not([data-layout=wide]) .sports{grid-template-columns:minmax(0,1fr);height:auto}
.pg:not([data-layout=wide]) .sp-teams{overflow:visible;margin:0;padding:0;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}
.pg:not([data-layout=wide]) .sp-sched{height:auto}
.pg[data-motion=on] .sp-live i{animation:sp-pulse 1.6s ease-in-out infinite}
@keyframes sp-pulse{50%{opacity:.35}}
.sp-ball{flex:none;width:9px;height:9px;border-radius:50%;background:var(--warn)}
.sp-prob{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;font-size:12px;color:var(--ink3)}
.sp-prob b{color:var(--ink);font-weight:650}
.sp-bar{display:flex;gap:3px;height:8px}
.sp-bar i{min-width:3px;border-radius:4px;background:var(--tc)}.sp-bar i+i{background:var(--oc)}
.pg[data-layout=wide] .sports:not([data-n="1"]) .sp-card.s-in:first-child{grid-column:span 2}
.sp-card{display:flex;flex-direction:column;gap:12px;cursor:pointer;overflow:hidden;isolation:isolate}
.sp-card::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(100deg,color-mix(in srgb,var(--tc) 22%,transparent),transparent 42%,transparent 58%,color-mix(in srgb,var(--oc) 22%,transparent))}
.sp-card.s-in{border-color:rgba(255,77,77,.5)}
.sp-card.s-bye,.sp-card.s-none{opacity:.75}
.sp-ghost{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
.sp-ghost img{position:absolute;top:-18%;height:96%;width:auto;max-width:60%;object-fit:contain;opacity:.09}
.sp-ghost .g0{left:-14%;-webkit-mask-image:linear-gradient(90deg,#000 35%,transparent 92%);mask-image:linear-gradient(90deg,#000 35%,transparent 92%)}
.sp-ghost .g1{right:-14%;-webkit-mask-image:linear-gradient(270deg,#000 35%,transparent 92%);mask-image:linear-gradient(270deg,#000 35%,transparent 92%)}
.sp-live{position:absolute;top:10px;left:50%;translate:-50% 0;display:inline-flex;align-items:center;gap:6px;height:22px;padding:0 9px;border-radius:11px;background:rgba(255,77,77,.16);color:#ff6b6b;font-size:10.5px;font-weight:750;letter-spacing:.08em}
.sp-live i,.sp-dot{flex:none;width:8px;height:8px;border-radius:50%;background:#ff4d4d;box-shadow:0 0 0 2px rgba(255,77,77,.25)}
.pg[data-motion=on] .sp-live i{animation:sp-pulse 1.6s ease-in-out infinite}
@keyframes sp-pulse{50%{opacity:.35}}
.sp-face{display:grid;grid-template-columns:minmax(0,1fr) minmax(76px,auto) minmax(0,1fr);align-items:start;gap:6px;padding-top:6px}
.sp-team{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;text-align:center}
.sp-team>b{display:flex;align-items:center;justify-content:center;gap:6px;max-width:100%;margin-top:6px;font-size:18px;font-weight:600;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-team small{font-size:13px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.sp-team.lost{opacity:.5}
.sp-ball{flex:none;width:9px;height:9px;border-radius:50%;background:var(--warn)}
.sp-mid{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:72px;align-self:center;text-align:center;gap:2px}
.sp-at{font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--ink3)}
.sp-day{font-size:19px;font-weight:600;line-height:1.15}
.sp-date{font-size:13px;color:var(--ink2)}
.sp-time{font-size:14px;color:var(--ink2)}
.sp-clock{display:inline-flex;align-items:center;gap:6px;margin-top:4px;font-size:13px;font-weight:650;color:var(--ink2);white-space:nowrap}
.sp-clock.on{color:#ff6b6b}
.sp-badge{position:relative;flex:none;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:var(--c,var(--track));box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
.sp-badge b{font-size:15px;font-weight:800;letter-spacing:.03em;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.45)}
.sp-badge.has-logo{background:none;box-shadow:none;border-radius:0}
.sp-badge.has-logo b{display:none}
.sp-badge img{width:100%;height:100%;object-fit:contain}
.sp-badge.lg{width:88px;height:88px}.sp-badge.lg b{font-size:19px}
.sp-badge.sm{width:22px;height:22px}.sp-badge.sm b{font-size:0}
.sp-big{display:flex;align-items:baseline;gap:6px;font-size:38px;font-weight:700;letter-spacing:-.03em;line-height:1}
.sp-big span{color:var(--ink2)}.sp-big span.ahead{color:var(--ink)}
.sp-big i{font-style:normal;font-weight:300;color:var(--ink3);font-size:.6em}
.sp-play{margin:0;padding:9px 12px;border-radius:var(--r-md);background:var(--tile);border-left:3px solid var(--tc);font-size:13px;line-height:1.4;color:var(--ink2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sp-play.big{-webkit-line-clamp:4;font-size:15px;margin-bottom:4px}
.sp-foot{display:flex;align-items:flex-start;gap:12px;padding-top:12px;border-top:1px solid var(--stroke-hi,var(--stroke));margin-top:auto}
.sp-l,.sp-r{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:13px;color:var(--ink2);line-height:1.3}
.sp-l>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp-l{flex:1 1 auto}
.sp-r{flex:0 1 auto;align-items:flex-end;text-align:right;max-width:min(170px,45%)}
.sp-next{font-size:16px;font-weight:600;color:var(--ink);line-height:1.25}
.sp-card.s-in .sp-next{color:#ff6b6b}
.sp-res-won{color:var(--good)}.sp-res-lost,.sp-res-tied{color:var(--ink2)}
.sp-odds{font-size:16px;font-weight:600;color:var(--ink)}
.sp-tv{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.sp-board{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;gap:14px;padding:18px 16px;margin:4px 0 14px;border-radius:var(--r-lg);background:var(--tile);border:1px solid var(--stroke)}
.sp-board::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(100deg,color-mix(in srgb,var(--tc) 22%,transparent),transparent 42%,transparent 58%,color-mix(in srgb,var(--oc) 22%,transparent))}
.sp-board .sp-big{font-size:58px}
.sp-board .sp-day{font-size:24px}
.sp-board .sp-team>b{white-space:normal}
.pg[data-layout=mini] .sp-card{gap:8px}
.pg[data-layout=mini] .sp-badge{width:46px;height:46px}
.pg[data-layout=mini] .sp-badge.lg{width:64px;height:64px}
.pg[data-layout=mini] .sp-team>b{font-size:15px}
.pg[data-layout=mini] .sp-big{font-size:30px}
.pg[data-layout=mini] .sp-board .sp-big{font-size:42px}
.pg[data-layout=mini] .sp-day{font-size:16px}
.pg[data-layout=mini] .sp-next{font-size:14px}
.pg[data-layout=mini] .sp-teams{grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}
.sp-groups{display:flex;flex-direction:column;gap:4px}
.sp-group .rt-floor:first-child{margin-top:0}
.sp-srow{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'who res' 'when when';align-items:center;gap:4px 10px;width:100%;min-height:48px;padding:8px 10px;margin-bottom:6px;border-radius:var(--r-md);border:1px solid var(--stroke);background:var(--tile);color:inherit;font:inherit;text-align:left;cursor:pointer}
.sp-srow.s-in{border-color:rgba(255,77,77,.4)}
.sp-when{grid-area:when;display:flex;align-items:center;gap:6px;min-width:0;font-size:12px;font-weight:600;color:var(--ink3);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp-srow.s-in .sp-when{color:#ff6b6b}
.sp-who{grid-area:who;display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap;overflow:hidden}
.sp-who b{font-size:14px;font-weight:700}
.sp-who i{font-style:normal;font-size:11px;color:var(--ink3);text-transform:uppercase;letter-spacing:.06em}
.sp-none{font-size:12px;color:var(--ink3)}
.sp-res{grid-area:res;display:flex;align-items:center;gap:6px;font-size:15px;font-weight:700;white-space:nowrap}
.sp-res small{max-width:110px;overflow:hidden;text-overflow:ellipsis;font-size:11px;font-weight:600;color:var(--ink3)}
.sp-res em{font-style:normal;font-size:11px;font-weight:800;width:20px;height:20px;border-radius:6px;display:grid;place-items:center}
.sp-res em.w{background:color-mix(in srgb,var(--good) 22%,transparent);color:var(--good)}
.sp-res em.l{background:var(--track);color:var(--ink3)}
.sp-hic{color:#fff;background:var(--tc)!important}
.sp-facts{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin-bottom:12px}
.sp-fact{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;column-gap:10px;align-items:center;padding:10px 12px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke)}
.sp-fact svg.i{grid-row:1/3;width:18px;height:18px;color:var(--ink3)}
.sp-fact span{font-size:11px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:var(--ink3)}
.sp-fact b{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis}
`;
