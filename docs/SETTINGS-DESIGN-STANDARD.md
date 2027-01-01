# PG Dash Next — Settings Design Standard

**Version:** 1.0 · **Issued:** December 30, 2026  
**Owner:** Power Geek Tech (the project owner)  
**Status:** Approved design reference; production visual acceptance and physical-device testing remain pending.  
**Repository location:** `docs/SETTINGS-DESIGN-STANDARD.md`

> **In this repository**
>
> - The approved demo, byte for byte, `docs/design/settings/approved-settings-demo.html` (SHA-256 below), is kept **privately** by the project owner: its sample data names real people, so it is ignored by git and never published, screenshotted or quoted. It stays the immutable design reference.
> - The public reference: [`docs/design/settings/sanitized-settings-demo.html`](design/settings/sanitized-settings-demo.html), the same file with fictional names, devices and household in its sample data and nothing else changed: its styling and interactions are the approved demo's exactly (SHA-256 below; see [its README](design/settings/README.md)). Open it in a browser; it needs nothing else. Side-by-side pictures use it.
> - The V2 package's other documents (`IMPLEMENTATION-SPEC.md`, `REPOSITORY-AUDIT.md`, `STATIC-CONTROL-REFERENCES.csv`, `TEST-AND-MIGRATION.md`) are kept by the owner outside the repository.
> - The shared Settings stylesheet: `src/ui/settings-styles.js`. The presentation layer: `src/ui/setshell.js`. The sections: `src/ui/settings.js`.
> - The measured values and the visual baseline: `test/design/settings/`. The checks: `npm test` (`test/settings-design.test.js`, no browser) and `npm run settings:visual` (`scripts/settings-visual.mjs`, the real Settings in a browser). How to run them: [TESTING-SETTINGS.md](design/settings/TESTING-SETTINGS.md).
> - None of these are part of what the Home Assistant Marketplace installs (`dist/pg-dash-next.js` only) or what GitHub Pages publishes (`demo/` and `dist/`).

## 1. Purpose and authority

Settings must retain the visual identity the project owner approved through the PG Dash Settings redesign. The original interactive demo is the visual source of truth, not merely inspiration. Production functionality comes from the actual PG Dash implementation, its existing storage/permission contracts, the V2 migration ledger, and explicitly approved new behavior.

Use this standard for **every current and future Settings page, nested page, picker, integration, and Settings-originated dialog**. It is not a mandate to redesign unrelated dashboard surfaces or the separately approved Action Menu.

Reference materials, in priority order:

1. `PG-Dash-Settings-Redesign-Package-v2.zip` → `PG-Dash-Settings-Redesign/reference/approved-settings-demo.html`. Original approved reference. This is a simulated design, not production logic.
2. This standard: extracted reference CSS values and documented refinements from the subsequent visual audit, including larger hit areas, theme overrides and available-space responsiveness.
3. The V2 package's `IMPLEMENTATION-SPEC.md`, `REPOSITORY-AUDIT.md`, `STATIC-CONTROL-REFERENCES.csv`, and `TEST-AND-MIGRATION.md` for functionality, migrations and exceptions.
4. Claude's visual audit reported at local commit `c89fc7d`, including its light/dark screenshot comparisons and computed CSS. The report identified 87 Settings screens, but this is not a permanent cap; coverage must grow as new features are added. The report is a useful implementation baseline, not independent proof of visual acceptance.

Reference SHA-256 (the exported HTML inside the V2 package, `docs/design/settings/approved-settings-demo.html`, private):
`b7b6af7840ef194faa15bdad3f19d08e477cc4fb6c195e37827e7805d9667b9a`.

Public reference SHA-256 (`docs/design/settings/sanitized-settings-demo.html`, in the repository):
`94e01ffab24b12bacbd8c35115de86f0053ed7d9ef589cad8d4d9f3e121f9f5c`.
Only the words of a few quoted sample strings differ from the original (people, a phone, two rooms, two cars); `test/settings-design.test.js` checks that the rest of the page is identical wherever the private original is present.

If the reference and actual production behavior disagree, retain production functionality and adapt its presentation to this standard. If styling or navigation departs from the reference for accessibility, host constraints, browser compatibility or newly approved functionality, document the exact exception. Do not silently redesign. Owner approval is required for material aesthetic changes.

## 2. The visual rule

**A calm, compact settings window with a continuous sidebar, one column of grouped rows, and concise controls.** Related settings share a single surface; not every row, heading or navigation category requires its own box.

