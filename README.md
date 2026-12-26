<div align="center">

<img src="docs/logo.svg" width="72" alt="">

# PG Dash (Next)

**A room-aware Home Assistant dashboard for wall tablets, smart displays and phones.**

Install one card and get a complete, touch-first home control panel. It reads your rooms, floors and devices from Home Assistant: no YAML per room, no entity lists to keep up to date.

### [▶ Try the interactive demo](https://power-geek-tech.github.io/pg-dash-next/demo/)

Set up a display, then use it on a made-up house, in your browser on a computer, tablet or phone. No Home Assistant or account needed.

### [📖 How to use PG Dash: Get to know it](docs/GET-TO-KNOW.md)

New here? The plain-English tour of every page, the three touches, and why PG Dash works the way it does.

**[Install](#install)** · **[How to use](docs/GET-TO-KNOW.md)** · **[What you get](#what-you-get)** · **[Guides](#guides)** · **[Screenshots](docs/SCREENSHOTS.md)** · **[Questions](docs/FAQ.md)**

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=power-geek-tech&repository=pg-dash-next&category=plugin)

[![Version](https://img.shields.io/github/v/release/power-geek-tech/pg-dash-next?label=version)](https://github.com/power-geek-tech/pg-dash-next/releases)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2024.4%2B-18BCF2.svg)](https://www.home-assistant.io/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-Support-FF5E5B?logo=kofi&logoColor=white)](https://ko-fi.com/powergeektech)
[![Become a Patron](https://img.shields.io/badge/Patreon-Join-F96854?logo=patreon&logoColor=white)](https://www.patreon.com/c/powergeektech)

<a href="https://power-geek-tech.github.io/pg-dash-next/demo/"><img src="docs/screenshots/home-dark.webp" alt="PG Dash (Next) on a wall tablet: the clock, weather, this room's lights, now playing, shortcuts and the family" width="100%"></a>

</div>

> [!TIP]
> **Every screen is its own display, so each one can be set up for where it is.** The kitchen tablet can show the kitchen, the kids' tablet only what they need, and your phone the whole house. PG Dash knows a display by the browser it opens in, so a new browser, or the same phone at another address (at home, then through Tailscale or Nabu Casa), starts out as a new screen. When you want screens to match, choose **Sync with another** the first time PG Dash opens there and pick a display you've already set up. From then on they share one set of settings, and a change on one shows on all of them. Each screen still keeps its own device type and size. Only displays set up while signed in to the same Home Assistant user can sync, since that's where PG Dash keeps them. *(Since 2.32.0.)*

## Before you install

You need **Home Assistant 2024.4 or newer**, and a browser or display that's recent enough: Chrome, Edge or Android WebView **111+**, or iOS, iPadOS or Safari **16.4+** ([more about browsers and displays](#browsers-and-displays)).

**PG Dash uses your Home Assistant Areas as its rooms,** so what you set up there is what you see:

1. **Create an Area for every room** in *Settings → Areas, labels & zones*. Add Floors too if you can.
2. **Assign every device to its Area.** A light with no Area appears in no room.
3. **Give things clear names,** such as "Kitchen Ceiling".

📋 The [full checklist](docs/HOME-ASSISTANT-SETUP.md) also covers helpers and scenes, family phones, and what each feature needs. On an iPhone or iPad, check [these settings](docs/IPHONE-AND-IPAD.md) too.

<!-- ha-marketplace:exclude-start -->
## Install

### Home Assistant Marketplace (recommended)

The Marketplace is built into **Home Assistant 2026.11 and newer**. PG Dash isn't in its catalog yet, so you add it from a link. For that, the Marketplace asks you to connect a free GitHub account; it can only read public information.

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=power-geek-tech&repository=pg-dash-next&category=plugin)

Use the button, or follow these steps as an administrator:

1. In Home Assistant, go to **Settings → Marketplace**. The first time, read and accept its notice.
2. Select **Add from link**, enter `https://github.com/power-geek-tech/pg-dash-next` and select **Add**. If it asks for a type, choose **Dashboard**.
3. Open **PG Dash (Next)** in the list and select **Install**.
4. Reload your browser. PG Dash asks **Set up PG Dash?** Select **Set up**: it creates its dashboard, puts it at the top of your sidebar and opens it. Then skip to step 3 below.

The Marketplace adds the dashboard resource for you and offers new versions under **Settings → Updates**. If you manage resources in YAML, it shows you what to add.

<details>
<summary><b>Manual install</b>, for Home Assistant older than 2026.11 or without the Marketplace</summary>

1. Download `pg-dash-next.js` from the [latest release](https://github.com/power-geek-tech/pg-dash-next/releases/latest).
2. Copy it to `/config/www/pg-dash-next.js` on your Home Assistant.
3. Go to **Settings → Dashboards → ⋮ → Resources → Add resource**. Enter the URL `/local/pg-dash-next.js` and choose **JavaScript module**.
4. Reload your browser.

</details>
<!-- ha-marketplace:exclude-end -->

## Set up the dashboard

If you selected **Set up** after installing, only step 3 is left. Otherwise, or after a manual install:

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

3. Open the dashboard on each tablet, display or phone. The first time, PG Dash asks a few questions about the device, its room and how it will be used. Then a short [Dashboard Tutorial](docs/SETTINGS.md#dashboard-tutorial) shows how to control things and where the menus are. That's all.

Most homes need no other configuration. If you do, see the [card options](docs/SETTINGS.md#card-options).

## What's new in 3.7.5

- 🖼️ **Setup asks about room photos and tile size**, and with photos whether to show room names, so a new display looks right from the start.
- 🔊 **A phone's speakers and TVs are compact rows** with play/pause and volume, and a hold to change the player. A speaker chosen earlier now shows on Home.
- 🏷️ **Names on photos**: show room photos with or without their names, in Settings → Rooms.
- 💬 **Toasts are readable in light mode**, in every theme.
- 🧪 **The demo has room and device photos.**

## What's new in 3.7.4

- 📱 **More than six shortcuts on a phone**: swipe between pages of six, like a phone's home screen, with dots to show where you are.
- 🔊 **A speaker or TV added on a phone now shows on Home**, even where the Speakers & TVs card had been hidden.
- 🔥 **The heat and cool icon stands out on a room photo**, on a small dark circle.
- 🧪 **The demo shows a stand-in for Home Assistant's device panel**, with controls, history and settings, where it used to show a note.

## What's new in 3.7.3

- 🔄 **Check now finds the update**: Settings → About → Software update → *Check now* refreshes PG Dash in the Marketplace itself, so a new version shows up without refreshing it there by hand.

## What's new in 3.7.2

- 🖼️ **Room photos are one choice**: turning on photos on the Rooms page or Home turns them on everywhere: room tiles, the Inside reading, the room popup, device tiles and shortcuts.
- 📱 **A phone's room popup keeps its name**, with the readings under it and *Room activity* as a clock button at the top.
- 🔄 **Turning a phone sideways** now fits the screen and scrolls everywhere.
- 📢 The Announcements *Devices / Rooms* bar is only as wide as its buttons.

## What's new in 3.7.1

- 🔌 **A room's All off takes its switches**, and leaves the fridge, freezer, ice maker and other kitchen appliances on. Hold any device for *Exclude from All off* or *Include in All off*.
- 📷 **A room's cameras as pictures**: with several, pick one from its snapshot, and hold it for its menu.
- 📢 **Announcements by room**: *Devices* or *Rooms* at the top of the speakers; Rooms shows room tiles, with photos if you use them.
- 🖼️ **Photos everywhere**: a device's photo from its panel in a room, photos on Classic Home's Inside reading and on any shortcut, shown on every display. Round device tiles and the room photo in the popup are now on by default.
- 🧹 **Tidier lists**: no entity IDs on a room's sensors, a light's room beside its name in the shortcut picker, and no stray line in *New event*.

## What's new in 3.7.0

- 🖼️ **Room pictures on Tiles** ([#40](https://github.com/power-geek-tech/pg-dash-next/issues/40)) and in the room popup: the picture from the room's area settings in Home Assistant, as a setting.
- 🕒 **Room activity**: what happened in a room today, yesterday or this week, from its popup.
- 📷 **A room's camera**: its live view from the room popup.
- 🪟 **Airing tips** (off by default): *Stuffy*, *Warm* or *Humid* when opening a window would help.
- 🔍 **Filters in Find a Device**: On only, New devices, and kinds such as Lights.
- 📄 **Pages of Home Assistant cards**: make a page of your own and fill it with Lovelace cards.
- 🎵 **More on the Media page**: full-screen artwork, album, label and year, and radio titles split into song and artist (idea from solacedesigns).
- 🌅 **The sky on the clock tile**, a day of the forecast in words with weather warnings, photos on shortcut and sports tiles, smaller device tiles, and Light, Dark or Auto when you set up.

## What's new in 3.6.0

- ☑️ **Select several in Find a Device** (Settings → Find a Device → Select several): tick a handful of sensors or devices, even from different devices, and add them all to a room at once.
- 🔢 **Numbers in a room**: a number entity, such as a thermometer probe's alarm setting, can be added to a room's panel. Tap it to change it in Home Assistant.

## What's new in 3.5.0

- 🕰️ **Home Assistant's time zone** (Settings → This Device → Time zone): away from home, a display can show the house's time on the clock, calendar, Up Next, alarms and graphs. *Automatic* follows the time zone choice in your Home Assistant profile.

## What's new in 3.4.0

- 🧩 **Tiles stay where you put them**: drag one and only the tiles it covers make way, with a placeholder showing where it lands. Removing, adding or resizing a tile leaves the others alone.
- ➕ **No more "Main is full" beside empty space**: a card goes wherever it fits, and **Add a card** lets you tap the free place you want.
- ⚪ **Screen indicator** (Settings → Home Page): names, small dots, or nothing, so the tiles get the room.
- ⌨️ Renaming a screen on a landscape tablet no longer loses the box when the keyboard opens.

## What's new in 3.3.0

- 📣 **Announcements start fresh**: after 15 minutes untouched, the ticked speakers clear (or go back to a **Default group** you choose by holding it). **Settings → Announcements → Start fresh** sets the time, or Never.
- 💡 **Lights on matches the Rooms page**: second copies of a lamp hidden from their room no longer count.
- 📅 **Date in Up next** (Settings → Calendar) and 🩶 **gray photos for rooms with the lights off** (Settings → Rooms), both optional.
- 👨‍👩‍👧 **Family tile**: tap a face to open that person; Wide shows where each person is.
- 🧩 Fixes for Room tile chips, long shade names, short Announcements and Weather windows, Security's hidden parts and the Vehicles cards' heights.

## What's new in 3.2.1

- 👆 **No more menus from the phone's home swipe**: swiping up from the bottom edge, in the Home Assistant app on Android too, no longer opens the hold menu of whatever was under your finger.

## What's new in 3.2.0

- 📱 **Ring device shows it's working**: a wheel turns while Home Assistant starts the ring, then *Now ringing*. A person's popup lists only their own phones.
- 🔊 **Speakers and TVs by room** on the Media page, and **Move to another room** in a player's hold menu.
- 🚪 **Photo room tiles show the photo**: no icon over it, and an open door in the corner while a door is open.
- 📣 **Announcements tile**: your speaker groups and Announce, on the tile Home.
- 👨‍👩‍👧 **Family on Home**: Find a person's phone in one tap, who came and went, today's chores, quick add to a list, message the family, today for one person, and a Large Family tile. Classic Home gets chores and to-do cards (added when you want them) and Find in the Family card.

## What's new in 3.1.3

- 📱 **No stray menus on Android**: going to another app with the home pill, or swiping back to Home, no longer opens a card's or a page's menu when you return.

## What's new in 3.1.2

- 📹 **Camera columns**: choose Automatic, 2, 3 or 4 for the Security page's cameras. The tiles keep their 16:9 picture, and with the page to themselves 9 cameras make a 3×3 that fits the screen.
- 🌡️ **The setpoint stays when a thermostat is off**: *Set to 21°* instead of *System off*.
- 🌬️ **Air quality in rooms**: CO₂, PM2.5, VOC and other air sensors appear in the room's panel and sensor history, and on the Climate page.
- ✏️ **A name you type is kept exactly as written**, even when it contains the room's name.
- 🧩 **Home Assistant cards move on Classic Home**, in Arrange Home, and **Copy from a dashboard** lists a dashboard's cards again.

## What's new in 3.1.1

- ⚡ **Faster on large homes and slower tablets**: in a home with thousands of entities, drawing a page takes about a tenth of the time it did.
- 📦 **A fifth smaller file** to download after each update (500 KB compressed, from 650 KB), and less kept in memory.
- 🎨 **Trying themes no longer fills memory**: a display keeps only the theme on screen and the one before it.
- 🧹 **A removed dashboard lets go** of its microphone, sound and screen saver video.
- 📝 **Menus and settings say things the same way**: **Reorder** for a place in a list, **Change type** for a door sensor, **Ask before switching** for toggles and switches, and labels written alike everywhere (*All media off*, *Default page*, *Export settings*…).
- ✂️ **Dashboard scaling is gone**: the size slider, switched off since 2.0.2, is removed.

## What's new in 3.1.0

**New pages and big additions**
- 🌤️ **A Weather page of its own**, apart from Climate, with a chart of the hours ahead and the week. Its dock button shows the temperature outside.
- 👨‍👩‍👧 **Tasks is now the Family page**: to-do lists that show who added and finished each item, today's chores by person, who's home, and a coin flip.
- 📲 **Ring device**: tap a person on the Family page to make their lost phone ring.
- 🧩 **Home Assistant cards on Home**: add any Lovelace card in YAML, or copy one from your dashboards, in Classic and in Tiles.
- 🛡️ **Protect This House**: one button that locks the doors, closes the garage doors and gates, and can arm the alarm and lock the cars. It always asks first.
- ⏱️ **Tap the clock for Timer, Alarm and Stopwatch.** Alarms can have your own typed or recorded message.
- 🗓️ **The Calendar does more**: add, edit and delete events, see Day, Week or Month, and to-dos and the forecast on the calendar.

**Control and convenience**
- 📷 **Cameras from automations**: set the page helper to a camera's ID, or add `?camera=camera.garage` to the address, to open that camera's live view.
- ✋ **Ask before running**: any script, scene, toggle or switch can ask "Are you sure?" before a tap runs it.
- 🔇 **All media off** on the Media page, and every *All off* can leave out what you choose.
- 🔒 **Locks and garage doors, one tap sooner**: *Tap to lock* works on Security, and the history popup has Lock / Unlock and Open / Close.
- 📺 **A day's forecast** when you tap a day, and **a remote pad** for TVs and streaming boxes.
- 🧺 **Washers and dryers** show as one tile each in their room, found by their cycle.
- 🗣️ **Choose the voice** for typed announcements.
- 🔎 **Add a card finds entity IDs**: `open_outer` finds `script.open_outer_door`, and `cover.` lists every cover.

**Looks and layout**
- 🏠 **Bigger Room tiles do more**: Wide shows the lights that are on, and Large has a button for every light, fan and switch in the room.
- 📹 **Security can be all cameras**: hide the lock and door lists and the cameras fill the page. Live camera tiles now fill their tile.
- 🗓️ **Up next fits what it can**, at every tile size, and always shows when.
- 🎞️ **A looping video** behind the Custom screen saver (experimental).
- 🧭 **Hide Home Assistant's sidebar** from Settings, for a wall display.
- ✨ Smoother popups, Home keeping up with a resized window, a calendar that fits the screen, and fixes for phones, Command Center's dock colors and more.

**[Every change, in detail →](CHANGELOG.md)**

## What you get

- 🏠 **Your rooms, already there.** Floors, rooms and devices come straight from Home Assistant.
- 📱 **Every display its own way.** A wall tablet, a smart display and your phone can each have their own layout, pages and theme.
- 💡 **Control made for fingers.** Tap to switch, slide to dim, press and hold for more: lights, fans, shades, climate and media.
- 🔒 **The house at a glance.** Doors, locks, cameras, who's home, and alerts for what needs attention.
- 🗓️ **The day ahead.** Calendar, to-do lists and weather.
- 🔐 **Private by design.** It runs entirely inside Home Assistant, with no cloud, accounts or tracking.\*

\* A few things reach the internet only when you use them: themes with pictures (such as Christmas) load from jsDelivr when they aren't beside PG Dash, Home Assistant's own map card loads map tiles, and some media players' artwork, such as Spotify's, comes straight from the service.

<table>
<tr>
<td width="50%"><img src="docs/screenshots/rooms.webp" alt="Rooms by floor"><br><b>Rooms</b>, by floor</td>
<td width="50%"><img src="docs/screenshots/climate.webp" alt="Climate"><br><b>Climate</b></td>
</tr>
<tr>
<td><img src="docs/screenshots/security.webp" alt="Security"><br><b>Security</b></td>
<td><img src="docs/screenshots/media.webp" alt="Media"><br><b>Media</b></td>
</tr>
</table>

**[See all features →](docs/FEATURES.md)** · **[More screenshots and themes →](docs/SCREENSHOTS.md)**

## Guides

| Guide | What's in it |
|---|---|
| **[📖 Get to know PG Dash](docs/GET-TO-KNOW.md)** | **Start here:** how to use it, and why it works the way it does |
| **[Getting Home Assistant ready](docs/HOME-ASSISTANT-SETUP.md)** | The full checklist, and what each feature needs |
| **[Settings and setup](docs/SETTINGS.md)** | Profiles, Quick Setup, Find a Device, the tutorial, formats, Interface lock, backup and card options |
| **[Arranging your dashboard](docs/CUSTOMIZE.md)** | Moving, renaming and hiding, shortcuts, layouts, Home's cards, speakers and TVs |
| **[Phones and who's home](docs/PHONES.md)** | The phone layout, family photos, and the sensor Android phones need |
| **[iPhone and iPad settings](docs/IPHONE-AND-IPAD.md)** | What to turn on, and an iPad on the wall |
| **[Screen Saver and Kiosk Satellite](docs/CLOCK-AND-KIOSK.md)** | Night Clock and the other screen savers, their schedule, and the microphone button |
| **[Browsers and displays](docs/BROWSERS-AND-DISPLAYS.md)** | Versions needed, and what it's been checked on |
| **[Questions and updating](docs/FAQ.md)** | Missing devices, wrong readings, duplicates and new versions |

## Browsers and displays

| | Needs | Checked |
|---|---|---|
| **Android WebView, Chrome, Edge** | 111 or newer | Fire HD 10, Lenovo Smart Display and Echo Show 5, all with Kiosk Satellite; Chrome on a computer |
| **iPhone, iPad, Safari** | 16.4 or newer | Not tested yet |
| **Firefox** | A current version | Not tested |

PG Dash shows its version and your browser's in **Settings → About**. See [Browsers and displays](docs/BROWSERS-AND-DISPLAYS.md) for how to check an older device, and the limits of each.

## Updating

New versions appear in Home Assistant under **Settings → Updates**, and your settings are kept. Afterward, choose **Settings → Backup & Reset → Refresh the dashboard** on each display. If a release isn't showing yet, see [Updating](docs/FAQ.md#updating). The [changelog](CHANGELOG.md) has what's new.

## Roadmap

More is planned for **January 2027**, including shared family lists and a redesigned Calendar. See the [roadmap](ROADMAP.md).

## Contributing

Bug reports and ideas are welcome in [Issues](https://github.com/power-geek-tech/pg-dash-next/issues). Please include a screenshot of **Settings → About**: it shows the version, the device you selected, and the detected screen and browser. Developer notes are in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Thanks

Some features started in other people's forks of PG Dash. Thank you:

- [solacedesigns/pg-dash-next](https://github.com/solacedesigns/pg-dash-next): a radio station's song and artist, the artwork full screen, and album, label and year on the Media page, and the idea for pages of Home Assistant cards (3.7.0).

## License

[MIT](LICENSE) © 2026 Power Geek Technologies

PG Dash is free and open source. You can use it, change it and share it under the MIT license, as long as every copy keeps the copyright notice and the license text.

**The name is not part of the license.** "PG Dash", "PG Dash (Next)" and "Power Geek Technologies", and their logos, are names of Power Geek Technologies. Forks are welcome, but please give yours its own name and logo, and say it's based on PG Dash with a link back here. A fork must not suggest it is the official PG Dash or made by Power Geek Technologies.

The official home of PG Dash is https://github.com/power-geek-tech/pg-dash-next.
