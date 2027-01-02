# Get to know PG Dash

[← PG Dash home](../README.md) · [All guides](../README.md#guides) · [Questions](FAQ.md)

New to PG Dash? Start here. This is the plain-English tour: what's on each screen, how to use it with your fingers, and, just as important, **why it works the way it does**. Some of PG Dash's choices are on purpose and only make sense once you know the reason, so look for the **Why?** notes along the way.

You can follow along in the [interactive demo](https://power-geek-tech.github.io/pg-dash-next/demo/) on a made-up house. Nothing you tap there leaves your browser.

**On this page:** [The big idea](#the-big-idea) · [The three touches](#the-three-touches) · [Setting up a display](#setting-up-a-display) · [Home](#home) · [Rooms and lights](#rooms-and-lights) · [Climate](#climate) · [Security](#security) · [Media](#media) · [Calendar, tasks, weather and alerts](#calendar-tasks-weather-and-alerts) · [Night Clock and the screen savers](#night-clock-and-the-screen-savers) · [Phones](#phones) · [Making it yours](#making-it-yours) · [When something's missing](#when-somethings-missing) · [Quick answers](#quick-answers)

---

## The big idea

PG Dash is **one card** that builds a whole home control panel from what Home Assistant already knows. You don't list your lights or write YAML for each room. It reads your **floors**, **areas** (rooms) and **devices**, and puts each thing where it belongs.

> **Why?** Most dashboards are hand-built: every time you add a bulb, you edit the dashboard too. PG Dash follows Home Assistant instead, so a new light shows up in its room on its own. The flip side: **if a device has no area in Home Assistant, PG Dash doesn't know where it goes.** Giving devices areas is the single best thing you can do for PG Dash. See [Getting Home Assistant ready](HOME-ASSISTANT-SETUP.md).

**Every screen is its own display.** The kitchen tablet, the bedroom display and your phone each keep their own settings: which room is "home", which pages show, the layout and the theme. A change on one doesn't touch the others, unless you chose to sync them.

> **Why?** A tablet in the kids' room shouldn't show the garage door, and the bedside display wants a dim clock, not cameras. Each screen is set up for where it is.

---

## The three touches

Everything in PG Dash works with three touches. Learn these and you know the whole dashboard.

| Touch | What it does | Example |
|---|---|---|
| **Tap** | The obvious thing | Turn a light on or off, open a room |
| **Slide** | Set a level | Drag across a light tile to dim it |
| **Press and hold** | Everything else | Rename, move, hide, add to favorites, more settings |

<img src="screenshots/hold-menu.webp" alt="The press-and-hold menu for a floor lamp: color, brightness, turn off, on Home's favorites, rename, move to another room, move, hide and more settings" width="100%">

*Press and hold anything (a light, a room, a camera, a card) for its menu. The tile sinks in a little so you know it's working.*

**The press-and-hold menu** *(5.0)* is grouped: the device's own controls first, then arranging it, then its settings. The ☆ adds it to Favorites. For an administrator, **Every display** makes the same change on all of them at once (a name, an icon, a room, Favorites, hiding), with Undo; with Home Assistant 2025.12 or newer it reaches every user's displays too.

> **Why press and hold?** On a wall tablet there's no mouse to hover with and no room for little gear icons on every tile. Hiding the extras behind a hold keeps the screen clean and the buttons big, and means a quick tap never renames or hides something by accident.

> **Why won't something at the very bottom of my phone hold?** The bottom edge of a phone's screen belongs to its own swipes (the home pill, switching apps). So a hold that starts in the last finger's width of the screen, or below a dock at the bottom, opens nothing. A tap there still works, and anything you'd hold is a scroll away.

> **Why does Rename say "On this display only"?** Changes you make in PG Dash are saved for **that display**. Your Home Assistant names, areas and automations are never changed, so nothing else in your home breaks. The one exception is *Move to another room → Also move it in Home Assistant*, which asks first and is only for administrators.

---

## Setting up a display

The first time PG Dash opens on a screen, it asks a few questions: what the device is, how big it is, which room it's in, and whether it should be **Light**, **Dark** or **Auto** (light by day, dark at night). More themes are in **Settings → Appearance**. Then *(3.7.5)* whether to show **room photos** (each room's picture from its area in Home Assistant), how big device tiles should be (with photos: **Small** is Round, a device's photo in a circle, and **Large** is Photo, the photo behind the tile; without: small or large icons), and, with photos, whether the photos show the **room's name**. All of it can be changed later in **Settings → Rooms**. Then it offers a **starting point**: the whole home, a bedroom, a kids' room or a guest room.

<img src="screenshots/quick-setup.webp" alt="Quick Setup's starting points" width="100%">

**Already set up another screen?** Choose **Sync with another** and pick it. The device you're setting up takes that screen's dashboard, and that screen isn't changed. From then on they share one set of settings. So to put a wall panel's dashboard on your computer, start the sync on the computer, not on the panel. The last button names the screen, such as **Sync with Wall Panel**, so you can see which way it goes *(3.8.1)*. Sync works between devices signed in to Home Assistant as the same user.

**Setting up a new tablet?** *(4.0.0)* On a display you already have, **Settings → This Device → Copy setup link** gives an address. Open it on the new device, signed in as you, and it offers that display straight away. **Manage displays**, in the same place, renames your displays and clears out old ones no device uses.

> **Why is my phone asking to be set up again?** PG Dash recognizes a display by the browser it's open in. A new browser, or the same phone reaching Home Assistant at a different address (at home, then through Nabu Casa or Tailscale), looks like a new screen at first. Your settings aren't lost: setup asks **Is this the … display?** when it recognizes one, and **Yes, use its settings** brings everything back.

> **Why is the clock an hour off when I'm away?** It shows the time where the device is. To see the house's time instead, set *Use server time zone* in your Home Assistant profile, or choose **Home Assistant** in **Settings → This Device → Time zone** *(3.5.0)*.

> **Why can't two of my displays sync?** Settings are kept in Home Assistant under the **user** that's signed in. Displays signed in as different Home Assistant users keep separate lists.

---

## Home

Home is the page a display opens on. It's built around **this display's room**, plus what's happening around the house.

<img src="screenshots/home-energy.webp" alt="Home on a wall tablet: the clock and a timer, weather and inside temperature, up next, family, this room's lights and TV, around the house, shades, energy and favorites" width="100%">

- **The clock card**: the time, a greeting, and a pill for each thing going: the next alarm, a timer, the stopwatch, a washer or dryer. Tap it for Timer, Alarm and Stopwatch. *(3.14.0)* Under Alarm, **Tablet alarms** lists each Kiosk Satellite tablet's own alarms: woke up before one? **Skip next** skips just that ring. *(5.0.1)* A timer helper hidden in Home Assistant (Visible off) stays out of the Timer list, and a new alarm starts at the time now. *(5.0.2)* The Timer dialog opens on the last timer picked on that display.
- **Outside and Inside**: tap *Outside* for the forecast, *Inside* for Climate.
- **This room**: the room this display is in, with its lights, fans, scenes and speakers, and since 4.0.0 the scripts, helper buttons and toggles Home Assistant puts in it. **All off** turns off this room's lights. *(4.0.3)* Its chevron folds it down to the room's name and **All off** on the Wide and Portrait layouts.
- **Around the house**: only what needs you, such as a door left open, lights on elsewhere or something playing. When nothing does, it just says *All secure*. A smoke, CO, gas or leak sensor used for something else, such as a leak sensor in a pond, can be left out of it in **Settings → Home Page → Around the house** *(5.1.2)*. It stays on the Security page and, quietly, on Alerts, and since 5.1.3 the bell doesn't count it.
- **Shades**, **Energy**, **Favorites**, **Calendar** and **Family**: cards you can move, collapse or hide.
- **Home Assistant cards**: any Lovelace card, written in YAML or copied from one of your dashboards, can sit on Home beside PG Dash's own (press and hold an empty part of Home, then **Add a card**). *(5.0)* Each is a card of its own, so it can go in any column, between PG Dash's cards: hold its name for **Move up**, **Move down**, **Move** (Arrange Home) or **Hide from Home Screen**, which hides only that card. Compact and Mini have no place for them on Home: *(3.14.0)* the button at the foot of Favorites shows them in a popup, and a Compact screen at least 850 px tall puts them under the room card.
- **Pages of Home Assistant cards**: **Settings → Layout & Pages → Add a page** makes a page of your own, with a name and an icon, in the dock with the other pages. Fill it with Lovelace cards the same way as on Home. They come as is: they can be slow on an underpowered display and don't fully follow PG Dash's themes. If one is for something PG Dash doesn't support yet, open an issue on GitHub.
- **Tiles**: **Settings → Home Page → Home style → Tiles** swaps the cards for tiles in three sizes, on up to five screens. A bigger tile does more: a Large room tile has a button for each light, fan and switch in the room. When they don't all fit, the last button says how many more there are, such as **+4**, and opens the room *(3.8.1)*. Family tiles *(3.2.0)* find a person's phone in one tap, show who came and went, today's chores, one person's day, and add to a list or message the family; an Announcements tile has your speaker groups and Announce. *(3.4.0)* Tiles stay where you put them: press and hold a tile, choose **Arrange this screen**, and drag one; a placeholder shows where it lands and only the tiles it covers make way. **Add a card** lets you tap a free place to choose where it goes. **Settings → Home Page → Screen indicator** shows the screens' names, small dots, or nothing.
- **Tiles layouts** *(3.9.0)*: **Settings → Home Page → Layouts → Same at every size** keeps one layout that moves to fit any window. **Each size its own** gives each window size its own layout, and the row says which size you're on.
- **Tiles: another screen** *(3.9.0)*: while arranging, drag a tile onto a screen's name to move it there, or onto **+** to start a new screen with it.
- **Tiles: a tile's photo** *(3.9.0)*: press and hold a tile, then **Photo**: **Default**, **Off**, or **Custom** for a picture on that tile alone (administrators). **Framing** picks the part of the picture to keep in view.
- **Tiles: move from the menu** *(5.0.2)*: press and hold a tile. Under **Move**, the picture of the screen shows the empty places it fits in: tap one and the tile goes there, the menu stays open, and the other tiles keep their places.
- **Room tiles: the status line** *(5.0)*: **This tile → Top line** shows what needs attention in the room. *(5.0.2)* One door or window open says its own name, and a tap lists the room's doors and windows first, then the rest of the house.
- **Sensor tiles** *(3.13.0)*: any sensor can be a tile, such as power, a battery, a counter, or a mailbox that's open or closed. In **Add a tile**, choose **Sensors**, then the sensor; search by name if the list is long. On Classic Home, **Add favorites → Sensors** puts one with your favorites. A tap opens Home Assistant's popup, with its history.
- **Energy tile** *(3.9.0)*: Wide and Large tiles show the graph's span and peak; Large tiles also show the average and the low.

> **Can a favorite ask before it runs?** Yes. Press and hold a script, scene, toggle or switch and tick **Ask before running** (**Ask before switching** on a toggle or switch). On that display, a tap asks *Are you sure?* first, which is handy for a panic button or a *Disable automations* script on a wall tablet.

> **Why does Home only show one room's lights?** A wall tablet in the kitchen is mostly used for the kitchen. Showing every light in the house on Home would bury the ones you want. The rest of the house is one tap away on **Rooms**, and *Around the house* tells you when something elsewhere is on. Want the whole house on Home instead (on a phone, say)? Set **Settings → This Device → Home room** to *Custom (no single room)*.

> **Why won't All off turn off my tablet's screen?** Some tablets show their own screen to Home Assistant as a "light". PG Dash never counts it as room lighting, so *All off* can't black out the display you're standing at.

**Rearrange Home:** press and hold an empty part of any card and choose **Move**, then drag cards between columns.

---

## Rooms and lights

**Rooms** shows every room, grouped by floor, with what's on in each. Tap one to open it. Each room's line says what's on and open; Settings → Rooms → **Room line** shows it as words or as icons with counts *(3.10.0)*.

<table>
<tr>
<td width="50%"><img src="screenshots/rooms.webp" alt="Rooms by floor"></td>
<td width="50%"><img src="screenshots/light-color.webp" alt="A color light's panel"></td>
</tr>
<tr>
<td><b>Rooms</b>, by floor, with what's on</td>
<td><b>A light's panel</b>: brightness, white and color</td>
</tr>
</table>

- **Tap** a light to turn it on or off.
- **Slide** across it to dim.
- **Press and hold** a color bulb, then **Color & effects**, for its colors, whites, effects and saved presets.
- **Room activity** *(3.7.0)*: the clock button in a room's popup shows what happened there today, yesterday or this week, and who did it when Home Assistant knows. *(3.12.0)* Search it for a device, what happened or who did it; show only **Controls** or **Sensors**; pick a person or automation; and **Group repeats** folds a sensor's back-and-forth readings into one line. *(3.12.2)* Tap a folded line to see each reading in it.
- **Washers and dryers** *(3.13.0)*: **Settings → Rooms → Washers & dryers** lists the ones PG Dash found. Tap one to choose what it is and which sensors give its status and time left. **Add** finds one PG Dash missed: pick its device, then its status sensor. **Use what PG Dash finds** goes back to automatic. These choices are for that display only.
- **Dehumidifiers and robot vacuums** *(3.12.0)*: they're under **Appliances** in their room's popup. Tap one for its controls: a dehumidifier's target humidity and modes, or a vacuum's **Start**, **Pause** and **Dock**. All off leaves them alone.
- **Back in popups** *(4.0.0)*: a popup opened from another one, such as Browse media from a player, has a Back button at the top left. The X, or a tap outside, closes them all.
- **Change icon** *(3.12.0)*: hold any device, or open a light's, fan's or shade's popup, and choose **Change icon**. Pick a line icon, or inside Home Assistant type one of its own, such as `mdi:lamp`. **Default** puts the usual one back.
- **A room's camera** *(3.7.0)*: in a room with a camera, the camera button opens its live view; closing it goes back to the room. With several *(3.7.1)*, it shows each one's snapshot: tap one for its live view, or hold it for its menu.
- **All off in a room** *(3.7.1)*: turns off its lights, fans and switches. A refrigerator, freezer, ice maker or other kitchen appliance is left on; hold it and choose **Include in All off** to change that. Hold anything else and choose **Exclude from All off** to keep it on.
- **Popups keep their size** *(3.10.0)*: a room's popup keeps the space for **All off** while everything is off, so it doesn't grow when a light comes on, and a light's popup stays on the tab it opened on. While a popup is open it doesn't get shorter when something in it turns off; tapping a tab, *Show offline* or the like still resizes it.
- **Room photos** *(3.7.2)*: choosing **Photos** in Settings → Rooms → Room tiles, or **Photo** in Settings → Home Page → Room photos, turns on both, along with the room's photo in its popup and photos on device tiles and favorites.
- **Names on photos** *(3.7.5)*: **Settings → Rooms → Names on photos** shows each room's photo with or without its name, on the Rooms page and Tiles. To hide just one room's name, press and hold it.
- **A device's photo** *(3.7.1)*: an administrator can hold a light, fan, shade, switch or favorite and choose **Add a photo**. It shows on every display that has photos turned on. On Tile Home, thermostat, alarm and washer or dryer tiles take one too *(3.8.0)*, from the tile's hold menu. Toggle helpers and buttons take one as well *(3.10.2)*, and a toggle's photo is gray while it's off.
- **Gray when the lights are off** *(3.8.0)*: only lights PG Dash can reach count, and light groups don't, so a room with no lights stays in color. To keep one room in color, press and hold it and turn off **Gray when the lights are off**.
- **A room's temperature from the weather, or none** *(3.9.0)*: in **Settings → Rooms**, tap a room's reading to choose a weather service (for a patio or porch) or **None** (when its only sensor misleads).
- **Long popups** *(3.8.0)*: scroll past a popup's heading and a **Close** button stays in its corner.
- **Make it yours** *(3.7.0, Settings → Rooms)*: **Device tiles** (Large, Small, Round or Photo; Round, a photo in a circle, by default since 3.7.1), **Room photo in the popup**, and **Airing tips**, a quiet *Stuffy*, *Warm* or *Humid* when opening a window would help.

> **Why is a light in the wrong room, or missing?** PG Dash uses the room Home Assistant gives the device (or the entity). If it's wrong there, it's wrong here. Fix it for every display by giving it the right area in Home Assistant, or for one display with **press and hold → Move to another room**. Still can't find it? [Find a Device](#when-somethings-missing) tells you why.

---

## Climate

Thermostats as dials, and every room's temperature and humidity, and *(since 3.1.2)* its air quality (CO₂, PM2.5 and the like) where it has a sensor. Drag the knob around the dial, or use **+** and **−**; a thermostat that's off still shows what it's set to. Tap a room for a history graph.

<img src="screenshots/climate.webp" alt="Climate: thermostat dials and every room's temperature and humidity" width="100%">

> **Why doesn't the thermostat change the moment I tap?** PG Dash waits until you stop: it sends your change **0.9 seconds after your last tap or drag**. Tapping + five times sends one change, not five, so your thermostat (and your HVAC) isn't flooded with commands. If you leave the page or the screen turns off, it sends right away.

> **Why won't heat and cool go closer together?** With a heat/cool thermostat, heat always stays below cool by at least one step (1 °F or 0.5 °C). Otherwise the system could heat and cool against itself.

> **Why is my car's climate showing as a thermostat?** Some car integrations look like thermostats to Home Assistant. Search for it in **Settings → Find a Device** and choose **It's part of a car**.

---

## Security

Cameras, locks, the garage, doors and windows, the alarm panel, and smoke, CO and leak sensors, all in one place.

<img src="screenshots/security.webp" alt="Security: cameras, locks, garage and doors" width="100%">

Each card's chevron collapses or expands it, Security status at the top included; each display remembers which are collapsed. To take Security status off a display altogether, press and hold the page and choose **Hide security status**. *(Since 3.1.0)* the lists can go too: press and hold the page, choose **Adjust layout**, and tap the minus on **Locks & garage**, **Outside doors & windows**, **Inside doors** or **Smoke, CO & leaks**. Hide them all and the cameras have the whole page, as a wall display that's mainly for watching might want. **Settings → Hidden Items** brings any of them back. *(Since 3.1.2)* **Settings → Security → Cameras → Camera columns** chooses 2, 3 or 4 columns, the tiles at the camera's 16:9; on **Automatic**, cameras that have the page to themselves fit the screen (9 make a 3×3).

Tap a lock, door or sensor's row (not its button) to see its history: when it was opened or unlocked, for how long, and by whom when Home Assistant knows. The history popup has Lock / Unlock or Open / Close too. In *Needs attention*, **Tap to lock** and **Tap to close** do just that.

**Protect This House**, on the status card, locks the doors, closes the garage doors and gates, and can arm the alarm and lock the cars, all at once. It shows what it will do, and what it will leave alone and why, before you confirm. It only ever locks, closes or arms. **Settings → Security** chooses what it includes on each display.

**Shutters** *(4.0.0)* have their own list beside Locks & garage, each with how far it's open. Protect This House closes the ones you tick in Settings → Security, and only ever closes them.

**The doorbell** *(4.0.0)*: when someone rings, the doorbell's camera shows over whatever this display is on, with who's there, **Keep open**, and up to four buttons you choose (a lock asks first; a garage or gate only opens its panel). It goes back by itself after the time you set. Turn it on in **Settings → Security → Doorbell** and press **Try it**. Only a display with PG Dash open reacts; nothing is added to Home Assistant. *(4.0.3)* Arlo doorbells added with the Aarlo custom integration are found too.

**No smart doorbell?** *(5.0)* A button wired to a contact sensor, the door's own sensor or a motion sensor can be the doorbell: in **Settings → Security → Doorbell**, choose it under **Custom doorbell**, with the camera that looks at the door.

> **Can an automation show a camera?** Yes. Choose a helper in **Settings → Layout & Pages → Follow a helper**, then have the automation set it to a page's name (`security`) to open that page, or to a camera's ID (`camera.garage`) to open its live view. Adding `?page=security` or `?camera=camera.garage` to the dashboard's address does the same when it loads.

> **Why does it ask "Are you sure?"** Unlocking a door, opening the garage and arming or disarming the alarm are things you don't want to do by brushing the screen. They always ask first. Locking and closing don't ask, because those are the safe direction. You can turn the question off per display in **Settings → Security**.

> **Why didn't my garage open when I tapped its tile?** On purpose. A garage, gate or door **never moves from a tap on its tile**: the tile opens its controls, and only the Open or Close button acts. A kid leaning on the tablet can't open the garage.

> **Why does a lock say "unconfirmed"?** When a lock isn't answering, PG Dash can't know it's locked, so it never says it is. *Unconfirmed* means "check this one".

> **Why is a door in the wrong list?** PG Dash guesses outside door, inside door or window from the sensor's name. Press and hold it and choose **Change type**, or give the sensor a label in Home Assistant (**Outside door**, **Inside door**, **Window** or **Not a door**) to fix it on every display.

> **Why doesn't my tablet's own camera show up?** A display's own front camera is never shown on Security. Nobody needs a live view of themselves looking at the tablet.

---

## Media

*(5.1.0)* The player you choose, large, beside **Active players**, with **Media Favorites** below.

<img src="screenshots/media.webp" alt="Media: the chosen player, Active players and Media Favorites" width="100%">

**Active players** are the ones in use: anything playing, and anything paused or idle in the last two hours. **Start Media** adds any other speaker or TV, even one that's off, without playing anything. **✕** takes one off the list until it changes (it keeps playing). Tap a row to bring it into the large player, or press and hold it for its full menu.

**The large player** shows only what that player can do: play, pause, skip and seek, **Remote**, **Source**, **Group**, **Turn on**, **Browse media** and the volume. **•••** opens its full menu. With **Volume from** set to a sound bar, the volume here, in the list, on Home and on the TV remote changes the sound bar. A speaker's or TV's own popup (from Home, a room, or **•••** → Open player) keeps the *Now playing* layout, with the artwork on top *(3.10.0)*.

**Media Favorites** are separate from Home's Favorites, and shared by every display signed in as the same Home Assistant user. Tap **☆** on anything in Browse media, or beside an app or input in Source. Tap a favorite to choose where it plays. Only players PG Dash can confirm are offered: where it was saved, the same Sonos or Music Assistant system, or, for an app like YouTube, a TV that lists it. Speakers that can group play it together. If one fails, the rest still play, and PG Dash says which one didn't. Its **•••** menu renames it, changes its artwork, moves it or removes it.

**Tap the artwork** of what's playing to see it full screen. The album, label and year show under the artist when the player sends them, and a radio station's *Song - Artist* title is split into the two *(3.7.0)*.

**All media off**, at the top of the page while something's on, turns off every speaker and TV the page lists. One that can't be turned off is stopped or paused instead. To keep one on, such as a TV that doubles as a picture frame, press and hold it and choose **Exclude from All media off**.

**Announcements** *(with HA-nnounce)* plays your voice or a typed message on the speakers you tick. Save speakers you use often as a group. After 15 minutes without a tap the ticks clear, so the next person starts fresh; press and hold a group and turn on **Default group** to have that display tick it again instead *(3.3.0; Settings → Announcements → Start fresh, or Never)*.

**Devices or Rooms** *(3.7.1)*: at the top of the speakers, *Rooms* shows a tile for each room with speakers, with its photo when Settings → Rooms → Room tiles is *Photos*. Tap a room to tick all its speakers.

> **Why does my speaker only show once?** A single speaker often reaches Home Assistant several times: through Cast, AirPlay, Music Assistant, Sonos and more. PG Dash recognizes copies of the same hardware and shows it once. If a duplicate still slips through, press and hold it and choose **Hide**.

---

## Calendar, tasks, weather and alerts

<table>
<tr>
<td width="50%"><img src="screenshots/calendar.webp" alt="Calendar"></td>
<td width="50%"><img src="screenshots/alerts.webp" alt="Alerts"></td>
</tr>
<tr>
<td><b>Calendar</b>: the month and the days ahead</td>
<td><b>Alerts</b>: what needs attention, by room</td>
</tr>
</table>

- **Calendar** shows your Home Assistant calendars as a month, a week or a day, with the next events on Home in its **Calendar** card (called *Up next* before 3.10.0; with the date after the weekday if you like, *3.3.0*: Settings → Calendar → Date on Home). Where a calendar allows it, **+** adds an event, and an event's popup can edit or delete it.
- **Family** shows your Home Assistant to-do lists, with who added and finished each item, today's chores by person, who's home, and a coin to flip. Check things off from the wall: a shared display asks who you are with everyone's photos. Tap a person, then **Ring device**, to make a lost phone ring: a wheel turns while Home Assistant starts it, then it says **Now ringing**.
- **Garage doors and gates** *(3.12.1, 3.12.2)*: when opening asks first, a tap on a closed one asks *Open …? Are you sure?* and a tap on an open one closes it; otherwise a tap opens their popup, never the door. Press and hold for the popup. Opening asks first while **Settings → Security → Confirm sensitive security actions** is on; with it off, **Ask before opening** in the popup or hold menu makes one ask anyway, on that display.
- **Many calendars** *(3.12.0)*: with more than four, the Calendar page has one **Calendars** button instead of a chip for each. It opens a list where you switch each one on or off for that page. *(3.12.3)* Calendars that can't take new events are marked **View only** there, and an event's popup says when its calendar can't be changed: that's up to the calendar's integration, not PG Dash.
- **A kid's own chores** *(3.12.0)*: on a display whose Primary user is a person, Home's Today's chores shows only that person's chores and Anyone's. Hold the card and turn on **Show everyone's chores** to see them all.
- **Weather**: its page has the conditions now, a chart and the hours of the next day, and the week ahead. Its dock button shows the temperature outside. Tap *Outside* on Home for the basics, and **Show More** for the page.
- **Alerts** collects what needs attention: doors left open, low batteries, offline devices, updates, failed backups and Home Assistant repairs, grouped by room. A red dot on the Alerts button means there's something new.

> **Why don't I see my calendar?** Each display picks which calendars it shows, in **Settings → Calendar**. A shared family tablet and a personal phone usually want different ones.

---

## Night Clock and the screen savers

A dim, full-screen clock for the night. Tap the **PG** logo to open it (on a phone, the clock button at the top of Home).

<img src="screenshots/clock-mode.webp" alt="Night Clock: a dim clock with the date, weather and next event" width="100%">

Since 3.0 it's called **Night Clock**, one of four screen savers. Set it up per display in **Settings → Screen Saver**, where you can also pick Bitten Fruit, Data Broker or Pixel Saver, or a different one by time of day: as a screensaver after a few minutes, or on a schedule such as 10 PM to 6 AM, with up to four quick-action buttons.

**Now playing** *(5.1.2, Settings → Screen Saver → General)*: choose players, and every screen saver shows a line for each one that's playing.

> **Why didn't my first tap do anything?** The first tap on the screen saver only shows its buttons. In the dark you can't see what you're touching, so a sleepy tap never turns something on. Tap again to use a button, or tap anywhere else to close it. If you'd rather close it only with a button, turn off **Tap anywhere to close** and a **Close** button takes the hint's place.

> **Why did the screen saver come back after I closed it?** With set times, it returns after 5 minutes without a touch, so the bedroom goes dark again on its own.

> **Why does the clock move around?** That's **Reduce burn-in**: it shifts the clock a little every minute so it doesn't leave a ghost on the screen. You can turn it off.

---

## Phones

On a phone, PG Dash switches to a one-handed layout: Home is a single column, the page buttons sit at the bottom, and panels rise from the bottom and close with a swipe down or Back.

- **Favorites** *(3.7.4)*: past six, they go in pages of six. Swipe left or right to move between them, like a phone's home screen; the dots underneath show which page you're on, and a tap on one goes there.
- **Media** (called Speakers & TVs before 3.10.0): a phone's Home shows only the speakers and TVs you choose, each as a compact row with play/pause and its volume *(3.7.5)*, drawn like the Media page's Active players *(5.1.1)*. Use **Add a card → A speaker or TV**, or press and hold a player and turn on **Show on Home**. Tap a row for its player; press and hold it for **Change media player** and more. The card folds up like the others. To add another, press and hold the card's title and choose **Add a media player**; there's no **+** in a phone's title line *(3.10.0)*.

<img src="screenshots/phone-home.webp" alt="PG Dash on a phone" width="320">

> **Why does someone's photo have a red ring?** The ring is green when they're home, blue when they're away, and red when their phone is offline or may be switched off. Home Assistant can't tell a switched-off phone from a quiet one, so on **Android** turn on the Companion app's **Last update trigger** sensor and PG Dash knows the moment it shuts down. See [Phones and who's home](PHONES.md).

---

## Making it yours

<img src="screenshots/settings.webp" alt="Settings, with its list beside the Pages and Rooms page" width="100%">

Everything in **Settings** is for **this display**. The most useful places to start:

*(5.0)* Settings is grouped into *This display*, *Pages & features* and *Tools & support*. Tap the ⓘ beside a setting for what it does, or type in **Search settings** to find one.


- **Layout & Pages**: switch pages on or off for this display and drag them into order, which page it opens on, and whether it goes back there after a minute or two without a touch.
- **Layout & Pages → Close popups** *(5.0)*: a popup nobody has touched closes by itself after a minute (or 30 seconds, 2 or 5 minutes, or never), and a screen saver closes it too. A camera's live view and a popup you're typing in stay.
- **Layout & Pages → News Feed** *(5.0)*: the crawl along the bottom of the dashboard, with the time, the weather, open doors and unlocked locks, today's events and chores, devices you choose, live scores and news headlines. Tap an item for its details.
- **This Device → Performance** *(5.0)*: *Full effects*, *Balanced* or *Low power* for this device, and **Rest when idle**, which pauses the moving decoration after a while without a tap.
- **Rooms**: which rooms this display shows.
- **Appearance**: themes, from calm **Flat** to seasonal ones like Christmas and Halloween, and a schedule that changes the theme by date.
- **Home Page**: which cards Home shows, Classic or Tiles, your favorites, the alarm and the timer.
- **Layout & Pages → Hide Home Assistant's sidebar**: for a wall display that should show only PG Dash.
- **Hidden Items**: everything you've hidden, with **Show** to bring it back.
- **Backup & Reset**: export a display's settings, copy them to another, or start that display over. Home Assistant isn't touched.

> **Why does the layout change when I rotate the tablet?** PG Dash picks a layout (Wide, Compact, Mini, Portrait or Phone) from the screen's real size, so it fits whatever way you hold it. You can pin one in **Layout & Pages**.

> **Why does nothing move on my old tablet?** Moving backgrounds and blur are hard work for a slow device. **Settings → Appearance → Animation** off makes everything hold still, and the dashboard feels faster. *(5.0)* **Settings → This Device → Performance** has *Balanced* and *Low power* in between, and **Rest when idle**. A device set to reduce motion holds still on its own.

> **Is the Interface lock a password?** No. It stops slips, like a kid dragging cards around, but anyone can turn it off in Settings. To really limit someone, sign that display in as a separate Home Assistant user with fewer permissions.

---

## When something's missing

<img src="screenshots/find-device.webp" alt="Find a Device: a search box and frequently used devices that aren't on this display" width="100%">

**Settings → Find a Device** searches everything in Home Assistant, not just what's on the dashboard. It tells you **where** a device is on this display, or **why it isn't** (no area, hidden, part of a car, and so on), and can add it to a room or to Home right there. It also suggests things you use often that aren't on this display yet.

> **Why does PG Dash leave some things out?** Home Assistant has many entities that aren't really "devices" you control: diagnostic sensors, firmware switches, duplicate copies. Putting all of them on a wall tablet would bury what matters. Find a Device is the way to bring back anything it left out.

> **How do I find what I just added?** Under the search in **Settings → Find a Device**, tap **New devices** for what Home Assistant added in the last 30 days (or since **Mark all as seen**). **On only** and the kinds, such as **Lights**, narrow the list too *(3.7.0)*.

> **How do I add several sensors at once?** In **Settings → Find a Device**, tap **Select several**, tick each one (search again to pick from other devices; the ticks stay), then **Add to a room**. Number entities, such as a probe's alarm setting, can go in a room too, as a line in its panel *(3.6.0)*.

> **Something stopped showing after I changed Home Assistant?** *(4.0.0)* **Settings → Backup & Reset → Check this display** lists the settings that point at devices or rooms Home Assistant no longer has, and **Remove missing** takes them out. It also spots cards whose custom card isn't installed and changes that aren't reaching Home Assistant.

---

## Quick answers

**Is my data sent anywhere?** No. PG Dash runs in your browser and talks only to your Home Assistant. No cloud, accounts or tracking. (A few pictures, such as some themes' artwork and some services' album art, load from the internet when you use them.)

**How do I update?** Home Assistant shows new versions under **Settings → Updates**, and administrators see a *PG Dash … is ready* chip on Home. After updating, use **Settings → Backup & Reset → Refresh the dashboard** on each display. *(4.0.4)* Once Home Assistant has finished installing, each display that's still on the old version shows a notice with a **Reload** button: tap it to switch over. Only the display you pressed **Update now** on reloads by itself. Your settings stay as they were.

**I changed something and want it back.** Hidden things are in **Settings → Hidden Items**. A moved card goes back with **Reset** in Home's layout. To start a display over, **Settings → Backup & Reset**.

**Can I open a page from an automation?** Yes, for example showing Security on the wall tablet when the alarm goes off. See [Opening a page from an automation](CLOCK-AND-KIOSK.md#opening-a-page-from-an-automation).

**Still stuck?** See [Questions](FAQ.md), or open an [issue on GitHub](https://github.com/power-geek-tech/pg-dash-next/issues) with the details from **Settings → About → Copy diagnostic details** on the display with the problem (names, entity IDs and addresses are taken out before they're copied), and a screenshot of **Support information** if you can. Near the bottom of About, *Power Geek Tech on GitHub* opens the repository, a new issue, or Power Geek Tech's other apps; *Support PG Dash*, last, links to Ko-fi and Patreon.

---

**Want every detail?** [Settings and setup](SETTINGS.md) · [Arranging your dashboard](CUSTOMIZE.md) · [All features](FEATURES.md) · [Screen Saver and Kiosk Satellite](CLOCK-AND-KIOSK.md)
