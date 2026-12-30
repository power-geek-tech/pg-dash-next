# The approved Settings design

`approved-settings-demo.html` is the interactive demo the owner approved for PG Dash Settings: the visual source of truth that
[the Settings design standard](../../SETTINGS-DESIGN-STANDARD.md) is held to. Open it in any browser; it needs nothing else.

- **Never edit it.** It is kept byte for byte (SHA-256 `b7b6af7840ef194faa15bdad3f19d08e477cc4fb6c195e37827e7805d9667b9a`,
  checked by `test/settings-design.test.js`). Don't reformat it, fix it or change it to make PG Dash look like a match.
- It is a simulation: its data, rooms, names and behavior are made up for the design. Production behavior comes from PG Dash.
- It is a development reference only. The Home Assistant Marketplace installs `dist/pg-dash-next.js` alone, and GitHub Pages
  publishes `demo/` and `dist/`, so it never reaches a display.

How the real Settings is compared with it: [TESTING-SETTINGS.md](TESTING-SETTINGS.md).
