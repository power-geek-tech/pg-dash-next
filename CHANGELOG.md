# Changelog

## 2.4.2

- The People card is now titled **Family**, in the same style as *Up next* and *Status*, and goes by that name in menus and Settings.

## 2.4.1

- While shortcuts are being arranged, **Add +** is in the Shortcuts title row, so you can add more without leaving.
- Fixed: on a phone, dragging a shortcut or a device to a new place scrolled the page instead.

## 2.4.0

- **Shortcuts without the Edit button.** A display with no shortcuts shows one wide *Add +* button. After that, press and hold the card or any shortcut and choose *Add more shortcuts*; the card's menu also rearranges them. Settings → Home Page does both too.
- **Shortcuts collapses** to its title, like Status and Up next. The Compact and Mini layouts have no use for the space, so it stays open there.
- **People is a card of its own**, no longer part of Up next, so it can be moved or hidden separately. Saved arrangements keep it right below Up next. If you had hidden Up next, People now shows until you hide it too.

## 2.3.0

- **Put the pages in your own order.** In Settings → Pages & Rooms, drag a page by its three lines and the dock follows. Alerts and Home can move too; Settings stays last. Each display keeps its own order, pages that are off keep their place, and *Reset order* brings back the standard one.

## 2.2.0

### New

- **Play together.** *Group* on Media's large player lists the speakers that can join it. Tap to add or remove one, and set each one's volume in the same place. Players show who they're playing with. It works with Sonos, Music Assistant and other integrations that support grouping in Home Assistant.
- **Status opens for something new.** A collapsed Status card opens when something new has needed attention for a minute (smoke, carbon monoxide and leaks at once), and collapses again when it's dealt with. Turn it off in Settings → Home Page.
- **Hide any card on Home**, not only Status: press and hold it, tap − while arranging, or use Settings → Home Page → Cards on Home.

### Changed

- A collapsed Up next still shows the next event.

### Fixed

- The selected row in lists such as Source was cut short.

## 2.1.0

### New

- **Every playback control on Media.** The large player adds shuffle, repeat, stop, a position bar you can drag, and the player's inputs or apps and sound modes. Shuffle and repeat light up while they're on and say what they're set to: *Repeat all*, or *Repeat one* with a 1 in its icon. Each control appears only when the player supports it.
- **Volume in the speaker list.** A speaker or TV that's playing has its volume under the track: a slider, or *Vol −* and *Vol +* when it can only step.
- **Arrange Home.** Press and hold an empty part of a card on Home and choose *Move*, or use Settings → Home Page → Card layout. Landscape, portrait and phone layouts each keep their own arrangement. Compact and Mini stay fixed.
- **Up next** and **Around the house** collapse like Status. Up next keeps its row of people.

### Changed

- A collapsed Status card shows how many things need attention.
- When Home Assistant has several copies of a player, its position, length and artwork now come from the copy that's playing.

## 2.0.4

- **Thermostats** on Climate can be pressed and held to rename, move or hide them on this display, like everything else.
- Everything you can press and hold now sinks into the screen the way rooms do: locks, doors, cameras, alerts, speakers and TVs, thermostats, Climate's room list, and devices that are offline. Tapping a button inside one presses only that button.

## 2.0.3

- **Kids’ Room** in Quick Setup now includes the Media page when the Home room has a speaker or TV. It lists only that room's players. Displays already set up keep their pages: turn Media on in Settings → Pages & Rooms.
- Media's offline count now covers only the rooms the display shows.

## 2.0.2

