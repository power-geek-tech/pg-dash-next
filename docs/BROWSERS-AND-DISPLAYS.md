# Browsers and displays

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

Three things each have their own limits: **PG Dash** itself, **Home Assistant's frontend** that it runs inside, and the **app** that holds the page (the Companion app, a kiosk app, or a browser). The strictest one decides.

| Engine | What PG Dash needs | What that's based on |
|---|---|---|
| **Android WebView, Chrome, Edge** | **111 or newer** | The newest styling feature PG Dash relies on arrived in version 111. Version 138 is the oldest one it has run on. |
| **iOS / iPadOS: Companion app, Safari** | **16.4 or newer** | Worked out from the features used. **Not tested on a device yet.** |
| **Safari on a Mac** | **16.4 or newer** | Worked out from the features used. Not tested. |
| **Firefox** | **A current version** | Not tested. |

Older versions aren't supported. PG Dash doesn't block them, but has no fallbacks for them: colors, spacing or dragging can be wrong, or the page may not load.

**Checked so far**

| Where | Engine | PG Dash |
|---|---|---|
| Amazon Fire HD 10 (2021) with LineageOS, Kiosk Satellite | Android WebView 155 | Up to 2.7.0, in daily use |
| Lenovo Smart Display, 10.1″, upright, Kiosk Satellite | Android WebView 138 | Up to 2.7.0 |
| Echo Show 5 with LineageOS, Kiosk Satellite | Android WebView 156 | Up to 2.7.0 |
| A computer, with the demo house, at tablet, smart display and phone sizes | Chrome 153 | 2.8.0 |

Everything else is unverified, including stock Fire OS, iPhones and iPads, Firefox and Edge.

- **Find your version:** open **Settings → About** in PG Dash. If PG Dash won't load, open [whatismybrowser.com](https://www.whatismybrowser.com/) in the same app or browser.
- **On Android**, the Companion app and kiosk apps use *Android System WebView*, which updates from the Play Store separately from Android. A tablet that no longer gets WebView updates keeps its last version, however new the app is.
- **On iPhone and iPad**, every browser and the Companion app use the engine that comes with iOS, so updating iOS is the only way to update it.
- **Home Assistant 2024.4** is the oldest version PG Dash is written for. Home Assistant and the Companion app drop old systems on their own schedule, so a device can meet PG Dash's needs and still be too old for them.
- **Old displays** can also be short of memory or speed. *Settings → This Device → Animation* off is the lightest mode.
