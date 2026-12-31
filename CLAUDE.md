# PG Dash (Next)

At the start of every session, if `PUNCH-LIST.md` exists, read it and continue from the first item in its Status list that isn't done, following its rules.


Every GitHub release ends with a thank-you to everyone using PG Dash, a shout-out to the bug reporters it fixes, and an invitation to support it through the Support tab at powergeektech.net (not direct Ko-fi or Patreon links), written fresh each time: see *Releasing* in `docs/DEVELOPMENT.md`.

**Settings has a binding design standard.** Before changing anything in Settings (its pages, sub-pages, pickers, the popups it opens, the lock screen, `src/ui/settings*.js`, `src/ui/setshell.js`), read `docs/SETTINGS-DESIGN-STANDARD.md` in full and follow it, with the approved demo as the visual source of truth (its public copy is `docs/design/settings/sanitized-settings-demo.html`; the original stays private). Build with the shared components and `src/ui/settings-styles.js`: no one-off CSS, new boxes, other controls or other type. Run `npm test` and `npm run settings:visual` (see `docs/design/settings/TESTING-SETTINGS.md`). Any material change to the look needs the owner's explicit approval first, and the visual baseline is never rewritten to make a check pass.
