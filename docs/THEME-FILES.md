# Theme files

Decided 2026-12-19 (punch list item 7). This replaces the Theme Marketplace proposal.

## The decision

There's no theme marketplace. Every theme ships in PG Dash's release and shows in every display's theme picker. Installing and removing themes per display would gain nothing, because the files are in the release beside the main file anyway. Flat and Studio stay as they are, and Studio stays the base the other themes draw over.

## The rule

- **A theme that's only styles, under about 10 KB gzipped, stays in the main file.** Starship, Synthwave and Steampunk (removed in 3.0.0) were 12.9 KB gzipped together, about 4% of the 306 KB bundle in 2.15.5, so moving them out isn't worth it.
- **A theme with pictures, or anything bigger, goes in its own file**, `themes/<id>/` → `dist/pg-dash-theme-<id>.json`. A display fetches that file from beside the main file only when it picks the theme, and the browser's cache keeps it. A theme with WebP or detailed SVG art is 50 to 300 KB, so 15 of them in the main file would add 1 to 3 MB that every display parses on every load. Punch list item 7C builds this with the first theme that needs it.
- **Theme files hold styles and pictures, never script.** Code inside the dashboard runs with the signed-in user's Home Assistant connection. Motion that needs code (Synthwave's canvas grid, particles for snow, leaves or confetti) stays in the core, and a theme turns it on.
- **The core applies the motion rules.** A theme moves things only on the `.th-fx` layers the core puts in `.ambient` (`.fx` was already taken, by rows of chips), and the core's rules pause or stop them for every `data-motion` except `on`, under an open panel and in Clock Mode, as `src/ui/wxsky.js` does today.

## Findings worth keeping (checked 2026-12-19)

- **Where a file can come from:**
  - **Beside the main file**, as Home Assistant serves it: same origin, no internet.
  - **jsDelivr** (`cdn.jsdelivr.net/gh/power-geek-tech/pg-dash-next@v<version>/…`): allows CORS (`*`) and caches for a year.
  - **raw.githubusercontent.com**: allows CORS, caches for 5 minutes and rate-limits.
  - **GitHub release assets**: no CORS header on the redirect, so a browser fetch fails.
- **What the Home Assistant Marketplace installs:** the Marketplace (formerly HACS, built into Home Assistant since 2026.11) [searches `dist/` first](https://hacs.xyz/docs/publish/plugin/), and says non-JS files belong in `dist/` with the card. It doesn't say whether subfolders are copied, or whether the release asset wins over `dist/`, so 7C starts by testing a release. Its [inclusion rules](https://hacs.xyz/docs/publish/include/) say nothing about downloading at runtime.
- **What already connects outside Home Assistant:**
  - **The family map:** Home Assistant's own map card loads map tiles from the internet.
  - **Some media artwork:** a player's `entity_picture` can be a direct internet address, such as Spotify's cover art.
  - **The README's privacy line:** if 7C ever has to fetch from jsDelivr, give it an asterisk that names these.

## Marketplace test (2.16.1, 2026-12-19)

The Marketplace installed only `pg-dash-next.js`, the file attached to the release: `dist/pg-dash-theme-probe.json` was not copied (404 under `/hacsfiles/pg-dash-next/`). jsDelivr served it at the release tag with `access-control-allow-origin: *`. Theme files therefore load from jsDelivr at `@v<version>`, and the README privacy line gets its asterisk when the first such theme ships.

## The loader (2.18.0)

Built with the Christmas theme. A display tries the file beside the main file first (a manual install that copies `dist/`, and the demo), then jsDelivr at `@v<version>`; it checks the file's id and version, and refuses CSS with `@import` or a `url()` that isn't `data:`. The file is fetched when the theme shows and left to the browser's cache; nothing is stored by PG Dash itself. The page keeps only the theme on screen and the one before it (3.1.1), so trying every theme doesn't fill a tablet's memory, and one chosen again comes back from the browser's cache. How to add one: `docs/DEVELOPMENT.md` → Themes.
