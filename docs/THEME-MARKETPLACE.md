# Theme Marketplace: research and recommendation (item 7A)

Written 2026-12-19 against 2.15.5. This is a proposal, so nothing here is built yet. The decisions waiting for you are in **Decisions needed** at the end.

## Summary

- **Hosting:** themes live in this repo under `themes/<id>/`. The build turns each one into a single JSON file, `dist/pg-dash-theme-<id>.json`, which ships in the same release as the main file. A display looks **beside its own script first** (the copy Home Assistant already serves), then at **jsDelivr at the release tag**, then at **raw.githubusercontent.com at the tag**. Normally that means no internet at all.
- **Storage:** IndexedDB, one record per installed pack, on that display only. `navigator.storage.persist()` is asked for, but nothing depends on it.
- **Format:** declarative only. A pack holds a manifest, CSS scoped to `.pg[data-skin=<id>]`, and SVG or WebP images. Anything that needs script comes from a small set of **motion effects built into the core**, which a pack turns on and configures.
- **Studio:** keep it built in beside Flat. It's the base every other theme draws over, so moving it out saves almost nothing and costs a lot (see 0).
- **Size:** moving the three themes out saves about **9 KB gzipped** of a **306 KB gzipped** bundle, roughly 3%. The motion effects take back about 2 KB of that. The real gain comes later: 15-plus themes never land in the main file, and a display stores only the themes it uses.

## 0. Studio: built in, or a pack?

The shared stylesheet (`src/ui/styles.js`) *is* Studio: frosted glass, tints, the drifting wallpaper. Flat (`src/ui/flat-styles.js`) and every other theme are overrides drawn on top of it. Studio-only code outside the shared styles is about 3 KB in 16 lines.

| | Keep built in (recommended) | Make it a pack |
|---|---|---|
| Size saved | none | about 1 to 2 KB gzipped |
| Work | none | split `styles.js` into a neutral base and a Studio layer, then re-check every theme and layout against the new base |
| Risk | none | every theme is drawn over Studio today, so the split can change any of them without anyone noticing |
| For users | two built-in themes that always work offline | Studio users need a download, and the migration has to cover the most-used theme after Flat |

**Recommendation:** keep Studio built in, with Flat as the default. If you'd still like only one built-in theme, I can hide Studio's tile behind *More themes* instead. That changes no code.

## 1. Hosting and fetching

What I checked (2026-12-19, with an `Origin: http://homeassistant.local:8123` header):

| Source | CORS | Caching | Notes |
|---|---|---|---|
| Beside the main file (`/hacsfiles/pg-dash-next/…` or `/local/…`) | same origin | Home Assistant's | No internet. Always the version that's running. |
| jsDelivr `cdn.jsdelivr.net/gh/power-geek-tech/pg-dash-next@v2.15.5/…` | `*` | `immutable`, one year | Fast, global, built for this. Serves any file at a tag. |
| raw.githubusercontent.com `…/v2.15.5/…` | `*` | 5 minutes | Works. GitHub discourages using it as a CDN, and it rate-limits. |
| GitHub release assets `github.com/…/releases/download/v2.15.5/…` | **none**: a 302 to `release-assets.githubusercontent.com` with no CORS header | — | **A browser fetch fails here.** Ruled out. |