- PG Dash now lives at [power-geek-tech/pg-dash-next](https://github.com/power-geek-tech/pg-dash-next), and the [demo](https://power-geek-tech.github.io/pg-dash-next/demo/) at its new address. Nothing about how PG Dash works has changed.

## 2.0.1

- Example device names in the code and tests are now made up. Nothing about how PG Dash works has changed.
- The README's highlights now include the Default Page, and backing up or resetting a display.

## 2.0.0

**Upgrading from 1.0.0:** every display keeps its settings. Each one asks a few questions about the device the first time it opens; *Later* puts them off.

### New

- **Guided setup.** A display asks what it runs, what kind of device it is, its tablet size or screen resolution, and its Home room (a Home Assistant area, or None). What PG Dash recognizes is tagged *Detected*.
- **Quick Setup.** Start a new display as *Whole Home*, *Bedroom*, *Kids’ Room* or *Guest*, then review the pages, rooms and devices it suggests before anything is saved. It's also in Settings → Pages & Rooms for later changes.
- **Themes.** *Starship*, *Synthwave* and *Steampunk* join *Flat*, which stays the default. Each covers every page, panel, the phone layout and Clock Mode. Nothing is downloaded for them.
- **Clock Mode.** Tap the PG logo for a dim, full-screen clock with the date, weather, next alarm, upcoming events and up to four quick actions. It can be a screensaver or follow a schedule, and can move every minute to reduce burn-in. On Kiosk Satellite it also lowers the screen's brightness.
- **Sensor history.** Tap a room on Climate, or its temperature in the room panel, for a graph of the last 24 hours, 3 days or 7 days.
- **Default Page.** Choose the page each display opens on and returns to.
- **Backup and reset.** Settings → Backup & Reset exports a display's settings, imports them on another device, refreshes the dashboard with the newest PG Dash, or erases the display's settings and starts over, after two confirmations.
- **Security confirmations.** Choose, per display, whether PG Dash asks “Are you sure?” before unlocking a door, opening the garage, or arming or disarming the alarm. It's on by default, and Home Assistant permissions and alarm PINs always apply.
- **Home without a room.** A display can have no Home room, and Home then shows the whole house.
- **[Interactive demo](https://power-geek-tech.github.io/pg-dash-next/demo/).** Set up a display and use the real PG Dash on a made-up house, with no Home Assistant.

### Changed

- **Settings is reorganized.** It opens on an overview with a page for each group of options, instead of one long page. Landscape tablets keep the list beside the open page.
- **More can be switched off per display:** rooms, thermostats, and to-do lists. *All lights off* on the Rooms page turns off only the rooms that page shows.
- **Status card.** The small *Home* card on Home is now *Status*. Collapse it with its chevron, or hide it in Settings → Home Page.
- **About** is a card to screenshot when asking for help.
- **Shorter Home tiles,** so more controls fit before scrolling.
- **Room panel header.** The temperature and humidity sit beside the room's name.
- **American English** text and dates throughout, whatever region the device is set to.
- **The size control is switched off for now,** so every display shows at its normal size. It will return in a form that's easier to set.

### Fixed

- **Back on a phone** closes the open panel first, then returns to the default page, then leaves the dashboard. It no longer skips steps or needs extra presses.
- **Media:** the large player's volume slider shows again, and pausing a player keeps it on screen instead of jumping to another one.
- **Small displays:** every page in the side navigation fits on an Echo Show 5.
- **Alarm panel:** one that arms without a PIN but needs one to disarm now opens Home Assistant's keypad.
- **Event times** are no longer cut off by long titles.

PG Dash is published by Power Geek Technologies. The license is still MIT.

## 1.0.0

The first public release of PG Dash (Next).

- **Home** for each room: the clock, weather and inside temperature, the room's lights, fans, scenes and media, shortcuts, the agenda, who's home and anything that needs attention.
- **Rooms** by floor, **Climate**, **Media**, **Security**, **Calendar**, **Tasks**, **Alerts** and **Settings** pages.
- **Per-display profiles** saved in Home Assistant: Home room, layout, size, theme, accent, tint, pages, shortcuts, calendars, and items renamed, moved or hidden on that display.
- **Five layouts** chosen from the screen's size: wide, compact, mini, portrait and phone.
- **Phone layout** for the Home Assistant Companion app: a one-handed Home, a bottom bar with More, back navigation, bottom sheets and safe areas.
- Light control with brightness, white, color, effects and presets; fans with speeds, presets, oscillation and direction.
- Thermostat dials with dual setpoints; every speaker and TV once, with a media browser; cameras, locks, garage, doors, windows, alarm panel and safety sensors.
- Alerts for doors left open, low batteries, offline devices, updates, backups and Home Assistant repairs.
- Who's home, with phone-offline detection through the Companion app's Last update trigger sensor.
- Voice assistant mute button on Kiosk Satellite displays.
- Alarm clock setting: Automatic, a specific phone, or Off.
- A demo house (`demo/`) that runs the dashboard with no Home Assistant.

Dashboards set up with a pre-release `type: custom:pg-dash` keep working; new dashboards use `type: custom:pg-dash-next`.
