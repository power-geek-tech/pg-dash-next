# Settings and setup

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

How each display gets its own setup, and everything in **Settings**. Jump to: [Dashboard Tutorial](#dashboard-tutorial) · [Find a Device](#find-a-device) · [Quick Setup](#quick-setup) · [Regional formats](#regional-formats) · [Interface lock](#interface-lock) · [Backup and reset](#back-up-move-or-reset-a-display) · [Card options](#card-options)

## Every display gets its own profile

The first time a display opens PG Dash, it asks what it runs, what kind of device it is, its size if it's a tablet (or its screen's resolution if it's a computer), and which room it's in. The rooms are your Home Assistant areas. A new display then picks a Quick Setup preset (see below). A display that was already set up is asked once and keeps all its settings; **Later** puts the questions off until the next reload.

Open **Settings** on a display to make it yours. Changes apply to that display only. Settings opens on an overview, and each entry leads to its own page (on a wide screen, the list stays beside it):

**Device**

- **This Device**: its name, **Animation** (one switch for the whole display: on, themes, weather skies, panels and cards all move as drawn; off, nothing moves and nothing blurs, for older or slower displays; a device set to reduce motion holds still either way), **Home room** (with *Custom (no single room)*, Home shows the whole house, and a [Custom Home room](CUSTOMIZE.md#a-custom-home-room) once you name it or add devices), **Primary user** for the greeting, its system, type and size or screen resolution, [Regional formats](#regional-formats), the [Interface lock](#interface-lock), **Scrolling navigation** (a phone's page buttons slide when they don't all fit, instead of going under More; on unless switched off), and **Show entity IDs in menus** (the ID at the bottom of the press-and-hold menu and of the light, fan and shade popups, and beside each device in lists to choose from; on unless switched off). The size sets the default spacing; the layout still follows the real screen.
- **[Find a Device](#find-a-device)**: search everything Home Assistant has, see where it is on this display or why it isn't, and add it.
- **Pages & Rooms**: a switch for each page and room, then **[Quick Setup](#quick-setup)** at the bottom. Drag a page by its three lines to change its place in the dock. On a phone with more than five, the bar slides to show the rest; with **This Device → Scrolling navigation** off, the first four stay in the bar and the rest are under **More**.
- **Layout & Default Page**: Auto, Wide, Compact, Mini, Portrait or Phone, the **Navigation position** (top, bottom, left or right), one for upright and one for landscape. With the layout set to Phone, a phone turned sideways keeps its upright place until you pick one for landscape, the **Default Page** (the one it opens on, normally Home), and **Return to Default Page** after a minute or two without a tap. If the default page is switched off, Home takes its place. **Follow a helper** lets automations open a page, see [Opening a page from an automation](CLOCK-AND-KIOSK.md#opening-a-page-from-an-automation).
- **Appearance**: the theme (Flat, Studio, Starship, Synthwave, Steampunk, or one of the seasonal themes: Christmas, Winter, Spring, Summer, Fall or Halloween, or one of the inspired themes: Data Rain, Beach House, Mountain Lodge, Ski Chalet, Hyperspace, Command Center, Kaiju Alert or Dead End ’77), listed in three groups: Everyday (Flat, Studio, Beach House, Mountain Lodge and Ski Chalet), Seasonal (folded unless it holds the chosen theme) and Inspired (likewise; the rest). Tap a theme to choose it; it opens in place with its own settings. **Preview** shows one for 10 seconds without choosing it, with *Use it* to keep it. A theme's effects (lights, snow, petals and so on) all run as drawn; *This Device → Animation* decides whether they move. **Mode** (for the themes that have a light and a dark mode): *Dark*, *Light*, or *Auto*, which is light from sunrise and dark from sunset by Home Assistant's sun (`sun.sun`), switching by itself within about 15 seconds. Without `sun.sun`, Auto follows Home Assistant's own dark mode. The inspired themes bring their own colors, so Accent and Color don't apply to them; Beach House follows the Mode, the rest are always dark. Each has its own settings while it's chosen: Data Rain's *Falling code* (gentle, fast or off), Dead End ’77's *Rain*, Beach House's *Waves* and *Gulls*, Mountain Lodge's *Valley mist*, Ski Chalet's *Fireplace* (flicker, steady or off) and *Snow outside*, Hyperspace's *Stars* (cruise, jump or still), Command Center's *Console lights* (blink or steady), and Kaiju Alert's *Alert bar* (flicker, steady or off) and *Falling ash*. **Theme schedule:** a switch, **Change the theme by date** (off on a new display; a theme you pick while the schedule shows another shows at once, until the schedule's choice changes, with *Back to the schedule* to end it early), and rules that each show a theme between two dates, the first rule that holds today winning. It comes with a rule for each season (Winter Jan 1–Mar 19, Spring Mar 20–Jun 20, Summer Jun 21–Sep 21, Halloween in October ahead of Fall Sep 22–Nov 30, Christmas in December), which you can edit, reorder or remove; **Use the seasonal rules** brings them back once they're all gone. Off, neither the rules nor a followed helper apply. **Christmas** is Flat with pine and berry tones, fir trees along the bottom and a string of lights all around the screen's edge, the navigation's edge included; while it's chosen, **Appearance → Christmas** has **Lights** (*Twinkle*, a show that chases, takes turns, fades and sparkles; *Chase*; *Steady*; or *Off*) and **Snow** (*Off* or *On*). **Winter** is Flat outdoors on a winter night (a pale winter morning in light mode), with snowy peaks, hills and pines along the bottom and snow falling behind the cards; **Appearance → Winter** has **Snowfall** (*Gentle*, *Heavy* or *Off*). **Spring** has blossoming branches in the top corners, a meadow and drifting petals (**Petals**: *Gentle*, *Many* or *Off*). **Summer** is a meadow with a shade tree, a shimmering sun in light mode and fireflies in dark mode (**Sun shimmer** and **Fireflies**, each *On* or *Off*). **Fall** has wooded ridges in rust and amber, fallen leaves along the bottom and leaves drifting down (**Falling leaves**: *Gentle*, *Many* or *Off*). **Halloween** is a moonlit night with an old house on the hill, bare trees, little carved pumpkins that flicker, drifting fog and the odd bat (**Fog** and **Bats**, each *On* or *Off*). The branches and pines leave the navigation's edge clear. Each loads from a file of its own the first time it shows, and the display shows Flat until it does, with **Retry** if it can't. Flat and Studio have a dark or light mode and six accent colors; Studio also has a background tint and background motion. Flat has **Background photo**: *Upload a background photo* puts a picture from this device behind the cards (uploaded to Home Assistant, which needs an administrator; the theme's colors don't change), and *Clear background* takes it away again. Flat also has **Color**: *Neutral* (the default, one accent) or *By kind*, where each page and kind of device has a color of its own on its icons and edges (Media violet, Security green, Calendar pink, Rooms and lights amber, fans teal, switches sky, scenes and scripts purple and indigo), with no colored backgrounds. **Accent-colored light sliders** (off by default) fills light tiles and brightness sliders in the theme's accent color; each light's icon and a color bulb's paintbrush ring keep the bulb's own color.
- **Appearance → Theme schedule** shows another theme on dates you choose. Each rule is a theme and a range, from one date to another, every year; either end can be a date (Dec 1) or a weekday of a month (the fourth Thursday of November, or the last Monday of May). A range whose end comes before its start runs past New Year. Rules are in order, and the first that holds today wins, so *Synthwave Dec 1 to Dec 31* above *Studio Dec 1 to Mar 20* shows Synthwave through December and Studio until March 20. Outside every rule the theme chosen above shows, with its own mode and accent. The day is Home Assistant's, so the theme changes within 15 seconds of your home's midnight. **Follow a helper** picks an `input_select`: while its option is a theme's name (any case), that theme shows ahead of the rules, so an automation can choose it; any other option leaves it to the rules. The schedule belongs to the display and is exported with its settings.
- **Appearance → Birthdays** decorates the display on birthdays, over any theme: pennants spelling HAPPY BIRTHDAY across the top, streamers and balloons in the corners (not with a bar along the bottom, and none on Mini or phones), confetti when Home opens or the display wakes, the person's photo and *Happy Birthday, Name!* on Home, and *Happy Birthday, Name* at the top of Clock Mode. Nothing takes a tap. Each person is someone from Home Assistant (their name, first word only, and picture) or a typed name with an optional photo, uploaded to Home Assistant's image store the way person and area pictures are (only its address is saved); the birth year is optional and gives the age. *Celebrate* is the day, 5 days (2 either side) or the week (3 either side); on the days around it the line says *Turned 8 yesterday* or *Turns 8 on Saturday*. **Birthdays calendar**: an all-day event on the chosen calendar celebrates the name in its title for that day ("Mia's birthday", "Birthday: Leo"), with a year in brackets giving the age; the calendar doesn't need to be on for Home's Up next. **Show it now** shows the first person's decorations for a minute. Days are Home Assistant's. The list belongs to the display and is exported with its settings.
- **Clock Mode**: use it as a screensaver, put it on a schedule, and choose what it shows. See [Clock Mode](CLOCK-AND-KIOSK.md).
- **Hidden Items**: everything hidden on this display, each with **Show**.
- **Backup & Reset**: refresh the dashboard, export or import its settings, or start over. See [Back up, move or reset a display](#back-up-move-or-reset-a-display).

**Pages & features**

- **Home Page**: the page layout, Around the house, shortcuts, speakers and TVs on Home, and switches for the **Alarm clock** and the **Timer**. While a switch is on, its options show under it: *Whose alarm* (Automatic or a specific phone's next alarm) and *Starts on* (where the Timer button starts a timer). Off, Home shows no next alarm, or no Timer button and no timers, here and in Clock Mode.
- **The weather sky**: a sky behind *Outside* on Home and at the top of the forecast (sun and rays, clouds, rain, snow, hail, lightning, fog, or stars and the moon at night), matching the condition Home Assistant reports. It moves with *This Device → Animation* on, and holds still with it off, when the device asks for reduced motion, under an open panel and in Clock Mode. Before 2.25.0 it had its own switch, *Enhanced animations*.
- **Climate & Weather**, **Media**, **Security**, **Calendar**, **Tasks** and **Alerts**: whether the page shows, and what's on it, such as which thermostats, speakers, calendars and to-do lists. **Security → Cameras** has a **Live view** switch for each camera: on shows a moving picture, off a snapshot that refreshes every 10 seconds. Each camera card says *LIVE* with a red dot, or *Snapshot* and the time. To show a different camera in a spot, press and hold it and choose **Change camera**: one that's already in another spot swaps places with it, and one that isn't shown takes the spot while the old one is hidden (it's in Hidden Items).
- **Home Page → Detailed secure status**: with nothing needing attention, *Around the house* says so with a small *All secure* chip beside its title (off, the default since 2.15.8), or, switched on, with a row of its own that names what was checked, as before 2.15.8. Either opens Security. It shows while *Show Around the house* and the Security page are on.

**About** has the version, the **Update notice on Home** switch (on by default, for administrators only; see [Updating](FAQ.md#updating)), and a card to screenshot when asking for help.

Profiles are saved in Home Assistant, with a copy on the device, so a display keeps its setup through reloads and app updates, and changes made offline sync on the next connection.

## Dashboard Tutorial

A new display finishes setup with a tutorial of about a minute, on a pretend lamp and fan. They exist only in the tutorial, so nothing in your home changes.

1. **Tap** a tile to turn it on or off.
2. **Slide** sideways to dim a light or change a fan's speed. Shades open part of the way like this too.
3. **Change the color** of a light with its paintbrush.
4. **Press and hold** to open the menu, and see what such a menu offers.
5. **Hold an open part of a page** to get to **Adjust layout**.

It runs once before the dashboard opens. **Skip tutorial**, below each step's buttons, goes straight to the dashboard instead, and it doesn't come back. Anyone who can't slide or press and hold can use the buttons that do the same, or the keyboard. Open it again in **Settings → This Device → Dashboard Tutorial**.

- A display that was already set up when you updated skips it.
- Importing settings doesn't count as the tutorial: a new display still shows it once, and one that has done it doesn't repeat it.
- It returns after **Reset Dashboard to Factory Settings**.

## Find a Device

**Settings → Find a Device** searches every device and entity in Home Assistant by name, room, maker or entity ID. A device's controls come first, then its sensors and settings. Searching finds everything, including what's already on this display.

Before you type, it lists what's **Frequently Used** in your home and isn't on this display: whatever was used at least 3 times in the past 7 days, by anyone, a remote or an automation. Things used on the most days come first. It doesn't suggest what you hid on this display, kinds PG Dash can't show, a wall display's own switches and buttons, or scripts, scenes and buttons used more than 20 times a day, which are nearly always automations at work. The counts come from Home Assistant's history; without it, or when nothing missing is used that often, the list shows the controls that aren't on this display instead.

Each result says where it is, or why it isn't shown: hidden, its page or room off, no room, hidden in Home Assistant, part of a car, left out because of its name or reading, offline, on the card's `exclude` list, or a kind PG Dash has no controls for. From there you can:

- **Add it to a room.** Lights, fans, switches and covers get a tile, scenes a button, and any sensor a line in the room's panel. Devices added to the Home room show on Home too.
- **Add it to shortcuts**, **rename** it, or **show it again**.
- **Use a temperature or humidity sensor** for a room, or for Home's *Inside* tile.
- **Say what a door or window sensor is on.**
- **Say whether a thermostat or lock is part of a car.** Cars are left out of the house's thermostats, locks, doors and alerts.
- **Open it in Home Assistant.**

All of this is saved for this display only. Home Assistant's own areas and names don't change; to change those for every display, edit them in Home Assistant.

## Quick Setup

Choose how a display will be used, then review what it suggests before anything is saved:

| Preset | Pages | Rooms |
| --- | --- | --- |
| **Whole Home** | All | All |
| **Bedroom** | All, plus the Home room's own scripts and toggles as shortcuts | All |
| **Kids’ Room** | Climate, Calendar and Tasks, Media if the Home room has a speaker or TV, plus the Home room's own scripts and toggles as shortcuts | Home room only |
| **Guest** | Media | Home room only |

In the review, tap any page, room, light, fan, scene, speaker, TV, thermostat, camera, door, lock, sensor, calendar, to-do list or shortcut to turn it on or off. Home and Settings always show. Later, **Settings → Pages & Rooms → Quick Setup** has two rows: **Devices → Adjust** turns devices on or off as the display has them now (the pages and rooms are the switches above it), and **Preset → Change** starts from another preset and reviews pages, rooms and devices together.

Changing the preset sets the pages and rooms. Names, order, items you hid and your other settings stay as they are. Rooms apply to Rooms, Climate's room list and Media; Security and Alerts cover the whole house. If the Default Page is turned off, Home opens instead.

These choices decide what PG Dash shows on one display. They aren't parental controls, and Home Assistant permissions still apply.

## Regional formats

In **Settings → This Device**, each display can have its own:

- **Temperature:** Home Assistant's unit, °F or °C, for rooms, thermostats, weather and graphs. Thermostats still get their setpoints in Home Assistant's unit.
- **Shortcuts** (in *Settings → Climate & Weather*): **Add Shortcut** puts a light, switch, fan or shade on the Climate page, up to eight, as small buttons in their own card under the rooms. A tap turns it on or off, or opens or closes a shade (a garage door or gate can't be added). Press and hold one to remove it or move it; **Arrange** in the same setting moves them too.
- **Temperature steps** (in *Settings → Climate & Weather*): *Automatic* follows each thermostat's own step. *Whole degrees (68°)* and *Half degrees (67.5°)* set how thermostats show their temperature and setting, and how far one tap or drag step moves it. A thermostat that only takes whole degrees stays at whole degrees, and the setting names it. Room readings keep their one decimal.
- **Time:** Home Assistant's format, 12-hour or 24-hour.
- **Measurements:** as Home Assistant gives them, imperial or metric, for wind, pressure, visibility and rain in the weather.

Each starts on *Home Assistant*, which is how PG Dash worked before.

## Interface lock

**Settings → This Device → Interface lock** stops accidental changes to the dashboard. Lights, locks, thermostats and everything else still work, and pressing and holding a device still offers what it can do. Moving, renaming, hiding, adding and arranging aren't offered, and Settings shows only the switch that turns the lock off, the Dashboard Tutorial, *Refresh* and *About*.

It's a safeguard against slips, **not security**. There's no PIN, anyone can turn it off in Settings, and it doesn't limit who can control what. For that, use Home Assistant's users and permissions.

## Back up, move or reset a display

In **Settings → Backup & Reset**:

- **Refresh Dashboard** reloads the page with the latest PG Dash. Use it when a display looks stuck or an update isn't showing. Your settings stay.
- **Export Dashboard Settings** saves a display's settings to a file: theme, rooms, names, order, hidden items, shortcuts, calendars, pages, devices you added, sensor and door choices, and regional formats. It lists names of rooms, devices and people, but no passwords or PINs.
- **Import Dashboard Settings** replaces a display's settings with a saved file. You see what's in it first. The display keeps its own system, device type, size, layout and Interface lock, so a small display's file works on a big tablet.
- **Reset Dashboard to Factory Settings** erases that display's settings and starts setup again. Home Assistant and your other displays aren't changed.

**On Kiosk Satellite**, pages can't save files. Export that display from a phone or computer instead: open PG Dash there with the same Home Assistant account and choose the display under *Export*.

## Card options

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