**What the Home Assistant Marketplace (formerly HACS, built into HA since 2026.11) installs:** [its plugin docs](https://hacs.xyz/docs/publish/plugin/) search `dist/` first and say *"If your plugin requires files that are not `js` files, place all files (including the card file) in the `dist` directory."* So JSON packs in `dist/` should be downloaded with the card. Two things the docs don't settle: whether subfolders of `dist/` are included, and whether the release asset or the `dist/` folder wins when both exist. That's why packs are flat files (`dist/pg-dash-theme-<id>.json`), and why **Part B's first step is to confirm this with a real Marketplace install** before anything depends on it.

**Fetch order:** `new URL('pg-dash-theme-<id>.json', SCRIPT_URL)` → jsDelivr at `v<PG_DASH_VERSION>` → raw at the same tag. A manual `/local` install without the packs, or a Marketplace that skips them, still works through the CDN. Each pack's hash is in the built-in catalog, so a file from any source is checked before it's stored.

**The catalog** (id, name, description, preview drawing, pack version, hash, size) is built into the main file, about 1 KB per theme. Browsing needs no network. Only installing does.

**Alternatives:**

- *A separate theme repo:* themes and PG Dash would version apart, and every release would need a matching tag in two places. It only adds work.
- *Each theme as its own Marketplace repository:* every theme would need its own install, card resource and update entity, and it couldn't be installed from Settings. That's far heavier for users.
- *Theme files beside the main file, loaded only when chosen:* this is the first source above. Using it alone would break manual installs, so it comes first, with the CDN as a backup.

## 2. Storage on the display

- **IndexedDB**, database `pg-dash-themes`, one record per pack: `{id, version, hash, manifest, css, assets, installedAt}`. Images are stored as Blobs and given to CSS as `blob:` URLs when the theme is applied. IndexedDB is the better fit for a few whole records read at startup. **Cache Storage** keeps HTTP responses, which suits pages, not records. Both count toward the same quota.
- **Size:** today's three themes are 12.4 KB, 7.2 KB and 12.0 KB of CSS before gzip. A theme with WebP art will be 50 to 300 KB. Ten such themes on one display is a few MB, well inside every browser's quota.
- **`navigator.storage.persist()`:** [MDN](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist) says it's widely available, and that *"the browser may or may not honor the request."* It needs HTTPS. Chrome usually grants it to sites people use a lot and refuses it in a plain WebView. Safari can clear script-written storage on its own rules. I couldn't confirm Android WebView, the iOS app or Kiosk Satellite from sources, so the design **doesn't rely on it**: PG Dash asks once, and the result changes nothing.
- **When storage is cleared, or the display is offline:** the profile still says `skin: 'starship'`, but the pack is missing. The display shows Flat and a notice, *"Starship needs to be downloaded again"*, with **Reinstall**. When it's online and the pack comes from beside the main file, it reinstalls by itself, since the user already chose it. It never switches silently.

## 3. Security: what a theme can contain

Declarative only:

- `manifest.json`: id, name, description, `minCore` (the theme format version, see 10), modes (`dark`, `light` or both), `moving`, the motion effects it uses with their settings, and its own settings (see 5).
- `theme.css`: every selector must start with `.pg[data-skin=<id>]`. These are rejected at build time and again on install: `@import`, `url()` to anything that isn't one of the pack's own assets, `expression`, `-moz-binding`, `javascript:`, and `@font-face` from outside the pack. CSS animations are allowed, within the rules in 4.
- `assets/`: SVG (scripts, event handlers and `foreignObject` removed at build time, and again on install) and WebP.

**No script in packs.** A theme with its own code would run inside the dashboard, with the signed-in user's Home Assistant connection. It could unlock doors and read cameras, and one bad pack would be a security hole on every display that installed it. Declarative packs can't do that, and the build can check them.

**Core motion effects**, turned on in the manifest:

| Effect | Used by | Estimated size |
|---|---|---|
| `grid` (Synthwave's canvas, made configurable) | Synthwave | 4.8 KB raw, 2.1 KB gzipped (today's `synthwave-scene.js`) |
| `particles` (snow, leaves, rain, confetti: one canvas, the shape and color from the manifest) | seasonal themes, Birthday (item 8) | about 3 KB raw, 1.4 KB gzipped |
| `datarain` (falling glyphs) | an inspired theme (8e) | about 1.5 KB raw, 0.7 KB gzipped |

That adds about **2.1 KB gzipped** to the core over today, because the grid is already in it. Each effect runs at most 24 frames a second, sleeps under the same conditions as the Synthwave grid today, and draws one finished still frame when it can't move.

## 4. Animation rules, automatic for every pack

A pack can only move things in two places: the `.ambient` background layer, and elements it marks with the class `fx` (twinkling lights on a card edge, for example). The core adds these rules after every pack's CSS, so they always win:

```css
.pg:not([data-motion=on]) :is(.ambient,.fx) *, .pg[data-clock] :is(.ambient,.fx) *, .pg[data-sheet] :is(.ambient,.fx) * {animation-play-state:paused!important}
:is(.pg[data-motion=off],.pg[data-motion=static],.pg[data-motion=still]) :is(.ambient,.fx) * {animation:none!important}
```

These are the same rules `wxsky.js` uses today. *Animations off*, reduced motion, *Background motion* and the slow-display check already work by setting `data-motion`, and Clock Mode and open panels already set `data-clock` and `data-sheet`. A pack can't opt out. The build **rejects** a pack that sets `animation` or `transition` with an infinite loop outside `.ambient` or `.fx`.

**Test** (`test/themepacks.test.js`): for every pack in `themes/`, it checks the scoping, the forbidden CSS, that looping animations only target `.ambient` or `.fx`, that `moving` matches what the CSS does, that a pack with `moving` declares a still frame, and the size limit.

## 5. Theme settings

The manifest lists its settings as data, for example `{id: 'snow', type: 'switch', label: 'Snow', default: true}` or `{id: 'lights', type: 'choice', label: 'Light colors', options: {...}}`. They're saved in the profile under `themeSettings[<id>]` and applied as `data-ts-<key>` attributes on `.pg`, which the pack's CSS reads, or as options for a core effect. Settings → Appearance shows a section named after the theme while it's installed. Removing the theme removes that section and deletes `themeSettings[<id>]`. Exported with the profile: yes.

## 6. Updates

**Already built:** item 14 (2.13.4) reloads a display at a quiet moment when the installed version is newer, and shows *Updated to X*. Item 41 (2.15.1) shows the Marketplace's update (`update.pg_dash_next`, checked on the real Home Assistant) with release notes and **Update now** for admins.

**Still to do:**

- *Pack refresh:* after loading a new version, compare each installed pack's hash with the catalog. Download only the ones that changed, from the new tag, without asking.
- *If a download fails:* keep the old pack if its `minCore` is still supported. Otherwise show Flat, *"Starship couldn't be updated"*, and **Retry**.
- *The item's request to show PG Dash's own update at the top of **Alerts**:* the hero chip from item 41 covers it. I'd only add a row at the top of Alerts that opens the same popup, so it stays in one place.

Nothing checks GitHub on a schedule. The only internet traffic is installing a pack, or refreshing one after an update, when the copy beside the main file isn't there.

## 7. Removing a theme

Flat and Studio have no Remove button. Removing the theme in use switches that display to Flat first. Removing a pack deletes its IndexedDB record, revokes its `blob:` URLs, removes its settings section and `themeSettings[<id>]`, and removes any schedule rules from item 8a that use it. The confirmation counts those rules (*"It's used in 2 schedules, which will be removed too."*). **Test:** install, change a setting, add a schedule, remove, then check the database, the profile and the stylesheet are exactly as they were before the install.

## 8. Privacy and the README

What else in PG Dash already connects outside Home Assistant:

- **The family map** is Home Assistant's own map card, whose map tiles come from an outside tile server (CARTO). That's Home Assistant's doing, but it's still an outside connection from the display.
- **Media artwork** comes from whatever `entity_picture` the player gives. Most are served by Home Assistant, but some integrations hand out a direct internet address (Spotify's cover art, for example).
- **Camera streams** come through Home Assistant (WebRTC may connect to the camera directly on the local network).
- Nothing else: there are no fonts, analytics or update checks. The only address in the code is the documentation link in the card picker.

So the README's note should be broader than the themes alone. Proposed:

> 🔐 **Private by design.** It runs entirely inside Home Assistant, with no cloud, accounts or tracking.\*
>
> \* *Two small exceptions: Home Assistant's family map loads its map pictures from the internet, and a Theme Marketplace theme downloads from GitHub if your Home Assistant doesn't already have it. Nothing about your home is sent.*

Settings → Appearance gets the theme half of that above the theme list. **Demo:** the demo serves `dist/` itself, so packs come from beside the bundle and the content security policy doesn't change. `skin=starship` installs the pack into the demo's IndexedDB on first load.

## 9. Marketplace policy

The [Marketplace (HACS) publishing rules](https://hacs.xyz/docs/publish/include/) and its [plugin](https://hacs.xyz/docs/publish/plugin/) and [general](https://hacs.xyz/docs/publish/start/) requirements set nothing about plugins fetching content at runtime, or about privacy. They require a public repo, a description, topics, a release, an OSI license and images. Since 2026.11 the Marketplace is built into Home Assistant ([hacs.xyz](https://hacs.xyz/)). Nothing here affects PG Dash's listing. Serving packs from `dist/` first makes it a non-issue anyway.

## 10. Format and versioning

- `format` is a whole number in each manifest (it starts at 1). The core has `THEME_FORMAT = 1` and accepts packs with `format <= THEME_FORMAT`. New fields are optional, so older packs keep working.
- A pack that needs a newer PG Dash (`format > THEME_FORMAT`, which can only happen with a stale cache or a manual copy) is refused with *"This theme needs a newer PG Dash"*, and the display keeps what it has.
- The pack's version is the PG Dash release it was built in. Its hash decides whether it needs refreshing.

## 11. The size win, measured

Measured on 2.15.5's `dist/pg-dash-next.js`:

| | Raw | Gzipped |
|---|---|---|
| Whole bundle | 1,042,728 bytes | 306,244 bytes |
| Starship, Synthwave and Steampunk styles plus the Synthwave scene | 37.2 KB | 12.9 KB |
| Of that, staying in the core (the grid becomes the `grid` effect) | 4.8 KB | 2.1 KB |
| Their scattered lines elsewhere, including the preview drawings that stay in the catalog | about 5 KB | about 2 KB |
| New core: loader, catalog, Settings browser, `particles` and `datarain` | about 12 KB | about 5 KB |

So the main file **grows a little in the release that adds the marketplace**, by about 0 to 2 KB gzipped, and saves under 3% at best. The item's 875 KB / 250 KB figures are out of date: the bundle is now 1.04 MB / 306 KB. The real gains are that future themes never make every install bigger, and a small display only stores what it chose.

## 12. Migration

As you asked: the marketplace release removes the three themes from the main file. On first load, a display whose `skin` is one of them installs that pack automatically. Normally that comes from beside the main file, so it works offline too. If it fails, the display uses Flat with a notice and **Install**. A backup that names a missing theme offers to install it and uses Flat until then. `normalizeProfile()` keeps any `skin` that's built in or in the catalog, so an unknown pack id is no longer reset to Flat on load.

## Part B steps (one stop after each)

1. **Confirm the Marketplace copies the JSON packs from `dist/`** with a test release. This needs you to install it on a Home Assistant, because I won't change the real one.
2. Theme format, build step (`themes/<id>/` → `dist/pg-dash-theme-<id>.json`), validator and `test/themepacks.test.js`. Starship becomes the first pack, built but not yet removed.
3. Loader and IndexedDB storage, applying a pack, the fallback to Flat and Reinstall, and the core animation rules.
4. Core motion effects: `grid` taken out of Synthwave, plus `particles`.
5. Settings → Appearance: browse, preview, install, remove, and theme settings.
6. Refreshing packs after an update, plus the Alerts row.
7. Migration: the three themes become packs and are removed from the core. Backups, the demo, `MOVING_SKINS`, `SKIN_INFO`.
8. README, DEVELOPMENT.md theme section, and a short user guide.

## Decisions needed

1. **Studio:** keep it built in (recommended), make it a pack, or keep it built in but hidden under *More themes*?
2. **Hosting:** packs beside the main file first, then jsDelivr, then raw (recommended)? Or only the release tag over the internet, as first proposed?
3. **No script in packs, with core motion effects** (recommended)?
4. **The README wording**, which also mentions the map tiles.
5. **The Alerts row** for PG Dash's update, beside item 41's chip: yes or skip?
