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

## What's new in 5.1.3

- 🔔 **A sensor left out of Home's alerts stays off the bell too**, and the Alerts page lists it quietly instead of in red.
- 🎵 **Phones get the new players**: Home on a phone now uses the same rows as the Media page's Active players.

## What's new in 5.1.2

- 🚰 **Leave a sensor out of Home's alerts**: a leak sensor watching a pond, for example, stops showing red on Home but stays on Security and Alerts. One sensor's alarms can come out of the News Feed too.
- 🎶 **Now playing on the screen saver**: pick players, and every screen saver shows what's playing on them.
- 🧩 **Small device tiles on Home's room card**, and a press on the Media page's artwork no longer freezes an Android tablet's touchscreen.

## What's new in 5.1.1

- 🎵 **Players on Home and in room panels match the new Media page**: the same rows as Active players, with round buttons and the same volume slider.

## What's new in 5.1.0

- 🎵 **A redesigned Media page**: the player you choose, large, beside **Active players**, the ones playing or used in the last two hours. **Start Media** adds any other.
- ⭐ **Media Favorites**: tap ☆ in Browse media or Source, then play a favorite on one speaker or several, or open an app like YouTube on a TV.
- 🔊 **The TV remote follows Volume from**, so its volume keys and the new Mute change your sound bar.

## What's new in 5.0.2

- 🧩 **Move a tile with one tap**: in a tile's press-and-hold menu, tap an empty place in the screen's picture and the tile goes there.
- 🚪 **Room tiles name what's open** (*Balcony door open*), and the list they open shows that room first.
- ⏱️ **The Timer dialog remembers** the last timer you picked on each display.
- 🛠️ **A room's panel stays open** when you close a device's menu inside it, or take devices off while reordering.

## What's new in 5.0.1

- 🛠️ **Fixes from your first 5.0 reports**: a tile's **Move** choices no longer cover their label, timers hidden in Home Assistant stay out of the Timer list, a new alarm starts at the time now instead of 7:00, and an open **shutter** says so on a Room tile.

## What's new in 5.0.0

- ⚙️ **Settings, redesigned**: grouped lists, a page for each section, an ⓘ that explains every setting, and **Search settings**. Everything you set before is still there.
- ✋ **A new press-and-hold menu**: grouped, with a Favorites star, a Color & effects page and more controls; administrators can change a name, an icon or a room on **every display** at once.
- 📰 **PG News Feed** along the bottom: the time, the weather, open doors, today's events and chores, scores and headlines. 🚀 **Performance mode** and **Rest when idle** for slower tablets, and every animated theme is lighter.
- 🔔 **A doorbell for any door**: a contact, motion sensor or button can ring the doorbell popup, and Reolink doorbells are found. Popups close by themselves after a quiet minute.
- 🕘 **Your clock tile, your way** (Sky, Night or Plain), a **status line on Room tiles**, **weather on Classic Home's clock**, and each Home Assistant card placed on its own.

## What's new in 4.0.4

- 🔄 **Your displays reload only when you say so**: after an update, a display shows a **Reload** button instead of reloading by itself, and a few entity values are now always shown as plain text.

## What's new in 4.0.3

- 🔔 **Arlo doorbells ring** with the Aarlo custom integration, 🪟 **shutters get their own icon** on the Security page, **Close all** shuts every open one in one tap, and the **room card folds away** on Classic Home.

## What's new in 4.0.2

- 🔄 **Updates land properly**: displays wait for Home Assistant to finish installing before they reload, and try again if a reload didn't take; 🩺 **Check this display** no longer calls the display you're using old.

## What's new in 4.0.1

- 🪟 **Shutters fold away** on the Security page like the other groups, and 🖥️ **Manage displays** reads clearly on every screen.

## What's new in 4.0.0

