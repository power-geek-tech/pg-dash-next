// The one-time "Set up PG Dash?" prompt. It runs when the module loads on any dashboard, even one without the card,
// so a fresh install offers itself right after the browser reloads.
import {BOARD_MARK_KEY, SIDEBAR_KEY, boardHasCard, boardPath, boardCreateMsg, boardConfig, sidebarFirst, boardOffer} from '../core/firstrun.js';
import {PROFILE_KEY} from '../core/profiles.js';

const BOARD_CSS = `:host{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(0,0,0,.45);font-family:var(--ha-font-family-body,Roboto,system-ui,sans-serif)}
.bx{width:min(420px,calc(100% - 32px));box-sizing:border-box;padding:24px;border-radius:20px;background:var(--card-background-color,#1c1c1e);color:var(--primary-text-color,#fff);box-shadow:0 12px 40px rgba(0,0,0,.4)}
h2{margin:0 0 8px;font-size:20px;font-weight:600}p{margin:0 0 16px;line-height:1.45;color:var(--secondary-text-color,#aaa);font-size:14px}
label{display:flex;gap:10px;align-items:center;margin:0 0 20px;font-size:14px;cursor:pointer}input{width:18px;height:18px;accent-color:var(--primary-color,#03a9f4)}
.row{display:flex;gap:10px;justify-content:flex-end}button{font:inherit;font-size:14px;font-weight:600;padding:10px 18px;border-radius:999px;border:0;cursor:pointer}
.no{background:transparent;color:var(--primary-text-color,#fff)}.yes{background:var(--primary-color,#03a9f4);color:var(--text-primary-color,#fff)}button:disabled{opacity:.5;cursor:default}
.err{color:var(--error-color,#db4437);margin:-8px 0 16px}`;

export function offerBoard(win = window) {
  if (win.__pgDashBoardOffer) return;
  win.__pgDashBoardOffer = true;
  let tries = 0;
  const wait = () => {
    const hass = win.document.querySelector('home-assistant')?.hass;
    if (hass?.connection && hass.user) return void setTimeout(() => boardCheck(win, hass), 3000);   // gives cards on the page time to connect
    if (++tries < 40) setTimeout(wait, 500);
  };
  wait();
}

async function boardCheck(win, hass) {
  if (!hass.user.is_admin) return;
  const send = m => hass.connection.sendMessagePromise(m);
  const data = async key => (await send({type: 'frontend/get_user_data', key}).catch(() => null))?.value;
  try {
    const mark = await data(BOARD_MARK_KEY);
    if (mark) return;
    const displays = Object.keys((await data(PROFILE_KEY))?.displays || {}).length;
    const dashboards = await send({type: 'lovelace/dashboards/list'});
    const inUse = displays > 0 || !!win.__pgDashCardSeen || await boardsUseCard(send, dashboards);
    if (!boardOffer({admin: true, mark, cardSeen: !!win.__pgDashCardSeen, displays, inUse})) return boardMark(send, 'existing');
    boardPrompt(win, send, dashboards);
  } catch (e) { console.info('PG Dash: skipped the setup offer', e?.message || e); }
}

async function boardsUseCard(send, dashboards) {
  const paths = [null, ...(dashboards || []).filter(d => d.mode !== 'yaml').map(d => d.url_path)];
  for (const url_path of paths) {
    const config = await send({type: 'lovelace/config', url_path, force: false}).catch(() => null);
    if (boardHasCard(config)) return true;
  }
  return false;
}

const boardMark = (send, state) => send({type: 'frontend/set_user_data', key: BOARD_MARK_KEY, value: {state, at: new Date().toISOString()}});

function boardPrompt(win, send, dashboards) {
  const host = win.document.createElement('pg-dash-setup');
  const root = host.attachShadow({mode: 'open'});
  root.innerHTML = `<style>${BOARD_CSS}</style><div class="bx" role="dialog" aria-modal="true" aria-label="Set up PG Dash">
    <h2>Set up PG Dash?</h2>
    <p>PG Dash is installed. It can create its own dashboard now, ready to open on each tablet, display or phone.</p>
    <label><input type="checkbox" checked> Put it at the top of my sidebar</label>
    <p class="err" hidden></p>
    <div class="row"><button class="no">No thanks</button><button class="yes">Set up</button></div></div>`;
  const [no, yes] = root.querySelectorAll('button'), err = root.querySelector('.err'), top = root.querySelector('input');
  no.onclick = () => { host.remove(); boardMark(send, 'dismissed').catch(() => {}); };
  yes.onclick = async () => {
    no.disabled = yes.disabled = true;
    yes.textContent = 'Setting up…';
    try {
      const path = await boardCreate(win, send, dashboards, top.checked);
      await boardMark(send, 'created').catch(() => {});
      win.location.assign(`/${path}`);
    } catch (e) {
      err.textContent = `That didn’t work: ${e?.message || e}. You can still set it up by hand, as the README shows.`;
      err.hidden = false;
      no.disabled = yes.disabled = false;
      yes.textContent = 'Try again';
    }
  };
  win.document.body.append(host);
  yes.focus();
}

async function boardCreate(win, send, dashboards, first) {
  const path = boardPath(dashboards);
  const msg = boardCreateMsg(path);
  await send(msg).catch(e => { if (e?.code !== 'invalid_format') throw e; const {mode, ...rest} = msg; return send(rest); });
  await send({type: 'lovelace/config/save', url_path: path, config: boardConfig()});
  if (first) {
    const now = (await send({type: 'frontend/get_user_data', key: SIDEBAR_KEY}).catch(() => null))?.value;
    const next = sidebarFirst(now, path);
    await send({type: 'frontend/set_user_data', key: SIDEBAR_KEY, value: next}).catch(() => {});
    try {   // Home Assistant before the sidebar moved to user data kept the order in this browser
      win.localStorage.setItem('sidebarPanelOrder', JSON.stringify(next.panelOrder));
      win.localStorage.setItem('sidebarHiddenPanels', JSON.stringify(next.hiddenPanels));
    } catch {}
  }
  return path;
}
