// Interface lock: on a locked display the controls work as usual, and nothing that changes the dashboard is offered. It guards against
// slips, not people: it has no PIN, and Settings always has the switch that turns it off.

// Every action that changes what this display shows or how it's arranged. Device controls, pages, panels and folding a card aren't here.
const LOCKED_ACTS = new Set(['pg-change', 'ring-setup', 'ring-anyone', 'hacard-new', 'hacard-edit', 'hacard-preview', 'hacard-save', 'hacard-delete', 'hacard-copy', 'hacard-copy-dash', 'hacard-copy-pick', 'protect-pick', 'protect-arm', 'ann-set-edit', 'ann-set-del', 'ticker-on', 'ticker-cals', 'ticker-cal', 'tile-size', 'tile-move', 'tile-keep', 'tile-remove', 'tile-arrange', 'tile-add', 'classic-add', 'tile-add-do', 'tiles-set', 'tiles-start', 'tiles-screen-add', 'tiles-screen-remove', 'tiles-screen-move', 'tiles-screen-name', 'ptz-add', 'ptz-add-save', 'sync-del', 'space-add', 'space-kind', 'space-toggle', 'space-rename', 'space-name-save', 'home-add', 'home-change', 'pick-player', 'home-auto', 'home-room-open', 'home-room', 'player-add-open', 'player-add', 'home-player-toggle', 'home-arrange', 'home-reset', 'page-arrange', 'page-reset',
  'sc-arrange', 'add-sc', 'climate-sc-add', 'cam-sc-add', 'climate-sc-arrange', 'pick', 'rename', 'alias-save', 'alias-reset', 'move', 'hide-item', 'unhide-item', 'show-hidden', 'unhide', 'shortcut-toggle', 'cam-primary', 'cam-live', 'cam-change', 'cam-swap', 'home-cam-open', 'home-cam-pick', 'home-cam-toggle', 'sports-team', 'wr-show-card', 'team-rename', 'source', 'ignore-issue', 'restore-issue', 'show-ignored',
  'toggle-page', 'pages-reset', 'show-tap', 'toggle-cal', 'quick-preset', 'quick-adjust', 'quick-open', 'quick-tap', 'device-edit', 'clock-actions', 'clock-set', 'saver', 'clock-photo-clear', 'import-open', 'import-do', 'reset-ask', 'reset-next', 'reset-do',
  'find-open', 'place-open', 'place', 'place-ha', 'place-ha-cancel', 'place-ha-do', 'place-undo', 'reading-rooms', 'reading-open', 'reading-set', 'contact-open', 'contact-set', 'car-photo-reset', 'vehicle-set', 'volume-from-open', 'volume-from', 'sched-resume', 'sched-add', 'sched-move', 'sched-on', 'sched-defaults', 'bday-add', 'bday-set', 'bday-del', 'bday-photo-del', 'topt']);
// Folding a card is part of using Home, and the lock itself has to turn off.
const FREE_SETTINGS = new Set(['locked', 'statusOpen', 'agendaOpen', 'shortcutsOpen', 'houseOpen', 'peopleOpen', 'energyOpen', 'shadesOpen', 'mediaOpen', 'cameraOpen', 'sportsOpen']);

/** Does Interface lock hold back this action? `k` is the setting a 'set' action changes. */
export const isLockedAct = (act, k) => LOCKED_ACTS.has(act) || (act === 'set' && !FREE_SETTINGS.has(k));
/** Things held that have only a menu for changing the dashboard: pages, Home's cards and tiles, and an alert's ignore menu. */
export const isLockedHold = id => /^(page|card|tile|player|issue|addbox|pg)[.:]/.test(id);
