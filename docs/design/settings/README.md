# The approved Settings design

Two copies of the interactive demo the project owner approved for PG Dash Settings, the visual source of truth that
[the Settings design standard](../../SETTINGS-DESIGN-STANDARD.md) is held to:

- **`approved-settings-demo.html`, the original** (SHA-256 `b7b6af7840ef194faa15bdad3f19d08e477cc4fb6c195e37827e7805d9667b9a`).
  Its sample data names real people, so it is kept privately by the project owner: git ignores it, and it is never committed,
  published, screenshotted or quoted. Where it is in a checkout, `test/settings-design.test.js` checks it byte for byte.
- **`sanitized-settings-demo.html`, the public reference** (SHA-256 `94e01ffab24b12bacbd8c35115de86f0053ed7d9ef589cad8d4d9f3e121f9f5c`).
  The same file with fictional names, devices and household in its sample data. Its markup, styles and scripts are the original's,
  unchanged, so it looks and behaves exactly the same; the test checks that wherever the original is present. Open it in any browser;
  it needs nothing else. The side-by-side pictures (`npm run settings:visual -- --reference`) use it.

- **Never edit either.** Don't reformat them, fix them or change them to make PG Dash look like a match.
- They are a simulation: their data, rooms, names and behavior are made up for the design. Production behavior comes from PG Dash.
- They are a development reference only. The Home Assistant Marketplace installs `dist/pg-dash-next.js` alone, and GitHub Pages
  publishes `demo/` and `dist/`, so neither reaches a display.

How the real Settings is compared with it: [TESTING-SETTINGS.md](TESTING-SETTINGS.md).
