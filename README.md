<div align="center">

<img src="docs/logo.svg" width="72" alt="">

# PG Dash (Next)

**A room-aware Home Assistant dashboard for wall tablets, smart displays and phones.**

Install one card and get a complete, touch-first home control panel. It reads your rooms, floors and devices from Home Assistant: no YAML per room, no entity lists to keep up to date.

### [▶ Try the interactive demo](https://power-geek-tech.github.io/pg-dash-next/demo/)

Set up a display, then use it on a made-up house, in your browser on a computer, tablet or phone. No Home Assistant or account needed.

[![Home Assistant Marketplace](https://img.shields.io/badge/Marketplace-Add%20from%20link-41BDF5.svg)](#install)
[![Version](https://img.shields.io/github/v/release/power-geek-tech/pg-dash-next?label=version)](https://github.com/power-geek-tech/pg-dash-next/releases)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2024.4%2B-18BCF2.svg)](https://www.home-assistant.io/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

<a href="https://power-geek-tech.github.io/pg-dash-next/demo/"><img src="docs/screenshots/home-dark.webp" alt="PG Dash (Next) on a wall tablet: the clock, weather, this room's lights, now playing, shortcuts and the family" width="100%"></a>

</div>

---

## Highlights

- 🏠 **Builds itself from your house.** Floors, rooms and devices come straight from Home Assistant's areas, floors and device registry. Add a light in Home Assistant and it shows up in the right room.
- 📱 **One dashboard, every screen.** Each display keeps its own profile: its Home room, layout, theme, shortcuts and which pages it shows. The kitchen tablet, the bedside display and your phone can all look different while sharing one dashboard.
- 📐 **Fits any screen.** Five layouts (wide, compact, mini, portrait and phone) are picked from the screen's own size, so rotating a tablet just works. From a 5″ smart display to a 13″ tablet to a phone.
- 👆 **Made for fingers.** Tap a tile to toggle it, drag it to dim, hold it for details. Big targets, no tiny icons, no hover-only controls.
- 💡 **Real light control.** Brightness, white temperature, color wheel, swatches, effects and saved presets. Light groups, fans with speeds, presets, oscillation and direction, plus switches, shades and blinds.
- 🌡️ **Climate at a glance.** Thermostat dials with dual setpoints (heat/cool), modes and fan, plus every room's temperature and humidity. Tap a room (or its reading in the room panel) for a history graph of its sensors.
- 🎵 **Media that makes sense.** Every speaker and TV once, even when it appears through Cast, AirPlay, Music Assistant and more, with artwork, a progress bar, volume and a media browser.
- 🔒 **Security in one place.** Cameras, locks, the garage, outside and inside doors, windows, the alarm panel, and smoke, CO and leak sensors. Unlocking and opening ask first, unless you switch that off on a display.
- 🔔 **Alerts that matter.** Doors left open, low batteries, offline devices, updates, failed backups and Home Assistant repairs, grouped by room, with quick fixes.
- 🗓️ **Calendar and to-dos.** An agenda on Home, a month view, and your Home Assistant to-do lists you can check off from the wall.
- 👨‍👩‍👧‍👦 **Who's home.** Family photos with a ring for home, away or phone offline, and each phone's battery.
- ⛅ **Weather.** Today, the next 24 hours and the week ahead, beside the inside temperature.
- 🎨 **Looks like it belongs on your wall.** A flat dark or light theme with five accent colors and background tints, or the Starship, Synthwave and Steampunk themes.
- 🌙 **Clock Mode.** A dim, full-screen clock for the night, as a screensaver or on a schedule.
- 🔎 **Nothing goes missing.** Search for any device to see where it is or why it isn't, and add it to a room on that display.
- 🧭 **Set up in a minute.** A few questions per display, with starting points for the whole home, a bedroom, a kids' room or guests.
- 🏁 **Opens where you want.** Each display has its own Default Page, and returns to it after a minute or two without a tap if you like.
- 💾 **Back up, move or start over.** Export a display's settings, import them on another device, or reset one display to factory settings. Home Assistant and your other displays aren't touched.
- 🔐 **Private by design.** Runs entirely inside Home Assistant. No cloud, no accounts, no tracking, no extra add-ons.

## Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/home-light.webp" alt="Home in the light theme"><br><b>Home</b> in the light theme</td>
<td width="50%"><img src="docs/screenshots/rooms.webp" alt="Rooms by floor"><br><b>Rooms</b>, by floor, with what's on</td>
</tr>
<tr>
<td><img src="docs/screenshots/room-panel.webp" alt="A room's lights and media"><br><b>A room</b>: lights, fans, scenes and media</td>
<td><img src="docs/screenshots/light-color.webp" alt="A color light's panel"><br><b>Light control</b>: brightness, white and color</td>
</tr>
<tr>
<td><img src="docs/screenshots/climate.webp" alt="Climate"><br><b>Climate</b>: thermostats and every room</td>
<td><img src="docs/screenshots/media.webp" alt="Media"><br><b>Media</b>: every speaker and TV</td>
</tr>
<tr>
<td><img src="docs/screenshots/security.webp" alt="Security"><br><b>Security</b>: cameras, locks, garage and doors</td>
<td><img src="docs/screenshots/calendar.webp" alt="Calendar"><br><b>Calendar</b>: the month and the days ahead</td>
</tr>
<tr>
<td><img src="docs/screenshots/weather.webp" alt="Weather"><br><b>Weather</b>: now, hourly and the week</td>
<td><img src="docs/screenshots/alerts.webp" alt="Alerts"><br><b>Alerts</b>: what needs attention, by room</td>
</tr>
<tr>
<td><img src="docs/screenshots/settings.webp" alt="Settings, with its list beside the Pages and Rooms page"><br><b>Settings</b>, saved per display</td>
<td><img src="docs/screenshots/quick-setup.webp" alt="Quick Setup's starting points"><br><b>Quick Setup</b>: start from how the display is used</td>
</tr>
<tr>
<td><img src="docs/screenshots/history.webp" alt="A room's temperature and humidity graphs"><br><b>Sensor history</b>: each room's temperature and humidity</td>
<td><img src="docs/screenshots/clock-mode.webp" alt="Clock Mode"><br><b>Clock Mode</b>: a dim clock for the night</td>
</tr>
</table>

### Themes

<table>
<tr>
<td width="33%"><img src="docs/screenshots/theme-starship.webp" alt="Home in the Starship theme"><br><b>Starship</b></td>
<td width="33%"><img src="docs/screenshots/theme-synthwave.webp" alt="Home in the Synthwave theme"><br><b>Synthwave</b></td>
<td width="33%"><img src="docs/screenshots/theme-steampunk.webp" alt="Home in the Steampunk theme"><br><b>Steampunk</b></td>
</tr>
</table>

### On a phone and an upright display

<table>
<tr>
<td width="25%"><img src="docs/screenshots/phone-home.webp" alt="Phone Home"></td>
<td width="25%"><img src="docs/screenshots/phone-more.webp" alt="Phone More menu"></td>
<td width="25%"><img src="docs/screenshots/phone-light.webp" alt="Phone light panel"></td>
<td width="25%"><img src="docs/screenshots/portrait.webp" alt="Portrait display"></td>
</tr>
<tr>
<td>Phone Home, regrouped for one hand</td>
<td>A bottom bar, with More for the rest</td>
<td>Panels rise from the bottom</td>
<td>Portrait on an upright tablet</td>
</tr>
</table>

> Screenshots show the built-in demo house (`demo/`), so every name in them is made up.

## Before you install

You need **Home Assistant 2024.4 or newer** and a browser or WebView that's recent enough: see [Browsers and displays](#browsers-and-displays).

### Set up your Home Assistant first

**PG Dash uses your Home Assistant Areas as its rooms.** It has no room list of its own, so what you set up there is what you see.

- [ ] **Create an Area for every room** in *Settings → Areas, labels & zones*. Add Floors too if you can: rooms are grouped by floor.
- [ ] **Assign every device to its Area** in *Settings → Devices & services → Devices*.
- [ ] **Assign standalone entities too.** Helpers, scenes, groups and template or YAML entities often have no device, so set the Area on the entity itself. An entity's own Area wins over its device's.
- [ ] **Use clear names** for devices and entities, such as "Kitchen Ceiling" or "Front Door". PG Dash drops the room's name inside that room, so "Kitchen Ceiling" reads "Ceiling" there.
- [ ] **Enable what you want to see.** Disabled entities can't be shown. Hidden ones, and those Home Assistant marks as configuration or diagnostic, are left out until you add them on a display with [Find a Device](#find-a-device).
- [ ] **On each person's Android phone, turn on *Last update trigger*** in the Companion app (see [Who's home](#whos-home)).
- [ ] **On each iPhone and iPad, check the [iPhone and iPad settings](#iphone-and-ipad-settings)** below. New installs of the iOS app send no sensors until you turn them on.

> [!WARNING]
> Missing or misconfigured Areas, device assignments, entities or required sensors can keep PG Dash's views and controls from working as intended. A light with no Area, for example, appears in no room. If something is missing or in the wrong place, check its Area in Home Assistant first, or look it up in **Settings → Find a Device**, which says why.

After changing Areas or names, reload the dashboard. Otherwise it picks them up within 30 minutes.

### Browsers and displays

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
- **Old displays** can also be short of memory or speed. *Settings → Appearance → Animations* off is the lightest mode.

### iPhone and iPad settings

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

**What iOS doesn't offer:** the iOS app has no *Next alarm* sensor, so an iPhone's alarm can't appear on Home, and it doesn't report being turned off. If background motion doesn't move, check whether *Settings → Accessibility → Motion → Reduce Motion* is on; PG Dash respects it.

> [!NOTE]
> These steps come from Apple's and Home Assistant's documentation and the iOS app's own code. PG Dash hasn't been tested on an iPhone or iPad yet. If you use one, please tell us how it goes in [Issues](https://github.com/power-geek-tech/pg-dash-next/issues), with a screenshot of **Settings → About**.

### What each feature needs

**Basic operation** needs only Areas with lights, fans, scenes or media players in them. Everything below is optional, and a feature without its entities stays empty or hidden.

| Feature | What it needs in Home Assistant |
|---|---|
| **Room temperature and humidity** | A `sensor` with device class `temperature` or `humidity`, assigned to the room's Area. With several, the middle reading is shown. Readings outside 45–95 °F (7–35 °C) or 5–95 % are ignored, and so are sensors whose names suggest an appliance or the outdoors, such as *fridge*, *freezer*, *oven*, *CPU*, *battery*, *water*, *pool*, *outdoor* or *weather*. **Settings → Climate & Weather → Room readings** shows which sensor each room uses and why others were left out, and lets you choose one. |
| **Sensor history** graphs | The Recorder integration (on by default) keeping those temperature and humidity sensors. |
| **Thermostats** | A `climate` entity. Assign it to an Area, and that Area to a floor: Home shows the thermostat in its own room, or else one on the same floor. The heating and cooling colors need the thermostat to report what it's doing (`hvac_action`). |
| **Doors and windows** | A `binary_sensor` with device class `door`, `window`, `garage_door` or `opening`. A door counts as **outside** when its name includes a word such as *front*, *back*, *side*, *garage*, *patio*, *porch*, *basement*, *gate* or *exterior*; any other door is an inside door, and those raise no alert when left open. Names with words such as *fridge*, *cabinet*, *washer* or *mailbox* are ignored. If a guess is wrong, correct it in **Settings → Security → Doors & windows**. |
| **Locks and garage** | `lock` entities, and `cover` entities with device class `garage`, `gate` or `door`. |
| **Switches** | `switch` entities with an Area, in their room's panel. Switches that are an option of another device (such as a child lock) are left out, and a wall display's own screen always is. |
| **Shades, blinds and other covers** | `cover` entities with an Area, in their room's panel, with the controls each one supports: open, close, stop, position and slats. |
| **Cameras** | `camera` entities that are available. Security shows up to five. |
| **Smoke, CO, gas and leaks** | A `binary_sensor` with device class `smoke`, `carbon_monoxide`, `gas` or `moisture`. |
| **Alarm panel** | An `alarm_control_panel`, chosen on each display in *Settings → Security*. It's off until then. |
| **Media** | `media_player` entities. Progress, artwork, volume, shuffle, repeat, inputs, sound modes, grouping and browsing appear when the player supports them. Speakers group with others from the same integration. |
| **Who's home** | A `person` for each family member, linked to their phone's `device_tracker` from the Companion app. iPhones also need [these settings](#iphone-and-ipad-settings). |
| **Phone turned off or out of battery** | **Required on Android: the Companion app's *Last update trigger* sensor.** Keep *Battery level* on too. Without them, a phone that's off can still look at home. iPhones have no shutdown signal; see [iPhone and iPad settings](#iphone-and-ipad-settings). |
| **Next alarm** | The Companion app's *Next alarm* sensor, which only Android has (its entity id ends in `next_alarm`). Assign it to the Home room's Area, or choose it in *Settings → Home Page → Alarm clock*. |
| **Weather** | A `weather` entity with forecasts; hourly ones fill the next 24 hours. |
| **Calendar and Tasks** | `calendar` and `todo` entities. |
| **Low battery and offline alerts** | Entities that belong to a device, with a `battery` sensor in %. Repairs and backup links need an administrator's account. |
| **Microphone button** | [Kiosk Satellite](#voice-assistant-button-kiosk-satellite) on that display, added to Home Assistant through ESPHome, with its voice assistant on and its *VS Mute* switch enabled. The device's name in Home Assistant must match the name in Kiosk Satellite. |
| **Shortcuts** | `script`, `scene`, `light`, `fan`, `switch`, `input_boolean`, `button` or `input_button` entities. |

PG Dash has no controls for other kinds of device, such as vacuums, humidifiers, valves and remotes. [Find a Device](#find-a-device) finds them, says so, and opens Home Assistant's own page for them. For one-tap actions, such as *start cleaning*, make a Home Assistant script: scripts can be shortcuts on Home.

<!-- ha-marketplace:exclude-start -->
## Install

### Home Assistant Marketplace (recommended)

The Marketplace is built into **Home Assistant 2026.11 and newer**. PG Dash isn't in its catalog yet, so you add it from a link. For that, the Marketplace asks you to connect a free GitHub account; it can only read public information.

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=power-geek-tech&repository=pg-dash-next&category=plugin)

Use the button, or follow these steps as an administrator:

1. In Home Assistant, go to **Settings → Marketplace**. The first time, read and accept its notice.
2. Select **Add from link**, enter `https://github.com/power-geek-tech/pg-dash-next` and select **Add**. If it asks for a type, choose **Dashboard**.
3. Open **PG Dash (Next)** in the list and select **Install**.
4. Reload your browser.

The Marketplace adds the dashboard resource for you and offers new versions under **Settings → Updates**. If you manage resources in YAML, it shows you what to add.

### Manual

For Home Assistant older than 2026.11, or if you don't want to use the Marketplace.

1. Download `pg-dash-next.js` from the [latest release](https://github.com/power-geek-tech/pg-dash-next/releases/latest).
2. Copy it to `/config/www/pg-dash-next.js` on your Home Assistant.
3. Go to **Settings → Dashboards → ⋮ → Resources → Add resource**. Enter the URL `/local/pg-dash-next.js` and choose **JavaScript module**.
4. Reload your browser.
<!-- ha-marketplace:exclude-end -->

## Set up the dashboard

1. Go to **Settings → Dashboards → Add dashboard → New dashboard from scratch**. Name it, for example, *Home Panel*, then open it.
2. Open **✏️ Edit → ⋮ → Raw configuration editor**, replace everything with the YAML below, and save:

   ```yaml
   views:
     - title: Home
       path: home
       type: panel
       cards:
         - type: custom:pg-dash-next
   ```

3. Open the dashboard on each tablet, display or phone. The first time, PG Dash asks a few questions about the device, its room and how it will be used. Then a short [Dashboard Tutorial](#dashboard-tutorial) shows how to control things and where the menus are. That's all.

### Card options

Everything is optional. Most homes need none of these.

```yaml
type: custom:pg-dash-next
weather: weather.home              # the weather entity to show (default: the first one with a forecast)
calendars:                         # calendars for the agenda and Calendar page (default: all)
  - calendar.family
  - calendar.school
common_rooms:                      # rooms whose lights left on in the evening raise an alert
  - living_room
  - kitchen
exclude:                           # entities PG Dash ignores everywhere
  - light.christmas_tree
names:                             # rename entities for every display
  light.hue_color_lamp_1: Reading Lamp
```

Rooms in `common_rooms` are area ids, shown in each area's settings page in Home Assistant.

## Using PG Dash

### Every display gets its own profile

The first time a display opens PG Dash, it asks what it runs, what kind of device it is, its size if it's a tablet (or its screen's resolution if it's a computer), and which room it's in. The rooms are your Home Assistant areas. A new display then picks a Quick Setup preset (see below). A display that was already set up is asked once and keeps all its settings; **Later** puts the questions off until the next reload.

Open **Settings** on a display to make it yours. Changes apply to that display only. Settings opens on an overview, and each entry leads to its own page (on a wide screen, the list stays beside it):

**Device**

- **This Device**: its name, **Home room** (with *None*, Home shows the whole house), **Primary user** for the greeting, its system, type and size or screen resolution, [Regional formats](#regional-formats), and the [Interface lock](#interface-lock). The size sets the default spacing; the layout still follows the real screen.
- **Find a Device**: search everything Home Assistant has, see where it is on this display or why it isn't, and add it (see below).
- **Pages & Rooms**: **Quick Setup** (see below), and a switch for each page and room. Drag a page by its three lines to change its place in the dock. On a phone with more than five, the first four stay in the bar and the rest are under **More**.
- **Layout & Default Page**: Auto, Wide, Compact, Mini, Portrait or Phone, the **Navigation position** (top, bottom, left or right; landscape and upright each keep their own), the **Default Page** (the one it opens on, normally Home), and **Return to Default Page** after a minute or two without a tap. If the default page is switched off, Home takes its place.
- **Appearance**: the theme (Flat, Starship, Synthwave or Steampunk) and animations. Flat has a dark or light mode, accent color, background tint and motion.
- **Clock Mode**: use it as a screensaver, put it on a schedule, and choose what it shows (see below).
- **Hidden Items**: everything hidden on this display, each with **Show**.
- **Backup & Reset**: refresh the dashboard, export or import its settings, or start over (see below).

**Pages & features**

- **Home Page**: the page layout, Around the house, shortcuts, speakers and TVs on Home, and the **Alarm clock**: Automatic, a specific phone's next alarm, or Off.
- **Climate & Weather**, **Media**, **Security**, **Calendar**, **Tasks** and **Alerts**: whether the page shows, and what's on it, such as which thermostats, speakers, calendars and to-do lists.

**About** has the version and a card to screenshot when asking for help.

Profiles are saved in Home Assistant, with a copy on the device, so a display keeps its setup through reloads and app updates, and changes made offline sync on the next connection.

### Dashboard Tutorial

A new display finishes setup with a tutorial of about a minute, on a pretend lamp and fan. They exist only in the tutorial, so nothing in your home changes.

1. **Tap** a tile to turn it on or off.
2. **Slide** sideways to dim a light or change a fan's speed. Shades open part of the way like this too.
3. **Change the color** of a light with its paintbrush.
4. **Press and hold** to open the menu, and see what such a menu offers.
5. **Hold an open part of a page** to get to **Adjust layout**.

It has to be done once before the dashboard opens. Anyone who can't slide or press and hold can use the buttons that do the same, or the keyboard. Open it again in **Settings → This Device → Dashboard Tutorial**.

- A display that was already set up when you updated skips it.
- Importing settings doesn't count as the tutorial: a new display still shows it once, and one that has done it doesn't repeat it.
- It returns after **Reset Dashboard to Factory Settings**.

### Find a Device

**Settings → Find a Device** searches every device and entity in Home Assistant by name, room, maker or entity ID. A device's controls come first, then its sensors and settings. Searching finds everything, including what's already on this display.

Before you type, it lists what's **Frequently Used** in your home and isn't on this display: whatever was used at least 3 times in the past 7 days, by anyone, a remote or an automation. Things used on the most days come first. It doesn't suggest what you hid on this display, kinds PG Dash can't show, a wall display's own switches and buttons, or scripts, scenes and buttons used more than 20 times a day, which are nearly always automations at work. The counts come from Home Assistant's history; without it, or when nothing missing is used that often, the list shows the controls that aren't on this display instead.

Each result says where it is, or why it isn't shown: hidden, its page or room off, no room, hidden in Home Assistant, left out because of its name or reading, offline, on the card's `exclude` list, or a kind PG Dash has no controls for. From there you can:

- **Add it to a room.** Lights, fans, switches and covers get a tile, scenes a button, and any sensor a line in the room's panel. Devices added to the Home room show on Home too.
- **Add it to shortcuts**, **rename** it, or **show it again**.
- **Use a temperature or humidity sensor** for a room, or for Home's *Inside* tile.
- **Say what a door or window sensor is on.**
- **Open it in Home Assistant.**

All of this is saved for this display only. Home Assistant's own areas and names don't change; to change those for every display, edit them in Home Assistant.

### Regional formats

In **Settings → This Device**, each display can have its own:

- **Temperature:** Home Assistant's unit, °F or °C, for rooms, thermostats, weather and graphs. Thermostats still get their setpoints in Home Assistant's unit.
- **Time:** Home Assistant's format, 12-hour or 24-hour.
- **Measurements:** as Home Assistant gives them, imperial or metric, for wind, pressure, visibility and rain in the weather.

Each starts on *Home Assistant*, which is how PG Dash worked before.

### Interface lock

**Settings → This Device → Interface lock** stops accidental changes to the dashboard. Lights, locks, thermostats and everything else still work, and pressing and holding a device still offers what it can do. Moving, renaming, hiding, adding and arranging aren't offered, and Settings shows only the switch that turns the lock off, the Dashboard Tutorial, *Refresh* and *About*.

It's a safeguard against slips, **not security**. There's no PIN, anyone can turn it off in Settings, and it doesn't limit who can control what. For that, use Home Assistant's users and permissions.

### Quick Setup

Choose how a display will be used, then review what it suggests before anything is saved:

| Preset | Pages | Rooms |
| --- | --- | --- |
| **Whole Home** | All | All |
| **Bedroom** | All, plus the Home room's own scripts and toggles as shortcuts | All |
| **Kids’ Room** | Climate, Calendar and Tasks, Media if the Home room has a speaker or TV, plus the Home room's own scripts and toggles as shortcuts | Home room only |
| **Guest** | Media | Home room only |

In the review, tap any page, room, light, fan, scene, speaker, TV, thermostat, camera, door, lock, sensor, calendar, to-do list or shortcut to turn it on or off. Home and Settings always show. Later, **Settings → Pages & Rooms → Quick Setup** opens the same review: **Adjust** starts from what the display shows now, and **Change** starts from another preset.

Changing the preset sets the pages and rooms. Names, order, items you hid and your other settings stay as they are. Rooms apply to Rooms, Climate's room list and Media; Security and Alerts cover the whole house. If the Default Page is turned off, Home opens instead.

These choices decide what PG Dash shows on one display. They aren't parental controls, and Home Assistant permissions still apply.

### Back up, move or reset a display

In **Settings → Backup & Reset**:

- **Refresh Dashboard** reloads the page with the latest PG Dash. Use it when a display looks stuck or an update isn't showing. Your settings stay.
- **Export Dashboard Settings** saves a display's settings to a file: theme, rooms, names, order, hidden items, shortcuts, calendars, pages, devices you added, sensor and door choices, and regional formats. It lists names of rooms, devices and people, but no passwords or PINs.
- **Import Dashboard Settings** replaces a display's settings with a saved file. You see what's in it first. The display keeps its own system, device type, size, layout and Interface lock, so a small display's file works on a big tablet.
- **Reset Dashboard to Factory Settings** erases that display's settings and starts setup again. Home Assistant and your other displays aren't changed.

**On Kiosk Satellite**, pages can't save files. Export that display from a phone or computer instead: open PG Dash there with the same Home Assistant account and choose the display under *Export*.

### Clock Mode

Tap the **PG** logo for a dim, full-screen clock. (On a phone it's under **More**; everywhere, **Settings → Clock Mode → Open now** opens it.) Tap the clock to show its buttons, then **Exit Clock Mode**. Escape, or Back on a phone, closes it too. The first tap never presses anything, so a tap in the dark is safe.

Each display has its own choices in **Settings → Clock Mode**:

- **Use as screensaver** opens it after 1 to 30 minutes without a tap. It's off by default.
- **Schedule** opens and closes it at set times, such as 10 PM to 6 AM. It waits until nobody has touched the display for a minute. If you close it early, it returns after 5 minutes without a tap.
- **Date**, **Weather** and **Upcoming events** can each be switched off. Events come from the calendars on for that display.
- **Quick actions**: up to four scripts, scenes, lights, toggles or buttons, plus *Lights off* for the Home room.
- **Reduce burn-in** moves the clock to a new spot every minute, staying inside the screen. Without animations or with reduced motion, it moves in a step instead of gliding.

*Return to Default Page* keeps working underneath, so closing Clock Mode lands where the display would have been anyway.

On **Kiosk Satellite**, its own screensaver runs as usual unless Clock Mode is open, is this display's screensaver, or is in its scheduled hours; then Kiosk Satellite's waits, so only one is ever in charge. Clock Mode also lowers the screen to its lowest brightness there; a tap brightens it while the buttons show, and closing Clock Mode puts your own brightness back. **Dim the screen** in its settings turns that off. Other browsers don't let a page change the backlight, so there only the text dims.

### Arrange it your way

Press and hold any tile, shortcut, room, player, thermostat, lock, door or camera for one menu. It sinks in slightly while you hold it:

- its own actions (toggle, run, unlock, open the camera);
- **Rename**, **Move** and **Hide**, saved for this display and this section only;
- **More settings**, which opens Home Assistant's own panel for it.

Home Assistant's own names and areas are never changed. Hidden items come back from the arranging bar or **Settings → Hidden Items**.

### Shortcuts

Home has a shortcuts panel for scripts, scenes, lights, switches, toggles and buttons you use every day. Tap **Add +** to pick the first ones from a searchable list. For more, press and hold the panel or any shortcut and choose **Add more shortcuts**, or hold any device and choose **Add to shortcuts**. **Rearrange shortcuts** in the panel's menu lets you drag them into order, remove them or add more.

### Layouts

The layout is chosen from the screen's size, so rotation just works. Each display can pick its own instead.

| Layout | When | For example |
|---|---|---|
| Wide | Landscape, 1100 × 700 or larger | 10–13″ tablets (1280 × 800 and up) |
| Compact | Landscape, 560–700 tall | 7″ tablets (1024 × 600) |
| Mini | Landscape, under 560 tall | 5–8″ smart displays (960 × 480, 853 × 533) |
| Portrait | Upright, 560 wide or more | Upright 8–10″ tablets (800 × 1280) |
| Phone | Upright, under 560 wide, or chosen in Settings | Phones, in the Companion app or a browser |

### Arranging Home

Press and hold an empty part of a card on Home and choose **Move**, or open **Settings → Home Page → Page layout → Adjust**. Drag the cards into any column in landscape, or into order in portrait and on a phone; a column left empty gives its space to the others. Each of those layouts keeps its own arrangement on that display, and **Reset** brings back the standard one. The Compact and Mini layouts are fixed.

**Weather & climate** shows outside and inside as two tiles. Tap *Outside* for the forecast, or *Inside* for Climate. Press and hold either one to choose which weather service, thermostat or room temperature sensor this display uses; *Automatic* picks the fullest forecast and the Home room's thermostat. The same choices are in **Settings → Climate & Weather**.

**Around the house**, **Up next**, **Shortcuts** and **Family** have a chevron that collapses them. A collapsed card shows only its title and a number: the events in Up next, the shortcuts, or what needs attention in Around the house. A collapsed Family says how many are home.

To hide a card, press and hold it and choose **Hide**, or switch it off in **Settings → Home Page → Cards on Home**. Its place is kept for when you show it again.

### Adjusting any page's layout

Every other page can be rearranged too. Press and hold an open part of the page, such as a heading or the space around a list, and choose **Adjust layout**. Or open the page's section in **Settings** and tap **Page layout → Adjust**. Each part of the page becomes a block you can drag:

| Page | Blocks |
|---|---|
| **Rooms** | Each floor |
| **Climate** | Each thermostat, and the list of rooms |
| **Media** | The large player, and the list of speakers and TVs |
| **Security** | The cameras, the summary, and each list of locks, doors and sensors |
| **Calendar** | The month, and the events |
| **Tasks** | Each to-do list |
| **Alerts** | Issues in rooms, Home Assistant's own, and devices with no room |

In landscape there are columns to drag between, and an empty one gives its space to the others. On an upright display or a phone, the blocks go in order from top to bottom. Each kind of layout keeps its own arrangement on that display, and **Standard layout** puts everything back.

### Speakers and TVs

**Settings → Media** has the one list of speakers and TVs this display uses. The Media page, Home and the room panels show only those that are on.

- **Add** lists every media player in Home Assistant, with a search. Home Assistant often has the same device several times, once for each integration, and PG Dash shows those as one player. Turn on a copy to give it a place of its own, then switch off the other one if you don't want both.
- **Press and hold a name** for its exact entity ID, and those of its copies.
- **Home's players follow the Home room,** and each room keeps the ones you chose for it. To change the Home room, press and hold the room's card on Home and choose **Change Home room**. The Mini layout has no room for players on Home; they're in the room's panel.

### Around the house

**Around the house** on Home shows anything that needs attention, such as an unlocked door, then how many lights are on and what's playing. Tap a line to open its page. Tap the chevron to collapse or expand the card; collapsed, it shows how many things need attention, and it opens by itself when something new has needed attention for a minute (**Settings → Home Page → Open Around the house for something new**). You can also hide it in **Settings → Home Page → Show Around the house**. Each display remembers its own choice. Lines for pages that are off on the display are left out, and the Compact and Mini layouts don't have room for the card.

### On your phone

Open the dashboard in the **Home Assistant Companion app** and choose **Settings → Layout & Default Page → Phone** (Auto picks it too). It's saved for that phone only, and works without kiosk mode:

- **Home is regrouped for one hand:** the weather and inside temperature, your next alarm, *Around the house* (anything that needs attention, lights on, what's playing), your shortcuts, what's next on the calendar, then the family. Set **Home room → None** and Home shows no room's devices.
- **A five-button bar** sits at the bottom, clear of the gesture bar. Pages that don't fit go under **More**, which shows a red dot when something needs you.
- **Back works:** Android's back gesture closes the open panel, then returns to your default page (normally Home); from there it leaves the dashboard as usual.
- **Panels rise from the bottom** and close with back, ✕, a tap outside or a swipe down.
- Notches, rounded corners, the gesture bar and the on-screen keyboard are all respected.

### Who's home

The family photos on Home use each person's Home Assistant `person` entity: a green ring at home, blue away, and red with a grayed photo when their phone is offline or may be off. Tap a photo for their location and phone battery.

Home Assistant has no state for a phone that's switched off: the Companion app keeps the last known location. So on each **Android** phone that belongs to a person, turn on the **Last update trigger** sensor:

1. Open the Companion app → **Settings → Companion app → Manage sensors**.
2. Turn on **Last update trigger**.

When the phone powers off it reports a shutdown on that sensor, and its ring turns red at once. Keep the **Battery level** sensor on too (on Android it is by default). The ring goes back to green or blue once the phone restarts and reports in.

PG Dash can only go by what the phone last sent, and the panel says which it was:

| What PG Dash sees | What it says |
|---|---|
| The last update was a shutdown | The phone's last update said it was shutting down |
| The last battery reading was 0%, or 3% or less over an hour ago, and it wasn't charging | The battery **may** have run out. It's a guess from an old reading |
| Home Assistant has the tracker as unavailable | Phone is unavailable in Home Assistant |
| Nothing for a day, not charging | Phone hasn't reported in over a day. Not shown as off, since there are many reasons for silence |

A few quiet hours are normal and change nothing. iPhones have no shutdown signal: their ring turns red on an empty battery or an unavailable tracker, and gray after a day without updates. The battery part needs two sensors turned on; see [iPhone and iPad settings](#iphone-and-ipad-settings).

### Voice assistant button (Kiosk Satellite)

On wall tablets running **Kiosk Satellite** with its voice assistant on, Home shows a microphone button: green while it listens for the wake word, red while muted. It follows the device's *VS Mute* switch in Home Assistant, so mutes from automations or the tablet show up too. Everywhere else the button is hidden.

## Safety built in

- A lock that isn't answering is shown as **unconfirmed**, never as locked.
- A garage, gate or door never moves on a tap of its tile: the tile opens its controls.
- Unlocking a door, opening the garage, and arming or disarming the alarm ask **"Are you sure?"**. Locking and closing don't. Each display can turn this off in *Settings → Security → Confirm sensitive security actions*; Home Assistant permissions and alarm PINs still apply.
- A tablet's own screen exposed as a light is never treated as room lighting, so *All off* can't black out the display.
- A display's own front camera is never shown on the Security page.
- Thermostat taps are gathered and sent once, and heat always stays below cool, by one step of the thermostat and at least 1 °F or 0.5 °C.

## Privacy

PG Dash runs entirely in your browser, talking only to your Home Assistant. It has no server, no analytics and no outside requests. Display profiles are stored in Home Assistant's own per-user frontend storage, with a copy in the device's local storage.

## FAQ

**A device is missing from its room.**
Search for it in **Settings → Find a Device**. It says why it isn't there, and can add it to a room on this display. To fix it for every display, give the device (or the entity) an area in Home Assistant.

**A room's temperature is missing or wrong.**
Open **Settings → Climate & Weather → Room readings** and tap the room. Sensors that were left out say why, and you can choose one.

**An inside door raises alerts, or an outside one doesn't.**
PG Dash goes by the sensor's name. Correct it in **Settings → Security → Doors & windows**.

**A speaker or TV shows up twice.**
PG Dash merges copies it can recognize as the same hardware. If one still slips through, press and hold it and choose **Hide**, or add it to `exclude`.

**My displays don't share their profiles.**
Profiles are stored per Home Assistant user. Displays signed in as different users keep separate lists, which is fine: each display still has its own profile.

**Can I lock Settings so kids can't change things?**
[Interface lock](#interface-lock) prevents accidental changes, but anyone can turn it off. To limit what someone can do, use a separate Home Assistant user on that display, and hide pages you don't want reached from **Settings → Pages & Rooms**.

**Does it work in other languages or with °C?**
Temperatures, times and measurements follow Home Assistant, or your choice for each display in [Regional formats](#regional-formats). The interface is in American English, with dates written the US way. More languages are planned for a [future release](ROADMAP.md).

**How do I try it without installing?**
[Open the interactive demo](https://power-geek-tech.github.io/pg-dash-next/demo/). It's the real PG Dash on a made-up house: nothing you tap leaves your browser. It starts with setup, as on a new device; **Skip setup** goes straight to a finished display, and **Start over** begins again. Add `?layout=phone` or `?theme=light` to the address to try other looks.

## Updating

New versions appear in Home Assistant under **Settings → Updates**. The Marketplace checks projects added from a link every 48 hours, and only while your GitHub account is connected, so a release can take a couple of days to show. To look for one sooner, open PG Dash in the Marketplace and try **⋮ → Install another version**. After updating, choose **Settings → Backup & Reset → Refresh Dashboard** on each display (if the Companion app keeps the old version, clear its frontend cache in the app's Companion app settings). See the [changelog](CHANGELOG.md) for what's new.

**Updates keep your settings.** Names, order, hidden items, shortcuts, layouts, added devices and everything else you set on a display stay as you left them. Since 2.8, a display also keeps them if it briefly loads an older PG Dash, such as a cached copy. Use one installation of PG Dash, not both the Marketplace and a manual copy. For a copy of your own, use **Settings → Backup & Reset → Export Dashboard Settings**.

## Roadmap

More is planned for **January 2027**, including shared family lists and a redesigned Calendar. See the [roadmap](ROADMAP.md).

## Contributing

Bug reports and ideas are welcome in [Issues](https://github.com/power-geek-tech/pg-dash-next/issues). Please include a screenshot of **Settings → About**: it shows the version, the device you selected, and the detected screen and browser. Developer notes are in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## License

[MIT](LICENSE) © 2026 Power Geek Technologies