- Hierarchy is communicated with typography, spacing, muted headings and subtle separators, not heavy borders or layers of cards.
- Frequent settings remain on the section page. Longer lists and configurations use a named nested page with a compact back link. Follow the approved demo's hierarchy; do not flatten existing sub-pages to make implementation easier.
- No promotional text, decorative badges, duplicate descriptions, or filler headings. A label, current value and affordance are often enough.
- Preserve meaningful status, critical warnings, integration prerequisites and errors in view. Supplementary explanations move behind contextual information icons.
- Keep the original PG Dash identity and actual theme support. Do not mimic proprietary OS chrome or replace dashboard branding.

## 3. Window, navigation and responsive layout

### 3.1 Framed shell

Use a single scoped Settings frame: a header above the navigation and detail area. Header contains the existing PG mark, **Settings**, and actual display name; optional existing sync/offline status where needed. No “design preview,” sample display name or redundant screen title.

| Property | Approved visual reference |
|---|---|
| Outer frame border | 1 px, theme separator token |
| Outer corner radius | 14 px |
| Header padding | 15 px vertical, 20 px horizontal |
| Header content gap | 11 px |
| PG mark | 19 px, weight 800, letter spacing −1 px, 8 px padding and corner radius; use PG identity and appropriate theme/brand colors. **Approved by the project owner (January 1, 2027):** the mark uses PG Dash's own logo colors (the powergeektech.net icon, `docs/logo.svg`) in every theme: #151A22 fill, #FFB340 “PG” and a 2 px #FFB340 inset outline, in place of the reference's blue #246BCA. Its geometry is the reference's. |
| Split sidebar | 210 px, fixed baseline width |
| Main | remaining available space; min-width: 0 |
| Main padding | 22 px top; horizontal clamp(13px, 3vw, 28px); 28 px bottom |

The standalone exported demo uses a 1280 px maximum width, page-level 16 px margin/padding context and a viewport-derived chrome height; the embedded prototype originally used a 700 px demonstration region. **Neither is a hardcoded physical-device size.** Preserve the frame, 210 px sidebar, proportions, padding and alignment while fitting the actual PG Dash content area. The host dock, safe areas and floating bar must not overlay the frame. Do not create a blank dock-sized strip on the edge where no dock exists. Use the measured host dimensions and existing dashboard layout logic; a narrower window due to a genuine host constraint is acceptable, unexplained arbitrary scaling is not. Avoid requiring newer viewport units without fallback. At equal *available Settings content sizes* the reference and production geometry should agree.

### 3.2 One continuous sidebar — mandatory

One continuous surface, one right separator, **no separate cards/boxes for navigation groups**, no repeated outline or rounded background around category groups. The only row background highlight is the selected entry (hover/focus feedback permitted). Never render the navigation horizontally across the content.

| Property | Reference / accepted refinement |
|---|---|
| Sidebar interior padding | 12 px; top 13 px |
| Row gap | 4 px |
| Desktop pointer row | 40 px minimum, padding 9 px vertical / 8 px horizontal, line-height 1.25 |
| Touch/coarse-pointer row | ≥44 px tall; use same treatment in narrow navigation |
| Navigation icon | 17 px, non-shrinking |
| Icon-to-label gap | 8 px |
| Selected row | Surface background, accent label/icon, inset 3 px left accent bar, 7 px radius |
| Section heading | 11 px, weight 600, uppercase, letter spacing .08em, muted; padding 12 px top, 8 px horizontal, 4 px bottom |
| Search | Single full-width text field above groups, surface fill, 1 px separator border, 8 px radius, 10 px padding, 6 px below; search results show a compact parent-path context |

Maintain these logical groups and order (existing dynamic labels and role visibility remain supported):

- **This display:** This Device; Layout & Pages; Appearance; Screen Saver; Hidden Items.
- **Pages & features:** Home Page; Rooms; Climate & Weather; Shades; Media; Security; Calendar; Family; Vehicles; Sports; Announcements; Alerts.
- **Tools & support:** Find a Device; Backup & Reset; About.

New top-level categories require a genuine information architecture need and approval. Prefer extending the relevant existing group/sub-page.

### 3.3 Scroll and breakpoints

