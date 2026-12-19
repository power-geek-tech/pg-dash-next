# iPhone and iPad settings

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

PG Dash runs in the Home Assistant Companion app or Safari on **iOS / iPadOS 16.4 or newer**. Set these on each device.

**To open the dashboard in the Companion app**

- [ ] **Allow Local Network.** iPhone *Settings → Privacy & Security → Local Network → Home Assistant*. With it off, the app can't reach Home Assistant at home.
- [ ] **Set up your home network if your address starts with `http://`.** In the app, *Settings → Companion app → your server*: add your Wi-Fi name under *Internal URL* and choose a *Connection security level*. *Most secure* is recommended, and needs the location settings below to see which Wi-Fi you're on.

**For Who's home, on each person's iPhone**

- [ ] **Location: Always, with Precise Location on.** iPhone *Settings → Privacy & Security → Location Services → Home Assistant*. With *While Using*, the person's location stops updating when the app is closed. iOS sometimes asks again later: choose *Always Allow*.
- [ ] **Location Sent: Exact.** In the app, under your server's *Privacy* settings. *Zone Name Only* still shows Home or Away, but there's no map.
- [ ] **Turn on the *Battery Level* and *Battery State* sensors.** In the app, *Settings → Companion app → Sensors*. Since version 2026.9.1, every sensor is **off on a new install**. Without these two, PG Dash can't show the phone's battery or tell when it has run out.
- [ ] **Background App Refresh on.** iPhone *Settings → General → Background App Refresh*, for Home Assistant. Low Power Mode pauses it, so updates come less often.
- [ ] **Link the phone to its person** in Home Assistant, *Settings → People*.

**For an iPad on the wall**

- [ ] **Keep the screen on.** In the app, *Settings → Companion app → Kiosk mode*: turn it on, choose your PG Dash dashboard, then turn on *Keep screen on* and *Hide sidebar and top bar controls*. In Safari, set *Settings → Display & Brightness → Auto-Lock* to *Never* instead.
- [ ] **Guided Access** (optional) keeps people from leaving the app. iPad *Settings → Accessibility → Guided Access*.
- [ ] **Low Power Mode off.** It locks the screen after 30 seconds and dims it.

**What iOS doesn't offer:** the iOS app has no *Next alarm* sensor, so an iPhone's alarm can't appear on Home, and it doesn't report being turned off. If nothing moves with Animation on, check whether *Settings → Accessibility → Motion → Reduce Motion* is on; PG Dash respects it.

> [!NOTE]
> These steps come from Apple's and Home Assistant's documentation and the iOS app's own code. PG Dash hasn't been tested on an iPhone or iPad yet. If you use one, please tell us how it goes in [Issues](https://github.com/power-geek-tech/pg-dash-next/issues), with a screenshot of **Settings → About**.