- 🔔 **Doorbell popup**: when someone rings, the doorbell's camera shows over any page, with who's there and up to four buttons you choose. Nothing to set up in Home Assistant.
- 🩺 **Check this display** finds settings pointing at what's gone and cleans them up; **Manage displays** and **setup links** make adding a tablet easy.
- 🪟 **Shutters** on the Security page and in Protect This House; ☀️ **weather on the clock** for Tile Home; **Rename in Home Assistant** for admins.
- ⭐ **Shortcuts are now Favorites**, **scripts show in their rooms**, **Back** in popups, and **Ask before switching** for lights and fans.


- ⭐ **Shortcuts are now Favorites**, and **scripts show in their rooms**: anything Home Assistant puts in a room, ready to tap.
- ↩️ **Back in popups**: go back one step from Browse media and other popups opened from a popup; X closes them all.
- 🔎 **Find a Device** fills the screen with compact rows; hold one to copy its full entity ID.
- 🛡️ **Ask before switching** for lights and fans, and 📋 **Copy details** for a bug report, with names and IDs taken out.

## What's new in 3.14.0

- ⏰ **Skip a tablet's alarm**: woke up early? The Alarms popup skips the next ring of any Kiosk Satellite tablet's alarm, one alarm at a time.
- 🧩 **Home Assistant cards on Compact and Mini**: one tap shows them in a popup, and a tall Compact screen keeps them under the room card.

## What's new in 3.13.0

- 📊 **Sensor tiles**: any sensor (power, a battery, a counter) as a tile on Tiles Home, or as a favorite on Classic Home.
- 🧺 **Washers and dryers by hand**: Settings → Rooms → Washers & dryers chooses an appliance's sensors, or adds one PG Dash missed.

## What's new in 3.12.3

- 📅 **Calendar**: an event's popup says when its calendar can't be changed, and the Calendars list marks view-only calendars.

## What's new in 3.12.2

- 🚗 **Garage doors and gates**: a tap asks to open a closed one, or closes an open one, and Tile Home's Close works.
- 🔎 **Room activity**: tap a grouped line to see every reading in it.

## What's new in 3.12.1

- 🔧 **Fixes**: Group repeats folds a sensor's readings across the day, garage doors and gates get a photo and **Ask before opening**, the phone Dock's scroll bar reaches its end, and Media tiles show a TV for a TV.

## What's new in 3.12.0

- 🧹 **Dehumidifiers and robot vacuums** in their rooms, each with its own popup: humidity and modes, or Start, Pause and Dock.
- 🔎 **Room activity search**: find a device, show controls or sensors, see who did it, and fold repeated readings into one line.
- 🎨 **Change icon** for any device, on this display.
- 🧒 **A kid's own chores** on their Home, and fixes for the mouse wheel, Compact's Home Assistant cards, washers in any language, the Month tile, the Media tile, and the Calendar page in Safari with many calendars.

## What's new in 3.11.1

- 🧭 **The Dock's swipe on a phone** works as before again.

## What's new in 3.11.0

- ⚙️ **A roomier Settings**: shorter explanations everywhere, two columns on big screens, and tighter spacing on small ones.
- 🧭 **The Dock**: the page buttons have a name, and on a phone they glide a little when you swipe, then settle on a button.
- 💛 **About, tidied up**: Review Changes, a Help card that's just the Dashboard Tutorial, and Ko-fi and Patreon buttons that stand out.

## What's new in 3.10.2

- 💾 **Save file works again** in Export settings, in every browser.
- ⚡ **The Energy tile's graph reaches the bottom** of the tile again, under its span and peak.
- 🖼️ **Photos on toggle and button tiles**, with a toggle's photo gray while it's off.

## What's new in 3.10.1

- 💛 **Support PG Dash**, at the bottom of Settings → About, with Ko-fi and Patreon.
- 🐙 **Power Geek Tech on GitHub**: Open on GitHub, Report a bug and Other Apps, side by side.
- 🎵 **The player popup fits the screen**: no more scrolling to reach the volume on a tablet.

## What's new in 3.10.0

