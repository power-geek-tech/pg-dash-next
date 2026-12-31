# PG Dash (Next): instructions for coding agents

These apply to every assistant working in this repository. `CLAUDE.md` holds the same rules for Claude, with a few of its own;
the developer guide is [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Settings has a binding design standard

Before changing anything in Settings (its pages, sub-pages, pickers, the popups it opens, the lock screen, `src/ui/settings*.js`,
`src/ui/setshell.js`):

1. Read [docs/SETTINGS-DESIGN-STANDARD.md](docs/SETTINGS-DESIGN-STANDARD.md) in full and follow it. The approved demo is the visual source of truth;
   its public copy, `docs/design/settings/sanitized-settings-demo.html`, is the one in the repository (the original stays private).
2. Build with the shared components (rows, groups, headings, ⓘ, dropdowns, switches, buttons, page rows) and the shared
   stylesheet, `src/ui/settings-styles.js`. No one-off CSS, new boxes, other controls or other typography.
3. Run `npm test` and `npm run settings:visual` ([how](docs/design/settings/TESTING-SETTINGS.md)), and add a screen to the
   baseline for a new page or state.
4. A material change to the look needs the owner's explicit approval first. Never rewrite the visual baseline to make a check pass.

## Everything else

- PG Dash is public: nothing built around one household, and no personal names, addresses, entity IDs or tokens in code, docs,
  tests or screenshots. Tests and the demo use made-up houses.
- Don't push, merge, tag or publish a release without the owner's approval. Release notes follow *Releasing* in
  docs/DEVELOPMENT.md, thank-you included.
