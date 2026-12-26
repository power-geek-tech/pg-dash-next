# Settings and setup

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

How each display gets its own setup, and everything in **Settings**. Jump to: [Dashboard Tutorial](#dashboard-tutorial) · [Find a Device](#find-a-device) · [Quick Setup](#quick-setup) · [Regional formats](#regional-formats) · [Interface lock](#interface-lock) · [Backup and reset](#back-up-move-or-reset-a-display) · [Card options](#card-options)

## Every display gets its own profile

The first time a display opens PG Dash, it asks what it runs, what kind of device it is, its size if it's a tablet (or its screen's resolution if it's a computer), and which room it's in. The rooms are your Home Assistant areas. A new display then picks a Quick Setup preset (see below). A display that was already set up is asked once and keeps all its settings; **Later** puts the questions off until the next reload.

Open **Settings** on a display to make it yours. Changes apply to that display only. Settings opens on an overview, and each entry leads to its own page (on a wide screen, the list stays beside it):

**This display**

- **This Device**: its name, **Home room** (with *Custom (no single room)*, Home shows the whole house, and a [Custom Home room](CUSTOMIZE.md#a-custom-home-room) once you name it or add devices), **Primary user** for the greeting, [Regional formats](#regional-formats), **Lock & IDs** (the [Interface lock](#interface-lock), and **Show entity IDs in menus**: the ID at the bottom of the press-and-hold menu and of the light, fan and shade popups, and beside each device in lists to choose from; on unless switched off), and its system, type and size or screen resolution. The size sets the default spacing; the layout still follows the real screen.
- **Layout & Pages**: Auto, Wide, Compact, Mini, Portrait or Phone, the **Navigation position** (top, bottom, left or right), one for upright and one for landscape (with the layout set to Phone, a phone turned sideways keeps its upright place until you pick one for landscape), and **Scrolling navigation** (a phone's page buttons slide when they don't all fit, instead of going under More; on unless switched off). **PG button** (not on a phone, which has none): what a tap on the **PG** logo does: Clock Mode (the standard), open a page, or a device: a light, switch, fan, scene, script, button or lock. A lock locks at a tap, and unlocking asks first; a garage, gate or door opens its panel instead of moving. You can also press and hold the logo for *Change shortcut*. If the page is switched off or the device leaves Home Assistant, the logo opens Clock Mode until it's back. Then **Pages**: a switch for each page; drag a page by its three lines to change its place in the dock. Then the **Default page**: **Opens on** (normally Home), and **Return to the default page** after a minute or two without a tap. If the default page is switched off, Home takes its place. **Follow a helper** lets automations open a page, see [Opening a page from an automation](CLOCK-AND-KIOSK.md#opening-a-page-from-an-automation). **Hide Home Assistant's sidebar** (not on phones) gives PG Dash the full width of the browser without Home Assistant's kiosk mode: it's Home Assistant's own *always hidden* sidebar for that browser, so the ☰ button at the top still opens it, and switching it off docks the sidebar again.
- **Appearance**: **Animation** (one switch for the whole display: on, themes, weather skies, panels and cards all move as drawn; off, nothing moves and nothing blurs, for older or slower displays; a device set to reduce motion holds still either way), the theme (Flat, Studio, Starship, Synthwave, or one of the seasonal themes: Christmas, Winter, Spring, Summer, Fall or Halloween, or one of the inspired themes: Data Rain, Beach House, Mountain Lodge, Ski Chalet, Hyperspace, Command Center, Kaiju Alert or Dead End ’77), listed in three groups: Everyday (Flat, Studio, Beach House, Mountain Lodge and Ski Chalet), Seasonal (folded unless it holds the chosen theme) and Inspired (likewise; the rest). Tap a theme to choose it; it opens in place with its own settings. **Preview** shows one for 10 seconds without choosing it, with *Use it* to keep it. A theme's effects (lights, snow, petals and so on) all run as drawn; *Appearance → Animation* decides whether they move. **Mode** (for the themes that have a light and a dark mode): *Dark*, *Light*, or *Auto*, which is light from sunrise and dark from sunset by Home Assistant's sun (`sun.sun`), switching by itself within about 15 seconds. Without `sun.sun`, Auto follows Home Assistant's own dark mode. The inspired themes bring their own colors, so Accent and Color don't apply to them; Beach House follows the Mode, the rest are always dark. Each has its own settings while it's chosen: Data Rain's *Falling code* (gentle, fast or off), Dead End ’77's *Rain*, Beach House's *Waves* and *Gulls*, Mountain Lodge's *Valley mist*, Ski Chalet's *Fireplace* (flicker, steady or off) and *Snow outside*, Hyperspace's *Stars* (cruise, jump or still), Command Center's *Console lights* (blink or steady; its dock gives each button a hero's color by where it sits, red, blue, yellow, pink, green and white, then again, so reordering pages never puts two of one color side by side), and Kaiju Alert's *Alert bar* (flicker, steady or off) and *Falling ash*. **Theme schedule:** a switch, **Change the theme by date** (off on a new display; a theme you pick while the schedule shows another shows at once, until the schedule's choice changes, with *Back to the schedule* to end it early), and rules that each show a theme between two dates, the first rule that holds today winning. It comes with a rule for each season (Winter Jan 1–Mar 19, Spring Mar 20–Jun 20, Summer Jun 21–Sep 21, Halloween in October ahead of Fall Sep 22–Nov 30, Christmas in December), which you can edit, reorder or remove; **Use the seasonal rules** brings them back once they're all gone. Off, neither the rules nor a followed helper apply. **Christmas** is Flat with pine and berry tones, fir trees along the bottom and a string of lights all around the screen's edge, the navigation's edge included; while it's chosen, **Appearance → Christmas** has **Lights** (*Twinkle*, a show that chases, takes turns, fades and sparkles; *Chase*; *Steady*; or *Off*) and **Snow** (*Off* or *On*). **Winter** is Flat outdoors on a winter night (a pale winter morning in light mode), with snowy peaks, hills and pines along the bottom and snow falling behind the cards; **Appearance → Winter** has **Snowfall** (*Gentle*, *Heavy* or *Off*). **Spring** has blossoming branches in the top corners, a meadow and drifting petals (**Petals**: *Gentle*, *Many* or *Off*). **Summer** is a meadow with a shade tree, a shimmering sun in light mode and fireflies in dark mode (**Sun shimmer** and **Fireflies**, each *On* or *Off*). **Fall** has wooded ridges in rust and amber, fallen leaves along the bottom and leaves drifting down (**Falling leaves**: *Gentle*, *Many* or *Off*). **Halloween** is a moonlit night with an old house on the hill, bare trees, little carved pumpkins that flicker, drifting fog and the odd bat (**Fog** and **Bats**, each *On* or *Off*). The branches and pines leave the navigation's edge clear. Each loads from a file of its own the first time it shows, and the display shows Flat until it does, with **Retry** if it can't. Flat and Studio have a dark or light mode and six accent colors; Studio also has a background tint and background motion. Flat has **Background photo**: *Upload a background photo* puts a picture from this device behind the cards (uploaded to Home Assistant, which needs an administrator; the theme's colors don't change), and *Clear background* takes it away again. Flat also has **Color**: *Neutral* (the default, one accent) or *By kind*, where each page and kind of device has a color of its own on its icons and edges (Media violet, Security green, Calendar pink, Rooms and lights amber, fans teal, switches sky, scenes and scripts purple and indigo), with no colored backgrounds. **Accent-colored light sliders** (off by default) fills light tiles and brightness sliders in the theme's accent color; each light's icon keeps the bulb's own color.
- **Appearance → Theme schedule** shows another theme on dates you choose. Each rule is a theme and a range, from one date to another, every year; either end can be a date (Dec 1) or a weekday of a month (the fourth Thursday of November, or the last Monday of May). A range whose end comes before its start runs past New Year. Rules are in order, and the first that holds today wins, so *Synthwave Dec 1 to Dec 31* above *Studio Dec 1 to Mar 20* shows Synthwave through December and Studio until March 20. Outside every rule the theme chosen above shows, with its own mode and accent. The day is Home Assistant's, so the theme changes within 15 seconds of your home's midnight. **Follow a helper** picks an `input_select`: while its option is a theme's name (any case), that theme shows ahead of the rules, so an automation can choose it; any other option leaves it to the rules. The schedule belongs to the display and is exported with its settings.
- **Appearance → Birthdays** decorates the display on birthdays, over any theme: pennants spelling HAPPY BIRTHDAY across the top, streamers and balloons in the corners (not with a bar along the bottom, and none on Mini or phones), confetti when Home opens or the display wakes, the person's photo and *Happy Birthday, Name!* on Home, and *Happy Birthday, Name* at the top of Clock Mode. Nothing takes a tap. Each person is someone from Home Assistant (their name, first word only, and picture) or a typed name with an optional photo, uploaded to Home Assistant's image store the way person and area pictures are (only its address is saved); the birth year is optional and gives the age. *Celebrate* is the day, 5 days (2 either side) or the week (3 either side); on the days around it the line says *Turned 8 yesterday* or *Turns 8 on Saturday*. **Birthdays calendar**: an all-day event on the chosen calendar celebrates the name in its title for that day ("Mia's birthday", "Birthday: Leo"), with a year in brackets giving the age; the calendar doesn't need to be on for Home's Up next. **Show it now** shows the first person's decorations for a minute. Days are Home Assistant's. The list belongs to the display and is exported with its settings.
- **Screen Saver** (Clock Mode before 3.0): the screen saver (None, Night Clock, Bitten Fruit, Data Broker, Pixel Saver or Custom), its Options (colors, clock face, size, position), a Schedule of times that start their own saver, and General settings for all of them. See [Screen Saver](CLOCK-AND-KIOSK.md).
- **Hidden Items**: everything hidden on this display, in a card per page, each with **Show**. Each page's own section also has a **Hidden on this page** row when something there is hidden, whose **Show** lists only that page's.

**Pages & features**

- **Home Page → Home style** (3.0): **Classic** or **Tiles**, where the screen is large enough (its shorter side at least 700 pixels); elsewhere it says *Tiles needs a larger screen*. On Tiles the same card has **Add a card**, **Start from** (One screen or Three screens, built from your house; it replaces this screen size's tiles, with Undo), **Room tiles** (Plain or Photo: a room tile shows its area's picture from Home Assistant under a dark shade, rooms without one stay plain; with Photo, **Gray when the lights are off** is the Rooms page's same switch; 3.7.0, [#40](https://github.com/power-geek-tech/pg-dash-next/issues/40)), **Tile effects** (Full, Calm or Off), **Clock tile** (Digital, on one line or Stacked; Analog, with a Plain, Numbers or Minimal dial; or Bolt, which a small tile draws as the plain dial) with **Seconds** (off until switched on, shown only while Animation is on; the clock tile's hold menu has the same choices), **Tile size** (Large, Standard or Compact: 12, 20 or 30 places on a 10-inch tablet), **Slide to dim** (Sideways, Up and down, or Automatic: up and down once there are screens to swipe), **Bring urgent things forward**, **Bring finished things forward**, **Screen indicator** (Labels, Dots or None, with more than one screen; 3.4.0), and **Screens**: rename, reorder or remove each one (five at most), and each tile's size, place and removal.
- **Home Page**: the page layout, then **Cards on Home**: a switch for each of Home's cards, with that card's own options under it while it's on. Under **Clock** (on a phone, under **Weather & climate**) are the **Alarm clock** and **Timer** switches, with *Whose alarm* (Automatic or a specific phone's next alarm) and *Starts on* (where the Timer button starts a timer); off, Home shows no next alarm, or no Timer button and no timers, here and in Clock Mode. Under **Speakers & TVs**: which ones, and the *Add a speaker or TV box*. **Camera on Home** and **Energy** (its power sensor) switch their cards on by choosing one. **Sports** links to Settings → Sports. On Compact and Mini, where Home can't be rearranged, the same options are in one *On Home* card. Then **Around the house** (Show, Detailed secure status, and Open it for something new) and **Shortcuts**.
- **The weather sky**: a sky behind *Outside* on Home and at the top of the forecast (sun and rays, clouds, rain, snow, hail, lightning, fog, or stars and the moon at night), matching the condition Home Assistant reports. It moves with *Appearance → Animation* on, and holds still with it off, when the device asks for reduced motion, under an open panel and in Clock Mode. Before 2.25.0 it had its own switch, *Enhanced animations*.
- **Rooms**: whether the page shows, the room tiles, **Device tiles** *(3.7.0: Auto, Large, Small (the default since 3.7.1), Round or Photo, for lights, switches, fans and shades; see [Customize](CUSTOMIZE.md#room-cards))*, **Room photo in the popup** *(on by default since 3.7.1)*, **Room activity** *(3.7.0: on by default; off removes the room popup's activity button)*, **Airing tips** *(3.7.0: off by default; Stuffy, Warm or Humid in a room's popup and on its card; see [Customize](CUSTOMIZE.md))*, **Room camera** *(3.7.0: on by default; off removes the room popup's camera button)*, **Rooms on this display** (shown on Rooms, Climate and Media), then **[Quick Setup](#quick-setup)**.
- **Climate & Weather**: the Climate page and the **Weather** page each have their own switch (Weather's is in the Weather card, beside the weather source). With the Weather page off, tapping *Outside* on Home opens the full forecast instead of the short one.
- **Climate & Weather**, **Media**, **Security**, **Calendar**, **Family** and **Alerts**: whether the page shows, and what's on it, such as which thermostats, speakers, calendars and to-do lists. **Calendar → On the Calendar page** has **To-dos with a due date** (open to-dos from that display's lists on their days, tapped to mark done) and **Forecast beside each day** (the icon and high, as far as the daily forecast reaches); both are on for a new display and off for one set up before 3.1.0 until switched on. **Calendar → Photos** gives a calendar a person: their photo (or initial) shows in place of its color dot on the Calendar page, on every display. The chips over the Calendar page hide or show a calendar on that page only; Home's Up next keeps it. **Calendar → Date in Up next** *(3.3.0)* puts the date after the weekday on Home's Up next card and tile: **Off** (the default), **12/27** or **27/12**. **Calendar → Calendar ticker** (off by default) runs a strip along the bottom of the screen with what's coming up in the next week, such as *Today 3:00 PM · Soccer practice*, each event with its calendar's color dot and a long title cut short at the end. It takes a strip of its own above the navigation, so it covers nothing, and Clock Mode never shows it. It scrolls slowly; with Animations off, reduced motion, on a phone or the smallest Mini screen it shows one event at a time, the next every 8 seconds. It moves a few pixels every few minutes so it doesn't burn in. Tap an event for its details. **Ticker calendars** is *Same as Up next* (the calendars on for that display) or *Choose*, with a switch for each calendar, including ones that are off on that display. **Rooms → Gray when the lights are off** *(3.3.0, with Photos room tiles, off by default)* shows a room's photo in gray while all its lights are off. **Rooms → Names on photos** *(3.7.0)*: hold a room with a photo and turn off **Show name on photo** to show its photo without the name, on that display. Holding the room still names it, the name comes back while moving tiles, and a room whose photo is removed gets its short tile with its name again. This card counts the hidden names and has **Show all names**. **Media → Group by room** (on by default, also for displays set up before 3.2.0) lists the Media page's speakers and TVs under their rooms, in the Rooms page's order, with those in no room last; off, it's one list. Hidden players and the order you give them still apply; while you move players it's one list. To put a player under another room, press and hold it, then **Move to another room**. **Security → Cameras** has **Camera columns** (Automatic, 2, 3 or 4: the Security page's grid, at 16:9; Automatic fits the cameras to the screen once they have the page to themselves) and a **Live view** switch for each camera: on shows a moving picture, off a snapshot that refreshes every 10 seconds. Each camera card says *LIVE* with a red dot, or *Snapshot* and the time. To show a different camera in a spot, press and hold it and choose **Change camera**: one that's already in another spot swaps places with it, and one that isn't shown takes the spot while the old one is hidden (it's in Hidden Items).
- **Family** (was Tasks): the page's switch and layout; **To-do lists**, which lists show (a list called *Chores* is the chores card, so it isn't listed); **Chores list** (Automatic finds the list called Chores; or choose one, or None on this display) and **Chores → Change** (administrators: who, which days, an optional time, for every display); **Names on this display** (Automatic: a phone uses its own login and other displays ask with everyone's photos; This login; Always ask); **Sounds** for the coin; **Ring device**: **Set up** (administrators, once: adds the script *PG Dash: Ring device* to Home Assistant), **Anyone can ring from this display** (administrators; off means only an administrator, or the person on their own photo, sees Ring), and for someone with several phones, which one to ring (kept for your login).
- **Home Page → Around the house → Detailed secure status**: with nothing needing attention, *Around the house* says so with a small *All secure* chip beside its title (off, the default since 2.15.8), or, switched on, with a row of its own that names what was checked, as before 2.15.8. Either opens Security. It shows while *Show Around the house* and the Security page are on. **Security** links to it.

**Tools & support**

- **Search** (since 3.0): the box at the top of Settings finds a setting by its name or note; tap a result to jump to it.
- **[Find a Device](#find-a-device)**: search or browse (by room or by kind) everything Home Assistant has, see where it is on this display or why it isn't, and add it.
- **Backup & Reset**: refresh the dashboard, export or import its settings, or start over. See [Back up, move or reset a display](#back-up-move-or-reset-a-display).

**About** has the [Dashboard Tutorial](#dashboard-tutorial), the version, the **Update notice on Home** switch (on by default, for administrators only; see [Updating](FAQ.md#updating)), and a card to screenshot when asking for help. Its last card, **Home Assistant**, shows the Core version. Administrators also see the Supervisor version, operating system, host name and IP address (on Home Assistant OS and Supervised installs), plus **Open**, which brings up Home Assistant's Settings in a popup for displays in kiosk mode.

Profiles are saved in Home Assistant, with a copy on the device, so a display keeps its setup through reloads and app updates, and changes made offline sync on the next connection.

## Dashboard Tutorial

A new display finishes setup with a tutorial of about a minute, on a pretend lamp and fan. They exist only in the tutorial, so nothing in your home changes.

1. **Tap** a tile to turn it on or off.
2. **Slide** sideways to dim a light or change a fan's speed. Shades open part of the way like this too.
3. **Press and hold** to open the menu, and see what such a menu offers (a color light's colors are there).
4. **Hold an open part of a page** to get to **Adjust layout**.

It runs once before the dashboard opens. **Skip tutorial**, below each step's buttons, goes straight to the dashboard instead, and it doesn't come back. Anyone who can't slide or press and hold can use the buttons that do the same, or the keyboard. Open it again in **Settings → About → Dashboard Tutorial**.

- A display that was already set up when you updated skips it.
- Importing settings doesn't count as the tutorial: a new display still shows it once, and one that has done it doesn't repeat it.
- It returns after **Reset to factory settings**.

## Find a Device

**Settings → Find a Device** searches every device and entity in Home Assistant by name, room, maker or entity ID. A device's controls come first, then its sensors and settings. Searching finds everything, including what's already on this display.

Before you type, it lists what's **Frequently Used** in your home and isn't on this display: whatever was used at least 3 times in the past 7 days, by anyone, a remote or an automation. Things used on the most days come first. It doesn't suggest what you hid on this display, kinds PG Dash can't show, a wall display's own switches and buttons, or scripts, scenes and buttons used more than 20 times a day, which are nearly always automations at work. The counts come from Home Assistant's history; without it, or when nothing missing is used that often, the list shows the controls that aren't on this display instead.

**Filters** sit under the search, in one row that scrolls sideways:

- **On only:** lights, switches and fans that are on, open shades and doors, players that are on or playing, unlocked locks, and thermostats that aren't off.
- **New devices:** devices Home Assistant added since you last tapped **Mark all as seen** on this display, or in the past 30 days if you never have. Home Assistant dates devices only (from 2024 on), so helpers and other entities without a device don't show here.
- **A kind**, such as Lights, Switches, Locks or Sensors: only kinds your home has and PG Dash can show (search for the rest). Pick more than one to see them together.

With nothing typed, a filter lists everything that matches, including what's already on this display. With a search, it narrows the results. It works with Browse and **Select several** too. Filters reset when you leave Settings; only *Mark all as seen* is saved, on this display only.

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
| **Kids’ Room** | Climate, Calendar and Family, Media if the Home room has a speaker or TV, plus the Home room's own scripts and toggles as shortcuts | Home room only |
| **Guest** | Media | Home room only |

In the review, tap any page, room, light, fan, scene, speaker, TV, thermostat, camera, door, lock, sensor, calendar, to-do list or shortcut to turn it on or off. Home and Settings always show. Later, **Settings → Pages & Rooms → Quick Setup** has two rows: **Devices → Adjust** turns devices on or off as the display has them now (the pages and rooms are the switches above it), and **Preset → Change** starts from another preset and reviews pages, rooms and devices together.

Changing the preset sets the pages and rooms. Names, order, items you hid and your other settings stay as they are. Rooms apply to Rooms, Climate's room list and Media; Security and Alerts cover the whole house. If the default page is turned off, Home opens instead.

These choices decide what PG Dash shows on one display. They aren't parental controls, and Home Assistant permissions still apply.

## Regional formats

In **Settings → This Device**, each display can have its own:

- **Temperature:** Home Assistant's unit, °F or °C, for rooms, thermostats, weather and graphs. Thermostats still get their setpoints in Home Assistant's unit.
- **Shortcuts** (in *Settings → Climate & Weather*): **Add a shortcut** puts a light, switch, fan or shade on the Climate page, up to eight, as small buttons in their own card under the rooms. A tap turns it on or off, or opens or closes a shade (a garage door or gate can't be added). Press and hold one to remove it or move it; **Arrange** in the same setting moves them too.
- **Temperature steps** (in *Settings → Climate & Weather*): *Automatic* follows each thermostat's own step. *Whole degrees (68°)* and *Half degrees (67.5°)* set how thermostats show their temperature and setting, and how far one tap or drag step moves it. A thermostat that only takes whole degrees stays at whole degrees, and the setting names it. Room readings keep their one decimal.
- **Time:** Home Assistant's format, 12-hour or 24-hour.
- **Time zone:** *Automatic* (the default) follows the **Time zone** choice in your Home Assistant profile: *Use server time zone* shows the house's time, *Use your local time zone* this device's. *This device* and *Home Assistant* choose one for this display, whatever the profile says. It covers the clock and Clock Mode (and its schedule), the greeting and day/night look, the calendar, Up Next, alarms, history graphs and hourly weather. Where the device and Home Assistant are in the same zone, the setting changes nothing.
- **Measurements:** as Home Assistant gives them, imperial or metric, for wind, pressure, visibility and rain in the weather.

Each starts on *Home Assistant*, which is how PG Dash worked before.

## Interface lock

**Settings → This Device → Lock & IDs → Interface lock** stops accidental changes to the dashboard. Lights, locks, thermostats and everything else still work, and pressing and holding a device still offers what it can do. Moving, renaming, hiding, adding and arranging aren't offered, and Settings shows only the switch that turns the lock off, the Dashboard Tutorial, *Refresh* and *About*.

It's a safeguard against slips, **not security**. There's no PIN, anyone can turn it off in Settings, and it doesn't limit who can control what. For that, use Home Assistant's users and permissions.

## Back up, move or reset a display

In **Settings → Backup & Reset**:

- **Refresh the dashboard** reloads the page with the latest PG Dash. Use it when a display looks stuck or an update isn't showing. Your settings stay.
- **Export settings** saves a display's settings to a file: theme, rooms, names, order, hidden items, shortcuts, calendars, pages, devices you added, sensor and door choices, and regional formats. It lists names of rooms, devices and people, but no passwords or PINs.
- **Import settings** replaces a display's settings with a saved file. You see what's in it first. The display keeps its own system, device type, size, layout and Interface lock, so a small display's file works on a big tablet.
- **Reset to factory settings** erases that display's settings and starts setup again. Home Assistant and your other displays aren't changed.

**On Kiosk Satellite**, pages can't save files. Export that display from a phone or computer instead: open PG Dash there with the same Home Assistant account and choose the display under *Export*.

## Announcements

**Settings → Announcements** is always there. Without the [HA-nnounce](https://github.com/fabioscarparo/ha-nnounce) integration it says what's needed, with **Install the integration**, which opens its page in the Home Assistant Marketplace. **Settings → Sports** has the same button while Wrestling Tracker isn't installed. Once HA-nnounce is set up in Home Assistant (with the speakers it may use chosen in its options):

- **Show Announcements page** adds **Announce** to this display's navigation. Displays set up before 3.0 start with it off.
- **Can send** says what this display can do: *Voice and text*, or *Text only* and why. Browsers allow the microphone only on a secure page: Home Assistant over HTTPS (your own certificate, or Home Assistant Cloud's address), or a page served from the device itself, as the Kiosk Satellite app does. Over plain `http://` on your network, typed messages still work, read out by Home Assistant's text-to-speech.
- **Start with** picks Voice or Text for the page.
- **Voice for typed messages** (3.1.0) is the voice this display's typed messages are read in, and it stays until someone changes it on this display. It starts as the **House voice**, HA-nnounce's own. **Change** opens the voice picker, which the page's **Voice** button also opens: the house voice, then each text-to-speech engine Home Assistant has, its languages and its voices. The play button beside each voice reads a short sample on the speakers ticked on the page. The voices come from the engine (Home Assistant Cloud, Piper and others list theirs). An engine that lists none reads in its own voice, so only its language can be picked, and only for the engine HA-nnounce uses. Recorded messages are your own voice and aren't affected.
- **Speaker groups** are named groups of speakers (*Upstairs*, *Kids' rooms*) for every display in the house, shown on top of the page. Make one here, or tick two or more speakers on the page and choose **Save group**.
- **Start fresh** *(3.3.0)*: after 15 minutes without a tap, the speakers ticked on the page clear, along with a typed message and its chime and volume, so whoever comes next starts blank. Choose 5, 15 or 30 minutes, 1 hour, or **Never** to keep them as before. It's per display, and on for displays set up before too.
- **Default group** *(3.3.0)*: hold a group on the page and turn on **Default group** to have this display tick that group again each time it starts fresh, instead of none. One per display; **Remove** here, or the same switch, turns it off. With Start fresh on Never, a default group isn't used.
- **HA-nnounce's settings** (volume, chime, longest recording, quiet hours, text-to-speech) are shown, never changed: they apply to the whole house and belong to HA-nnounce. Administrators get **Open HA-nnounce's options**, where the house voice is set; PG Dash never changes it, and a voice chosen on a display only goes with that display's messages. A single message can still pick its own chime and volume on the page.

On the page, every media player Home Assistant has is listed under its room: first the speakers HA-nnounce chooses by itself, then the rest, TVs among them, so any of them can be picked. *Every speaker* still sends only to HA-nnounce's own list, so a message never plays on every TV in the house. Players hidden in Home Assistant stay out. Tap each one you want, or the box beside a room's name to tick every speaker in it (tap it again to untick them). Saved groups sit under **Groups** at the top; hold one to edit its speakers, rename, move or delete it. Volume has quick buttons and a bar for any level. Hold a speaker (its menu shows its entity ID) to **Rename** it on this display, **Reorder** it within its room, or **Hide** it: a hidden speaker is gone from the page and its groups, and this display sends it nothing (bring it back in **Settings → Hidden Items**); tap a group to tick its speakers, or **Clear all**. Then tap the microphone to record and tap it again to send (or Cancel). During quiet hours HA-nnounce turns the volume down or skips speakers, as its options say; a typed message can be sent anyway. **Play the last one again** repeats the newest announcement, from any display or automation. Nothing is recorded or kept on the display.

On a phone the page is laid out like HA-nnounce's own card, so the talk button is right there: your groups as chips (tap one to choose its speakers, hold it to rename, move or delete it), then one row naming who hears it. Tap the row for every speaker by room, with a search; tick them and press *Use these*, or name them first to save them as a group. *Save group* and *Clear* sit under the row. In the picker, press and hold a speaker to rename, move (within its room) or hide it.

## Alarms

Tap the clock (on Tiles, or Home's clock card), then **Alarm** beside *Timer*. A web page can't set a phone's or tablet's own alarm clock (Android lets only installed apps do that, and iOS doesn't allow it at all), so PG Dash makes **Home Assistant alarms** instead:

- **Who:** only an administrator can make, change or switch them off, for anyone in the house. Each alarm can be **For** one person (it shows on their displays) or everyone. Everyone sees the list, and each display's clock shows the ones coming up.
- **Where it rings:** speakers through [HA-nnounce](#announcements), Assist satellites that can announce (Kiosk Satellite tablets among them), and phones with the Home Assistant app. On Android it rings on the alarm channel, even on silent; an iPhone needs *Critical Alerts* allowed for the Home Assistant app. Only what your Home Assistant has is offered.
- **Message:** **The time** (its name and the time, as before), **Type** (up to 300 characters, read out on the speakers and tablets and sent to the phones), or **Record** (up to 60 seconds, played on the speakers and tablets; phones show the time). A recording is saved in Home Assistant's media folder (*Media → My media*) as `pg-dash-alarm-….webm` when the alarm is saved, and taken out again when it's recorded over or the alarm is deleted. Recording needs the microphone, so Home Assistant over HTTPS, like voice announcements.
- **Voice:** an alarm that rings on speakers reads out in the house voice, or in a voice chosen for it with **Voice → Choose** (the same picker as Announcements).
- **How:** each alarm is an automation in Home Assistant (*PG Dash alarm: …*), so it rings whether or not a dashboard is open, as long as Home Assistant and the speaker, tablet or phone are up. It says its message, once or 3 or 5 times, 30 seconds apart. An alarm with no days rings once and then switches itself off. Change or delete alarms in PG Dash, so every display keeps the same list.
- **On a Kiosk Satellite display**, **This tablet's own alarms** opens Kiosk Satellite's alarm screen: those ring on the tablet even with PG Dash closed, and anyone can set them there.

## Sports: TeamTracker or Wrestling Tracker off on one display

Not everyone in the house follows wrestling, or the teams. In **Settings → Sports**, **Show TeamTracker** and **Show Wrestling Tracker** switch each one off on that display only: its cards leave the Sports page, the Schedule and Home's Sports card. Each switch shows only while Home Assistant has that integration. With both off, the display has no Sports page or card until you switch one back on. Other displays aren't changed. The integrations' calendars stay on the Calendar page; turn them off there under the calendar choices.

The **Good to know** list at the bottom of **Settings → Sports** says where the scores and shows come from, with **TeamTracker on GitHub**, **Wrestling Tracker on GitHub** and an **Open in the Marketplace** button for each.

## Wrestling: a card for one show

With the [Wrestling Tracker](https://github.com/power-geek-tech/ha-wrestling-tracker) integration (called Wrestling Events before its 0.4.2), the Sports page has a card for each promotion you follow, with all its shows. You can also give a single show its own card. To add a Raw-only card:

1. Open the **Sports** page and press and hold the **WWE** card.
2. Under **Cards for each show**, turn on **RAW card**.

The new card shows only Raw: the next episode, when the bell rings, the venue, the announced matches and the Raw logo, with the WWE badge beside the company's name. Turn on **SmackDown card** or **NXT card** for those, each with its own look. The same switches are in **Settings → Sports → Wrestling show cards**.

- The WWE card stays. To keep only the show cards, hold the WWE card and choose **Hide**.
- Each show appears once in the Schedule and on Home's Sports card, even when two cards hold it.
- A show card is like any other: rename it, move it, hide it, or switch it off for Home's card. To remove it, hold it and turn its switch off.
- **Team logos** off in Settings → Sports hides the show logos and company badges too.
- Results stay hidden until you press **Show results** in a show's details, and only when Wrestling Tracker keeps them. A card whose text looks like it holds results stays hidden behind the same button.
- With Wrestling Tracker 0.5.0's viewing options on, a show's time is its broadcast time (*Airs in 2 hours*), and its details add **Where to watch** (channels, the viewing guide and where the airtime came from) and **Attending in person** (the arena's own event time, a canceled or moved show, the organizer's listing and tickets).

Each display keeps its own show cards. PG Dash finds the shows by the integration's `show_key` (such as `wwe_raw`) and its logo images by their attributes, so renamed entities keep working.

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

## Vehicles: what the card can tell you

The **Good to know** list at the bottom of **Settings → Vehicles** explains where each car's card comes from: the car's own integration in Home Assistant, read as it is, so a card shows only what that integration reports. It also covers how fresh the readings are (*Updated* or *Last change*), why PG Dash never wakes a parked car, how unlocking and remote start reach the car, whether they ask first (one setting with Security's locks, with a button to it), where its place comes from, how to fix a car that's missing or a device that isn't one, and where photos are kept.