- 🎵 **A centered Now playing look**: the large player and its popup put the artwork on top, with everything else centered under it.
- 🏠 **Room line as text or icons**: Settings → Rooms → Room line, with a count beside each icon. Photo tiles lose the door badge.
- 🏷️ **Plainer names on Home**: Speakers & TVs is now **Media**, and Up next is now **Calendar**.
- 🐞 **PG Dash on GitHub, from About**, with *Found a bug? Let us know*.
- 📱 **Popups keep their size** while lights turn on and off, and **Browse** goes back to the player.

## What's new in 3.9.1

- 🧩 **Home Assistant cards in your order on Home**: **Move up**, **Move down**, or **Move Home Assistant cards** to drag them, from a card's menu.

## What's new in 3.9.0

- 🧩 **One Tiles layout for every window size**: choose it in Settings → Home Page → Layouts, or keep one for each size.
- ↔️ **Drag a tile to another screen**: drop it on the screen's name, or on **+** for a new screen.
- 🖼️ **A tile's own photo**: Default, Off or Custom, and tap the part of the picture to keep in view.
- 🌤️ **A room's reading from the weather**, for a patio, or **None** for a room whose sensor misleads.
- ⚡ **The Energy tile** shows the graph's span and peak, and on Large the average and the low.
- 💡 **Lights that are on say On**, not *off*, and **Save file** works around Chrome on http:// addresses.

## What's new in 3.8.1

- 🔄 **Sync says which way it goes**: the device you're setting up takes the other display's dashboard, and the last button names it, such as *Sync with Wall Panel*.
- 🧩 **Room tiles show whole buttons only**, with **+4** for the rest, so nothing is cut off at the edge.

## What's new in 3.8.0

- ✖️ **Close stays in reach**: scroll a long popup and its Close button stays in the corner.
- 🌗 **Gray when the lights are off, room by room**: rooms with no lights stay in color, and any room can be kept in color from its hold menu.
- 🖼️ **Photos on thermostat, alarm and washer/dryer tiles** on Tile Home.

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
| **[Arranging your dashboard](docs/CUSTOMIZE.md)** | Moving, renaming and hiding, favorites, layouts, Home's cards, speakers and TVs |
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

See the [roadmap](ROADMAP.md) for what's planned next.

## Contributing

Bug reports and ideas are welcome in [Issues](https://github.com/power-geek-tech/pg-dash-next/issues). On the display with the problem, open **Settings → About**, tap **Copy details** beside *Copy diagnostic details*, and paste them into the issue: they have the versions, the browser, the layout, what's switched on and the last errors PG Dash caught, with entity IDs, names and addresses taken out. A screenshot of **Support information** helps too. Developer notes are in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Thanks

Some features started in other people's forks of PG Dash. Thank you:

- [solacedesigns/pg-dash-next](https://github.com/solacedesigns/pg-dash-next): a radio station's song and artist, the artwork full screen, and album, label and year on the Media page, and the idea for pages of Home Assistant cards (3.7.0).

## License

[MIT](LICENSE) © 2026 Power Geek Technologies

PG Dash is free and open source. You can use it, change it and share it under the MIT license, as long as every copy keeps the copyright notice and the license text.

The demo's photos (`demo/photos/`) aren't part of PG Dash or its MIT license: the family's portraits were supplied by Power Geek Technologies, and the rest are Unsplash photos under the [Unsplash License](https://unsplash.com/license), all credited in [demo/photos/CREDITS.md](demo/photos/CREDITS.md).

**The name is not part of the license.** "PG Dash", "PG Dash (Next)" and "Power Geek Technologies", and their logos, are names of Power Geek Technologies. Forks are welcome, but please give yours its own name and logo, and say it's based on PG Dash with a link back here. A fork must not suggest it is the official PG Dash or made by Power Geek Technologies.

The official home of PG Dash is https://github.com/power-geek-tech/pg-dash-next.