- Header stays above both panes. Sidebar and detail are two independent, constrained vertical scrolling surfaces. Scrolling one must not change the other's scroll position. Use `min-width:0`, `min-height:0`, `overflow-y:auto`, horizontal overflow prevention, thin unobtrusive scrollbars, overscroll containment where supported. Keep sidebar position when drilling into sub-pages and preserve useful focus/back context. A new category may reset its detail scroll.
- Reference split breakpoint is **more than 610 CSS px of actual available Settings content width**, not physical panel resolution. A side dock may reduce available width enough to require single-pane mode. Use the existing compact/short-layout constraints too; small Echo Show/Mini displays must not be forced into two unusably short columns.
- At 610 px or less, use single-pane navigation/detail with a visible “‹ Settings” back control; nested pages return to their actual parent. No horizontal scroll for ordinary rows. Phone compact variant: row padding 12 px vertical / 10 px horizontal, 7 px gap; selected dropdown max-width 47%. Theme/saver thumbs 86×46 px.
- Test widths around the breakpoint, including 600, 610, 611, 640, 768 and 800 px with side and bottom docks. Ensure the split mode is chosen using the actual Settings window. Keep touch and mouse distinctions.
- The locked Settings screen uses this same shell and styling, preserves the original permitted Unlock/Help/Refresh/About actions and never bypasses the interface lock through nested pages or search.

## 4. Typography and color tokens

Use scoped Settings typography, not a different global dashboard card style.

| Element | Size | Weight / treatment |
|---|---:|---|
| Body and setting labels | 14 px | 400; line-height 1.4 |
| Section/page title | 27 px | bold (use reference computed weight), line-height 1.25, letter spacing −.7 px; margin 0 0 18 px |
| Group heading | 11 px | 600, uppercase, .06em tracking, muted; margin 19 px top / 7 px bottom |
| Sidebar navigation | 14 px | normal; line-height 1.25 |
| Selected field value/summary | 13 px | normal, muted or accent for editable/selectable values, right aligned |
| Preview title | 14 px | 600 |
| Preview caption/help | 12 px | regular, muted; help line-height 1.5 |
| Action button | 13 px | reference button treatment |
| Back/link | inherited 14 px | 500, accent |
| Callout / inline status | 13 px / 12 px | concise, semantic color |

Font stack: `system-ui, -apple-system, sans-serif`. Do not substitute dashboard heading typography, bold all setting labels, use small-screen font-size downgrades, or introduce a remote font. The 27 px section heading remains consistent on portrait and short displays. Respect user accessibility/browser zoom; avoid browser font-size locking and truncation.

### Flat reference palette

Map reference colors to scoped settings theme tokens. These values are from the exported demo. They are the Flat reference baseline at matching light/dark state, not the palette for every theme.

| Role | Flat light reference | Flat dark reference |
|---|---|---|
| Window background | #F1F3F6 | #101216 |
| Group surface / selected sidebar surface | #FFFFFF | #20242A |
| Continuous sidebar | #E7EAEF | #171A1F |
| Primary text | #1D2630 | #EDF2F8 |
| Secondary/muted text | #556373 | #A6AFBC |
| Separators and border | #DCE2E9 | #343B44 |
| Reference accent | #246BCA | #75AFFF |
| Switch on | #23856D | #23856D (reference baseline) |
| Switch knob | #FFFFFF | #FFFFFF |

PG Dash's actual user-selected accent wins over reference swatches (e.g. production Flat Blue may be #2563EB). All supported themes use the same component geometry and typography but their own coherent tokens; maintain readable text and controls in light/dark, Studio, Starship, seasonal and other themes. Use semantic danger/status colors with adequate contrast; reference light danger is #B9283B, dark needs a lighter accessible equivalent (use verified production token). No black-on-black buttons, white-on-white labels or unexpectedly bright lists over dark themes. Do not use generic fixed colors for the whole UI. Branded support graphics retain their real brand styling, and theme/saver thumbnails retain their intended palette.

Use one shared scoped token/element stylesheet rather than duplicating numeric values for individual sections. Production selectors must be rooted in Settings (including appropriate context for its dialogs). Prevent global styling leaks into other dashboard surfaces. Do not reproduce the previous duplicated selector or generic navigation class bug.

## 5. Grouped rows and components

### 5.1 Group and row anatomy

One surface per related logical group: **10 px radius**, no thick border, all rows separated by thin inset lines. Group headings are outside/above the surface. Do not place an individual rounded card around every feature; single-row groups are appropriate only when semantically separate or necessary for an action. No two-column grids of settings; actual previews, swatches, or positioning controls are intentional exceptions.

- Standard row: minimum 49 px height; 10 px vertical / 14 px horizontal padding; 10 px label-to-control gap; use flex alignment center.
- Separator: 1 px, inset 14 px left/right on standard rows. Keep the inset consistent after expanded help notes, conditional sub-rows and dynamic content; prevent broken left borders.
- Label: left, flexible, min-width 0, wraps when needed. Current value/control on the right; value max-width 53%, child/sub-page summary max-width 55%, dropdown max-width 52% (47% compact).
- Long device names, entity IDs, translated text and zoomed text must wrap or put secondary content on its own line where needed; never spill over. Let row height grow when genuinely required. Preserve the compact default.
- Conditional settings should appear directly after their parent or within the appropriate child page, with the same row spacing. Hidden/disabled preferences retain stored values.
- Use a consistent right-hand slot for value, switch, input, summary+chevron or action. Do not show multiple competing controls for one preference.

### 5.2 Switches

Binary settings use the single visual switch, not separate On/Off buttons. Reference track **40×23 px**, 20 px rounding, 1 px separator border, off fill sidebar token; on fill green reference #23856D. White 17 px circular knob, positioned 2 px from top/left when off and translated 17 px when on. Keep semantic checked state and accessible label. A larger ≥44×44 px effective target wraps the control without enlarging the visible track. The short transition is optional and stops with reduced motion or Enhanced display effects off.

Use existing write path and data state, not visual-only state. For independent information buttons, a tap on info never toggles the switch. Do not make destructive/one-time operations look like preferences.

### 5.3 Circled information

Small circled **i** immediately beside the associated label, not in a separate row or far-right control slot. Visible diameter **17 px**, as the reference draws it (an earlier audit's 18 px was a measuring difference, not a change; ±1 px is the measuring tolerance, not permission to grow or scatter icons), 1.5 px accent outline, 11 px glyph, centered, 5 px left and 6 px right spacing, aligned to label baseline. Effective touch target **44×44 px** (an invisible hit area around the 17 px circle, not a bigger circle). Make the interaction independent of any label/row action, avoid overlapping hit targets and prevent accidental row navigation.

Tap/keyboard activates the contextual help; tap again, dismiss or Escape closes. Use accessible button text, focus indication, expanded state and relevant relationship. Show concise inline contextual help as in demo: muted 12 px text, line-height 1.5, 6 px top / 14 px horizontal / 13 px bottom padding. The next inset divider must align correctly. Index help in Settings search. Do not use always-visible explanatory paragraphs for ordinary options, tooltip-only desktop hover, or an “About this setting” card. Safety warnings and required instructions may remain visible.

### 5.4 Choice, input and navigation rows

- Small finite choices: dropdown, showing current value and chevron, compact right-aligned, not a grid of boxes. Native/select behavior is an acceptable older-browser fallback. Modern expanded lists should use scoped surface and text tokens, predictable selected marker and touch targets, muted floor headings where applicable, keyboard selection and focus. Do not increase minimum WebView version merely for a custom picker. Dark fallback must be readable.
- Large lists or preview-driven choices: dedicated selection sub-page, list rows with a current-value checkmark. Selected state is not color alone. Search and grouping when justified; retain current selection even if temporarily unavailable/filtered.
- Drill-down: name, optionally current value/count and chevron at right; one tap opens child; Back returns to correct parent, with scroll and focus preserved. No duplicate dropdown plus detail selector (e.g. only Model or size navigation row).
- Short text field: edit on the right within its row (demo 45% width, min-width 0, 7 px vertical padding, right aligned, transparent/accent where appropriate). Preserve native input functionality, focus indicator and save behavior. Name stays beside its label even on phones when space allows.
- General search/input: 8 px radius, 1 px separator border, 10 px padding, surface background, normal text. Use actual labels/placeholders, logical keyboard order and native date/time/file behavior.
- Accent list: a 15 px circular swatch immediately next to the color name (7 px gap, subtle inset outline). Actual resolved color and textual name visible; use checkmark for selected option. No unexplained color-only choices.
- Back link: accent, weight 500, 5 px vertical padding and 12 px following margin in reference; provide effective ≥44 px hit area and visible, correctly labeled navigation.
- Buttons: compact outline, 8 px radius, 1 px theme separator, 8 px vertical / 12 px horizontal padding, 5 px icon gap, 13 px label. Reference action minimum is 38 px, while latest audited Settings/dialogs aim for 44 px touch target. Retain 44 px minimum hit size; don't inflate visual footprint unnecessarily. Explicit primary/destructive actions use appropriate semantics and safe confirmation rather than unrelated green switches. Upload opens real native file picker; cancel no changes.

### 5.5 Visual previews and special lists

Theme and Screen Saver selectors use reference thumbnails + title + concise explanation + right checkmark. Standard preview row min-height 83 px, gap 12 px, padding 12×14 px; thumbnail **112×59 px**, radius 6 px. Compact thumbnails **86×46 px**, gap 9 px, padding 10 px. Title weight 600; description 12 px muted, 3 px separation. Selected check area 18 px, accent, with accessible selection state. Full theme/saver preview aspect 160:84, 10 px radius; use actual theme/saver assets and existing preview behavior. Keep None first and every actual saver/theme, including conditional/existing options. Never invent or remove previews. Accent swatches, preview or position-grid selections are legitimate exceptions to ordinary list styling.

Model or size list: one selector page only; 60 px minimum row, 14 px padding, 12 px gap, examples in secondary text (line-height 1.45), actual selected check; use existing setup-wizard categories/IDs with Apple and Android examples plus desktop resolutions. Not a compatibility guarantee. Preserve platform/type logic.

Integration rows: concise integration name/status with recognizable GitHub and Home Assistant Marketplace icons/links; no duplicate installation CTA pointing to same destination. Group relevant integrations at bottom where approved (Sports, Announcements), keep discoverability even when missing, preserve actual supported install guidance. Use verified URLs; don't invent listings. Ensure branded Ko-fi/Patreon buttons remain real assets (reference 7 px radius, 18 px icon, 44 px minimum action target).
Callouts: single neutral group surface with 3 px leading accent, 6 px radius, 12×14 px padding, 13 px text (12 px for smaller secondary detail); reserve for genuinely necessary contextual information such as Sports teams configured in integrations, warning/status or confirmation. No decorative callouts.
Settings-originated dialogs/pickers: same typography, colors, separator treatment, field/button style and accessible taps as Settings. Other origins retain existing dashboard or Action Menu design. Confirm potentially destructive/security-sensitive actions; preserve real service/permission behavior and error feedback.

## 6. Information architecture, content and interaction

- Keep the 20-section organization, actual sub-pages established in the approved demo and subsequent audited implementation. Every newly introduced option belongs near its related setting. Use the migration ledger for exact locations; no feature may vanish because omitted from a sample.
- Use plain language and actual PG Dash terminology. Example: “Media Players,” “Dock position – Portrait,” “PG Dash version,” “Show seconds hand.” Explain what a choice does, not how its internal key works. Use 1–2 short sentences for optional help where enough. Preserve meaningful source details (timing, scope, capability, risk) even if wording is simplified.
- Use read-only values and concise status where appropriate; do not imply a disabled integration can be configured locally. Show conditional controls when the selected setting, device or integration supports them. Lift default selections, permissions and applicable counts directly from production, never demo fixtures.
- Distinguish “This display” (profile), “This device” (physical hardware), shared display settings (actual profile/login scope), and real Home Assistant changes. Do not silently propagate or duplicate saved preferences. Display deletion requires admin, confirmation, same-login/eligibility checks; existing tombstone path retained. Treat Interface lock as convenience, never authentication.
- A single source of truth for linked preferences: e.g. Room photos and Home appearance share existing mutations; do not create two independently stored choices.
- Show actual status for Protect This House custom actions; successful dispatch is not verified protection. Unknown, unavailable, missing or disconnected status never means protected. Preserve built-in behavior, explicit confirmation, safety gating and existing security button location. New eligible entity filter/search must preserve selected values and offer additional candidates when needed.
- Screen saver schedule date rules, enhanced effects per physical display, existing data, integration permissions, import/export, synchronization, diagnostics sanitization and all existing functionality remain intact; see V2 implementation and migration requirements. This remains a presentation standard, not a new functional specification.
- In Settings search, include visible labels, aliases, help and nested destinations; search must respect role/lock/availability, not activate settings, and open the correct page.

### New-feature decision table

| Need | Use |
|---|---|
| Enable/disable a feature | One switch row |
| Change among a few choices | Compact selector |
| Long entity/model/device list or visual choices | Drill-down selection list with search/preview as necessary |
| Several dependent options | A small related group or detail page |
| Explanation of behavior | Circled i next to label |
| Required safety/configuration/status feedback | Concise visible inline note/callout |
| One-off task (upload, add, refresh, copy) | Explicit action button |
| Destructive/sensitive action | Clear action, existing permission enforcement and confirmation |
| New third-party integration | Consistent status row, appropriate links and actual configuration flow |

## 7. Accessibility and hardware constraints

- **Effective touch target ≥44×44 CSS px** for ordinary interactive controls wherever practical, regardless of visible artwork size. On coarse-pointer devices the sidebar is at least 44 px tall. Provide actual space or a labeled wrapper, not overlapping invisible click regions.
- Calendar color swatches, screen saver 3×3 position grid, inline note links and compact integration buttons need specific review. Increase effective targets first; expand grid spacing, wrap, or use a dedicated picker if necessary on small screens. Preserve accepted visual size where possible. If still impossible, document the precise exception, test adjacent hit behavior and provide accessible keyboard/touch alternative rather than pretending compliance.
- **Approved by the project owner (December 30, 2026):** on touch screens the screen saver's 3×3 Position grid, the calendar color swatches and HA-nnounce's options button reach 44×44 px, and a row that wraps keeps room between its ⓘ and its buttons. These are accepted accessibility refinements of the reference, not departures from it.
- Respect keyboard operation, focus indicators, Escape dismissal, screen-reader roles/labels, accessible switch/check state and reduced motion; avoid color-only communication. Maintain contrast with current theme tokens and text size. Support zoom, long text, differing device pixel ratios and input method.
- Preserve PG Dash's existing supported browser floor (the audit reported Chrome/Android WebView 111+; confirm against current repo docs before implementation). Styled select enhancement may need Chrome 135+, but native readable fallback must function on older supported versions. No unsupported mandatory CSS or JS features; use feature detection and safe CSS/JS fallbacks. No heavy UI library or web font.
- Enhanced display effects is physical-device-specific; do not accidentally change synced devices. Off/reduced motion suppress costly effects without losing core controls, warnings or existing preferences. Settings should be responsive with quiet motion on converted Echo Show, Lenovo Smart Display, Fire HD tablets, and Kiosk Satellite. Avoid blur, continuous animation loops and gratuitous transitions on the Settings surface. Do not infer physical-device performance from Node render timing alone.

## 8. Permanent reference and regression policy

The issue that prompted this standard was a working implementation that looked different from the approved demo (three boxed sidebar groups). A build that passes all functionality tests but drifts visually does not meet this standard.

### Repository setup — one-time task

- Add this file as `docs/SETTINGS-DESIGN-STANDARD.md`, adjusting only repository-specific links if needed. Preserve the original approved HTML, byte-for-byte, as a static development/reference fixture at e.g. `docs/design/settings/approved-settings-demo.html` (or the repository's existing fixture/reference directory). In this repository it is kept private and the sanitized public copy is committed instead (section 1). Verify its hash against section 1; do not rewrite the original to make production appear to match. Keep it out of the shipped runtime and HACS assets.
- Keep a curated, deterministic, reviewed visual baseline (fixed fake house, fixed time and state, no personal HA data or secrets) and screenshot manifest in the test/design reference area. It is not necessary to commit 1,000+ near-duplicate screenshots. Keep representative baselines and a reproducible command that produces exhaustive coverage, optionally CI artifacts; store exact viewport, actual available frame size, dock, theme/mode, pixel ratio, zoom, input type, browser engine/version and fixture for each.
- Record baseline numerical geometry/tokens in a test fixture or reusable Settings component tokens; use computed style/bounding-box tests and component screenshot checks. Test actual production UI, not only the HTML mockup or duplicated CSS. Scope image diffs to comparable Settings surfaces and equivalent fixtures; normalize dynamic data/time, disable motion, fix animation state, mask only genuinely variable content (not substantive spacing).
- Add a short instruction/reference link to applicable existing `AGENTS.md` and/or `CLAUDE.md` and the developer contribution guide, without overwriting prior instructions. All future agents changing Settings must read this standard and its reference first. Do not rely on human recollection.
- Curate a visual baseline **only after the project owner approves production screenshots**. Until then, the approved demo is the authority and the implementation audit is a candidate. Never blindly regenerate baseline images to make failures pass. Owner approval is required for material aesthetic or layout changes. Document exceptions and evidence in PR/implementation notes.
- Use current source and its existing test infrastructure (latest audit reported 1,383 passing tests). Avoid needless test dependencies; if a new browser-test tool is needed, use a dev-only dependency and explain it. Do not add a runtime dependency.

### Visual acceptance matrix

At minimum, render the actual Settings instance and approved demo side by side with equal **available frame dimensions** (not just equal viewport), 100% zoom, comparable theme/accent/data and matched scroll position. Also test within the surrounding real PG Dash layout, with dock variations.

| Dimension | Required cases |
|---|---|
| Wide/landscape | 1920×1080; 1280×800; 1024×768 |
| Portrait/compact | 800×1280; 768×1024; 640 px; 611/610 px boundary; 600×1024 |
| Phone and Mini | 390×844; landscape phone; actual supported short/mini panel sizes |
| Theme | Flat light AND Flat dark exhaustive; Studio, Starship, seasonal and other themes representative checks, including dark/motion-off |
| Interaction state | First entry, selected sidebar rows, nested back, open info, open modern dropdown and native fallback, toggled/disabled/missing, expanded help, long labels, empty states, search, confirmation, file picker launch/cancel, focus, scrolling, lock screen |
| Data/role | Full and sparse fixture; multiple rooms/displays; integrations installed/missing; admin/non-admin; offline; detected/custom sizes |
| Physical validation | Actual Android WebView/tablets, converted smart displays, phone and desktop (not only simulated touch/headless Chromium) |

Maintain an enumerated list of *all* renderable Settings pages, nested lists and Settings-originated dialogs (including dynamic Hidden Items contexts, Good to know pages, CAP Alerts and lock screen). The previous count of 87 was reported by Claude; do not freeze coverage to a hardcoded count. Add validation when a new page or state is introduced. Native OS upload/dialog menus may not be captured in a headless screenshot; test their activation/cancel and use real-device/manual evidence for them rather than fabricate imagery.

### Measurable gates

1. Sidebar is a single continuous background — one column at 210 px and no independent group boxes, correct accent highlight, measured typography and row heights. A structural assertion should catch reintroduction of per-category boxes.
2. Baseline metrics in sections 3–5 are consistent. Compare CSS computed values; for static geometry in matched contexts, target ±1 CSS px for simple numeric dimensions, except documented rounding/touch/host/theme/accessibility variations. Pixel screenshot differences are a signal for human review (font rendering and theme data can differ). Do not set a blanket permissive threshold that hides real changes.
3. No overflows, collisions, cropped content, horizontal spill or dock overlay; scrolls independently. Verify nav/detail scroll programmatically and with touch. Intentional horizontally scrollable filter chips are allowed with clear discoverability and no page overflow.
4. No accidental action when tapping information icons or adjacent controls; measured hit targets and no overlap, accessible role/label/value/focus; responsive relationship and native fallback tested.
5. Theme/skin/accent coherent and correct across the exact controls; dark mode lists and dialogs readable; reduced motion/hardware mode works. Preserve active theme and saved state.
6. Existing tests and build pass. Added/changed feature controls map to configuration/role/action and tests; migration ledger maintained. No functional regression, CSS bleed or changes to unrelated dashboard pages.
7. Deliver a concise visual diff summary with before/after or reference/implementation screenshots, exact browser/viewport and known untested cases. Explicitly distinguish simulated tests from physical-device verification. Do not publish or merge until owner approval.

## 9. Developer checklist (use for every Settings change)

- [ ] Reuse the shared scoped Settings row, group, heading, information, dropdown, link, button and switch styling.
- [ ] Choose the correct component and canonical location; avoid duplicate controls, new one-off boxes, unnecessary explanatory text and needless grid layout.
- [ ] Retain existing configuration, scope, permissions, linked settings, actions and backward compatibility. Add ledger entry and tests as required.
- [ ] Account for narrow/portrait/mini/phone, side dock, long labels, independent scroll, keyboard, touch, dark/light themes and reduced motion.
- [ ] Test visible and conditional states, including disabled/missing integration; valid GitHub and Marketplace links when appropriate.
- [ ] Compare to immutable approved demo and reviewed baseline; document any difference, update baseline only with approval, run full tests/build.
- [ ] Provide test results, known limitations, visuals and requested approval before release.

**Change control:** this is a living implementation standard, with a stable approved aesthetic. Functional additions must follow its design language; proposals to alter the design itself need explicit owner review. Keep the settings-redesign branch local until authorized to push/merge/release.
