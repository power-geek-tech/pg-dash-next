# Changelog

## 5.1.3 (2027-01-02)

**Changed**

- **A sensor left out of Home's alerts no longer turns the bell red either.** The Alerts page still lists it, quietly and marked **Not alerting on this display**, so a leak sensor in a pond no longer keeps the bell (or a phone's **More** dot) red all the time. The Security page is unchanged, and every other smoke, CO, gas and leak sensor still alerts. The switch is now called **Alert on this display**, and the list in **Settings → Home Page → Around the house** is **Not alerting on this display**.

**Fixed**

- **Players on a phone's Home look like the Media page's Active players**, as they have on tablets since 5.1.1, with round buttons, what's on, whether it's playing and the volume slider. Tap for the full player, press and hold for its menu. The Media page's **Reorder** list uses the same rows.

## 5.1.2 (2027-01-02)

**Added**

- **Excluded safety sensors:** in **Settings → Home Page → Around the house**, leave a smoke, CO, gas or leak sensor out of Home's alerts on that display, for a sensor used for something else, such as a leak sensor watching a pond's water level, which is wet all the time. Its alarm no longer shows red on Home, and while it's going off Home says **Locks & doors secure** with its name rather than *All secure*. It stays on the Security and Alerts pages and in Home Assistant, and every other sensor still alerts. **Restore** brings it back at once; holding the sensor offers the same switch (**Include in Home page alerts**).
- **Remove one sensor's alarms from the News Feed:** hold the alarm in the feed. It's separate from Home's list, every other alarm still shows, and **News Feed → Removed** brings it back.
- **Now playing on the screen saver:** in **Settings → Screen Saver → General → Now playing**, choose any number of players. Every screen saver, the Night Clock included, then shows a line for each one that's playing, and nothing when none is.

**Changed**

- **Device tiles on Home's room card: Auto, Small or Large.** **Small** uses the room panel's small tile in as many columns as fit, so more devices show at once. Pick it from the room card's press-and-hold menu; a saved choice stays as it was.

**Fixed**

- **Pressing the Media page's artwork no longer locks up a touchscreen.** On Android tablets a press could pick up a copy of the image, a system drag that left the whole screen ignoring touches. Pictures and links in PG Dash no longer drag; Home Assistant's own cards work as before.
- **The room card's press-and-hold menu shows Move, Collapse and Hide in their list again**, beside the Device tiles choice.

## 5.1.1 (2027-01-02)

**Changed**

- **Players on Home and in room panels look like the Media page's Active players:** where the player is, what's on and whether it's playing, with round buttons and the Media page's volume slider. Everything they did before still works: tap for the full player, press and hold for its menu, power, Browse media, skip and Volume from. The progress bar and the artist line are no longer shown there; the full player still has them.

## 5.1.0 (2027-01-01)

**Added**

- **A redesigned Media page:** the player you choose, large, beside **Active players**, with **Media Favorites** below. It follows your theme and accent, and lays out for desktops, tablets, portrait displays and phones.
- **Active players** lists what's in use, not every speaker and TV: anything playing, and anything paused or idle for two hours after its last change (going by Home Assistant's own times, so a player paused before the dashboard opened is dated right). **Start Media** adds any player, off ones included, without playing anything; **✕** takes one off the list until it changes, with Undo, and never pauses, stops or ungroups it. Each row has its play or pause and its volume; tap a row to bring it into the large player, press and hold (or right-click) for its full menu.
- **The large player** offers only what the player can do: play, pause, skip and seek, **Remote**, **Source**, **Group**, **Turn on**, **Browse media**, and the volume. A TV Home Assistant gives no remote for says so instead of showing a button that does nothing. **•••** opens the player's full menu, with everything it had before.
- **Media Favorites**, separate from Home's Favorites and shared by every display of the same Home Assistant login: tap **☆** on anything in **Browse media**, or beside an app or input in **Source**. Tap a favorite to choose where it plays; its **•••** menu (or press and hold) has Play on…, Rename, Change artwork, Move and Remove.
- **Play a favorite on several players at once:** only players PG Dash can confirm are offered: where it was saved, the same Sonos or Music Assistant system, a player whose own library has it when checked, or, for an app such as YouTube, a TV whose own source list names it. Speakers that can group play it together; the others each play it on their own, and the picker says so first. If one player fails, the rest still play, and the message names which one failed and why.

**Changed**

- **The TV remote's volume keys follow Volume from:** with a sound bar chosen, − and + and the new **Mute** change the sound bar, as the player's own slider does; while it's off, the TV's own. A player that only steps gets − and +, one that only mutes gets Mute.

**Fixed**

- **The large player's volume stays in its card** on wide screens with the News Feed showing, instead of being cut off at the bottom (the page before 5.1.0).
- **Hide on every display, from a room's panel, goes back to the room** instead of all the way out to Rooms, as the plain Hide already did ([#85](https://github.com/power-geek-tech/pg-dash-next/issues/85)).

## 5.0.2 (2027-01-01)

**Added**

- **Move a tile from its menu by tapping an empty place:** in a tile's press-and-hold menu, the picture of the screen under **Move** now shows each empty place the tile fits in as a button. A tap moves it there without leaving the menu, and the other tiles stay where they are ([#82](https://github.com/power-geek-tech/pg-dash-next/issues/82)).
- **The Timer dialog remembers the last timer picked** on each display, and opens on it next time while it's idle ([#83](https://github.com/power-geek-tech/pg-dash-next/issues/83)).

**Changed**

- **A Room tile's status line names what's open:** with one door or window open, it says its name, such as *Balcony door open · 1 min*, instead of *Door open*. A Small tile keeps the short word when the name is long ([#77](https://github.com/power-geek-tech/pg-dash-next/issues/77)).
- **The list a Room tile's status line opens puts the room first:** *Doors & windows* and *Smoke & leaks* list the room's own under **This room**, then the rest under **Elsewhere in the house** ([#77](https://github.com/power-geek-tech/pg-dash-next/issues/77)).

**Fixed**

- **A room's panel stays open** ([#85](https://github.com/power-geek-tech/pg-dash-next/issues/85)): closing a device's menu or popup opened from a room's panel, with the X or a tap outside, goes back to the room instead of closing everything, and while reordering a room's devices, each minus takes that device off and leaves the room and Reorder open for the next one.
- A name that starts or ends with its room's name and a separator, such as *Living Room | Balcony door*, no longer keeps the separator once the room's name is taken off (*| Balcony door*).

## 5.0.1 (2027-01-01)

**Fixed**

- **A tile's press-and-hold menu:** the **Move** choices sit under their label instead of over it, and on narrow screens **Size** and **Photo** put their choices under the label too ([#82](https://github.com/power-geek-tech/pg-dash-next/issues/82)).
- **Timers hidden in Home Assistant stay hidden:** a `timer` helper whose entity is hidden (entity settings → Visible off) no longer shows in the Timer dialog, among the running timers or in Settings' Timer choice, unless it's the one chosen there ([#83](https://github.com/power-geek-tech/pg-dash-next/issues/83)).
- **A new alarm starts at the time now,** rounded up to the next 5 minutes, instead of 07:00 ([#83](https://github.com/power-geek-tech/pg-dash-next/issues/83)).
- **Shutters on a Room tile's status line:** an open shutter says *Shutter open* with the shutter icon, and blinds, curtains and awnings get their own words; a mix of kinds is still *shades* ([#77](https://github.com/power-geek-tech/pg-dash-next/issues/77)).
- The weather sky no longer rewrites one of its attributes on every frame, which cost the browser a style pass each time ([#81](https://github.com/power-geek-tech/pg-dash-next/issues/81)).

## 5.0.0 (2027-01-01)

A new look for Settings and the press-and-hold menus, a news crawl along the bottom, a performance mode for slower tablets, and a doorbell for any door. Every setting you had carries over. The displays in your home should all be updated to 5.0: a 4.x display that saves its layout puts Home Assistant cards on Classic Home back in one block.

**Added**

- **Settings, redesigned.** Settings is now grouped lists in three parts, *This display*, *Pages & features* and *Tools & support*, each section on a page of its own with sub-pages for the details. An ⓘ beside a setting explains it, **Search settings** finds any of them, and Settings' popups and the Interface lock screen share the same look. It fits a phone, a tablet or a wide screen. Every setting you had is still there, in the same place in its section.
- **The press-and-hold menu, redesigned.** Holding a device, a room or a person opens a grouped Action Menu: a **Favorites** star, a **Color & effects** page for lights, sliders in the device's own units, a menu for the weather, and controls for media players, text and date helpers and a thermostat's history. **Start screensaver** is on the PG button's menu. For administrators, **Every display** makes a change on all of them at once (its name, icon, room, Favorites, what's hidden, a door's type, where volume comes from), with Undo. With Home Assistant 2025.12 or newer it reaches every user's displays, not only your own, and a new icon can be saved in Home Assistant itself.
- **Performance mode** (Settings → This Device → Performance): *Full effects*, *Balanced* or *Low power*, for each device. **Rest when idle** pauses the moving decoration after 5, 10 or 30 minutes without a tap, and the first touch wakes it. Clock Mode and the screen savers never rest.
- **Weather on the clock for Classic Home**: the Time card can show the Outside tile's sky behind the clock, with the temperature, the condition and the day's high and low. Switch it on under Settings → Home Page → Cards on Home → Clock, or from the Time card's press-and-hold menu.
- **A status line on Room tiles** ([#77](https://github.com/power-geek-tech/pg-dash-next/issues/77)): on Tile Home, **This tile → Top line** can show what needs attention in the room in the temperature's place, most urgent first: an alarm, open doors and windows and for how long, a safety sensor that isn't answering, heating or cooling running, what's playing. *Automatic* shows it when there is something, else the temperature. A tap opens what it's about. Existing tiles stay as they are; new Room tiles start on Automatic.
- **Power Geek Tech in Settings → About**: a link to [powergeektech.net](https://powergeektech.net), for PG Dash, its sister projects and ways to support them.
- **A custom doorbell**: no smart doorbell? In **Settings → Security → Doorbell**, **Custom doorbell** turns a contact (a button wired to a Shelly or other contact input, or the door itself), a motion sensor or a button into the doorbell. It rings when the sensor turns on, or on each press, and shows the camera you choose for it (or one found on the same device or in its room), with the doorbell's buttons under it. It works beside a smart doorbell too, for a second door. With a smart doorbell found, **Rings from** starts at *Automatic*, with the doorbell's name, so it's clear the doorbell still rings.
- **The clock tile's background and digits, your choice** ([#76](https://github.com/power-geek-tech/pg-dash-next/issues/76)): on Tile Home, hold the clock and **This tile** now has **Background**: *Sky* (the light outside, as before), *Night* (the night sky with the moon and stars at any hour, so a dark dashboard stays dark) or *Plain* (the same surface as the other tiles). **Digits** can be *Automatic*, *White* or *Black*, and the color applies to the dials too. With *Weather on the clock*, *Night* shows the weather's night sky and *Plain* keeps only the temperature in the corner. Each clock tile keeps its own choice. Clocks you already have stay exactly as they were, and the interface lock keeps the choice in place.
- **PG News Feed**: the calendar ticker grows into a household news crawl along the bottom of the dashboard, with the time and date, the weather, open doors and unlocked locks, upcoming events, today's chores, devices you choose, live scores and headlines from news feeds Home Assistant reads, with the PG mark between items. Tap an item for its details; hold it to remove it from the dashboard (nothing changes in Home Assistant). On for every display (not on phones or Mini displays); a display that had the ticker keeps its calendars. Settings → Layout & Pages → News Feed.

**Changed**

- **Smoother on every display.** The animated themes now move with the graphics chip instead of repainting the screen: on a desktop, Tile Home with Dead End '77 and the News Feed uses about a third less processor time, and on a slower tablet Dead End '77 spends up to nine tenths less time painting. The weather sky draws only when it changes, the equalizer hops instead of sliding, and Christmas's snow falls as one picture.
- **The demo house has real photos**: every room, the family, a dozen lights, fans and shades, the thermostat, the washer and the electric car show photos of one modern home and its family (Unsplash stock photos and Power Geek Technologies' own family portraits, credited in `demo/photos/CREDITS.md`) in place of the drawings, about 0.6 MB in all. Demo only: PG Dash ships none of them, and `photos=0` still shows the demo without.
- **Settings wears the PG Dash logo**: the PG mark at the top of Settings and the lock screen is now PG Dash's own yellow-on-dark logo, the same as the powergeektech.net icon, in place of the blue square. The PG button and the PG marks in the News Feed wear it too, in every theme.
- **Around the house agrees with the Alerts, Security and Media pages** ([#73](https://github.com/power-geek-tech/pg-dash-next/issues/73), with alextuncu's [PR #74](https://github.com/power-geek-tech/pg-dash-next/pull/74)): a smoke, CO or leak sensor that isn't answering is now a security problem, so Home and Security no longer say *All secure* while it's out. Alerts from the Alerts page show beside *All secure* instead of in its place, with a new setting, Home Page → Around the house → *Alerts in the security summary*: Off, Safety sensors only (the default) or All alerts. Several players playing are one line that opens *Playing now*, where each one opens. On Tiles, the Around the house tile counts as the pages do and opens a popup with Classic's lines and a line per player. On a phone, past three items the rest fold into one line that opens *Needs attention*; alarms always keep their own row.
- **Each Home Assistant card is its own card on Classic Home** ([#52](https://github.com/power-geek-tech/pg-dash-next/issues/52)): in Arrange Home each one drags on its own, to any column, between PG Dash's cards. **Move** and **Hide from Home Screen** in its menu affect only that card, and Settings → Home Page has a switch for each. Your layout stays exactly as it was until you move something. The cards also keep running when a card above them appears or goes away (Sports on game day, for one) instead of starting over.

**Fixed**

- **Light groups count as lights** ([#80](https://github.com/power-geek-tech/pg-dash-next/issues/80)): a light group whose bulbs aren't in any room now counts in its room's lights, *lights on* and the Room and Lights on tiles. A group whose bulbs are in a room still counts them instead, so nothing counts twice.
- **Check this display lists everything that's gone** ([#72](https://github.com/power-geek-tech/pg-dash-next/issues/72)), in a list that scrolls, instead of stopping at *and N more*; **Remove missing** and Done stay in view.
- **Home's washer and dryer rows open their status again.** A tap on one showed nothing since 4.0.0.
- **Setup's *Sync with another display* says when each display was last used**, as Manage displays does.
- **Reolink doorbells ring**: a Reolink doorbell's *Visitor* sensor has no doorbell type in Home Assistant, so PG Dash didn't find it. It's found by itself now, the same way Arlo's *Ding* is (4.0.3).
- **Popups no longer stay up for good**: a room's popup, the Action Menu or any other popup nobody has touched for a minute now closes by itself, even with *Return to the default page* off, and one left open closes when a screen saver starts (PG Dash's own or Kiosk Satellite's), so it's not still there when the screen saver ends. A camera's live view and a Home Assistant page in a popup wait for the screen saver or the return to the default page; a popup you've started typing in is never closed. The minute is a new setting, **Close popups** in Layout & Pages, beside *Return to the default page*: 30 seconds, 1, 2 or 5 minutes, or Off.
- **Settings: Gray when the lights are off** no longer has a stray line down its left side on the Home Page.
- **Settings: the ⓘ help notes** open with the same breathing room as the rest of Settings, and the ⓘ no longer shifts sideways when you tap it.
- **Manage displays says *Last used:* before each display's date**, and that date now means someone really used it: a tap, a key or a scroll on one of its devices. A tablet left on, the screensaver or a change made from another display no longer counts. Displays nobody has touched since this update say *Last used: not recorded yet*, on the Displays page and in its popup alike.

## 4.0.4 (2026-12-31)

**Changed**

- **Displays no longer reload by themselves after an update.** Once Home Assistant has installed a new version, a display that's still running the old one now shows *PG Dash … is installed. Reload to use it.* with a **Reload** button, and switches over only when someone taps it. Before, it reloaded the whole page on its own once it had sat untouched for a minute or was in Clock Mode. The display you pressed **Update now** on still reloads straight away, since that's what you asked for.

**Fixed**

- **Entity values are always shown as plain text.** The unit of an air-quality sensor (on the Climate page and in sensor history) and the climate modes a car reports were put on the page as they came from Home Assistant. Any markup in them is now shown as text and never run.

Thanks to the Home Assistant Marketplace review ([hacs/default#16361](https://github.com/hacs/default/pull/16361)) for catching both.

## 4.0.3 (2026-12-31)

**Fixed**

- **Arlo doorbells set up with the Aarlo custom integration now ring.** Their *Ding* sensor has no doorbell type in Home Assistant, so PG Dash never saw it as a doorbell and the doorbell popup didn't open. PG Dash now finds it by what the integration reports rather than by its name, so it works however it's named and in any language. Its motion and sound sensors still don't count (#70, thanks @GobraKi).
- **Shutters look like shutters on the Security page.** Roller shutters showed the blinds icon; they now have their own, in Security's Shutters card, Settings' Shutters list and the *Closing…* message (#62, thanks @cinedrone).

**Added**

- **Close all for shutters on the Security page.** When two or more shutters are open, *Close all* under the Shutters list closes every one in a single tap. Like the rest of the Security page, it only ever closes (#62, thanks @cinedrone).
- **The room card on Classic Home folds away** like Home's other cards, with the same chevron, or *Collapse* in its card menu. Folded, it keeps the room's name, its readings and *All off*, and the cards below move up. Each display remembers it. In the Compact and Mini layouts the room card is the whole column, so it stays open there.

## 4.0.2 (2026-12-30)

**Fixed**

- **Displays no longer get stuck on the old version after an update.** A display could reload a moment too early, while Home Assistant was still finishing the update, start the old version again and then stay on it until someone refreshed it by hand. Now it waits for the update to finish, reloads onto the new version, and if a reload ever doesn't take, it tries again within half an hour instead of giving up. This works from the next update after 4.0.2: displays still on 4.0.1 update to 4.0.2 the old way, so one of them may still need **Settings → Backup & Reset → Refresh the dashboard** this time.
- **Check this display no longer calls the display you're using old and unused.** It listed the display in use under *old displays nobody uses*, which could have led someone to delete it. Only displays no device uses are listed now ([#78](https://github.com/power-geek-tech/pg-dash-next/issues/78), thanks @dalmax61 for the report and @alextuncu for the fix).

## 4.0.1 (2026-12-29)

**Fixed**

- **Shutters on the Security page collapse again.** Tapping the Shutters heading now folds the group away like the others, and it stays folded (#62, thanks @cinedrone).
- **Manage displays reads properly.** The note at the bottom is one clear paragraph instead of words scattered across the line, and says more plainly how to make several devices look the same. On phones, *Manage displays* and *Copy setup link* sit under their text in Settings → This Device (#71, thanks @GobraKi for the report and @alextuncu for the fix).

## 4.0.0 (2026-12-28)

3.15.0 was never released on its own: its changes are part of 4.0.0.

**Added**

- **Doorbell popup.** When the doorbell rings, its camera shows over whatever the display is on, with who rang and **Keep open**. It goes back after 15 seconds to 2 minutes, and another ring starts the time again. It finds the doorbell's camera by itself (its own, else one in its room), or you choose one. Up to 4 buttons under the camera, such as a lock, the gate or the porch light: a lock asks first, and a garage door or gate never moves on a tap. Clock Mode closes for it, and Kiosk Satellite's screen saver steps aside. Settings → Security → Doorbell, with **Try it**. It's on for tablets set up from now on and off on displays you already have. Nothing to add in Home Assistant. The idea came from Habib Home and Dwain's Dashboard.
- **Check this display** (Settings → Backup & Reset) finds:
  - settings that point at devices or rooms Home Assistant no longer has (**Remove missing**);
  - cards whose custom card isn't installed;
  - a theme that couldn't load;
  - changes not reaching Home Assistant;
  - old displays nobody uses;
  - locks and garages that open with one tap.
- **Manage displays and setup links** (This Device → Displays): rename your displays, delete old ones no device uses, or copy a link that offers a display to a new browser.
- **Shutters** on the Security page, each with how far it's open, and in Protect This House, which only ever closes them and only the ones you tick ([#62](https://github.com/power-geek-tech/pg-dash-next/issues/62)).
- **Weather on the clock** (Tile Home, hold the clock tile): the Outside tile's sky behind the time, with the temperature in its corner. On for displays set up from now on; turn it on or off for each clock tile.
- **Device tile size per room** on Classic Home (hold the room card): Auto, Compact or Standard.
- **Rename in Home Assistant**, for administrators: the Rename popup can write the new name into Home Assistant, after asking.
- **Scripts in their rooms.** Scripts, helper buttons and toggles that Home Assistant puts in a room now show in that room, as buttons beside its scenes: tap to run, and a toggle shows when it's on. Each can be renamed, reordered or hidden like a scene, and **Find a Device** can put one in a room that has none (**Add to a room**), not only on Home.
- **Back in popups.** A popup opened from another one, such as a player's **Browse media** or a light opened from its room, has a **Back** button at the top left that returns to the one before. The **X** and a tap outside close them all.
- **Ask before switching, for lights and fans.** Hold a light or fan (or open its popup) and turn on **Ask before switching**: a tap, a room's toggle, a Tile Home tile, a slider, a level, a color or a speed all ask *Are you sure?* first. After a yes, its popup works freely until it closes. **All off** doesn't ask.
- **Details for a bug report.** Settings → About → **Copy details** shows, then copies, what a bug report needs: the versions, the browser, the screen and layout, the pages switched on, how many of each kind of entity, and the last errors PG Dash caught. Names, entity IDs, web and IP addresses and tokens are taken out, and nothing is sent anywhere.
- **Turn on a TV that can't turn itself on.** A TV such as a Samsung Frame, with no way to turn on in its own integration, now gets **Turn on** when Home Assistant has another way: another player or a power switch on the same device, or the **Wake on LAN** integration with the TV's network address. See the [FAQ](docs/FAQ.md).
- **Find a Device, tidier and wider.** It fills the Settings page on a computer or tablet, and each result is a compact row: the name and entity ID, then what it is and where it shows, several across on a wide screen. Press and hold a result to see its full entity ID, and tap it to copy.

**Changed**

- **Shortcuts are now Favorites**, everywhere: Home's card and tile, the Climate page's and a camera's, the press-and-hold menus, Find a Device and Settings. Nothing about them changes but the name.
- A media tile's press-and-hold menu says **Change media player**, as Classic Home's does.
- The guides say **Settings → Marketplace** where they used to mention HACS.
- **Settings → Family is tidier** on laptops and tablets: four cards in reading order, with to-do lists and chores together, and the coin flip sounds beside who's using the display.
- **Settings → Announcements:** quiet hours is now a real on/off switch (HA-nnounce's own), and the rows that only showed HA-nnounce's settings are gone; administrators still open its options from there. A voice's play button reads its sample **on this display**, so no speaker needs to be ticked.
- **New displays start with room photos on** (with Round device tiles and names on photos), **Airing tips on**, and Tile Home's **Compact** tile size. Setup's photo questions start on these answers. Displays you already have don't change.

**Fixed**

- A Tile Home screen drew its tiles without their own settings, so turning off a Room tile's temperature and humidity had no effect.
- **The keyboard no longer covers Rename** on a phone: a popup with a text box moves up above the keyboard, and on a tablet it centers in the space the keyboard leaves.
- **Press-and-hold menus show the right icon.** A speaker with "clock" in its name showed a lock; every camera now shows the camera icon, whatever it's called.
- **Tile Home's Favorites tile shows names again**, beside each icon.
- **Screen resolution on a computer:** choosing Small or Medium in This Device no longer shrinks a 2K or 4K screen (the text size follows the real screen), and 2K and 4K screens no longer get the extra-roomy spacing that crowded them.
- **A thermostat named after its device keeps its name.** A Cielo Home unit called *Gym HVAC* in the Gym showed only *HVAC* (or *Gym*); it shows *Gym HVAC* now.

## 3.14.0 (2026-12-28)

**Added**

- **Skip a tablet alarm's next ring.** The Alarms popup (tap the time, then Alarm) now lists every Kiosk Satellite tablet's own alarms, one group per tablet, with this tablet first. **Skip next** skips that alarm's next ring and no other, so three alarms 15 minutes apart can each be skipped on their own. A repeating alarm rings again on its next day; a one-time alarm turns off. A skipped one reads *Skipping Tue · next Wed*. It works from any display and any login, through the tablet's own `alarm_list` and `alarm_skip` actions, which Kiosk Satellite adds to Home Assistant when **Expose kiosk entities** is on (its *Settings > ESPHome*). There's no undo from PG Dash: turning the alarm off and on in Kiosk Satellite brings the ring back.
- **Home Assistant cards on Compact and Mini** ([#54](https://github.com/power-geek-tech/pg-dash-next/issues/54), [#55](https://github.com/power-geek-tech/pg-dash-next/issues/55)): the note at the foot of Shortcuts is now a button, *2 Home Assistant cards · Show*, that opens them in a popup. On a Compact screen at least 850 px tall, such as a browser window at half width, they sit under the room card instead, which then takes only the height its devices need. Wall tablets keep their Compact Home as it was.

**Changed**

- **Settings → About** starts with **Software update**. The Dashboard Tutorial moved down, right above Support PG Dash.

**Fixed**

- **A car stuck on *Starting…*.** The check that waits for a car to start or stop now runs on its own, so it no longer stalls after the card is reloaded or while something is being dragged. Tap *Starting…* or *Stopping…* to stop waiting.
- **The Alarms popup on a Kiosk Satellite tablet:** *This tablet's own alarms* fills its row, with its arrow at the right edge. Alarm times no longer wrap onto two lines.
- Room activity can no longer stop on a state Home Assistant sends without its id.

## 3.13.0 (2026-12-27)

**Added**

- **Sensor tiles for any reading.** Any sensor, binary sensor or number can be a tile on Tiles Home (**Add a tile → Sensors**) or a shortcut on Classic Home (**Add shortcuts → Sensors**). It shows the value and unit Home Assistant reports, and lights up while a binary sensor is on. A tap opens Home Assistant's popup, with its history, and holding it gives the usual menu. Sensors that already have their own tile, such as doors and a room's temperature, keep it, and sensors hidden in Home Assistant or on that display aren't offered.
- **Choose a washer's or dryer's sensors by hand** ([#58](https://github.com/power-geek-tech/pg-dash-next/issues/58)): *Settings → Rooms → Washers & dryers* lists the ones PG Dash found. Tap one to choose what it is (washer or dryer), its status sensor and its time-left sensor, or none. **Add** finds an appliance PG Dash missed: pick its device, then its status sensor. These choices are per display and go out with its settings export. If a chosen sensor leaves Home Assistant, PG Dash goes back to its own guess. *Use what PG Dash finds* clears the choices.

## 3.12.3 (2026-12-27)

**Changed**

- **Calendars that can't be changed say so** ([#15](https://github.com/power-geek-tech/pg-dash-next/issues/15)): the Calendar page's **+** and an event's **Edit** and **Delete** show only when Home Assistant lets PG Dash do that with the calendar, and its integration decides. Holiday, pickup and sports calendars only show events, and so does a calendar added from a subscription link. Home Assistant's CalDAV calendars (iCloud, for example) take new events but can't change or delete them. When those controls were missing there was no reason given, so it looked like a bug, in Safari or anywhere else. Now an event's popup says when its calendar can't be changed, and the **Calendars** list marks each calendar that can't take new events **View only**.

## 3.12.2 (2026-12-27)

**Fixed**

- **A garage door's Close on Tile Home** ([#64](https://github.com/power-geek-tech/pg-dash-next/issues/64)): the **Close** on an open garage door's tile did nothing, so it took a tap on the tile and then Close. It closes the door now. Other buttons inside a tile work the same way.

**Changed**

- **Garage doors and gates in one tap less** ([#60](https://github.com/power-geek-tech/pg-dash-next/issues/60)): a tap on a closed one goes straight to *Open Garage Door? Are you sure?*, as a lock does, and a tap on an open one closes it, as its Close button does. That happens only when opening asks first anyway (**Confirm sensitive security actions**, or **Ask before opening** for that door). Otherwise a tap opens its popup, as before, so a tap never opens a door without asking. Press and hold for the full popup.
- **Room activity's grouped lines open** ([#57](https://github.com/power-geek-tech/pg-dash-next/issues/57)): tap a line such as *Motion · 8 changes* to see each reading in it, with its time, and tap again to fold it. No need to search for the sensor and turn off Group repeats.

## 3.12.1 (2026-12-27)

**Fixed**

- **Group repeats in Room activity** ([#57](https://github.com/power-geek-tech/pg-dash-next/issues/57)): it only folded a sensor's readings that came one right after another, and in a busy room something else nearly always happens in between, so it seemed to do nothing. Now all of a sensor's readings on one day fold into one line (*14 changes · last warmed to 70°*), wherever they fall. Anything someone switched still keeps its own line.
- **Garage doors and gates** ([#60](https://github.com/power-geek-tech/pg-dash-next/issues/60)): their popup now has **Add a photo**, as other devices do. It also says how opening is guarded. With **Settings → Security → Confirm sensitive security actions** on, it says *Open asks first*, as every garage door, gate and door already did. With it off, **Ask before opening** (in the popup and the hold menu) makes this one ask on this display anyway. A tap on their tile still never opens them.
- **The phone Dock's scroll bar** ([#61](https://github.com/power-geek-tech/pg-dash-next/issues/61)): the little bar above a scrolling Dock ran only across its middle, so even at the end it looked stuck halfway. It now runs the Dock's width, and settles where a swipe ends. The Dock's swipe itself is unchanged.
- **A Media tile's background** ([#53](https://github.com/power-geek-tech/pg-dash-next/issues/53)): the faint music note showed only while something with a cover was playing, and a TV showed as one only if it had "TV" in its name. Now Wide and Large tiles always have it, and a TV is told by what Home Assistant says it is (or a name like Shield, Roku or Chromecast), as in the media popup. Some integrations don't say, so a TV can still show the note.

## 3.12.0 (2026-12-27)

Dehumidifiers and robot vacuums join their rooms, Room activity gets a search, any device can wear the icon you pick, and a kid's display shows their own chores. Almost all of it comes from @dalmax61 and @GobraKi.

**New**

- **Dehumidifiers, humidifiers and robot vacuums in Rooms** ([#56](https://github.com/power-geek-tech/pg-dash-next/issues/56)): each shows in its room's popup under **Appliances**, saying what it's doing (*Drying · 58% now*, *Tank full*, *Cleaning · 80%*, *Docked · 100%*). A tap opens its own popup. A dehumidifier's has the humidity now, its target with − and +, its modes and **Turn on/off**. A vacuum's has its battery, its suction, and **Start**, **Pause**, **Dock** and **Locate**, as far as the vacuum allows. All off never touches either. A vacuum out cleaning shows on its room's line, and either can be a tile on Tile Home (*Humidifier or vacuum*). A vacuum's battery is read from its battery sensor, which is where Home Assistant puts it now. Put one on Home's room card, or in another room, with **Move to another room** in its hold menu.
- **Searching Room activity** ([#57](https://github.com/power-geek-tech/pg-dash-next/issues/57)): a search box (a device, what happened, or who did it), **Everything / Controls / Sensors**, a choice of who or which automation did it, and **Group repeats**, which folds three or more readings in a row from one sensor into one line (*14 changes · last warmed to 70°*). Anything someone switched keeps its own line, with their name. The filters work on what's already loaded and reset when the popup closes.
- **Change icon**: press and hold a light, switch, fan, shade or other device (or open a light's, fan's or shade's popup) and choose **Change icon**. Pick one of PG Dash's line icons, or, inside Home Assistant, type one of its own (`mdi:lamp`). The choice is for this display only, it goes into Export settings, and **Default** puts back the usual icon. A device photo still shows in place of the icon.
- **A kid's own chores on their Home**: on a display whose Primary user is set to a person (or a phone signed in as one), Home's Today's chores card and the Tiles chores tile show that person's chores and Anyone's, titled with their name (*Mia's chores*). **Show everyone's chores** in the card's hold menu, or **Settings → Family → Chores → Everyone's chores on Home**, shows everyone's again. The Family page always shows everyone.

**Fixed**

- **The mouse wheel scrolls over cards** ([#54](https://github.com/power-geek-tech/pg-dash-next/issues/54)): in Chrome on a computer, the wheel only scrolled Home in the narrow gaps between cards, so cards below the bottom of the window could be out of reach. Chrome won't let the wheel pass through a box that can scroll by itself, even one with nothing to scroll, and Home's columns and several cards were such boxes. With a mouse, the wheel now carries on to the page. Touch screens and popups are unchanged.
- **Home Assistant cards on Compact and Mini** ([#55](https://github.com/power-geek-tech/pg-dash-next/issues/55)): those layouts have no room for them, and they disappeared without a word, for example when the Home Assistant sidebar opened on a tablet. Now the Shortcuts card ends with a line such as *2 Home Assistant cards not shown in Compact*, which opens Layout & Pages. No update between 3.7.5 and 3.10.1 hides Home cards; a test now checks that a display saved by 3.7.5 keeps them shown.
- **Washers and dryers in any language** ([#58](https://github.com/power-geek-tech/pg-dash-next/issues/58)): an LG ThinQ washer named in Italian (*Lavatrice*, *Stato attuale*) wasn't recognized, so only its Power switch showed. Washers and dryers are now found by what their sensors are (LG ThinQ, SmartThings, Home Connect), whatever their names. A running one also shows on its room, so the room no longer says *Everything is off* in the middle of a wash.
- **The Month tile fills a Large tile** ([#59](https://github.com/power-geek-tech/pg-dash-next/issues/59)): it drew a shrunken calendar at the bottom of the tile. Now the days grow to fill it.
- **A Media tile's cover isn't stretched** ([#53](https://github.com/power-geek-tech/pg-dash-next/issues/53)): only a Small tile has the soft cover behind it, cropped rather than stretched. Wide and Large tiles, which already show the cover, get a faint music note (or a TV) behind them instead.
- **The Calendar page in Safari with many calendars** ([#15](https://github.com/power-geek-tech/pg-dash-next/issues/15)): the row of calendar chips widened the whole page, so Saturday and Day / Week / Month went off the right side of a MacBook's screen. The row can't widen the page any more, and with more than four calendars it's one **Calendars** button (*Calendars · 7 of 9*) that opens a list with a switch for each, and **Show all**. As before, it's for this page only.
- **A phone's Home** could break when Today's chores or a to-do list was shown on it again.
- **Locks, doors and windows in a Custom Home room respond to a tap again**: a lock asks before it unlocks (or locks), and a door or window opens its history. A washer or dryer with no Power switch, in its room's popup, opens its status in Home Assistant. Each of these did nothing when tapped.

## 3.11.1 (2026-12-27)

**Fixed**

- **The Dock's swipe on a phone** works as it did before 3.11.0. 3.11.0's glide broke it, so it's gone.

## 3.11.0 (2026-12-27)

Settings gets more room, the page buttons get their proper name, and the Dock's swipe gets some finesse.

**Changed**

- **Shorter explanations in Settings**: the notes under each setting are quick shorthand now instead of full sentences, with the point and every safety warning kept. Interface lock still says it isn't security, and Protect This House still says it always asks first.
- **Settings uses the space it has**: on a big screen the open section's cards sit in two columns instead of one narrow one. Screens under about 820 px tall (Mini included) get a smaller heading, tighter rows and cards. On a phone, a switch or a small button sits beside its setting's name instead of under it. Home Page's style, room photos and layout share one card.
- **The Dock**: the row of page buttons is called the Dock everywhere now. Settings → Layout & Pages has **Dock position, upright**, **Dock position, landscape** and **Scrolling dock**.
- **The Dock's swipe on a phone**: it used to stop dead when you let go. Now it glides on a little and eases onto a button. A hard swipe carries it at most about three buttons, never to the far end.
- **Settings → About → Software update**: *Open in Home Assistant* is now **Review Changes** (it does the same thing), the switch is **Update notice on Home Page**, and *Look again* is gone, since it did what **Check now** does.
- **Settings → About → Help**: just **Dashboard Tutorial** and **Start**.
- **Power Geek Tech on GitHub**: the three buttons sit beside the description on tablets and computers, and on one line on a phone.
- **Support PG Dash**: Ko-fi and Patreon buttons in their own colors and logos, centered. They're drawn in the card, so they load even where outside pictures can't.

## 3.10.2 (2026-12-27)

A small one, and it's almost entirely @cinedrone's. Three days after 3.9.0 shipped, they were back with a follow-up on each of their issues: what worked, what broke, and in one case a regression narrowed down to the version range where it started. Thank you, @cinedrone. #48 had stopped working in every browser, not just Chrome; #47's graph had shrunk to a strip; and #50 was missing toggles. All three are fixed below. Thanks too to @GobraKi for the Safari screenshots on #15, which are why the Calendar was checked again at a MacBook's size.

If PG Dash is running on a screen in your home, thank you for giving it the spot. And if you'd like to help it keep improving, Settings → About has links to [Ko-fi](https://ko-fi.com/powergeektech) and [Patreon](https://www.patreon.com/c/powergeektech). Only if you want to. A bug report like these does just as much.

**Fixed**

- **Save file works again** ([#48](https://github.com/power-geek-tech/pg-dash-next/issues/48)): since 3.9.0, **Export settings → Save file** did nothing in any browser, over http:// or https://, and didn't even say *Saving*. A name in 3.9.0's tile-photo code hid the browser's own web-address tools from the rest of PG Dash. That also stopped theme files from loading from their usual place. Fixed, and a test now stops it from happening again.
- **The Energy tile's graph reaches the bottom** ([#47](https://github.com/power-geek-tech/pg-dash-next/issues/47)): 3.9.0's *6 h · Peak … Now* line pushed the graph up into a thin strip, which flattened its peaks. The graph fills the bottom of the tile again, at its full height, with the span and peak written over it.
- **Photos for toggle helpers and buttons** ([#50](https://github.com/power-geek-tech/pg-dash-next/issues/50)): a toggle (`input_boolean`) or a button now takes a photo like a script or a switch, from its hold menu or with **Photo** (Default, Off, Custom) and **Framing** in a tile's menu on Tile Home. A toggle's photo is gray while it's off and full while it's on. Scene, script and switch tiles get that **Photo** row too.

**For maintainers**

- A reporter's comment on their own closed issue now reopens it (`.github/workflows/reopen.yml`), since only maintainers can reopen an issue they closed.

## 3.10.1 (2026-12-27)

This one is light on code and heavy on gratitude. A lot of what PG Dash does well today started as someone on GitHub taking a minute to say *this isn't right*, and a few of you have never had a proper thank-you for it. Overdue, so here goes.

- **@GobraKi**, you've been sending reports since the first week, and they've shaped more of PG Dash than you'd guess: cameras cut off past the fifth one (#3), dock icons on a phone that jumped back after you moved them (#6), the page sliding under Home Assistant's header (#7), the calendar running off the bottom of the screen (#15), washers and dryers showing the wrong state (#16), the lag on Home that led to smoother popups (#17), and the sidebar you can now hide (#18). More recently, Select several in Find a Device (#39), the Close button that stays in reach on long popups (#41) and photos on thermostat and laundry tiles (#43) were yours too.
- **@dalmax61**, #23 fixed four things in one go: a thermostat's setpoint that disappeared when it was off, names typed with a room in them, air-quality sensors in their rooms, and Home Assistant cards in Arrange Home. And #12 is why Setup now offers to tidy up a device's old displays when it syncs with another.
- **@omecabs**, you opened issue #1, the very first one, and #2 is the reason the Custom screen saver can play a video.
- **@jssaylor**, #13 asked for washers and dryers. They now show what the cycle is doing and when it'll finish, and a finished load waits on Home until someone taps **Got it**.

To @dalmax61 (Italian), @Exerqtor (Norwegian), @pservais (Dutch) and @cinedrone (Greek): your language requests haven't been forgotten. They're on the roadmap.

If PG Dash has earned its place on your wall and you'd like to give something back, there's now a spot for that at the very bottom of Settings → About, with links to Ko-fi and Patreon. It's never expected. Using PG Dash and telling us what breaks helps just as much.

**New and changed**

- **Support PG Dash** at the very bottom of Settings → About: a short thank-you, with links to [Ko-fi](https://ko-fi.com/powergeektech) and [Patreon](https://www.patreon.com/c/powergeektech) for anyone who'd like to help keep PG Dash going.
- **Power Geek Tech on GitHub** in About is now one tidy card: *PG Dash on GitHub*, with three buttons side by side: **Open on GitHub**, **Report a bug** and **Other Apps**, which opens Power Geek Tech's other projects.

**Fixed**

- **The player popup fits the screen:** since 3.10.0's centered Now playing look, tapping a speaker or TV on a tablet's Home opened a popup taller than the screen, so you had to scroll to reach the volume. The artwork now takes whatever height is left once the title, buttons, position, controls and volume are in place: smaller on a short screen, larger on a tall one. The popup fills the screen and never scrolls, on every layout. Mini keeps its artwork beside the title, as before.

## 3.10.0 (2026-12-27)

A round of polish from living with PG Dash on real screens: a new Now playing look for the large player, a choice of icons for the Rooms page, plainer names on Home, and popups that sit still. Thank you to everyone who has tried PG Dash and said what felt off; nobody reported these on GitHub this time, but issues and ideas are always welcome there, and Settings → About now links straight to a new one.

**New and changed**

- **A centered Now playing look:** the Media page's large player, and the popup for a speaker or TV, now put the artwork on top, large, with the title, the buttons, the position bar, the controls and the volume centered under it, like the Now playing screens of music apps. On a phone the artwork fills the card's width. On Mini displays the artwork stays beside the title, so the controls still fit on the screen. Home's small player rows are unchanged.
- **Rooms: no door badge on photos, and a choice of icons:** a photo room tile no longer puts an open door in its top-left corner, since the line under the name already says *Door open*. And **Settings → Rooms → Room line** now offers **Icons** as well as **Text** (still the default): every room tile then shows what's on and open as small icons with a count, such as a bulb and *3* for three lights on, a door for a door open (red or amber, as before), a fan, a plug for switches, a speaker while playing, a warning for offline and the airing tip's icon. With everything off, the line is empty.
- **PG Dash on GitHub, from About:** Settings → About now ends with a card that opens the PG Dash repository, and *Found a bug? Let us know*, which goes straight to a new issue on GitHub.
- **Speakers & TVs is now Media on Home:** Home's card for this display's speakers and TVs is called **Media**, the same as the Media page, on every layout. Its press-and-hold menu says **Choose media players** and **Move media players**. The Media page's own list of speakers and TVs keeps its name.
- **Up next is now Calendar on Home:** Home's card with the next events, its tile and its popup are called **Calendar**, like the Calendar page. In Settings → Calendar, *Date in Up next* is now **Date on Home**, and the ticker's *Same as Up next* is **Same as Home**. Nothing else about the card changes.
- **No + on a phone's Media card:** on a phone's Home, the Media card's title line no longer has a **+**. To add another speaker or TV, press and hold the card and choose **Add a media player**. Tablets and wall displays keep the **+**.

**Fixed**

- **Popups keep their size:** a room's popup grew when a light came on, because the room's name (on a phone, a long one) had to make room for **All off**. The space for All off is now kept while everything is off, with nothing shown in it, so the popup stays put. A light's popup no longer jumps from Color to White when the light turns off, a small room tile is the same height on and off, and while any popup is open it doesn't get shorter as things in it turn off. Tapping a tab or *Show offline* still resizes it.
- **Browse goes back to the player:** picking an app, a channel or a song in a player's **Browse** closed every popup, so from a room you landed back on the Rooms page. It now goes back one step, to the player it was opened from, and from there to the room, the same as the close button. Opened from the Media page or a press-and-hold menu, Browse just closes.
- **Photo room tiles without names:** on the Rooms page, with *Names on photos* off (or a room's own name hidden), what's on in the room (lights on, a fan, a door open) moved up to the top of the picture. It now stays at the bottom, where it sits with the name shown.
- **Entity IDs in Home's Lights on and Locks & garage:** holding a light in the *Lights on* popup, or a lock or garage door in *Locks & garage*, now shows its entity ID at the bottom of the menu, like every other press-and-hold menu (with Settings → *Show entity IDs in menus* on). Tap it to copy.

## 3.9.1 (2026-12-26)

Thank you to **@Gregdownes** for #52, with the smaller step that solved most of it.

- **Home Assistant cards in your order on Home** ([#52](https://github.com/power-geek-tech/pg-dash-next/issues/52)): on Classic Home and on phones, the Home Assistant cards you add stayed in the order you added them. Each card's menu (hold its name, or its ⋯) now has **Move up** and **Move down**, as on a page of cards, and, with two or more, **Move Home Assistant cards**: drag them into order by the grip on each name, then tap **Done**. **Move** still places them all, as one card, in Arrange Home. Placing each card on its own, in different columns, is on the roadmap.

## 3.9.0 (2026-12-26)

Thank you to **@cinedrone**, who reported issues #44 to #50 with screenshots, and tracked down the causes of #45 (the `effect` attribute) and #48 (plain http://). And thanks to a friend of the project with a Trane system, whose two thermostats both said *NativeZone*.

- **One Tiles layout for every window size** ([#46](https://github.com/power-geek-tech/pg-dash-next/issues/46)): Tile Home kept a separate layout for each window size, so making a window smaller could show tiles you never chose, and Settings showed only one of them. **Settings → Home Page → Layouts** now says which size this window is, and which other sizes have a layout of their own. **Same at every size** keeps what this window shows as the one layout, and the tiles move to fit a smaller or larger window. **Each size its own** works as before. New displays, and displays with only one layout saved, use one layout. A display whose sizes already have different layouts keeps them until you choose Same at every size.
- **Drag a tile to another screen** ([#49](https://github.com/power-geek-tech/pg-dash-next/issues/49)): while arranging Tile Home, the screens' names (or dots) sit above the arranging bar, with a **+** after them. Drag a tile onto a screen's name to move it there, or onto **+** to start a new screen with it. It keeps its size and its settings. **Move → To <screen>** in the tile's menu still works too.
- **A tile's own photo and framing** ([#50](https://github.com/power-geek-tech/pg-dash-next/issues/50)): a tile on Tile Home that can show a picture (a room, thermostat, reading, device or shortcut) has **Photo** in its menu: **Default** follows the display's settings, **Off** shows the tile plain, and **Custom** (administrators) uploads a picture for that tile alone. With a picture, **Framing** shows it with nine spots: tap the part to keep in view, such as the sofa rather than the TV. Each tile keeps its own, so the same room's photo can be framed differently on two tiles.
- **A room's reading from the weather, or none** ([#44](https://github.com/power-geek-tech/pg-dash-next/issues/44)): the temperature and humidity picker for a room (Settings → Rooms → a room) now lists the weather services, for a patio or porch, and **None**, for a room whose only sensors would mislead. None leaves out that reading for the room on this display. A weather service with no reading at the moment leaves the room automatic until it's back.
- **The Energy tile's graph says what it shows** ([#47](https://github.com/power-geek-tech/pg-dash-next/issues/47)): Wide and Large Energy tiles now show the span and the peak under the graph, such as *6 h · Peak 2.91 kW … Now*, as the Classic card does. Large tiles also show the average and the lowest.
- **Thermostats named for their rooms:** some systems call every thermostat zone the same thing, such as *NativeZone*, so the Climate page showed two thermostats with that name. A thermostat that Home Assistant names only *NativeZone*, *Zone*, *Zone 1* or *HVAC*, or the room plus one of those (such as *Living Room NativeZone*), now takes its room's name, as one named *Thermostat* already did. So do two or more thermostats that share a name, each one that has a room. A name you give a thermostat on the display still wins.
- **Lights that are on say On** ([#45](https://github.com/power-geek-tech/pg-dash-next/issues/45)): lights that report their effect as *off* when none is running, such as Hue lights, showed **off** under their name while they were on. Off, none and solid now count as no effect, everywhere a light shows.
- **Save file on an http:// address** ([#48](https://github.com/power-geek-tech/pg-dash-next/issues/48)): Chrome can block a file the page makes when Home Assistant is opened over plain http://, so **Export settings → Save file** seemed to do nothing. After Save file on such an address, the popup now says why and offers **Open in a new tab**, to save the file from the browser, beside **Copy as text**.

## 3.8.1 (2026-12-26)

- **A room tile shows whole chips only** ([#31](https://github.com/power-geek-tech/pg-dash-next/issues/31), again): on a **Wide** room tile on Tile Home, the row of chips scrolled sideways, so the last chip was cut off at the tile's edge. Now the tile shows only the chips that fit whole, and the last place says how many more there are, such as **+4**. A tap on it opens the room. **All off** always stays. A Large tile does the same if its chips run out of room.
- **Sync says which way it goes:** *Sync with another* now says plainly that the device you're setting up takes the other display's dashboard, and that display isn't changed. The last button names it, such as **Sync with Wall Panel**, and gets a row of its own on a narrow screen rather than cutting the name short. On a device that's already set up, a warning says its own dashboard is set aside, and that **Stop syncing** brings it back. Settings → This Device says the same.

## 3.8.0 (2026-12-26)

- **A popup's Close stays in reach** ([#41](https://github.com/power-geek-tech/pg-dash-next/issues/41)): scroll a long popup, such as a room's, past its heading and a Close button stays in its top corner, so it closes without scrolling back up. It takes no room and shows only once the heading is out of sight.
- **Gray when the lights are off, room by room** ([#42](https://github.com/power-geek-tech/pg-dash-next/issues/42)): on Tiles and Classic Home's Inside tile, a room whose only lights were a light group, or lights that weren't responding, went gray as if its lights were off. Now, as on the Rooms page, only lights PG Dash can reach count, and groups don't, so a room with none stays in color. With Gray when off on, a room with a photo also has **Gray when the lights are off** in its hold menu: turn it off to keep that room in color on this display. Settings → Rooms counts the rooms kept in color.
- **Photos on thermostats, alarms, washers and dryers** ([#43](https://github.com/power-geek-tech/pg-dash-next/issues/43)): on Tile Home, a thermostat, an alarm panel and a washer or dryer tile take a photo of their own from their tile's hold menu, as lights and shortcuts do. A thermostat's own photo comes before its room's.

## 3.7.5 (2026-12-26)

- **Room photos and tile size in setup:** a new display's setup now asks, after how it should look, whether to show room photos (each room's picture from its area in Home Assistant), how big device tiles should be, and with photos, whether the photos show the room's name. With photos, **Small** sets device tiles to Round and **Large** to Photo; without, small or large icons. Choosing photos turns on the linked room photos (the Rooms page, the Inside reading on Home and the room's popup). Each question says where to change it later in **Settings → Rooms**. Synced, upgraded and edited displays aren't asked.
- **Names on photos:** **Settings → Rooms → Names on photos** shows every photo tile with or without its name, on the Rooms page and Tiles. A name that's hidden stays for screen readers and comes back while arranging. Hiding a single room's name from its hold menu still works.
- **A phone's Speakers & TVs:** each speaker or TV on a phone's Home is now a compact row, as on the Media page: its artwork, name and what's on, play/pause, and its volume whenever it's on. A tap opens its player; a hold opens its menu, with **Change media player**, play/pause, Browse, power, rename, move and remove. The card folds up as before. Tablets keep the larger player.
- **A phone's chosen speakers show:** a phone that had chosen speakers or TVs for Home while its Speakers & TVs card was hidden (as phones set up before 2.42.0 start out) showed none of them, and choosing again changed nothing as they were already ticked. Such a phone now shows the card, once.
- **Toasts are readable in light mode:** on Flat in light mode, and every theme built on it (Christmas, Winter, Spring, Summer, Fall, Halloween and Beach), a toast's text and its Undo button were white on a white pill. They now use the theme's own text color. Checked in all 18 themes, dark and light, on wide and phone screens.
- **The heat and cool icon on a photo:** the dark circle behind it now hugs the icon, a few pixels larger.
- **The demo has photos:** the Living Room, Kitchen, Primary Bedroom and Office have pictures, and so do a few lights, the ceiling fans, the shades and the coffee maker, shown without changing any setting (`photos=0` turns them off).

## 3.7.4 (2026-12-26)

- **More than six shortcuts on a phone:** a phone's **Shortcuts** card now shows them six at a time, in pages you swipe left and right like a phone's home screen. Dots under them show how many pages there are and which one is in view; tap a dot to go to its page. The page in view stays put when the screen updates or you come back to Home. Arranging shortcuts still shows them all in one grid, so they can be dragged between pages. Tablets, and phones with six or fewer, are unchanged.
- **A speaker or TV added on a phone shows on Home:** on a phone whose **Speakers & TVs** card was hidden (as on phones set up before 2.42.0), adding a player from **Add a card → A speaker or TV** or **Show on Home** in its hold menu said it was added, but nothing appeared, and **Add a card** didn't offer the card back. Adding one now shows the card too, and a hidden card with players is listed under *Hidden from Home*. With a Custom Home room, players stay in that room's card, as before.
- **The heat and cool icon on a photo:** with **Settings → Home Page → Room photos** on **Photo**, the flame or snowflake on Classic Home's **Inside** reading now sits on a small dark circle (a pill when both show), so it no longer gets lost in the picture.
- **The demo:** where PG Dash opens Home Assistant's own panel for a device, the demo now shows a stand-in for it in place of a note: the device's state and controls (brightness, on and off, lock, shades, thermostat, media), a day of its history, its attributes and its settings, all from the made-up house.

## 3.7.3 (2026-12-26)

- **Check now finds the update:** **Settings → About → Software update → Check now** refreshed the first repository in the Marketplace named …/pg-dash-next, which can be someone's fork listed before PG Dash, so it never found a new version and the Marketplace had to be refreshed by hand. It now refreshes the PG Dash that's installed (or PG Dash's own repository), asks Home Assistant to reread the update, and waits up to 8 seconds for it in place of 1.5.

## 3.7.2 (2026-12-26)

- **Room photos are one choice:** **Settings → Rooms → Room tiles → Photos** and **Settings → Home Page → Room photos** are now linked: turning on either turns on both, along with the room's photo in its popup and photos on device tiles and shortcuts (Round, unless Photo is chosen). Turning either off sets Rooms back to Large and Home back to Plain, and leaves the rest. A display with either one on gets the whole set once.
- **A phone's room popup keeps its name:** with the room's photo at the top, the room icon is gone (on every screen; it had come back on phones and squeezed the name). On a phone the name is never cut off: the readings sit on a line under it, and a long name wraps. **Room activity** is now a clock button at the top, as on a tablet, in place of the button at the end.
- **Announcements:** the Devices / Rooms bar is only as wide as its two buttons.
- **Turning a phone sideways:** some phones report a turn in two steps, the width and then the height, and the second looked like the on-screen keyboard opening, so the dashboard kept its upright height: cut off at the bottom, with a part that wouldn't scroll. A keyboard never turns the screen, so a turn is no longer taken for one, and the dashboard measures itself again once the turn settles.

## 3.7.1 (2026-12-26)

- **A device's photo from a room:** holding a light, fan or shade in a room's popup opens its panel, which had no way to add a photo. Its buttons now have **Add a photo** for administrators, and once it has one, **Change photo**, **Show on every display** and **Remove photo**, the same as the hold menu. The photo shows wherever that device's tile does, with **Settings → Rooms → Device tiles → Round** (the default) or **Photo**.
- **The room's photo in its popup is on by default:** **Settings → Rooms → Room photo in the popup** is now on for new displays, and turned on once for displays set up before. Rooms without a picture look as before, and you can turn it off.
- **Round device tiles by default:** **Settings → Rooms → Device tiles** now starts on **Round**: small tiles, so a room's devices fit without scrolling, with a device's photo in a circle in place of its icon. Displays move to Round once, unless they were on Photo. You can change it back.
- **Photos on Classic Home:** with **Settings → Home Page → Room photos** on **Photo** (the same setting as on Tiles, and Plain by default), the **Inside** reading shows the picture of its sensor's or thermostat's room, in gray while the room's lights are off with *Gray when the lights are off*. The shortcuts show their photos as Device tiles do: round in place of the icon with **Round**, or behind the button with **Photo**.
- **A photo for any shortcut, on every display:** scenes, scripts, automations and buttons get **Add a photo** in their hold menu too, so a shortcut on Classic Home can have one, as on Tiles. A photo belongs to the entity: a new one shows on every display (each shows it as its own Device tiles setting says). **Show on every display** can still keep one to the display it was added on.
- **A room's All off takes its switches, and leaves appliances on:** **All off** in a room's popup now turns off the switches it shows as well as its lights and fans (Undo turns them back on). Anything that sounds like a refrigerator, freezer, ice maker or ice machine, or a kitchen appliance such as a dishwasher, oven, stove, cooktop, microwave, wine cooler or kegerator, is left alone by every All off, by its name or its entity ID. Washers and dryers are never touched. Hold any device in a room for **Exclude from All off**, or, for an appliance, **Include in All off**. *All lights off* on the Rooms page still turns off only lights and fans.
- **A room's cameras as pictures:** with more than one camera in a room, the camera button in its popup shows each one's snapshot with its name, as on Security and Tiles, in place of a list with entity IDs. A tap opens its live view (closing it returns to the pictures), and a hold opens the camera's usual menu. Nothing streams until one is opened.
- **Announcements by room:** the speakers on the Announcements page, and in *Choose speakers* on a phone, have **Devices** and **Rooms** at the top. Devices is the list as before; Rooms shows a tile for each room with speakers, the size chosen in **Settings → Rooms → Room tiles**, with its photo when that's *Photos*. A tap ticks every speaker in the room, or unticks them once they all are. Each display remembers its choice.
- **Tidier lists:** a room popup's sensor readings no longer show their entity IDs (the hold menu still does). A camera's **Add shortcut** picker shows each light's room right after its name on one line, with the ID under it as for switches and fans, rather than squeezed in at the right. The line under the calendar choices in **New event** is gone.

## 3.7.0 (2026-12-26)

- **Room pictures on Tiles** ([#40](https://github.com/power-geek-tech/pg-dash-next/issues/40)): **Settings → Home Page → Room tiles** is *Plain* (as before) or *Photo*. With Photo, a room tile shows the picture set in the room's area settings in Home Assistant, with a dark shade over it so the text and buttons stay easy to read. Rooms without a picture stay plain, and so does one whose picture doesn't load. **Gray when the lights are off** shows under it and is the same switch as the Rooms page's, so a room's picture goes gray while all its lights are off. The picture is loaded at tile size and kept by the browser, so changing screens doesn't load it again. There's no upload in PG Dash: set the picture in Home Assistant under Settings → Areas.
- **The clock tile shows the sky outside:** on Tiles, the clock tile is now the sky as it is outside your home, from Home Assistant's sun: blue by day, warm at dawn and dusk, and deep blue with a crescent moon and stars at night. The sun or moon crosses the tile from sunrise to sunset, at your home's real times. The tile's text changes color with the sky so it stays readable in every theme. With **Tile effects** off, the tile is plain as before.
- **A day in words, and weather warnings:** tapping a day of the forecast now starts with a short summary built from its hourly forecast, such as *Clear overnight, sunny in the morning and afternoon, partly cloudy in the evening*, plus when rain or snow is most likely. Below it are any weather warnings for that day, most severe first, with when they start and end; tap one for the full text, what to do and a link to the source. Warnings come from [CAP Alerts](https://github.com/seevee/cap_alerts) (recommended: no account or key, and it covers the NWS, Environment Canada, MeteoAlarm and about 100 other weather services), NWS Alerts or Home Assistant's MeteoAlarm, found automatically. With none of them, nothing is shown, and **Settings → Climate & Weather** says how to add CAP Alerts.
- **Photos without names:** on the Rooms page with **Room tiles** set to *Photos*, hold a room and turn off **Show name on photo**, and its tile shows only the photo, the status line and the temperature. It's per room and per display. Holding the room still shows its name, moving tiles brings the names back, and **Settings → Rooms → Show all names** undoes them all at once.
- **Sports tiles with a picture:** on Tiles, a team's tile and the Sports tile show both teams' logos large and faint behind the score, and the logos get bigger on a Large tile. A wrestling show's tile has the show's logo behind its name and beside it. With logos off, a team without a logo, or one that doesn't load, the side shows the team's short name on a disc in its color (no more plain dot or gap), and the sport's icon (football, basketball, baseball, hockey or soccer, else a trophy) goes behind. The heading shows the sport's icon too. A bye week no longer shows *vs* and an empty opponent.
- **Photos on shortcut tiles:** on Tiles, hold a scene, script, automation or button tile and choose **Add a photo**, and the photo shows behind the tile with the text over it. Photos are uploaded to Home Assistant, so only an administrator can add them. A photo is on this display (and displays synced with it) until an administrator turns on **Show on every display**. **Remove photo** has Undo. If a picture can't be loaded, the tile shows its icon again.
- **Smaller device tiles, and photos on them:** **Settings → Rooms → Device tiles** sizes the light, switch, fan and shade tiles in a room's popup, Home's room card, Custom Home rooms and the Shades page and card. **Large** is the tile as before, **Small** is one short row (so a room's devices fit without scrolling), **Round** is Small with each device's photo in a circle in place of its icon, and **Photo** puts the photo behind a large tile, with the text over a dark shade; a device with no photo gets the large tile. **Auto**, the choice for a new display, is Small on phones and Mini and Large elsewhere. A display set up before keeps its look: Small if its Rooms page tiles were Short (which made the popup short), Large otherwise. To add a photo, an administrator holds the light, switch, fan or shade, anywhere it has a tile, and chooses **Add a photo**, the same as for shortcut tiles, including **Show on every display**. On Tiles, the device's own tile shows its photo whatever Device tiles says. A photo is in gray while the device is off or the shade closed, and a light's brightness is a bar along the bottom. A picture that doesn't load leaves the tile as it was. A display and the household can each keep up to 100 tile photos (40 before).
- **Light, Dark or Auto when you set up:** setting up a new display now asks how it should look: **Auto** (light by day, dark at night), **Dark** or **Light**. The screen changes as soon as you choose, and setup says where the other themes are (**Settings → Appearance**). Displays already set up, and ones that sync with another, aren't asked.
- **More on the Media page:** tap the artwork of what's playing to see it full screen. The album, label and year show under the artist when the player sends them (Music Assistant does), and nothing is looked up online. A radio station that sends *Song - Artist* as one title now shows the song and artist apart, with the station's name beside *Now playing*. Thanks to [solacedesigns](https://github.com/solacedesigns/pg-dash-next), whose fork had them first.
- **Pages of Home Assistant cards:** **Settings → Layout & Pages → Add a page** makes a page of your own, with a name and an icon, in the navigation beside the others. Add any Lovelace card to it in YAML or copy one from a dashboard, as on Home; hold a card to edit it, move it up or down, or delete it. Each display has its own (up to 6 pages of 12 cards), they switch off and reorder like any page, and they come along when settings are exported. They come as is: the cards run on the display, so heavy ones can be slow on an older tablet, and they don't fully follow PG Dash's themes (Good to know in Settings says more). A page's cards are made only while it's open. Thanks to [solacedesigns](https://github.com/solacedesigns/pg-dash-next), whose fork had the idea first.
- **Filters in Find a Device:** under the search in **Settings → Find a Device**, tap **On only** for what's on, open, playing or unlocked right now, a kind such as **Lights** or **Sensors** (only kinds your home has, and you can pick more than one), or **New devices** for devices Home Assistant added since you last looked. With nothing typed, a filter lists everything that matches, on this display or not; with a search it narrows the results, and it works with Browse and **Select several** too. **Mark all as seen** empties the New list on this display until more devices arrive. Home Assistant dates only devices (and only since 2024), so helpers and other entities without a device never show as new. Filters reset when you leave Settings.
- **What happened in a room:** the room popup has a clock button (at the end of the popup on a phone) for **Room activity**: what happened in the room today, yesterday or in the last 7 days, newest first, with who did it when Home Assistant knows. Lights, fans, switches, shades, doors and windows, locks, motion, players, the thermostat's heating and cooling, and the temperature and humidity are there; repeated motion is one row, and small changes and short heating runs are left out. It loads only when you tap it. **Settings → Rooms → Room activity** turns it off on a display.
- **Airing tips:** turn on **Settings → Rooms → Airing tips** and a room says so, quietly, when opening a window would help: *Stuffy* when its CO₂ is 1,200 ppm or more, *Warm* when it's 26 °C (79 °F) or more and at least 2 °C (4 °F) cooler outside, and *Humid* when it's 65 % or more and the air outside holds less water. That last one compares the actual water in the air, not the percentages, since cold air at 90 % is drier than a warm room at 65 %. The tip shows under the room's name in its popup and on its Rooms card, never as a popup, a sound or an alert. Warm and Humid use your weather's temperature and humidity. Rooms without these readings, and displays that leave it off (the default), look as before.
- **A room's camera:** a room with a camera has a camera button in its popup's heading (beside *Room activity* at the end of the popup on a phone). One camera opens the same live view as Security, and closing it goes back to the room. With several, a short list by name comes first. Cameras hidden on Security, and offline ones, don't show, and nothing streams until you open one. To keep cameras on Security only, turn off **Settings → Rooms → Room camera**.
- **Entity IDs in Add a card:** on Tiles, the list of devices to add now shows each one's entity ID under its name, as the other lists to choose from do, so two devices with the same name can be told apart. **Show entity IDs in menus** (Settings → This Device → Lock & IDs) turns it off with the rest.
- **Every page in the demo:** the online demo now has the Announcements page too, with two made-up speaker groups (*Downstairs* and *Upstairs*). Sending plays nothing.
- **Wrestling Tracker links:** the install button and GitHub link in **Settings → Sports** point at the integration's renamed repository, `power-geek-tech/ha-wrestling-tracker`.

## 3.6.0 (2026-12-25)

- **Select several in Find a Device** ([#39](https://github.com/power-geek-tech/pg-dash-next/issues/39)): **Settings → Find a Device → Select several**, tick what you want (search again to pick from other devices, and the ticks stay), then **Add to a room** puts them all in one room on this display, with one Undo. Moving them in Home Assistant itself is still one at a time, from each one's own page.
- **Numbers in a room** ([#39](https://github.com/power-geek-tech/pg-dash-next/issues/39)): a `number` or `input_number` entity, such as a thermometer probe's alarm setting, can be added to a room. It's a line in the room's panel with its value, and a tap opens Home Assistant's controls to change it.

## 3.5.0 (2026-12-25)

- **Home Assistant's time zone** ([#38](https://github.com/power-geek-tech/pg-dash-next/issues/38)): a display away from the house can show the house's time. **Settings → This Device → Time zone** is *Automatic*, *This device* or *Home Assistant*. Automatic follows the Time zone choice in your Home Assistant profile, so with *Use server time zone* there the clock, Clock Mode and its schedule, the greeting and day/night look, the calendar, Up Next, alarms, history graphs and hourly weather all follow Home Assistant. Displays in the same zone as Home Assistant see no change.

## 3.4.0 (2026-12-24)

- **Tiles stay where you put them** ([#35](https://github.com/power-geek-tech/pg-dash-next/issues/35)): while arranging, only the tile you drag moves. A placeholder shows where it will land, and only the tiles it covers make way, each to the place it left or the nearest free one; nothing changes size. Where there's no room, the placeholder turns amber and dropping there changes nothing. Removing, adding or resizing a tile leaves the others where they are, and a gap you leave stays a gap.
- **No more "Main is full" beside empty space** ([#35](https://github.com/power-geek-tech/pg-dash-next/issues/35)): a card goes wherever it has room. In **Add a card**, tap a free place in the screen's picture to choose where it goes. When the chosen size doesn't fit, it says what's free (*A large tile needs 2×2; the most room free on Main is 1×1*) and offers the size that does.
- **Screen indicator** ([#36](https://github.com/power-geek-tech/pg-dash-next/issues/36)): **Settings → Home Page → Screen indicator** shows the screens' names (as before), small dots, or nothing, so the tiles get the room.
- **Renaming a screen with the keyboard open** ([#34](https://github.com/power-geek-tech/pg-dash-next/issues/34)): on a landscape tablet, the keyboard made the window too short for Tiles, so Settings redrew without the box being typed in. The keyboard no longer changes the layout.

## 3.3.0 (2026-12-24)

- **Announcements start fresh:** after 15 minutes without a tap, the speakers ticked on the Announcements page clear, with any typed message, so the next person starts blank. Save a speaker group for speakers you use again and again. **Settings → Announcements → Start fresh** chooses 5, 15 or 30 minutes, 1 hour, or **Never** to keep today's behavior. This is on for displays set up before too.
- **A default group per display:** hold a speaker group and turn on **Default group**, and that display ticks the group again each time it starts fresh instead of leaving none ticked.
- **Lights on counts what the Rooms page counts** ([#33](https://github.com/power-geek-tech/pg-dash-next/issues/33), [#31](https://github.com/power-geek-tech/pg-dash-next/issues/31)): a light hidden from its room, such as a second copy of a lamp from another integration, no longer counts on the Lights on tile, Around the house or their popups.
- **A Wide Room tile's chips scroll sideways** ([#31](https://github.com/power-geek-tech/pg-dash-next/issues/31)) instead of a second row being cut in half, and a long name ends in "…".
- **Shades keep their state in view** ([#32](https://github.com/power-geek-tech/pg-dash-next/issues/32)): a long name ends in "…" on the Shades page.
- **Announcements scroll on short windows** ([#29](https://github.com/power-geek-tech/pg-dash-next/issues/29)), so Chime, Volume and Voice can always be reached.
- **Next days fit narrow cards** ([#25](https://github.com/power-geek-tech/pg-dash-next/issues/25)): the high always shows; the condition's word, then the rain amount, give way first.
- **Security** ([#27](https://github.com/power-geek-tech/pg-dash-next/issues/27)): with Security status hidden, the header counts only what the page still shows; **Settings → Security → Page layout** has **Show hidden** to bring hidden parts back.
- **Date in Up next** ([#24](https://github.com/power-geek-tech/pg-dash-next/issues/24)): **Settings → Calendar** can put the date after the weekday, as 12/27 or 27/12. Off by default.
- **Gray when the lights are off** ([#26](https://github.com/power-geek-tech/pg-dash-next/issues/26)): with photo room tiles, **Settings → Rooms** can show a room's photo in gray while its lights are all off. Off by default.
- **Vehicles line up** ([#28](https://github.com/power-geek-tech/pg-dash-next/issues/28)): cars side by side are one height, with their buttons at the bottom.
- **Family tile** ([#30](https://github.com/power-geek-tech/pg-dash-next/issues/30)): tap a face to open that person; Wide shows each person with where they are.

## 3.2.1 (2026-12-24)

- **No more menus from the phone's home swipe:** on Android phones, especially in the Home Assistant app, swiping up from the bottom edge to go home, switch apps or open the recent apps could still open the hold menu of whatever was under your finger, such as a shortcut showing through below the dock. 3.1.3 caught this only when Android said it had taken the touch, and in the Home Assistant app it doesn't always say so. Now a hold that starts at the screen's bottom edge, or below a dock at the bottom, opens nothing, on every device. A tap there still works. A hold also no longer opens a menu if PG Dash has stopped being the app in front by the time it would open.

## 3.2.0 (2026-12-24)

- **Ring device shows it's working:** after **Ring** on a person, a wheel turns on the button while Home Assistant starts the ring, then the popup says **Now ringing** with Stop. Before, the popup could wait without a sign until the ring was over, because PG Dash asked Home Assistant to run the whole ring and answer at the end; now Home Assistant answers once the first ring has gone to the phone. If it doesn't answer in 15 seconds, PG Dash says so. The phone can't tell a display that it's ringing, so **Now ringing** means Home Assistant has sent it. The wheel stays still with reduced motion.
- **Speakers and TVs by room:** the Media page lists them under their rooms' names, in the order of the Rooms page, with any in no room under **No room** at the end. It's on for every display, including those set up before, because grouping makes a long list easier to find your way in. **Settings → Media → Group by room** turns it off for one display. Hidden players, rooms switched off and the order you've given the players still count, and moving players shows the one list as before. A speaker or TV's hold menu now has **Move to another room** too, as lights and switches have: on this display only, or in Home Assistant itself for an administrator.
- **Photo tiles show the photo:** with **Settings → Rooms → Room tiles → Photos**, a room with a photo no longer has its icon over the picture. While one of its doors is open, an open door shows in that corner instead: red for an outside door, amber for an inside one, with a number when several are open. Windows and garage doors aren't counted there; the tile's line still names them. Rooms without a photo keep their icon.
- **Ring device lists only that person's phones:** a person's popup offers only the phones in their own **Track device** list in Home Assistant (Settings → People) that have the Home Assistant app. Before, for someone with no such phone, an administrator saw every phone in the house, their own included. Watches aren't offered, and two phones with the same name (two *Pixel 8*s) no longer get mixed up.
- **An Announcements tile for the tile Home:** **Add a card → House → Announcements** puts your saved speaker groups on Home. Tap one to pick its speakers, then **Announce** opens the Announcements page with them chosen, ready to talk or type. It comes in Small, Wide and Large, and it's offered when HA-nnounce is installed and the Announcements page is on.
- **Family on the tile Home:** three new tiles. **Find Mia** rings that person's phone at a tap and stops at a second tap, with the same wheel while it starts; someone with several phones also gets **Ring Mia's Tablet** for one of them. They're under **Add a card → People → Find a phone**, for the people this login may ring. A **Person** tile now comes in Wide too: where they are, since when, and their phone's battery, always on screen. **Today's chores** (Wide or Large) lists today's chores with who does each, ticked off from the tile.
- **More family tiles:** **Who came and went** lists the day's arrivals and departures, such as *Mia got home 3:42 PM*, from Home Assistant's history (asked only while the tile is on a screen). **Quick add to a list** adds to one to-do list in one step. **Message the family** sends a short note to the phones of the people you tap, through the Home Assistant app. It uses the same phones and the same rule about who may send as Ring device. **Today for one person** shows that person's events and chores today. The events come from the calendars given their photo. The **Family** tile now comes in Large, with each person, where they are and a **Find** button.
- **Family on the Classic Home:** a **Today's chores** card and a **To-do list** card (the first list on the Family page), the same as on the Family page. They start hidden on every display, so nothing changes until you add them: press and hold an open part of Home, then **Add a card**. On a wide screen they go in the middle column, below Speakers & TVs. The **Family** card has a **Find** button that opens one popup with a Ring button for each person this login may ring.

## 3.1.3 (2026-12-24)

- **No more menus after Android's system gestures:** on Android phones, swiping up on the home pill to go to another app and coming back, or swiping in from the edge to go back to Home, could open a menu nobody held for: a card's hold menu, or the page's own menu. Android starts those gestures as a touch on the page and doesn't always say when it takes the touch away, so PG Dash's long-press timer ran on. A long press now opens nothing once the app is in the background or loses focus, the page changes, Back is pressed, or the timer comes back late. This covers every long press: cards and rows, device tiles, open parts of a page, the dock's page buttons and the tutorial's lamp.

## 3.1.2 (2026-12-24)

- **Camera columns on the Security page** ([#21](https://github.com/power-geek-tech/pg-dash-next/issues/21)): **Settings → Security → Cameras → Camera columns** sets the grid to **Automatic**, **2**, **3** or **4** columns, and the tiles keep the camera's 16:9 picture instead of stretching into wide, cropped strips. With every other section hidden, **Automatic** fits the cameras to the screen: 4 make a 2×2, 6 a 3×2, 9 a 3×3, with nothing below the fold on a landscape tablet. Beside the lists, **Automatic** keeps the grid as it was. Mini and phones keep their own.
- **The setpoint stays when a thermostat is off** ([#23](https://github.com/power-geek-tech/pg-dash-next/issues/23)): under the room's temperature, the Climate card says **Set to 21°** instead of **System off**, if the thermostat keeps a setpoint while off. **OFF** still shows on the bar and the mode button.
- **A name you type is kept as written** ([#23](https://github.com/power-geek-tech/pg-dash-next/issues/23)): PG Dash leaves the room's name out of the names it makes (**Daikin Living Room** in Living Room shows as **Daikin**), but **Rename** now keeps exactly what you type, even when it's the Home Assistant name itself. Before, typing that name brought back the shortened one.
- **Air quality in rooms** ([#23](https://github.com/power-geek-tech/pg-dash-next/issues/23)): a room's own CO₂, PM2.5, PM10, PM1, VOC, AQI, NO₂ and ozone sensors appear in its panel under **Sensors**, and in its **sensor history** with a graph, like temperature and humidity. The Climate page's room list adds the first two after the humidity (**CO₂ 620 ppm · PM2.5 8 µg/m³**).
- **Home Assistant cards move on Classic Home** ([#23](https://github.com/power-geek-tech/pg-dash-next/issues/23)): they're one card in **Arrange Home** now, so they can go to any column and any place, and their menu has **Move**. They start where they were, at the bottom of the last column.
- **Copy from a dashboard works again** ([#23](https://github.com/power-geek-tech/pg-dash-next/issues/23)): picking a dashboard closed the list and went back to Home instead of showing its cards. Picking a card had the same problem.

## 3.1.1 (2026-12-23)

- **Faster on large homes and slower tablets:** in a home with about 3,700 entities, drawing a page now takes about a tenth of the time it did (Home 12.2 ms → 1.1 ms on a desktop, Climate, Security and Media about 9 times faster), and rebuilding after a change about half. Every redraw used to search all of Home Assistant's entities several times over, for sports sensors, PG Dash's own update, timers and voice satellites, even on pages that show none of them. Now each search is done once for each change in Home Assistant. Dates share their formatters instead of making new ones (a month on the Calendar page made dozens on every redraw), and each device's name is worked out once instead of at every rebuild. Nothing looks or works differently.
- **A smaller file:** the file each display downloads is a fifth smaller (2.2 MB → 1.75 MB, 650 KB → 500 KB compressed): the build leaves out the comments, indentation and blank lines, which only people read. Less to download after an update, less kept in memory, and it starts a little faster.
- **Theme files don't pile up:** a display keeps only the theme on screen and the one before it in memory, so trying every theme no longer holds them all (up to 1.8 MB) until the page reloads. Going back to the one before is instant; any other comes back from the browser's cache. PG Dash stores no themes on the device itself.
- **Menus say the same things the same way:** in a press-and-hold menu, **Reorder** changes an item's place in its list (it was **Move**, beside **Move to another room**), and a door sensor's **Move to…** is **Change type**, saying what it is now. Switches for this display, such as **Exclude from All off**, sit with the other switches, above **Rename**, and **More settings** comes last on a team's menu too. A toggle or switch asks **Ask before switching** (scripts and scenes keep **Ask before running**). A page's menu links to its Settings section by that section's name (**Home Page settings**, **Climate & Weather settings**).
- **Settings say the same things the same way:** labels are written like every other one: **All media off**, **Night Clock options**, **General settings**, **Default page** (with **Opens on** and **Return to the default page**), **Add a shortcut**, **Install the integration**, **Refresh the dashboard**, **Export settings**, **Import settings** and **Reset to factory settings**. **Settings → Rooms** has **Hide all** and **Show all**, which hide or show rooms on this display (it said *Turn all off*, like a light switch), and Quick Setup the same. Vehicles counts cars *on this display* like every other list, About says the layout is set in *Layout & Pages*, and the few apostrophes that were straight are curly like the rest.
- **Dashboard scaling is gone:** the size slider, switched off since 2.0.2, is removed with what was left of it. A scale saved back then is dropped; nothing looks different.
- **A removed dashboard lets go:** a dashboard taken off the screen (another dashboard opened, say) stops an alarm recording that was still using the microphone, stops a recording being played back, and frees the Custom screen saver's video from memory. Leaving the Custom screen saver for another (on a schedule, say) or clearing its video frees it too, and stops its decoder; it's read again the next time it's needed.

## 3.1.0 (2026-12-23)

- **Cameras from automations:** the page helper (**Settings → Layout & Pages → Follow a helper**) can now be set to a camera's entity ID, such as `camera.garage`, to open that camera's live view on the display, whatever page it's on. Or add `?camera=camera.garage` to the dashboard's address. So the garage camera can come up when the garage door opens, and the doorbell's when it rings.
- **Ask before running:** press and hold a script, scene, toggle or switch and tick **Ask before running**, and a tap on that display asks *Are you sure?* first. For a panic button or a *Disable automations* script on a wall tablet. The interface lock keeps it on.
- **Security can be all cameras:** **Locks & garage**, **Outside doors & windows**, **Inside doors** and **Smoke, CO & leaks** can each be hidden from the Security page in **Adjust layout** (the minus on each), like Security status. Hide them all and the cameras fill the page.
- **Add a card finds entity IDs:** the search matches entity IDs as well as names and rooms, and every word you type: `open_outer` finds `script.open_outer_door`, and `cover.` lists every cover.
- **Up next fits what it can:** the Tiles card shows as many events as fit at every size, whole lines only (a Wide tile showed two, a Small one one). A Small tile keeps the day and time under each title instead of dropping them. An event a week or more away has its date after the weekday (*Wed 12/30*).
- **Live cameras fill their tiles:** a live camera on Home, in Tiles and on Security now fills its tile, as its snapshot always did, with no bars at the sides. The popup still shows the whole picture.
- **Home keeps up with a resized window:** making the window smaller or bigger now switches between Tiles and Classic (Tiles needs a screen at least 700 pixels on its short side) and resizes the tile grid as soon as the window settles. Before, it waited for something in the house to change, and could seem stuck in the other layout.
- **Bigger Room tiles do more** ([#19](https://github.com/power-geek-tech/pg-dash-next/issues/19)): on Tiles, a Wide Room tile adds a chip for each light that's on (tap to turn it off), and a Large one has a chip for every light, fan and switch in the room (tap to switch it), beside All off and the room's scenes. Before, Large was the same as Wide with more empty space.
- **Shades:** a little more room between a room card's heading and its tiles, the same as the other room cards.

- **A video behind the Custom screen saver** ([#2](https://github.com/power-geek-tech/pg-dash-next/issues/2)): **Settings → Screen Saver → Custom Options → Video** uploads a short MP4 or WebM (up to 60 seconds and 16 MB) to Home Assistant's media folder, and it loops behind the clock in place of the photo. It's marked experimental and not recommended for older or slower tablets. **Video sound** is off unless you turn it on. It's read once when the saver opens and plays from memory, dims at night, holds still while motion is off, and stops when the saver closes. Uploading it needs an administrator.
- **Smoother popups and wiggling** ([#17](https://github.com/power-geek-tech/pg-dash-next/issues/17)): a popup now starts zooming open the moment it's asked for, and zooms closed without the page being rebuilt under it; the page catches up as the zoom ends, and changes from Home Assistant wait out that moment. On a slow tablet, that rebuild used to take longer than a frame both before the popup moved and as it closed, the double hitch you could see. What wiggles while you arrange no longer carries a blur to redraw every frame.
- **A day's forecast, and a TV remote** ([#10](https://github.com/power-geek-tech/pg-dash-next/issues/10)): tap a day in the forecast, in the weather popup or on the Weather page, to see that day on its own: high and low, rain, wind, humidity and UV where your weather source gives them, and its hours as a chart once the hourly forecast reaches it. A TV or streaming box whose integration has a remote (Apple TV, Roku, Android TV Remote, Samsung, Sony Bravia, Android TV over ADB including Fire TV, LG webOS) gets a **Remote** button in its player, opening a pad with the arrows, OK, Back and Home, plus play or pause and volume.
- **Washers and dryers in their room** ([#16](https://github.com/power-geek-tech/pg-dash-next/issues/16)): a room's panel now has a **Laundry** group with one tile for each washer and dryer, saying what it's doing, whether its door is open, and when the last load finished. A tap shows its cycles. Sensors you put in the room for them fold into the tile instead of repeating as chips. Whirlpool and Maytag appliances are found even when their name doesn't say washer or dryer, and their states read properly (*Running*, *Spinning*, *Ready*, *Delayed start*, *Door open*).
- **Hide Home Assistant's sidebar** ([#18](https://github.com/power-geek-tech/pg-dash-next/issues/18)): *Settings → Layout & Pages → Hide Home Assistant's sidebar* gives PG Dash the full width on that display, without Home Assistant's kiosk mode. The top bar stays, and its ☰ button still opens the sidebar. It's off until you turn it on.
- **Three layouts fixed:** on a short screen (such as 1024×600) Classic's clock card keeps its timer and laundry pills inside it, on one line, instead of over the card below. The Digital clock tile at Wide size shows the date, an alarm and a pill beside the time, where they were cut off under it. On Mini, the screen saver's *Tap anywhere again to close* line sits above the buttons, so they're centered and *Lights off* isn't cut to *Light…*.
- **The Calendar page does more:**
  - **Add an event.** A **+** beside Day, Week and Month (an **Event** chip on phones and Mini), and **Add an event** in a day's popup, open a form: name, calendar, all day or start and end times, where and notes. It goes on any Home Assistant calendar that takes new events, such as a Local Calendar or Google Calendar. One that can't, such as a holidays calendar, isn't offered.
  - **Change or delete one.** An event's popup has **Edit** and **Delete** where its calendar allows them. Delete asks for a second tap. For a repeating event you choose **only this one** or **this and later**.
  - **No waiting.** The last events this display loaded show the moment the page (and Home's Up next) opens, then refresh.
  - **To-dos on their days.** Open to-dos with a due date show on their days in every view, with a box and a dashed edge. Tap one for **Mark done**.
  - **The forecast beside each day,** as far ahead as it goes: the icon and high in Week, Day and Month, with the low in the lists.
  - **Photos for calendars.** *Settings → Calendar → Photos* gives a calendar its person, whose photo shows in place of its color dot, on every display.
  - **Chips that hide and show.** The chips over the page are now buttons: tap one to hide that calendar (or the to-dos) on the Calendar page only. Home's Up next keeps it. Phones have the chips too.
  - A display set up before 3.1.0 keeps its Calendar page as it was: turn on to-dos and the forecast in *Settings → Calendar → On the Calendar page*. They're on for new displays. Interface lock stops adding, changing and deleting.
- **Copy a Home Assistant card from a dashboard:** the Home Assistant card editor has a **Copy from a dashboard** button over its YAML box. It lists your dashboards, then the cards on the one you pick, view by view, each with its type and entity. Pick one and its YAML fills the box, with the preview under it, ready for **Add to Home**. You can set a card up in Home Assistant's visual editor and bring it over without writing YAML. A dashboard Home Assistant makes by itself (such as the default Overview, until you take control of it) has no cards of its own, and the picker says so. Closing the picker goes back to the editor with what you'd typed.
- **Ring device: find a lost phone.** Tap a person's photo on Home: their popup now has **Ring**, for a phone with the Home Assistant app. It rings every 30 seconds until someone taps **Found it** on the phone, swipes the alert away (Android), taps **Stop** on the dashboard, or 10 minutes pass. Tap Ring again to keep looking. Android speaks *Here I am!* at full volume, even on silent, then puts the volume back. An iPhone gets a critical alert, which plays through Silent and Focus once Critical Alerts are allowed for the Home Assistant app. A phone that's off can't ring.
  - **Set up once.** An administrator taps **Set up** in the popup or in **Settings → Family → Ring device**. That adds one script to Home Assistant, *PG Dash: Ring device*, which does the repeating, so it keeps going even if the display goes to sleep.
  - **Which phone.** PG Dash finds it from the person's own trackers in Home Assistant. With more than one (a phone and a tablet), you pick which to ring, and that choice is kept for your login.
  - **Who sees it.** Administrators can ring anyone. Everyone else sees Ring only on their own photo. For a display signed in as a shared household login, an administrator can switch on **Anyone can ring from this display**. This only decides what PG Dash shows: Home Assistant lets every login send notifications.
  - **Alarms name renamed phones properly.** A phone renamed in Home Assistant showed under a made-up name in the alarm's *Rings on* list. It now shows the name you gave it.
- **Locks and garage doors, one tap sooner:**
  - **Security's Needs attention works.** A row that says *Tap to lock* or *Tap to close* now does. The others open the device's history.
  - **Lock or close from the history.** Tapping a lock or garage door opens its history as before, and now has **Lock** or **Unlock**, **Close** or **Open** at the top, so a tap that meant to lock needn't go back. Unlocking and opening still ask first.
  - **One line on Home.** Around the house shows unlocked locks and open garage doors as one line, such as *2 locks unlocked · 1 garage open*, in place of a row for each. Tap it for a popup like Lights on: tap one to lock or close it, or **Lock and close everything** at the top. With only one lock or garage door in the house, the line locks or closes it at a tap. Hold one in the popup to **Exclude from Home page monitor**; Settings → Security lists those left out, with *Watch again*.
- **Tap the clock for Timer, Alarm and Stopwatch:** tapping the clock on Home (the clock card, the Tiles clock, or the time on a phone) opens one popup with three tabs. The **Stopwatch** is new: Start, Lap, Pause, Resume and Reset, with the laps listed and the fastest and slowest marked. It's this display's own and keeps going through a reload.
  - **Pills, only while something's going.** The clock card now shows a pill for each running timer, the stopwatch, the next alarm, and a washer or dryer, in place of the alarm row, the timer rows and the Timer button. With nothing going, there's nothing under the date. The same on Mini, Tiles and phones, and timers and the stopwatch show in the screen saver too.
  - **A phone's Home has a new top.** The greeting runs across the whole top, in smaller type when it's long. Under it are the date and the clock (tap it for the popup), with the PG button beside the clock instead of beside the greeting. The phone's separate Timer button is gone: the clock does that now. The next alarm moved from the weather card up to the pills.
- **Alarms with your own message:** a new alarm (or a changed one) has a **Message** choice: **The time**, as before, **Type** a message to be read out and sent to the phones, or **Record** one of up to a minute, played on the speakers and Kiosk Satellite tablets. Phones, which can only show text, get the time. Recordings are kept in Home Assistant's media folder and removed when they're replaced or the alarm is deleted.
- **Tasks is now the Family page:** one page for the household's lists, chores and who's home, in Tasks' place in the dock (its order and layout are kept). Settings → Tasks is now **Settings → Family**, with the same list switches plus chores, who's acting and sounds. It has:
  - **Who did what on every list.** Each item shows who added it and who finished it, with their photo, and an item opens to its notes and comments. Names are kept in the item's own note in Home Assistant, so every phone and display sees them, and so do other apps. Lists that can't keep notes (the old Shopping List) work as before, without names.
  - **Who's this?** A phone uses its own Home Assistant login. A shared display asks with everyone's photos the first time a name is needed, and remembers the pick for a minute (the name in the page's corner forgets it sooner). **Settings → Family → Names on this display** changes that.
  - **Chores:** **Today's chores**, by person, with anything overdue first. An administrator sets up chores (who, which days, an optional time) on the page or in Settings → Family. PG Dash writes one Home Assistant automation that puts each day's chores on the **Chores** to-do list a minute after midnight, whether or not a display is on, and clears finished ones the next night. **Make the Chores list** creates that list if there isn't one. Anyone can tick off a chore, and it says who did.
  - **Coin flip:** tap the coin for heads or tails. It spins and lands, with a soft flip and a clink (**Settings → Family → Sounds**), and fades to the result when animations are off.
- **Home Assistant cards on Home:** put any Lovelace card on Home, from Home Assistant or the Marketplace, for an integration PG Dash doesn't show on its own. Choose **Add a card → A Home Assistant card** (on Tiles, *Other → New Home Assistant card*), paste the card's YAML, check it with **Preview**, and add it. On Classic and phones the cards come after Home's other cards; on Tiles you place and size each one. The card works as it does on a dashboard, takes your theme's colors where it uses Home Assistant's, and its name above it has PG Dash's menu: Edit, Add another, Delete with Undo, and Hide from Home Screen. A custom card that isn't installed says so. PG Dash's safety questions don't apply inside these cards. Each display keeps its own, and they go along in an export. Details in [Arranging your dashboard](docs/CUSTOMIZE.md#home-assistant-cards).
- **A Weather page of its own:** Weather now has its own page, after Climate, with its own place in the dock. It shows the conditions now with the sky behind them, wind, humidity, pressure and the sun, then a chart of the next 24 hours (the temperature, with the chance of rain under it when your weather service gives one), each hour, and the week ahead. The dock's Weather button shows the temperature outside instead of an icon, and goes back to the icon when there's no temperature. Tapping *Outside* on Home now opens a shorter popup with the basics, the next 12 hours and the next 3 days, plus **Show More** for the page. The page is in the dock only while Home Assistant has a weather service. After updating, it's on for every display that shows Climate. Turn it off in *Settings → Climate & Weather*, and Home's popup goes back to the full forecast.
- **All lights off in the Lights on popup:** the popup that opens from Around the house's lights line now has an **All lights off** button at the top. It turns off every light the popup counts, except those set to *Exclude from All off*, with Undo.
- **The Announcements microphone button is solid:** while it can't be pressed (no speaker chosen, or a message still sending) it used to fade to see-through. It now stays solid, in a muted color.
- **Protect This House:** a new button on the Security page's status card locks the doors, closes the garage doors and gates, and can arm the alarm and lock the cars, all at once. It asks first, with a list of what it will do and what it will leave alone and why (offline, jammed, already secure, or an alarm that needs its PIN). It only ever locks, closes or arms, never the other way. Shortly after, it tells you whether everything is secure, or names what isn't yet. Settings → Security → **Protect This House** chooses what it includes on that display: every lock, garage door and gate to start with; the alarm (with Away, Home or Night) and cars when you tick them.
- **Choose the voice for typed announcements:** on the Announcements page, a typed message now has a **Voice** button beside the chime and volume. It lists Home Assistant's text-to-speech engines, their languages and voices, with a play button to hear each one on the speakers you ticked. The choice stays on that display until you change it there (also in Settings → Announcements). It starts as the **House voice**, HA-nnounce's own, which only an administrator changes in HA-nnounce's options and PG Dash never touches. Which voices there are depends on the engine: some list none and read in their own voice. **Alarms** that ring on speakers can have their own voice too.
- **All Media Off:** a button at the top of the Media page turns off every speaker and TV it lists. One that can't be turned off is stopped or paused instead. To keep one on, such as a TV or smart frame showing pictures, press and hold it and choose **Exclude from All Media Off**; *Include with All Media Off* puts it back. The hold menus for lights, fans and shades now say **Exclude from All off** (it used to say *Don't include in All off*).
- **The Calendar fits the screen** ([#15](https://github.com/power-geek-tech/pg-dash-next/issues/15)): with several calendars, their names at the top wrapped onto a second line, the calendar kept its full height, and the bottom week was cut off while the whole page scrolled. The calendar now fills the space left under the heading in Month, Week and Day, and the calendar names stay on one line, sliding sideways when they don't all fit. A portrait tablet's Week and Day no longer run under the dock.
- **Speakers and TVs on a phone's Home:** adding one from *Add a card* now puts it on Home, in a Speakers & TVs card below the room card, with its controls. It used to be saved and never shown. A phone that never chose one looks the same as before, and the picker no longer starts with the room's player ticked, since a phone doesn't show it by itself.
- **Holding Home's camera:** press and hold the picture for the camera's menu: watch it, Live view, Change camera, Rename, and **Hide from Home Screen**, which takes the card off Home and leaves the camera on Security. Holding the picture used to do nothing, which on a phone, where the picture fills the card, meant the card had no menu.
- **Command Center's dock colors go by position:** each button in the dock takes a hero's color by where it sits (red, blue, yellow, pink, green, then white, and around again), so every page has one and two neighbors never match, however you arrange them. Before, only eight pages had colors and the rest were all silver.

## 3.0.7 (2026-12-23)

- **Day, Week and Month on the Calendar:** a switch beside *Today* changes the view. Week shows seven days side by side and Day shows one, each with all-day events across the top and the day's events by the hour, from 6 AM to 10 PM (earlier or later when something's on then). A red line marks the time now. The arrows go back or on a day, a week or a month.
- **Each display remembers its view.** Month stays the view until you choose another.
- **On phones and Mini,** Day and Week are lists of those days, like the month's list.

## 3.0.6 (2026-12-22)

- **The PG button on phones:** the screen saver button at the top of a phone's Home is now the PG button from tablets. A tap starts the screen saver, or opens the page or device you chose; hold it to change that.
- **See which lights are on:** tap *lights on* in Around the house for a list of every light that's on, room by room. Tap a light to turn it off.
- **Leave a light out of the count:** hold a light in that list and choose *Exclude from Home page monitor*. Settings → Rooms → Lights lists those lights, and you can add or remove them there.

## 3.0.5 (2026-12-22)

- **Send sends again:** after an announcement goes out, the text stays in the box, so tapping Send again plays it again.

## 3.0.4 (2026-12-22)

- **The keyboard no longer moves the navigation bar on a phone:** typing in a text box keeps the bar at the bottom and the page as it was.

## 3.0.3 (2026-12-22)

- **Announcements on a phone still fits after you send:** *Play the last one again* is a button beside Voice and Text, and what happened shows under the talk button.

## 3.0.2 (2026-12-22)

- **The speaker picker scrolls** wherever your finger lands, as a phone list should.
- **Hold a speaker in the picker** to rename, move or hide it, as on the tablet's list.
- **Announcements fits your phone's screen** without sliding: the card fills the space exactly, the talk button scales with the screen, and chime and volume are one tidy row each.

## 3.0.1 (2026-12-22)

- **Announcements on a phone** now look like HA-nnounce's own card: your groups, one row to choose speakers, and the talk button right there.

## 3.0.0 (2026-12-22)

PG Dash's biggest update yet: a new way to lay out Home, a set of screen savers, alarms and announcements for the whole house, and a long list of smaller improvements. Nothing changes until you choose it: Classic Home stays the default, and every setting you've made carries over.

### Tiles, a new Home

- **Tiles:** big rounded cards in three sizes on up to five screens you swipe between. Turn it on in Settings → Home Page → Home style.
- **Add a card:** press and hold an empty part of Home to add anything PG Dash knows, with a preview before you place it.
- **Tap to use, hold for the rest:** a tap is the everyday control, and a hold has every other option.
- **Slide a speaker or TV's tile** to turn its volume up or down.
- **New kinds of tiles:** scenes, scripts, automations and helpers (toggles, buttons, numbers, counters, lists, dates and text).
- **What needs you comes forward:** an open door, or a finished washer, dryer or timer, takes a place on the first screen until someone taps Got it.
- **Your choice of clock tile** (digital, stacked, analog or Bolt), **tile size** (Large, Standard or Compact) and **tile effects** (Full, Calm or Off).

### Screen savers, alarms and announcements

- **Screen Saver** replaces Clock Mode: the clock you know is now Night Clock, joined by four new screen savers you can schedule.
- **Clock faces:** Digital, Big, Analog and more, with the time's size, position and strength your way.
- **Alarms for anyone in the house,** ringing on speakers, tablets, Assist satellites or phones. Set them from the clock.
- **Announcements:** with the HA-nnounce integration, send your voice or a typed message to any media player, or to a saved group of them.
- **A calendar ticker** can run this week's events along the bottom of the screen.

### Cars, sports and the house

- **Remote start and stop** for cars whose integration offers it, asking first as Security is set to.
- **Washers and dryers** get a tile that says what the cycle is doing, and a countdown on the clock.
- **Wrestling Tracker:** a card for one show (just Raw, say), the show's own logo, where to watch, venue and tickets, and postponed shows marked as such.
- **Sports per display:** switch TeamTracker or Wrestling Tracker off on a display that doesn't need them.
- **Shortcuts in a camera's live view:** the porch light and front door lock right beside the porch camera.
- **A light's effect, preset or color** can be a Home shortcut, and **a light can stay on** when All off is tapped.

### Settings and everyday use

- **Search Settings** to find any setting by name, and **browse everything** Home Assistant has in Find a Device.
- **Settings is regrouped** into This display, Pages & features, and Tools & support, and Sports and Vehicles explain what they need.
- **The PG button** can open a page or control a device, instead of the screen saver.
- **Home Assistant's details in About,** with a shortcut to its own Settings.
- **A new popup look,** and holding anything opens its menu the same way everywhere.

### More reliable

- **No false all-clears:** a lock that's still moving, a car that hasn't confirmed it's locked, or a garage that isn't answering is never called secure.
- **Energy doesn't guess** while one of its sensors isn't reporting, and a car's card says how old its readings are.
- **Cards keep their size** with long names, and many layout fixes for phones, portrait tablets and small displays.
- **Screen readers** hear more of the media controls and lists.
- **The Steampunk theme is gone;** a display that used it switches to Flat.

## 2.49.1

- Wrestling cards use show artwork and accent colors when available, with a separate company badge.
- Sports keeps the company logo visible for promotions with no upcoming shows when Wrestling Events provides a company image or badge.

## 2.49.1

- Wrestling cards use show artwork and accent colors when available, with a separate company badge.
- Sports keeps the company logo visible for promotions with no upcoming shows when Wrestling Events provides a company image or badge.

## 2.49.0

- **Pro wrestling on the Sports page.** Each promotion you follow with the [Wrestling Events](https://github.com/power-geek-tech/ha-wrestling-events) integration gets its own card beside your TeamTracker teams: the promotion's logo, the day with the bell time (or *Time TBA* until it's announced), the next show's name and kind (Weekly TV, Tour, Major event), when the bell rings, the venue and city, and the first announced matches. The show's artwork, when there is some, sits faintly behind the card.
- **The Schedule lists each upcoming show,** up to six per promotion, beside the games. Tap a show for its details: when and where, the whole match card (or the show's notes), the promotion's other shows coming up, and the data source's credit.
- **No spoilers.** Results show only when Wrestling Events keeps them (its *Show results* setting) and only after you press **Show results** in a show's details. A card that looks like it holds results stays hidden, as the integration marks it.
- **Home's Sports card** shows each promotion's next show, and **Settings → Sports** switches promotions on and off there like teams. Holding a promotion offers the same menu as a team: Show details, Rename, Move, Hide and more. Settings also says when Wrestling Events can't reach TheSportsDB.
- PG Dash finds these sensors by the integration's `wrestling_events_schema` attribute, never by their names, and only reads them. Its calendars already show on the Calendar page.

## 2.48.0

- **A Sports page.** Every team you follow with TeamTracker gets its own card, like a thermostat on Climate: both teams' logos large, with a faint copy of each behind the card in the teams' colors, their names and records, and the day and time in the middle. Under a line it says what's next in the sport's own words (*Puck drop in 2 days*, *Tipoff in 3 h 20 min*, *Kickoff*, *First pitch*), with the stadium and town on the left and the betting line, over/under and channel on the right; a long list of channels stops at two lines. With *Team logos* off, each team gets a circle in its color with its short name. A game that's on is marked *LIVE* and goes to the top, full width on a wide screen, with the clock, the last play, the down and distance, a dot by the team with the ball, and each side's chance of winning. Beside the cards, **Schedule** lists every game: on now, coming up (soonest first), results with a W or L, and teams off this week.
- **Tap a card or a Schedule row for the game's details:** the score large, the last play, when and where, the channel, the line and over/under, timeouts, a switch for Home's Sports card, and the sensor in Home Assistant.
- **Press and hold a team** (its card or its row in Schedule) for the same kind of menu as a thermostat: Game details, More settings, Rename (this display only), Move, *On Home's Sports card*, Hide and Sports settings. Hold an open part of the page to adjust its layout, as on every page. Interface lock keeps only the game and Home Assistant.
- **The page is only in the navigation when Home Assistant has TeamTracker sensors.** Displays saved before 2.48.0 get it switched on once; turn it off in **Settings → Sports** or **Pages & Rooms**. PG Dash still only reads TeamTracker's sensors.
- **Home's Sports card:** a tap on a game now opens its details instead of Home Assistant's dialog (*More settings* there still does). Holding the card offers **Open the Sports page**.

## 2.47.0

- **Calendars never share a color by chance.** Each calendar gets its own color in order of name, so up to eight are always different. Before, two calendars could land on the same one. **Settings → Calendar → Colors** lets you pick a calendar's color yourself, from eight, and every display follows. *Automatic* puts it back.
- **Mini's timers fit.** On Mini's one-row clock card, each running timer is now a small chip with its countdown, like the alerts chip, instead of a row too wide for the card. Tap it for the Timer popup. A ringing timer's chip is *Dismiss*.
- **The Timer popup lists the running timers,** with Pause, +1 min and Cancel, above the choices for a new one, on every layout.
- **Play together:** speaker names are plain text again, lined up on the left. They were drawn as pills. Entity IDs line up under the name on Mini.

## 2.46.2

- **Up next is never cut in half on a wide Home.** When the first column leaves it less room than one event needs (a running timer makes the clock card taller), it shows just the next event on one line, instead of an event with its second line cut off.

## 2.46.1

- A maintenance release with no changes of its own, for trying 2.46.0's update steps: the display you install from should reload right away, and Settings → About should show *Refresh now* on any display still running 2.46.0.

## 2.46.0

- **The display you install from reloads right away.** After *Update now* → *Install*, that display reloads onto the new version as soon as Home Assistant has it, instead of waiting for a quiet moment. Other displays still reload at their next quiet moment.
- **Refresh now in Software update.** When Home Assistant has a newer version installed than the one this display is running, Settings → About shows *PG Dash X is installed*, with a **Refresh now** button that blinks until the page is on the new version. The About entry says *refresh for X* too. Refresh now (and Refresh Dashboard) now refreshes every copy PG Dash loads from, not just the one that's running.

## 2.45.3

- **Sports has its own place in Settings**, under Pages & features, beside Vehicles. Its settings used to sit at the bottom of Home Page, easy to miss. The entry says how many teams you follow, or *Needs TeamTracker*. It now has a **Sports card on Home** switch too, with the teams, *Show games* and *Team logos* as before.

## 2.45.2

- **Check now finds a new release straight away.** It now does what the Marketplace's *Refresh information* does for PG Dash, so a release published minutes ago shows as ready in a second or two. Before, it only reread what Home Assistant already knew.

## 2.45.1

- **Software update** in Settings → About: *checked … ago* now counts hours and days, instead of saying *earlier today* for any check over an hour old.

## 2.45.0

- **Check for updates in Settings → About.** A new **Software update** card, first in About, says whether PG Dash is up to date or a newer version is ready, and which version you have. For administrators:
  - **Check now** asks the Marketplace to look again; a moment later PG Dash says what it found.
  - **Update now**, when a newer version is ready, shows what's new, then installs it. Every display reloads onto it at a quiet moment, as with the notice on Home. It works here even if you switched the Home notice off or chose *Later*.
  - **Open in Home Assistant** opens Home Assistant's own update window for PG Dash.

  The *Update notice on Home* switch moved into this card. Settings shows *2.x.y is ready* beside About when there's an update. If PG Dash wasn't installed from the Marketplace, the card says so, since there's nothing to check.

## 2.44.0

- **PTZ cameras: positions and patrols in the live view**, for cameras in Home Assistant through UniFi Protect. A camera that can turn gets three things beside its video (below it on phones and upright screens):
  - **Positions.** **Home** is always there. Tap **Add position** and type a position's name exactly as it's saved in the UniFi Protect app: Home Assistant can move the camera to a saved position but can't list them, so each display keeps the names it's given. Tap a position to turn the camera there. It's lit for a moment while the camera moves, but Home Assistant doesn't report where the camera is pointing, so PG Dash never says it has arrived. A wrong name gets Home Assistant's own error.
  - **Patrols**, straight from UniFi Protect. The one running is lit and says *patrolling*; tap it to stop.
  - **Follow people**, Protect's person tracking, as a switch.
  
  Each position and patrol has the usual press-and-hold menu: go there or start it, **Rename**, **Move** (drag them into your order) and **Hide**, with **Hidden** to bring them back. A position you added can be removed instead. Rename and order are for this display only and never change UniFi Protect. With Interface lock on, positions and patrols still work, but nothing can be added, renamed, moved or hidden.

## 2.43.0

- **Tapping a camera opens PG Dash's own live view** instead of Home Assistant's pop-up. It looks like the camera on Security, only larger, with the camera's name and a badge in the corner. The badge goes by what's really happening, never a guess: **Live** (red) only while new frames are arriving; **Connecting** (blue) while the video starts; **Reconnecting** (amber) when the video stops coming through; **Snapshot** (purple) when live video doesn't arrive at all, with the latest picture shown instead; **No connection** (orange) when this display has lost Home Assistant; and **Offline** (gray) when Home Assistant can't reach the camera. *Try again* restarts the video, and *Open in Home Assistant* still opens Home Assistant's own pop-up.

## 2.42.0

- **Speakers & TVs is a card of its own on Home.** This display's speakers and TVs leave the room card for a card you move, collapse and hide like the others. It starts below the room. Its title line says what's playing, **+** adds another, and with two or more playing there's **Pause all**. Hold it to choose the speakers and TVs or put them in order; hide it and they go back in the room card. Phones, Compact and Mini keep them where they were. A display set up before this update stays as it was until you switch the card on in **Settings → Home Page → Cards on Home**.
- **A camera on Home.** Choose one in **Settings → Home Page → Camera on Home**, or switch on **Show on Home** in a camera's press-and-hold menu on Security. It shows a snapshot every 10 seconds, or the live picture where *Live view* is on (the same setting as on Security), and a tap opens the live video. *Main view on Security* follows whichever camera is first there. Hold the card to switch Live view or change the camera. It's off until you choose one.
- **Sports scores on Home**, for homes with the [TeamTracker](https://github.com/vasqued2/ha-teamtracker) integration. PG Dash only reads TeamTracker's sensors: it installs nothing and gets no scores of its own, and works the same without it. A game that's on comes first, with a red dot, the score and the clock; then the next game (when, and the channel) and the latest results. Collapsed, the card keeps a live score in view. **Settings → Home Page → Sports scores** chooses the teams, **Show games** *Always* or only on *Game days*, and **Team logos**. A display set up before this update starts with the card hidden.
- **Home's columns scroll when they're full.** On a wide screen, a column with more cards than fit now scrolls instead of drawing one card over another.

## 2.41.3

- **Clock Mode: the three blurs really differ now.** In 2.41.2, Weak, Medium and Strong all looked about the same, and all very blurred: the blurred copy was made small and stretched to fit the screen, and the stretching blurred it a lot on its own. It's now made at about the screen's size, so **Weak** just softens the photo, which is still plainly itself; **Medium** is clearly blurred, with the shapes still there; and **Strong** leaves mostly colors and soft shapes, though less than the old blur did.

## 2.41.2

- **Clock Mode: three strengths of blur.** **Photo look** is now **Photo blur**, with **None**, **Weak**, **Medium** and **Strong**. Strong is the blur 2.41.0 had, and a photo that was set to Blurred stays Strong; Medium is a quarter softer and Weak half as strong, so the photo stays easier to make out.

## 2.41.1

- **Clock Mode: Reduce burn-in moves the photo too.** With a background photo set and **Reduce burn-in** on, **What moves** chooses **Clock**, **Photo** or **Both** (the default). The photo shifts by a few pixels every 5 minutes, never more than 4 in any direction, too little to notice but enough that no pixel stays lit the same way all night. The clock still moves every minute, as before. Without a photo nothing changes.

## 2.41.0

- **Clock Mode: a background photo of your own.** **Settings → Clock Mode → Screen → Background photo** has **Upload a background photo**: pick a picture from this device and it fills the screen behind the clock instead of black. Once a photo is set, the button becomes **Clear background**, as on Flat, and **Photo look** chooses **Clear** (the photo as it is) or **Blurred** (soft, so the time stands out more). Every word on the clock gets a soft dark halo that hugs the letters, not a box, so the photo still shows around them and the text stays easy to read on a bright sky. At night the photo dims with the text. The blurred copy is made once when Clock Mode opens, so even a weak tablet isn't slowed down. The photo is uploaded to Home Assistant and shrunk to fit first; uploading needs a Home Assistant administrator. Thanks for the idea (#2).

## 2.40.0

- **Sync with another: tidy up this device's old displays.** When a device you set up before syncs with another display, Setup now asks one last question: *This device has a display of its own saved*. It lists the display or displays this device used before, then offers **Delete them** to remove their settings for good, so the list of displays to sync with stays tidy, or **Keep them**, so they stay in the list and you can delete them later. A display that another device still syncs with isn't offered, and the display you're syncing with is never changed. Thanks to @dalmax61 for the idea (#12).
- **Flat: a background photo of your own.** **Settings → Appearance → Flat → Background photo** has **Upload a background photo**: pick a picture from this device and it fills the screen behind the cards. The cards, accent and mode don't change. Once a photo is set, the button becomes **Clear background**. The photo is uploaded to Home Assistant and shrunk to fit first, so even a weak tablet draws it easily. It's kept on this display, so synced devices show it too, and it shows on Flat only, not on the themes drawn over Flat. Uploading needs a Home Assistant administrator, the same as car and birthday photos.

## 2.39.1

- **Themes load again.** jsDelivr, where the downloadable themes come from, had a failed copy of 2.39.0 stuck in its cache, so every theme but Flat, Studio, Starship, Synthwave and Steampunk said *Couldn’t load the theme*. If jsDelivr does that again, PG Dash now gets the theme straight from GitHub.

## 2.39.0

- **Clock Mode: Tap anywhere to close is now on for every display.** It's the default from now on, and this update switches it on for displays that had it off. The first tap still only shows the buttons, so a tap in the dark never presses anything; the **Exit Clock Mode** button gives way to a line under the buttons, *Tap anywhere again to exit Clock Mode*, and the next tap outside them closes it. With no quick actions, one tap closes it. Prefer the button? Turn off **Settings → Clock Mode → Tap anywhere to close** and **Exit Clock Mode** comes back.

## 2.38.1

- **Shades and Energy collapse, like Home's other cards.** Tap the chevron in the title row, or press and hold the card and choose *Collapse*. Collapsed, Shades still says how many are open and keeps its Open and Close buttons, and Energy shows the power in use now. Each display remembers its own choice, and it travels in a settings export.

## 2.38.0

- **See how much power the house is using, on Home.** A new **Energy** card shows the power in use right now and a small graph of the last six hours, with its peak. If Home Assistant's Energy dashboard knows your grid, solar panels or batteries, the card adds them up and shows what each one gives. Tap the number for Home Assistant's own panel. It starts above Shortcuts on a wide screen and above Family on portrait screens and phones, and you can move or hide it like the other cards. In **Settings → Home Page → Energy**, choose *Automatic* (the Energy dashboard's power sensors) or any power sensor, such as a whole-house meter or a smart plug. It's light on older tablets: one plain line, redrawn every five minutes. New displays start with it on; a display you set up before this update keeps its Home as it was until you turn it on.

## 2.37.0

- **Shortcuts on the Climate page.** In **Settings → Climate & Weather**, **Add Shortcut** puts a light, switch, fan or shade on the Climate page, so the ceiling fan or the shades on a sunny window are right beside the thermostat. They're small buttons in a card of their own, under the rooms: a tap turns one on or off, or opens or closes a shade, and each one shows its room. Up to eight. Press and hold one to remove it or move it. Garage doors and gates can't be added. Nothing changes on the Climate page until you add one.

## 2.36.0

- **Shades are a card of their own on Home.** The Home room's shades, blinds and drapes now sit on their own card, apart from the lights, so you can put them where you like: it starts above Shortcuts, and you move or hide it like Home's other cards (press and hold it and choose *Move*). It takes the name you gave the Shades page, so it might say *Blinds* or *Drapes*. With two or more there are buttons to open or close them all at once. Hide the card and they go back with the lights. The Compact and Mini layouts keep them with the lights, as before.

## 2.35.1

- **See which displays are still in use.** In the list of displays to sync with, each one now says when it was last used (*Last used today*, *Last used 5 months ago*), from any of its devices, so a display set up long ago and forgotten stands out. A display that hasn't been opened since this update shows when it last changed instead. A screen that stays open all day keeps its date up to date by itself.
- **Delete a display you don't use any more.** Each display in that list has a **Delete** button; tap it, then *Tap again to delete*. It's removed for good, and an old copy saved on another device can't bring it back. A device that was still using it starts setup again.

## 2.35.0

- **Open a page from an automation.** A display can now follow a helper: choose an `input_select` or `input_text` in **Settings → Layout & Default Page → Follow a helper**, and when an automation sets it to a page's name, such as *security* or *Climate*, the display opens that page by itself, closing Clock Mode if it's showing. Only a change counts, so people can still leave the page, and **Return to Default Page** brings the display back as usual. You can also add `?page=security` to the dashboard's address, so a kiosk browser can load a display straight onto a page. Details and an example automation are in the Clock and kiosk guide.

## 2.34.3

- **Fixed:** on some Android tablets, **Import Dashboard Settings → Choose file** offered only the camera apps, so a saved settings file couldn't be picked. The picker now asks for text and settings files, which brings up Files instead. If a device still can't open the file, the sheet now says to copy the file's text on another device and use **Paste text**.

## 2.34.2

- **Fixed: syncing could put both displays back to older settings.** When the device you were syncing had an old copy of the other display saved, syncing sent that old copy back to Home Assistant as if it were new, so both screens went back to it. Syncing now reads the display from Home Assistant first and never changes its settings, only adds this device to it.
- **Stop syncing gives back what you had.** Syncing from **Settings → Device** replaces this device's settings with the other display's. It now keeps a copy of them on the device first, and **Stop syncing** brings them back.
- **Clearer list of displays to sync with.** Each one now shows its room and when it last changed (*Last changed 3 months ago*), so an old copy of a display stands out, and a display this device already syncs with isn't offered. The list is read fresh from Home Assistant, and it says which Home Assistant user's displays it shows: only displays set up while signed in as the same user can sync.

## 2.34.1

- **Fixed:** a synced device showed the name of the device it synced with. The name you give it in setup is now its own: **Settings → Device → Name** shows it, and changing it there renames only this device. A device synced in 2.34.0 gets the name it was given back. The separate *Device name* row is gone, since Name is now that.

## 2.34.0

- **Name the device first.** Setting up a new display now asks *What should this device be called?* right after **New display** or **Sync with another** (or first, when there's no other display yet), such as *Kitchen tablet* or *Sam’s phone*. A new display takes that name. A synced device keeps it as its own, so Settings can tell the devices apart: **Settings → Device → Device profile** lists them by name, and a synced device has a **Device name** of its own under the display's **Name**. Sync with another from Settings asks for it too.

## 2.33.0

- **Sync a display that's already set up, from Settings.** **Settings → Device → Device profile** now says *Not synced* on a display that shares its settings with no other device, with a **Sync with another** button. It opens the same list a new display gets (a display that looks like this device at the top), then the device questions, and **Sync**. This device's own settings are replaced by those of the display it syncs with, so export them first to keep a copy. It keeps the Dashboard Tutorial as done. Once synced, the row lists the other devices and offers **Stop syncing**, so a display syncs and stops syncing from the same place.

## 2.32.0

From a user's report (issue 12):

- **Sync a display across devices.** Setting up a new display now starts with a choice: **New display** sets this screen up on its own, as before; **Sync with another** shares the settings of a display you've already set up. Choose which one (a display that looks like this device is at the top, marked *Looks like this one*), then what kind of device this is, and the Dashboard Tutorial follows. From then on the devices share one display: its pages, rooms, theme, shortcuts and everything else, and a change on one shows on the others within moments, without a reload. It works from any browser, any address (at home, Tailscale, Nabu Casa) and any device, such as a Mac and a wall tablet.
- **Each device keeps what's its own.** Its system, type and size, and, for a device of another kind (a computer synced with a tablet), its zoom, layout and where the navigation sits. Devices of the same kind share those too. Each one also has the tutorial for itself.
- **Settings → Device → Device profile** lists the other devices a display is on. On a synced device, **Stop syncing** keeps a copy of the settings as a display of its own; the others go on as they were. A factory reset on a synced device does the same, then starts that device again, and leaves the display it shared alone.
- This replaces 2.31.0's *Is this the … display?* card: the same phone at another address now finds its display at the top of the Sync with another list.

## 2.31.0

From a phone user's list (issue 11):

- **Clock Mode has its own icon on a phone,** a screen with a clock in it, instead of the moon, which looked like a dark mode switch.
- **On a phone, a tap anywhere closes Clock Mode,** as it can on a computer. **Settings → Clock Mode → Tap anywhere to close** still turns it on or off for any display.
- **The same phone away from home finds its settings again.** When the Home Assistant app switched to its outside address (Nabu Casa, or your own), PG Dash took the phone for a new display, because a browser keeps each address's saved data apart. Setup now asks **Is this the … display?** when the phone looks like one already set up, and **Yes, use its settings** picks them up. (A browser can't see a device's MAC address; it goes by the browser and screen.)
- **Fold Security's lists.** Tap *Locks & garage*, *Outside doors & windows*, *Inside doors* or *Smoke, CO & leaks* to fold it to its title, which still says how many there are and what's open. To put the alarm and locks above the cameras, hold an open part of the page and choose **Adjust layout**.
- **Fixed:** on a phone, a light shortcut's color button covered the light's name. It now sits beside it.
- **Template sensors count as a room's temperature and humidity,** also without a device class (by unit: °F, °C or K, or % with *humid* in the name), and a sensor named *weather*, *outdoor* or *outside* counts when you put it in the room yourself, as with a helper.

## 2.30.0

- **The Vehicles cards look the way they first did,** open and simple, without a box around each part. Everything you can tap still works: fuel or battery and range, the odometer, the lock, climate, tires, the place and the photo.
- **Choose what each car's card shows.** Press and hold a part of the card, such as the odometer, and choose **Move to Details** to take it off that car's card. To add something, open **Details**, press and hold any reading or control (say, the tailgate) and switch on **On the car’s card**. Each car keeps its own choices, on this display only. **Settings → Vehicles → On each card** still decides for every car at once.
- A tap or hold on a part of the card no longer makes it sink in.

## 2.29.0

- **Fixed:** on a phone, a car's Details was wider than the screen, so you had to scroll left and right to see the values. Long names now wrap onto a second line and the value stays in view on the right. The entity ID is gone from these rows; it's still in each row's own popup and menu.
- **Fixed:** a row in Details no longer sinks in when you tap it or hold it.
- **Press and hold a reading or control in Details** for the same kind of menu as everywhere else: open it, Rename, Move, Hide, and a switch for whether it waits behind *Show more* or *More controls* or shows straight away. All on this display only; anything hidden comes back from *Hidden* at the bottom of Details.

## 2.28.1

- **Fixed:** opening the dashboard, especially in the Home Assistant app, briefly showed a greenish screen before your theme appeared. It now opens in your display's own theme and mode from the first moment; a new display opens in Flat, in your device's light or dark mode.

## 2.28.0

- **A cleaner, more polished Vehicles page.** The cards have a calmer look: larger numbers for fuel or battery and range, the stats as tiles, and the model's name in small capitals under the car's.
- **Every part of a car's card does something when you tap it.** Fuel, battery, the odometer and the lock open their history, with a graph for numbers and a list of changes for the lock and doors. Climate opens the car's climate controls. Tires open a view from above with each tire's pressure. Tap the photo for Details.
- **Where the car is, on a map.** Tap the place in the card's top right corner to see the car on a map, the same way you see a person.
- **Hold a car's card for its menu,** as with a thermostat: Lock or Unlock, Remote start, Climate, Show on the map and Details, then Rename, Change photo, Move, Hide and Vehicle settings.
- **The car's climate shows more.** You see the cabin and outside temperatures, the temperature it's set to with − and +, its modes, and switches for the defrosters and seat and steering wheel heaters the car reports.
- **Details shows real information.** Readings people care about come first: fuel, range, odometer, oil life, tire pressure, the 12-volt battery and the outside temperature. Each one opens its history. Firmware, versions and other things you rarely need are under *Show more*. Controls work right in the popup (switches, *Press*, Lock and Unlock). Ones you rarely touch, like force refresh and software updates, are under *More controls*.
- **New in Settings → Vehicles:** show or hide each car on this display, arrange the cars' order, choose which tiles each card shows (Odometer, Locks & doors, Climate, Tires, Last updated), and set when fuel or battery turns red (10, 15, 20 or 25%).
- **Fixed:** a room sensor's history graph went blank while a timer was running.

## 2.27.0

- **A page for shades, blinds and drapes.** Every room's window coverings in one place, with *Open* and *Close* for each room. Garage doors, gates and doors stay on Security. Households call them different things, so in **Settings → Shades** you pick the page's name: *Shades*, *Blinds*, *Covers* or *Drapes*. The navigation's name and icon change to match. The page shows in the navigation only when Home Assistant has some.
- **Choose which way a shade's tile is dragged.** In the same settings, *Swipe direction*: *Left and right* (right opens, left closes, as before) or *Up and down* (up opens, down closes). It applies on the new page and on Home. A shade that can't stop part way opens or closes with a swipe in that direction, and a tap still works.
- **Shades are on Home by themselves.** A room's shades and blinds now come onto Home in that room's card, the way lights do, and Find a Device lists them in their room. Hide, rename, move or rearrange one by holding it, as with a light.
- **Hide the *Add a speaker or TV* box.** In a room with no speaker or TV, hold the box and choose *Hide this box*. The room's lights and shades get its space. Turn it back on in **Settings → Home Page**.

## 2.26.2

- **The navigation scrolls when the pages don't fit.** With Vehicles added, a tablet's navigation could run off the screen, so the buttons at the end couldn't be reached. Now the buttons keep their size and the navigation scrolls instead. A column at the side scrolls up and down, and a bar slides sideways (it stays centered when everything fits). The current page's button scrolls into view, and when you rearrange the icons, dragging one to the end scrolls the rest into view. Phones work as before.

## 2.26.1

- **Smaller Vehicles cards that scroll.** Each card is about a third shorter, with a smaller photo, name, icons and buttons, and keeps its own height instead of filling the screen. When the cars don't fit, the page scrolls, so nothing at the bottom of a card is out of reach.
- **Upload a photo of a car.** A car whose integration has no picture (Kia's has none) shows *Add a photo* on its drawing, and Details has a Photo row to upload or change one. It's saved in Home Assistant and shows on every display; *Use the car's own* goes back to the integration's picture. Uploading needs an administrator, as other photos in PG Dash do.
- **Reads real cars better.** A car's 12-volt battery is no longer shown as if it drove the car, a window or mirror heater isn't an open window, and *Start hazard lights* isn't taken for remote start. A low-fuel warning shows when the car gives no fuel level, the tires show from a status sensor's own pressures or a tire warning, doors summed up in one sensor count, and makers' names are shortened ("Kia USA TELLURIDE" is "Kia Telluride", "Ford Motor Company" is "Ford").

## 2.26.0

- **A Vehicles page.** A card for each car, laid out like a thermostat card on Climate, with the car's photo where the dial would be (from Home Assistant when its integration has one, otherwise a drawn car). Under it: fuel or battery with the range (a hybrid shows both, an EV says when it's charging or plugged in), the odometer, the locks, any door or trunk left open, the cabin's climate and the tires, with where the car is and when it last reported. Lock, Unlock, Start, Climate and Details sit at the bottom, and only the ones the car provides show. Unlocking and remote start ask first, as the house's locks do. Details lists everything else the car reports, and a tap opens Home Assistant's own panel for it. The page is in the navigation only while Home Assistant has a car, and it's switched on once for displays that show Security. Settings has a Vehicles section that lists each car and what PG Dash reads from it.

## 2.25.15

- **Hyperspace's stars twinkle at random.** They used to twinkle in two big sets, so half of them flared together on a steady beat. Now most stars shine steadily at their own brightness, and the rest twinkle in twelve small groups spread across the sky. Each group has its own random timing: how long it rests, how fast it flares, how bright it gets and how long it holds, with now and then a quick second flicker, and no two keep time. It's no more work for a tablet than before.

## 2.25.14

- **Hyperspace is full of stars.** About 1,400 more fill the open sky, never on a ship, a fire or the planet, and they twinkle brighter and livelier, dipping low and flaring to full. They go into the same two layers as before, so a tablet does no more work.
- **Nothing on Command Center's heroes blinks any more.** The glow from the console lights behind them spilled onto Blue's shoulder, Yellow's shoulder and arm, and Pink's shoulder, and the picture was darkened there so the lights could look off, which showed as a dark patch on Pink's arm. Each hero is now left out of every glow, and shown exactly as in the original picture.

## 2.25.13

- **Data Rain no longer redraws the whole screen 32 times a second.** Its code now slides down a symbol at a time instead, exactly as before but far lighter on a tablet.
- **Studio is much lighter on the graphics chip.** Its drifting colors were large blurred, blended blobs, and every card's frosted glass had to be blurred again on every frame as they moved. The blobs are now soft gradients, and the cards, tiles, logo and side rail, which sit over that soft background where frosting hardly shows, are no longer frosted. Settings and the other panels that open over the cards keep their frosted glass. It looks the same.
- **The playing-music bars** move by scaling instead of changing height, so they no longer make the page lay itself out again many times a second.

## 2.25.12

- **Kaiju Alert, Command Center and Hyperspace are much lighter on the graphics chip**, as Dead End ’77 became in 2.25.10, so they run smoothly on low-powered tablets instead of risking flicker. Each glow covers only its own patch of the picture and nothing is blended. The searchlights, Kaiju Alert's alert label, Command Center's rings and the liquid in its tube no longer redraw themselves on every frame. They look the same.

## 2.25.11

- **Dead End ’77's train no longer shows double.** 2.25.10 faded the far end of the moving train to see-through, so the still train in the picture showed through it. That end fades to dark again, as before, and the moving train is cut off cleanly where it starts. The red light on top of the tower now glows steadily.
- **Settings → Appearance no longer tags each theme** with *Dark* or *Light & dark* after its name.

## 2.25.10

- **Dead End ’77 no longer flickers on tablets.** Each of its glows (the neon, windows, lamps, fire and door) was a full-size copy of the picture, wider than the screen, blended over everything beneath it, and the train redrew itself in 3D every frame. Together they could use up a tablet's graphics memory, so parts of the screen, the settings among them, disappeared and came back. Each glow now covers only its own patch, nothing is blended, and the train slides along without redrawing. It looks the same.

## 2.25.9

- **The picture themes work on phones.** Kaiju Alert, Command Center, Hyperspace and Dead End ’77 are far wider than a phone's screen, which showed only a narrow slice. Now, on a phone or any tall screen, each rests on its best part (the creature, the tube, the cruiser, the BAR sign) and drifts slowly across the whole picture and back, about every minute and a half, with its fires, lights, lasers, train and the rest moving along with it. With Animation off, it stays on its best part.

## 2.25.8

- **Data Rain pours down much faster** now, many times its old speed, and each stream of code fades away to nothing behind its bright head.
- **The navigation matches the picture themes:** Kaiju Alert's is ash and alarm orange with a red-edged bar, Command Center's buttons each take a hero's color, Hyperspace's glows cockpit cyan, and Dead End ’77's has street-lamp amber labels with the page you're on lit like the neon sign. Kaiju Alert also gets the soft shade behind a side navigation.
- **Beach House, Mountain Lodge and Ski Chalet are under *Everyday*** in Settings → Appearance, with Flat and Studio. **Dead End ’77 is last in Inspired**, after Kaiju Alert, and the themes' one-line descriptions in Settings → Appearance match how they look now.

## 2.25.7

- **Sakura City is now called Dead End ’77**, after its run-down street at night. A display already using it keeps it, under the new name.
- Its elevated train runs twice as fast.

## 2.25.6

- **Sakura City's elevated train now rolls by**, car after car without end, along the track in the picture and at its own angle, coming out of the haze at the far end. With Animation off, it stands still.

## 2.25.5

- **Sakura City is now a wet city street at night:** brick walk-ups with fire escapes, a red neon BAR sign, an elevated train and a skyline under dark cloud. The neon buzzes and stutters (its R more than the rest), rain falls, a fire in a barrel flickers with smoke and embers rising off it, a smoker's cigarette glows as he draws on it and trails a curl of smoke, the street lamps hum while the one over a door is dying, windows in the skyline go dark and light again, the tower's beacon blinks and the cloud drifts by. With Animation off, it all holds still.
- Sakura City is now always dark, since its picture is a night scene, and its setting is *Rain* in place of *Petals*. A soft shade behind the navigation keeps its labels easy to read.

## 2.25.4

- **Hyperspace has a new background:** a space battle over a planet, with a ringed station, a great cruiser, a burning warship and fighters everywhere. Red and green lasers now fire from the ships' guns at random: each bolt leaves the muzzle, flies out and fades away into space. The stars twinkle, engines and thrusters flicker like big candle flames, and smoke drifts up from the fires and thins away. With Animation off, it all holds still and no lasers show.
- A soft shade behind the navigation keeps its labels easy to read over the picture.

## 2.25.3

- **Command Center has a new background:** six heroes in their colors, seen from behind, facing a tall glowing tube in a command room. Liquid rises inside the tube in streaks of light and bubbles while the tube glows brighter and dimmer. The orange rings on the pillars glow, their light spilling onto the pillars, and flare in a double beat. The blue light strips shimmer, light runs up and down the lamp columns, and the console buttons blink on and off at random. With Animation off, it all holds still.
- A soft shade behind the navigation keeps its labels easy to read over the picture.

## 2.25.2

- **Kaiju Alert has a new background:** a city burning at night, a giant creature rising over it and helicopters overhead. It moves where the picture does: the creature's spines swell with light and its eye and open jaws burn brighter, the fires flicker, two helicopter searchlights sweep over the city and their red beacons blink, dark smoke drifts across the sky, embers rise and ash falls. The alert bar along the bottom now has a pulsing *Emergency Alert* label and a scrolling ticker of notices. With Animation off, it all holds still.
- The picture fills any screen shape, kept centered on the creature.

## 2.25.1

- **Halloween is spookier, and sillier.** Ghosts appear out of nowhere, wobble about (one turns a loop-the-loop) and vanish in a puff. Another hangs down from the top of the screen to peek. Skeletons stroll along the bottom: one stops for a little hop, the other tips its top hat. Bats flap past, a jack-o'-lantern pops up to grin and wink, and now and then lightning flashes across the sky. They come and go at odd times, never in step, and pass in front of the cards without getting in the way of a tap. With Animation off, they all stay away and the picture is as before.
- **Starship, Synthwave and Steampunk** are now listed under *Inspired* in Settings → Appearance, so *Everyday* has Flat and Studio.

## 2.25.0

- **One Animation switch for the whole display**, in *Settings → This Device*. On, everything moves as it was drawn to: the theme's background and effects, the weather sky, panels, cards and players. Off, nothing moves and nothing blurs, for older or slower displays. A device set to reduce motion in its own settings still holds still.
- **Gone, because Animation covers them:** *Background motion* (Auto, On, Off), the slow-display check, each theme's own effect settings (Christmas's lights and snow, Winter's snowfall, Spring's petals and so on), and *Enhanced animations* under Climate & Weather. Every theme now runs all of its effects, Christmas's snow included, and the weather sky is always there, moving or still by Animation.
- A display that had *Background motion* set to *Off* starts with Animation off, which is the closest match. Turn it back on in This Device if you like.
- **Appearance:** Seasonal and Inspired fold away unless they hold the theme you're using, and each shows how many themes it has. **Preview** beside a theme shows it for 10 seconds without choosing it, with *Use it* to keep it. The Theme schedule's description is shorter while it's off.

## 2.24.2

- **Settings → Appearance is easier to look through.** The themes are now a list, each with a small picture, its name and a line about it, grouped as Everyday, Seasonal and Inspired. Before, they were large cards two to a row, with a lot of scrolling to see them all.
- Tap a theme to choose it, and it opens right there with its own settings: Mode, Color, Accent, Background, and things like Christmas's lights or Winter's snow. They used to sit in separate cards further down.
- Theme schedule, Birthdays, Lights and Motion are under a **General** heading below the themes.

## 2.24.1

- **Picking a theme works while the theme schedule is on.** Before, if the schedule was showing a theme today (Christmas in December, say), choosing another theme in Settings → Appearance seemed to do nothing. Now your pick shows straight away, and the schedule takes over again when its own choice changes, such as on January 1 when the Christmas rule ends.
- While your pick is showing, the Theme schedule card says so and offers **Back to the schedule**.

## 2.24.0

- **Auto follows the sun.** In Settings → Appearance, a Mode of *Auto* now turns light at sunrise and dark at sunset, by Home Assistant's sun. It works in every theme with a light and a dark mode: Flat, Studio, the seasonal themes, Sakura City and Beach House. Before, Auto followed Home Assistant's own dark mode, and it still does on a Home Assistant without the sun.
- A display already on Auto starts following the sun after this update. Choose Dark or Light to keep one look all day.

## 2.23.0

- **Eight new themes, each inspired by a familiar look and with colors of its own.** Choose one in Settings → Appearance, or put one in your theme schedule.
  - **Data Rain:** green on black, with columns of glowing code falling behind the cards, like a 90s cyber-thriller.
  - **Sakura City:** an anime-style evening, with a city skyline under a big moon, cherry trees in bloom, a blossoming branch and drifting petals. In light mode it's a pastel spring day.
  - **Beach House:** a wide sea under the sun or the moon, a dune with beach grass, a cottage on stilts and a lighthouse, with waves rolling in and the odd gull.
  - **Mountain Lodge:** warm timber colors and snow-capped ranges at dusk, a lodge with glowing windows on the ridge, and mist drifting through the valley.
  - **Ski Chalet:** indoors and cozy, with a log wall, a window onto the slopes at night with a chairlift and snow falling outside, and a stone fireplace with a flickering fire.
  - **Hyperspace:** deep space for space-opera fans, with nebulae, the edge of a planet, and stars flying past as if you're at speed. *Jump* turns them into long streaks.
  - **Command Center:** the bold colors of 90s team-hero TV, with a glowing viewing portal, bands of hero colors and consoles whose buttons blink.
  - **Kaiju Alert:** a disaster-film city under an ash-gray sky, with an evacuation-map grid, power lines, a distant creature glowing in the haze, falling ash and an emergency alert bar along the bottom.
- Sakura City and Beach House follow your Mode (light or dark). The other six are always dark. None of them uses the accent color, because each has its own.
- Each theme has its own settings for its motion, such as the petals, the fire, the stars or the alert bar. Like every moving theme, they hold still with Background motion off, under a popup and in Clock Mode.
- All the art is original and drawn for PG Dash. The themes use no names, characters or pictures from the films and shows that inspired them.
- Like the seasonal themes, each one is downloaded only when a display first shows it.

## 2.22.3

- **More Christmas in the Christmas theme.** Behind the cards there's now a snowy hillside with decorated trees, snowmen, a pile of presents, Santa waving beside his sack of toys and a reindeer, under a moon and stars. Santa's sleigh and his reindeer sit in front of the moon, and with Background motion on they fly across the sky now and then. The scene fades out under a navigation on the side, so its labels stay readable.
- Background motion off, an open popup and Clock Mode now also stop the seasonal themes' lights, snow, fog and the like, which kept moving before.

## 2.22.2

- **Christmas lights that come alive.** The bulbs now light and go dark like a real string: *Twinkle* runs a show that chases along the string, takes turns between two sets, fades in a slow wave and sparkles, and a new *Chase* setting only chases. *Steady* keeps them all lit.
- **Lights all around the screen.** The string now runs along every edge, including the one the navigation is on.

## 2.22.1

- **Seasonal decorations in front.** In the Christmas, Spring, Fall and Halloween themes, what trims the edge of the screen (the string of lights, the blossoming branches, the fallen leaves and the pumpkins) now sits in front of the cards instead of hiding behind them. They never take a tap, so everything under them still works, and they stay under popups. Spring's branches are smaller, so they only trim the corner.
- **See the season through the cards.** While a seasonal theme shows, the cards and tiles are a little see-through, so the falling snow, leaves and petals show behind them. Popups stay solid.
- On a birthday, the bunting, streamers and balloons stay on top of a seasonal theme's decorations.

## 2.22.0

- **New weather skies.** The moving sky behind *Outside* on Home, and at the top of the forecast, is redrawn to look like a TV forecast: full, sunlit clouds that drift at different depths, a bright sun with soft shafts of light, rain with near and far drops that splash at the bottom, branching lightning that lights up the clouds, soft falling snow, hailstones that bounce, fog rolling through a tree line, gusts of wind, and a detailed moon with twinkling stars. Every kind of weather has its own night version.
- **Easier to read.** The words on the sky are white in every theme, dark or light, and clouds thin out as they pass behind them.
- It still follows the same rules: it moves only while *Animations* is on and the display is fast enough, and holds still under an open panel on Home and in Clock Mode. A still sky is a finished picture. Scrolled out of view, it rests.
- It's on wherever **Enhanced animations** was on. To go back to the plain tile, open **Settings → Climate & Weather → Weather** and switch it off.

## 2.21.1

Fixes for the issues reported on GitHub (thank you!):

- **Home's room card with several speakers and TVs** ([#8](https://github.com/power-geek-tech/pg-dash-next/issues/8)): the players no longer cover the devices. The devices and the players now share the card's height, and each scrolls on its own when there are more than fit. The card's header also counts switches that are on (*All off* still turns off only lights and fans).
- **Phones: the page slid under Home Assistant's header** ([#7](https://github.com/power-geek-tech/pg-dash-next/issues/7)) and stayed there. Changing pages now puts it back in place.
- **Phones: the greeting has your name** ([#7](https://github.com/power-geek-tech/pg-dash-next/issues/7)). With no person chosen for the display, a phone greets the person linked to the Home Assistant user signed in on it. Other displays are unchanged.
- **Phones: moving the dock's icons** ([#6](https://github.com/power-geek-tech/pg-dash-next/issues/6)). With *Scrolling navigation*, a move wasn't saved, so the icons jumped back; now it is. Drag an icon to either end of the bar to scroll it, and tap **Done** (in place of Settings or More) when you've finished. A tap anywhere else still ends it, and keeps your order.
- **Settings → Appearance → Birthdays** ([#5](https://github.com/power-geek-tech/pg-dash-next/issues/5)): *Add someone* and *Show it now* no longer run together over the description.
- **Settings → Find a Device** ([#4](https://github.com/power-geek-tech/pg-dash-next/issues/4)): in Frequently Used, a long entity ID no longer runs into the next device. Browsing everything without searching is on the roadmap.

## 2.21.0

- **A theme for every season, built in.** **Settings → Appearance → Theme schedule** now has a switch, **Change the theme by date**, and comes with a rule for each season: **Winter** from Jan 1 to Mar 19, **Spring** from Mar 20, **Summer** from Jun 21, **Fall** from Sep 22 to Nov 30 with **Halloween** for all of October, and **Christmas** for December. Turn it on and the display changes theme by itself at midnight.
- The rules are yours to change: edit their dates or themes, reorder them, remove them, or add your own. If you remove them all, **Use the seasonal rules** brings them back.
- **Off** means no rule applies, and neither does a helper the schedule follows, so the theme you chose shows every day.
- **New displays start with it off.** Displays that update get the seasonal rules too, switched off, so nothing changes until you turn it on. A display that already had its own rules or a helper keeps them, with the schedule on, as before.

## 2.20.0

- **Four more seasonal themes**, completing the set: **Spring**, **Summer**, **Fall** and **Halloween**, in **Settings → Appearance**. Like Christmas and Winter, each is Flat underneath, so it keeps your light or dark mode, accent and color choice, and all the decoration stays behind the cards.
  - **Spring:** blossoming branches reaching in from the top corners, a soft green meadow, and petals drifting down. **Petals**: *Gentle*, *Many* or *Off*.
  - **Summer:** a meadow with long grass and a big shade tree. In light mode a warm sun glows in the corner with faint, slowly turning rays; in dark mode it's a summer night with stars and fireflies glowing on and off. **Sun shimmer** and **Fireflies**, each *On* or *Off*.
  - **Fall:** wooded ridges in rust and amber, fallen leaves along the bottom, and leaves in three colors swaying down. **Falling leaves**: *Gentle*, *Many* or *Off*.
  - **Halloween:** a moonlit night with an old house on the hill (its windows lit), bare trees and leaning gravestones, little carved pumpkins whose glow flickers, low drifting fog and the odd bat crossing the sky. **Fog** and **Bats**, each *On* or *Off*.
- **A year of themes:** with a theme schedule you can run Spring, Summer, Fall, Halloween, Christmas and Winter by date, and the display changes at midnight by itself.
- Each loads from a file of its own the first time it shows. Displays that update keep their theme.

## 2.19.0

- **A Winter theme.** Choose **Winter** in **Settings → Appearance**. Like Christmas, it's Flat underneath, so it keeps your light or dark mode, accent and color choice. In dark mode it's a clear winter night: deep blue sky, a soft moon glow and stars, with snowy peaks, rolling hills and a line of pines along the bottom of the screen. In light mode it's a pale winter morning. The pines leave room for a navigation bar on the side.
- **Snowfall**, under **Appearance → Winter** while it's chosen: *Gentle* (the default), *Heavy* or *Off*. The snow falls behind the cards, never over them, and follows the same motion rules as every theme.
- **Schedule them together:** Christmas from Dec 1 to Dec 31, then Winter from Dec 1 to a date you choose. The rule on top wins, so Winter takes over on January 1.
- Like Christmas, Winter loads from a file of its own the first time it shows. Displays that update keep their theme.

## 2.18.0

- **A Christmas theme.** Choose **Christmas** in **Settings → Appearance**. It's Flat underneath, so it keeps your light or dark mode, accent and color choice, with deep pine and berry tones behind the cards, a line of distant fir trees along the bottom, and a string of colored lights around the edge of the screen that twinkles gently. The lights leave out the edge your navigation sits on.
- **Its own settings**, under **Appearance → Christmas** while it's chosen: **Lights** (*Twinkle*, *Steady* or *Off*) and **Snow** (*Off* by default, or *On* for flakes drifting down behind the cards). It moves only while background motion is on, and holds still under a panel, in Clock Mode, with Animations off, or when the device asks for reduced motion.
- **Schedule it:** add a rule in **Theme schedule** for Christmas from Dec 1 to Dec 31, and the display changes back by itself after.
- **The theme comes in its own file,** so PG Dash stays quick to load on every display. The display fetches it the first time the theme shows, from beside PG Dash or else from jsDelivr, a public file host that serves PG Dash's own release files, and the browser keeps it. While it loads, or if it can't, the display shows Flat and says so, with **Retry**.
- Each theme's settings belong to the display and are part of **Export Dashboard Settings**. Displays that update keep their theme, so nothing changes until you choose Christmas.
- The small test file 2.16.1 added beside PG Dash is gone.

## 2.17.0

- **Birthday decorations.** On someone's birthday, a display dresses up over whatever theme it shows: a string of cloth pennants spelling HAPPY BIRTHDAY across the top, curled foil streamers and a bunch of balloons in the corners, and a burst of confetti when Home opens or the display wakes. Home's clock card says *Happy Birthday, Mia!* with their photo and *Turns 8 today*, and Clock Mode says *Happy Birthday, Mia* at the top. Everything stays at the edges and lets taps through, so every control works as usual.
- **Set it up in Settings → Appearance → Birthdays.** Add a person from Home Assistant, which uses their name and picture, or type a name (a pet works too) and upload a photo, which goes to Home Assistant like a person's picture. Give the date, the birth year if you'd like the age shown, and how long to celebrate: *the day*, *5 days* (2 either side) or *the week* (3 either side). *Show it now* shows it for a minute.
- **A birthdays calendar works too:** choose one, and an all-day event such as *Mia's birthday* is celebrated that day. A year in brackets, such as *(2018)*, gives the age.
- The balloons and pennants sway gently only while animations are on, and hold still under a panel and in Clock Mode. Two or three birthdays on the same day share the greeting.
- Each display has its own list, and it's part of **Export Dashboard Settings**. Displays that update have nobody listed, so nothing changes until you add someone.

## 2.16.1

- **Nothing changes on your displays.** This release adds a small test file beside PG Dash, to check that the Marketplace installs it. Later themes with pictures will come in files like it, so the main file stays small.

## 2.16.0

- **Theme schedule.** In **Settings → Appearance → Theme schedule**, choose a theme for the dates you pick, such as Synthwave from Dec 1 to Dec 31. Add as many rules as you like and put them in order: the first rule that holds today wins, and outside every rule the display shows its usual theme. A range can run past New Year (Dec 15 to Jan 5), and either end can be a weekday of a month, such as the fourth Thursday of November for Thanksgiving.
- **The theme changes at midnight where your home is**, by Home Assistant's time zone, with no reload.
- **Follow a helper:** choose an `input_select` whose options are theme names (Flat, Studio, Starship, Synthwave or Steampunk), and automations can choose the theme. While the helper names a theme, it comes ahead of the rules; any other option, such as *Automatic*, leaves it to them.
- Each display has its own schedule, and it's part of **Export Dashboard Settings**. Displays that update have no rules, so nothing changes until you add one.

## 2.15.14

- **The dock's icons wiggle much more while you move them:** a faster, wider shake, with neighbors swinging the opposite way, so it's obvious they can be moved.

## 2.15.13

- **Move the dock's icons.** Press and hold any page in the dock (or the phone's bar) and its icons start to wiggle. Keep your finger down to drag that icon straight away, or lift it and drag any of them into the order you like. Tap anywhere outside the dock to finish. Nothing can be removed from here; turn pages on and off in **Settings → Pages and Rooms**, which shows the same order.
- The PG logo, Settings and More stay where they are. Holding does nothing while the interface is locked.

## 2.15.12

- **Cleaner camera tiles on Security.** Each camera shows only its name. The snapshot time and the line under the name are gone.
- **The LIVE pill is smaller.** A live camera's *LIVE* and red dot sit in a small, darker pill in the top-left corner, no longer in a bar across the whole image. The pill hides while you're moving cameras around.

## 2.15.11

- **Switches for the alarm clock and the timer.** In **Settings → Home Page**, *Alarm clock* and *Timer* each have a switch. While one is on, its options show under it: **Whose alarm** for the alarm clock, and **Starts on** (where the Timer button starts a timer) for the timer. Turn one off and its options go away.
- **Timer off** takes away the Timer button on Home and in Clock Mode, and running timers don't show on that display. It's on for every display, so nothing changes until you turn it off.
- **Alarm clock off** works as *Off* did before: Home shows no next alarm. Turning it back on goes to *Automatic*.

## 2.15.10

- **The All secure choice moved to Settings → Home Page** and is now a switch, **Detailed secure status**. Off (the default) is the chip beside *Around the house*'s title; on gives *All secure* a row of its own that says what was checked. A display that picked *Own row* in 2.15.9 keeps it.

## 2.15.9

- **Choose how All secure shows.** **Settings → Security → All secure on Home** switches between the chip beside *Around the house*'s title (**Title line**, as in 2.15.8) and a row of its own (**Own row**), which names what was checked, such as *Doors locked · garage closed*, as before 2.15.8. Each display keeps its own choice, and it travels with an export.

## 2.15.8

- **All secure moves up.** When nothing needs attention, *Around the house* on Home no longer gives *All secure* a row of its own. It's now a small green chip in the card's title line, which still opens Security, and stays there with the card folded. That frees a row for the lights and what's playing. When something needs attention, those lines show as before. On a very narrow card the chip shows only its shield.

## 2.15.7

- **Enhanced animations are on.** The moving sky behind *Outside* on Home and at the top of the forecast is now on by default, and this update turns it on for every display, including ones where it was off. To turn it off again, open **Settings → Climate & Weather → Weather** and switch off **Enhanced animations**. Your choice stays after that. It still holds still when *Animations* is off, on slow displays and in Clock Mode.
- **Easier to read over the sky.** The small *Outside* label is now full strength while the sky is showing, so a passing cloud no longer hides it.
- **Phones: no more touching rows.** On a phone's Home, *All secure* in *Around the house* sat right against the lights line under it. They now have the same gap as the other lines.
- The demo shows Enhanced animations unless you add `fx=0`.

## 2.15.6

- **A phone's page buttons slide.** When a phone has more pages than fit in its bar, the bar now slides sideways to show the rest, instead of putting them under **More**. The buttons and the bar keep their size. A thin line under the buttons shows how much of the row is in view and where you are, and a small red dot at its end says a page out of view needs attention. Opening a page slides its button into view. With the bar on the left or right, it slides up and down the same way.
- **This is on for every phone, including ones you've already set up.** To go back to the fixed bar with **More**, open **Settings → This Device** and turn off **Scrolling navigation**. Each display keeps its own choice.
- **Clock Mode on a phone** opens from the new moon button at the top of Home, since More, where it used to be, is gone while the bar slides. With Scrolling navigation off, it's under More as before.
- The demo takes `nav=more` for the fixed bar and `dock=top|bottom|left|right` for where a phone's bar sits.

## 2.15.5

- **Put a door in the right section.** Pressing and holding a door or window on Security now says **Move to…** and which section it's in, and each choice says where it puts it: *Outside doors & windows*, *Inside doors*, or left out. Before, the same choice was hidden behind *What is it on?*.
- **Labels in Home Assistant, for every display.** Give a door or window sensor a label named **Outside door**, **Inside door**, **Window** or **Not a door**, and every display puts it there. A choice made on one display still wins there. Without either, PG Dash still goes by the name.
- **Navigation for a phone on its side.** *Settings → Layout & Default Page* now shows the navigation position for upright and for landscape together. With the layout set to Phone, the phone turned sideways can have its page buttons on the left or right while they stay at the bottom upright. Until you pick one, landscape stays where it was.

## 2.15.4

- **Live view works.** Turning on *Live view* for a camera (press and hold it on Security, or *Settings → Security*) now plays live video in its tile. Before, the tile said *LIVE* but kept showing the snapshot, because PG Dash asked Home Assistant for a card that can't play video. It now uses the camera card Home Assistant streams with. Each camera still has its own setting, and turning it off goes back to the snapshot.
- **The whole picture in the full player.** Tapping what's playing opens the full player, whose square artwork used to show only part of the picture, the middle of it at full size. It now shows the whole picture, scaled down to fit the square without stretching, with the square's color around it when the picture isn't square. TV shows and films, whose pictures are usually wide, are the ones that gain the most. The Media page's large player does the same.
- **Short room popups.** With *Settings → Rooms → Room tiles* on **Short**, tapping a room now opens a popup with short tiles too, and its speakers and TVs use the compact player row. Large and Photos keep the popup as it was.

## 2.15.3

- **Every camera on a big screen.** On the wide (computer) layout, a home with more cameras than fit on the Security page now scrolls the cameras inside their card, so the last ones are no longer cut off at the bottom, and arranging can reach them all. The locks and doors beside them stay put. Thanks to GobraKi for the report ([#3](https://github.com/power-geek-tech/pg-dash-next/issues/3)).
- The demo takes `cams=N` (up to 16) to show a property with many cameras.

## 2.15.2

- **Lighter on busy homes.** A home with thousands of entities, some of them changing every second, used to make PG Dash rebuild everything up to once a second. Now lights, switches, locks, doors, windows, motion, thermostats and media players still show within a second; plain sensor readings, such as power and temperature, show within 5 seconds; and diagnostic or hidden sensors PG Dash doesn't show wait for its regular redraw every 15 seconds. In a 30-minute test with a large, busy made-up home, rebuilds went from about 60 a minute to about 16.
- **New rooms and devices without the downloads.** PG Dash used to read Home Assistant's whole device and entity lists every 30 minutes on every display, about 1 MB each time on a large home. Now it reads them when Home Assistant says something was added, renamed or moved, 10 seconds after the last change, and every 6 hours to be sure.
- **Nothing left running when the card goes.** When the dashboard is edited or the card is taken off the page, PG Dash now stops its forecast, to-do and registry subscriptions, and starts them again if the card comes back. Before, the old card kept listening, and stayed in memory, out of sight.
- For developers: `scripts/soak.mjs`, a long run in the demo that reports rebuilds, memory, subscriptions and console messages.

## 2.15.1

- **Update from the dashboard.** When the Marketplace has a newer PG Dash, administrators see a small *PG Dash 2.15.1 is ready* chip in Home's clock card, or under the greeting on a phone. Tap it to read what's new. **Update now** asks once, then has Home Assistant install it: the chip says *Installing…* while it does, and every display reloads onto the new version at a quiet moment. If Home Assistant refuses, it says why. **Later** hides the chip on that display until the next version. People who aren't administrators never see it, and *Settings → About → Update notice on Home* turns it off for a display.

## 2.15.0

- **A Custom Home room.** The Home room's *None* is now **Custom (no single room)**, with "Pick devices from any room" under it. Choose it in setup, in *Settings → This Device* or from the room card's press-and-hold menu, and give it a name, such as *Garden*, *Doors* or *At a glance*. Home's room card then says *This room* with that name, and **Add devices** fills it with lights, fans, switches, shades, locks, door and window sensors and garage doors from anywhere in the house, with a search and buttons for each kind. *All off*, moving, hiding, renaming and the room's panel work just as in a real room, and *Add a speaker or TV* stays. Locks still ask before unlocking, garage doors only move from their panel, and door sensors only show their state. Phones show it too. Rename it from the card's menu or in Settings. A display with no Home room looks exactly as before until you name it or add a device.

## 2.14.5

- **Drag a thermostat's knob to change the temperature.** On the Climate page, put a finger (or the mouse) on a knob and slide it around the dial, like a Nest. The dial holds its scale while you drag, the new setting shows in the middle and in the setpoint below as you go, and heat and cool can never cross. When you let go, the change waits 0.9 seconds, underlined, in case you want to adjust it, then goes to the thermostat once, just like + and −. If you leave the page, Clock Mode opens or the screen turns off first, it's sent straight away, so a change is never lost. The knobs only grab a finger right on them, so the page still scrolls everywhere else, and + and − are still there. With a keyboard, the arrow keys step a focused knob. An Off or offline thermostat has nothing to drag.
- **Thermostats fit on phones and Mini.** On the Phone and Mini layouts, each thermostat card now shows its dial and setpoints, with a **More** button for the modes and fan. An Echo Show 5 shows two whole thermostats side by side without scrolling. Each display remembers whether More is open. Larger layouts look as they did.
- **Temperature steps.** A new choice in *Settings → Climate & Weather*: *Automatic* (the default, as before) follows each thermostat. *Whole degrees (68°)* or *Half degrees (67.5°)* sets how thermostats show their temperature and setting, and how far a tap or drag moves it. A thermostat that only takes whole degrees stays at whole degrees, and the setting says which. It's per display and comes along when you export your settings.

## 2.14.4

- **Weather: Enhanced animations.** A new switch in *Settings → Climate & Weather → Weather*. Turn it on and Home's *Outside* tile, and the top of the forecast, show a moving sky that matches the weather outside: the sun with slowly turning rays, clouds drifting by, rain (heavier when it's pouring), snow, hail, a flash of lightning in a storm, bands of fog, or stars and the moon at night. The temperature, the condition and the high and low stay exactly as they were, and the sky stands in for the tile's small icon. It's drawn with simple shapes, so it costs a slow tablet next to nothing, and it holds still when the display is too slow, when Animations are off, when the device asks for reduced motion, under an open panel and in Clock Mode. It's off by default, so nothing changes until you turn it on, and it comes along when you export a display's settings.

## 2.14.3

- **A new Calendar page.** On tablets and computers, the Calendar page is now a month like Google Calendar's, filling the screen with every event inside its day. All-day events are colored bars, and one that runs over several days is a single bar across them, carrying on into the next week. Timed events show a dot in the calendar's color, the start time and the title, such as *6:30p Dinner with the Parks*. When a day is too full, it says *+2 more*. Today's date is circled, events that already ended are faded, and the calendars you show are along the top beside the month's name. On phones and Mini, the page is a list by day instead, starting with today (even when nothing's planned), with each event's time, place and calendar, and a progress bar while it's happening. Tap a day or *+2 more* to see all of its events, and tap an event for its details: when, where, whose calendar, and the notes from Home Assistant. Each display still shows only the calendars chosen for it. The Calendar page no longer has *Adjust layout*, since it's one month now.

## 2.14.2

- **Choose where each display starts a timer.** A new choice in *Settings → Home Page*: **Timer**. *Automatic* stays the default and works as before: a Kiosk Satellite display uses its own timers, which ring on the display, and anything else uses the first Home Assistant timer helper that's free. You can now pick **This display (Kiosk Satellite)** or a particular timer helper, such as *Kitchen Timer*, so the kitchen tablet always starts the kitchen's timer. If the one you picked is already running, PG Dash uses another free helper instead, so a timer always starts. Each display keeps its own choice, and it comes along when you export your settings.

## 2.14.1

- **Set up in one tap after installing.** The first time an admin opens Home Assistant after installing PG Dash, it asks *Set up PG Dash?* Select **Set up** and it creates a *PG Dash* dashboard with everything already in place, puts it at the top of your sidebar (untick that if you'd rather not), and opens it. **No thanks** means it never asks again. It only asks once, only admins, and never where PG Dash is already in use, so updating changes nothing for anyone who has it set up.
- **Timers.** Start, see and cancel timers right in PG Dash. Running timers show on Home's clock card (on a phone, just under the greeting) with the time left counting down, a progress bar, and Pause or Resume, **+1** for one more minute, and Cancel. In Clock Mode they're a pill under the time. **Timer** opens a popup with 1, 5, 10, 15 and 30 minutes and an hour, or a length of your own, then Start. On a Kiosk Satellite display the timers are the kiosk's own, so they ring on the display, can have a name, and include the ones you set by voice. Anywhere else, PG Dash uses Home Assistant's Timer helpers: it starts one that's free and shows every one that's running. *Timer* can also be one of Clock Mode's quick actions. A display with neither shows nothing new.
- **Flat: Color by kind.** A new choice in *Settings → Appearance* for the Flat theme: **Color**. *Neutral* is the look Flat has always had, and stays the default. *By kind* gives each page and kind of device a color of its own, so you can tell them apart at a glance: in the navigation, Media is violet, Security green, Calendar pink, Climate orange, Rooms amber and Tasks teal, and the page you're on takes its color. Fans are teal, switches sky blue, scenes purple and scripts indigo, on their tiles and shortcuts; a player card has a violet edge, and room icons are amber. The color stays on icons and thin edges, never as a background, so Flat stays calm and flat. Both dark and light mode have their own shades.
- **Security: tap a lock, door or window for its history.** On the Security page, tap a lock, garage door, door, window, or smoke, CO or leak sensor anywhere except its button, and a popup shows its last 24 hours, 3 days or 7 days. At the top, a summary such as *Opened 6 times · longest 14 min*. Under it, a timeline bar: green while closed or locked, red while open or unlocked (amber for an inside door), gray while offline. Then each change, newest first, such as *Unlocked 6:10 PM · unlocked for 3 min · by Sam*. Who or what made a change comes from Home Assistant's logbook (a person, or the automation or script), or the lock's own report, such as *Keypad*, when there is one. The popup ends with a link to Home Assistant's own *History & details*. A tap on a row never locks, unlocks, opens or closes anything: the Lock, Unlock, Open and Close buttons work as before and still ask first. Press and hold still opens the menu.
- **Speakers and TVs on Home: a power button and the full player.** While a speaker or TV is on, its card on Home and in a room's panel has a power button that turns it off, if Home Assistant can (a Sonos speaker can't, so it doesn't get one). Tap the card's picture or the name of what's playing to open the full player for that device, with the same controls as the Media page: seek, shuffle, repeat, source, sound mode, *Group* and *Browse*. The play, skip and Browse buttons beside it work as before, so they never open it by accident. Close it from a room's panel and you're back in the room.
- **Rooms: shorter tiles, or your room photos.** A new choice in *Settings → Rooms*: **Room tiles**. *Large* is the square tile every room has had, and stays the default, so nothing changes until you pick something else. *Short* makes each room one row, about half as tall, with the same icon, name, what's on and temperature, so more rooms fit on screen. *Photos* shows the picture you've set for an area in Home Assistant (*Settings → Areas*) behind that room's name, on a large tile; rooms without a photo get the short tile. A photo tile is as tall as two short ones, so a floor stays a neat grid instead of a ragged row. On phones and Mini it works the same way. The choice comes along when you export a display's settings.

## 2.14.0

A minor release that brings together everything from 2.13.0 to 2.13.19.

- **Live camera views on Security.** Press and hold a camera and choose **Show live view** to watch its stream directly on the dashboard. Choose **Show snapshot** to switch back. Each camera’s choice is saved for this display.
- **The light, fan and shade popups end with the entity ID too.** Press and hold a light or fan in a room and its popup now has the same small, faint ID at the bottom as every other menu, and a tap copies it. So does a door or window sensor's *What is it on?* popup, and a sensor's history graph.
- **Lists of devices show each one's entity ID** at the right end of its row, in the same faint text, or on its own line under the name on phones and small screens. That's choosing a room's temperature or humidity sensor, *Volume from*, *Play together*, choosing speakers and TVs for Home, the lights in *Add shortcuts*, Find a Device's results, the Outside and Inside sources, hidden items and the sensors in a room's panel. These IDs are for reading; to copy one, use the device's own menu. **Settings → This Device → Show entity IDs in menus** turns them all off.
- **Thermostats always get a proper name.** On some Home Assistant setups a thermostat's card showed just "Thermostat" (its room name was taken out and nothing was left) or its raw ID. It now keeps its full Home Assistant name, then falls back to the device's name, then a readable version of its ID. Names you set yourself still win, and thermostats that already had good names look the same.
- **Security shows every camera.** The page used to stop at five, even if Home Assistant had more. Now all of them show. With five or fewer, nothing looks different. With more, they go in an even grid of two across, and the page scrolls.
- **TV bridge screens no longer show as cameras.** Some TV bridges publish a picture of the TV's screen as a camera (its ID ends in `_screen`). Those aren't security cameras, so Security leaves them out. A camera you've renamed yourself still shows.
- **Displays stop going back to an old version.** If PG Dash is set up twice in Home Assistant's resources (say an old `/local/pg-dash-next.js` beside the Marketplace's copy), whichever loads first wins, so the version on screen changed from one load to the next. Alerts now names the extra copy so you can remove it. And when Home Assistant has a newer PG Dash installed than the one a display is running, the display refreshes its stored copies and reloads by itself at a quiet moment, then says "Updated to …". If that doesn't help, Alerts says so instead of reloading again.
- **Mini: the two temperatures say which is which.** On the Mini layout, the strip beside the clock now has a small *Outside* above the outdoor temperature and *Inside* above the indoor one, matching the labels on every other layout. The strip stays the same height, so nothing else moves. Phones already had these labels.
- **Settings → Pages & Rooms no longer repeats itself.** The Quick Setup card used to come first, with a row for pages, rooms and devices that opened the same page and room switches shown right below it. The card now sits at the bottom, and its first row is just **Devices**: it says how many are on, and **Adjust** opens only the devices, grouped by room and kind. **Preset** stays in the same card and still reviews pages, rooms and devices together. Nothing a display shows changes.
- **Clock Mode: Tap anywhere to close.** A new switch in *Settings → Clock Mode*, off unless you turn it on. If you have quick actions, the first tap still only shows the buttons, so a tap in the dark never presses anything; the next tap anywhere outside the buttons closes Clock Mode. With no quick actions, a single tap closes it. Taps on the row of buttons at the bottom, including the gaps between them, never close it. The setting comes along when you export a display's settings.
- **Clock Mode: whose calendar each event is from.** When a display has more than one calendar on, each upcoming event in Clock Mode now has a small dot in its calendar's color and the calendar's short name after the title, such as *Mia* for "Mia's Calendar" or *Family*. On a phone the name sits under the title, so the title keeps its room. With just one calendar on, Clock Mode looks the same as before.
- **Press-and-hold menus: settings look like settings.** A yes-or-no choice in a menu used to be a button whose words changed (*Show live view*, with "Snapshot is on" under it), so it wasn't clear which was active. Now each is a row with a switch, like the ones in Settings: **Live view** on a camera, **On Home's shortcuts** on a light, fan, switch, scene or script, and **Show on Home** on a speaker or TV. Find a Device uses the same shortcuts switch. Tapping one keeps the menu open, so you see it change. Actions such as Rename, Move, Hide and Turn on are unchanged. A camera's *Live video* is now *Watch live video*, so it isn't confused with the Live view switch.
- **Cameras: live view or snapshot, in Settings too.** *Settings → Security* has a new **Cameras** card with a **Live view** switch for each camera, the same choice as in its press-and-hold menu. Off shows a snapshot that refreshes every 10 seconds, which is lighter on slower displays. Each camera card now says which it is: *LIVE* with a red dot, or *Snapshot* and the time it was taken.
- **Cameras: Change camera.** Press and hold a camera on Security and choose **Change camera** to pick which camera fills that spot. The list marks the one there now. Choosing a camera that's already in another spot swaps the two. Choosing one that isn't shown puts it in the spot with the same live view or snapshot setting, and hides the old one on this display (it's in *Settings → Hidden Items*). No other camera moves, and it's per display. With the Interface lock on, it isn't offered.
- **Light sliders in the accent color, if you like.** A new switch in *Settings → Appearance → Lights*, off unless you turn it on. With it on, light tiles and the brightness slider fill in your theme's accent color, so a room of lights looks tidy and matches the rest of the dashboard. You still see each bulb's real color: the light's icon is drawn in it, and a color bulb's paintbrush button keeps a thicker ring in that color. It works in every theme, in dark and light mode.
- **Room cards say what matters.** On the Rooms page, each card now leads with an open door, window or garage door, in Security's colors: red for a way into the house, amber for an inside door. Then it says how many lights are on ("3 lights on", without the total), fans on, and now switches on ("1 switch on"), then *Playing* and anything offline. A room with nothing on says *All off*, and a room with nothing to turn on no longer says "No lights". It stays within two lines, folding extras into "+2 more". A switch you've hidden in a room isn't counted, so an always-on plug can be left out.
- **Phones: Home's cards no longer overlap.** On a phone, the *Around the house* card could sometimes be drawn over by the card below it. The cards on a phone's Home were allowed to shrink, so when the page was given a fixed height (which the Home Assistant app can do), a card could end up shorter than what was in it. Each card now keeps its full height and the page scrolls instead.
- **Move to another room, from the press-and-hold menu.** Hold a light, switch, fan, shade, scene or sensor and choose *Move to another room*. It opens the same room picker as *Find a Device → Change its room*, and moves it on this display only. If you're a Home Assistant administrator, the picker also has *Also move it in Home Assistant*. With it on, PG Dash asks *Move it in Home Assistant?* before changing the room in Home Assistant itself, where every dashboard, automation and voice assistant will see it. When the device has other entities, it names them and asks whether to move the whole device or just this one. If Home Assistant says no, nothing changes. Everyone else sees a short note that an administrator can do it.
- **Mini: popups sized for the small screen.** On the Mini layout, popups used to fill nearly the whole screen. Menus, lists and questions such as *Needs attention*, a press-and-hold menu or *Which room?* are now narrower, and panels full of controls, such as a light, fan, shade, room or history, are a little narrower, so the page still shows around them. Their headings are a touch smaller. On the smallest Mini screens, popups use a little less padding and the light and fan sliders are shorter, so more of each popup fits. The weather, browsing media and a person's page still fill the screen.
- **Tidier press-and-hold menus.** On tablets, computers and Mini displays, a press-and-hold menu is now only as wide as its rows need (about 520 points at most, a bit less on Mini), so a short label and its note no longer sit at opposite ends of a wide box. The rows are a little closer together and slightly less padded, and still easy to tap. On the smallest Mini screens they're tighter again, so one more row fits before scrolling. Phones keep their full-width menu from the bottom of the screen.
- **Mini: more rooms on the Rooms page.** On the Mini layout, each room card is now one short row: the room's icon, then its name with what's on or open underneath, then its temperature. Cards are about half as tall as before, so a whole floor usually fits without scrolling. They're still as easy to tap, and the other layouts are unchanged.
- **Mini: Security shows your cameras together.** On the Mini layout, Security showed one large camera and little else until you scrolled. It's now one column you scroll: two cameras side by side across the top, any others three to a row under them, then the security status, locks and garage, and the doors and windows. Three cameras sit three across. One camera on its own is a wide picture of a set height. Cameras keep the order you gave them.

## 2.13.19

- **Mini: Security shows your cameras together.** On the Mini layout, Security showed one large camera and little else until you scrolled. It's now one column you scroll: two cameras side by side across the top, any others three to a row under them, then the security status, locks and garage, and the doors and windows. Three cameras sit three across. One camera on its own is a wide picture of a set height. Cameras keep the order you gave them.

## 2.13.18

- **Mini: more rooms on the Rooms page.** On the Mini layout, each room card is now one short row: the room's icon, then its name with what's on or open underneath, then its temperature. Cards are about half as tall as before, so a whole floor usually fits without scrolling. They're still as easy to tap, and the other layouts are unchanged.

## 2.13.17

- **Tidier press-and-hold menus.** On tablets, computers and Mini displays, a press-and-hold menu is now only as wide as its rows need (about 520 points at most, a bit less on Mini), so a short label and its note no longer sit at opposite ends of a wide box. The rows are a little closer together and slightly less padded, and still easy to tap. On the smallest Mini screens they're tighter again, so one more row fits before scrolling. Phones keep their full-width menu from the bottom of the screen.

## 2.13.16

- **Mini: popups sized for the small screen.** On the Mini layout, popups used to fill nearly the whole screen. Menus, lists and questions such as *Needs attention*, a press-and-hold menu or *Which room?* are now narrower, and panels full of controls, such as a light, fan, shade, room or history, are a little narrower, so the page still shows around them. Their headings are a touch smaller. On the smallest Mini screens, popups use a little less padding and the light and fan sliders are shorter, so more of each popup fits. The weather, browsing media and a person's page still fill the screen.

## 2.13.15

- **Move to another room, from the press-and-hold menu.** Hold a light, switch, fan, shade, scene or sensor and choose *Move to another room*. It opens the same room picker as *Find a Device → Change its room*, and moves it on this display only. If you're a Home Assistant administrator, the picker also has *Also move it in Home Assistant*. With it on, PG Dash asks *Move it in Home Assistant?* before changing the room in Home Assistant itself, where every dashboard, automation and voice assistant will see it. When the device has other entities, it names them and asks whether to move the whole device or just this one. If Home Assistant says no, nothing changes. Everyone else sees a short note that an administrator can do it.

## 2.13.14

- **Phones: Home's cards no longer overlap.** On a phone, the *Around the house* card could sometimes be drawn over by the card below it. The cards on a phone's Home were allowed to shrink, so when the page was given a fixed height (which the Home Assistant app can do), a card could end up shorter than what was in it. Each card now keeps its full height and the page scrolls instead.

## 2.13.13

- **Room cards say what matters.** On the Rooms page, each card now leads with an open door, window or garage door, in Security's colors: red for a way into the house, amber for an inside door. Then it says how many lights are on ("3 lights on", without the total), fans on, and now switches on ("1 switch on"), then *Playing* and anything offline. A room with nothing on says *All off*, and a room with nothing to turn on no longer says "No lights". It stays within two lines, folding extras into "+2 more". A switch you've hidden in a room isn't counted, so an always-on plug can be left out.

## 2.13.12

- **Light sliders in the accent color, if you like.** A new switch in *Settings → Appearance → Lights*, off unless you turn it on. With it on, light tiles and the brightness slider fill in your theme's accent color, so a room of lights looks tidy and matches the rest of the dashboard. You still see each bulb's real color: the light's icon is drawn in it, and a color bulb's paintbrush button keeps a thicker ring in that color. It works in every theme, in dark and light mode.

## 2.13.11

- **Cameras: Change camera.** Press and hold a camera on Security and choose **Change camera** to pick which camera fills that spot. The list marks the one there now. Choosing a camera that's already in another spot swaps the two. Choosing one that isn't shown puts it in the spot with the same live view or snapshot setting, and hides the old one on this display (it's in *Settings → Hidden Items*). No other camera moves, and it's per display. With the Interface lock on, it isn't offered.

## 2.13.10

- **Cameras: live view or snapshot, in Settings too.** *Settings → Security* has a new **Cameras** card with a **Live view** switch for each camera, the same choice as in its press-and-hold menu. Off shows a snapshot that refreshes every 10 seconds, which is lighter on slower displays. Each camera card now says which it is: *LIVE* with a red dot, or *Snapshot* and the time it was taken.

## 2.13.9

- **Press-and-hold menus: settings look like settings.** A yes-or-no choice in a menu used to be a button whose words changed (*Show live view*, with "Snapshot is on" under it), so it wasn't clear which was active. Now each is a row with a switch, like the ones in Settings: **Live view** on a camera, **On Home's shortcuts** on a light, fan, switch, scene or script, and **Show on Home** on a speaker or TV. Find a Device uses the same shortcuts switch. Tapping one keeps the menu open, so you see it change. Actions such as Rename, Move, Hide and Turn on are unchanged. A camera's *Live video* is now *Watch live video*, so it isn't confused with the Live view switch.

## 2.13.8

- **Clock Mode: whose calendar each event is from.** When a display has more than one calendar on, each upcoming event in Clock Mode now has a small dot in its calendar's color and the calendar's short name after the title, such as *Mia* for "Mia's Calendar" or *Family*. On a phone the name sits under the title, so the title keeps its room. With just one calendar on, Clock Mode looks the same as before.

## 2.13.7

- **Clock Mode: Tap anywhere to close.** A new switch in *Settings → Clock Mode*, off unless you turn it on. If you have quick actions, the first tap still only shows the buttons, so a tap in the dark never presses anything; the next tap anywhere outside the buttons closes Clock Mode. With no quick actions, a single tap closes it. Taps on the row of buttons at the bottom, including the gaps between them, never close it. The setting comes along when you export a display's settings.

## 2.13.6

- **Settings → Pages & Rooms no longer repeats itself.** The Quick Setup card used to come first, with a row for pages, rooms and devices that opened the same page and room switches shown right below it. The card now sits at the bottom, and its first row is just **Devices**: it says how many are on, and **Adjust** opens only the devices, grouped by room and kind. **Preset** stays in the same card and still reviews pages, rooms and devices together. Nothing a display shows changes.

## 2.13.5

- **Mini: the two temperatures say which is which.** On the Mini layout, the strip beside the clock now has a small *Outside* above the outdoor temperature and *Inside* above the indoor one, matching the labels on every other layout. The strip stays the same height, so nothing else moves. Phones already had these labels.

## 2.13.4

- **Displays stop going back to an old version.** If PG Dash is set up twice in Home Assistant's resources (say an old `/local/pg-dash-next.js` beside the Marketplace's copy), whichever loads first wins, so the version on screen changed from one load to the next. Alerts now names the extra copy so you can remove it. And when Home Assistant has a newer PG Dash installed than the one a display is running, the display refreshes its stored copies and reloads by itself at a quiet moment, then says "Updated to …". If that doesn't help, Alerts says so instead of reloading again.

## 2.13.3

- **Security shows every camera.** The page used to stop at five, even if Home Assistant had more. Now all of them show. With five or fewer, nothing looks different. With more, they go in an even grid of two across, and the page scrolls.
- **TV bridge screens no longer show as cameras.** Some TV bridges publish a picture of the TV's screen as a camera (its ID ends in `_screen`). Those aren't security cameras, so Security leaves them out. A camera you've renamed yourself still shows.

## 2.13.2

- **Thermostats always get a proper name.** On some Home Assistant setups a thermostat's card showed just "Thermostat" (its room name was taken out and nothing was left) or its raw ID. It now keeps its full Home Assistant name, then falls back to the device's name, then a readable version of its ID. Names you set yourself still win, and thermostats that already had good names look the same.

## 2.13.1

- **The light, fan and shade popups end with the entity ID too.** Press and hold a light or fan in a room and its popup now has the same small, faint ID at the bottom as every other menu, and a tap copies it. So does a door or window sensor's *What is it on?* popup, and a sensor's history graph.
- **Lists of devices show each one's entity ID** at the right end of its row, in the same faint text, or on its own line under the name on phones and small screens. That's choosing a room's temperature or humidity sensor, *Volume from*, *Play together*, choosing speakers and TVs for Home, the lights in *Add shortcuts*, Find a Device's results, the Outside and Inside sources, hidden items and the sensors in a room's panel. These IDs are for reading; to copy one, use the device's own menu. **Settings → This Device → Show entity IDs in menus** turns them all off.

## 2.13.0

- **Live camera views on Security.** Press and hold a camera and choose **Show live view** to watch its stream directly on the dashboard. Choose **Show snapshot** to switch back. Each camera’s choice is saved for this display.

## 2.12.3

- **The press-and-hold menu ends with the item's entity ID,** such as `light.kitchen_island`, small and faint, so you can tell which device is which when troubleshooting. It's the real Home Assistant ID even when the item has its own name on this display, and a room shows its area (`area: kitchen`). Tap it to copy it. It's in the Interface lock menu too, and **Settings → This Device → Show entity IDs in menus** turns it off.

## 2.12.2

- **Skip the tutorial.** Every step of the first-run Dashboard Tutorial has a small **Skip tutorial** link. It goes straight to the dashboard and the tutorial doesn't come back; it's always in Settings → This Device for later. Setup's questions still run, because they choose the display's layout.
- **The thermostat's Fan label sits beside its switch,** centered under the dial, instead of at the far end of the card.

## 2.12.1

- **Moving backgrounds are a little faster:** Studio's drifting wallpaper, Steampunk's gears and Synthwave's grid. They look the same otherwise, and still hold still whenever they did before. Flat and Starship have no moving background, so nothing changes there.

## 2.12.0

- **A new Flat theme.** Calm, neutral surfaces with no tint, white for the main buttons and one accent for what's chosen or in progress. Numbers keep their width as they change, so the clock and a dimming light's percentage no longer shift sideways. Presses, switches and dimming settle with a small spring; *Animations* off, reduced motion and slower displays still hold everything still. It has no moving background, so it's lighter to draw than before.
- **The previous Flat is now called Studio.** Frosted glass over a slowly shifting background, with its background tints and background motion, as before. Displays on Flat get the new look; choose Studio in Settings → Appearance to keep the old one.
- **Six accent colors for Flat and Studio:** Blue (new, and the default for new displays), Sky, Mint, Iris, Coral and Amber. Displays keep the accent they had.
- **The PG mark in a bottom or top navigation bar** stands on its own like the tabs beside it, instead of a square inside a round bubble.

## 2.11.0

- **Volume from another player.** For a TV that plays through a sound bar or speaker: press and hold it and choose **Volume from**, and its card shows and changes that one's volume. It works for any player, on this display only. While the other one is off, the card goes back to its own volume.
- **Cars stay out of the house.** A car's climate control, locks, doors and battery no longer show as a thermostat, a house lock, an open door or an alert. PG Dash recognizes a car by its integration or by its readings, such as an odometer and a fuel level. If it gets one wrong, *Find a Device* has **It's part of the house** and **It's part of a car**.
- **Hiding a sensor leaves it out of the room's temperature or humidity.** Choosing it again in *Room readings* shows it again.
- **Even spacing in the Mini layout's side navigation,** however many pages are on.

## 2.10.0

- **Put the navigation on any side.** Settings → Layout & Default Page → *Navigation position* has Top, Bottom, Left and Right, whichever way the display is turned, on phones too. Landscape and upright each remember their own position. Until you change it, the navigation stays where it was.
- **A collapsed Up next hides every event,** the ones with a time too. Opening it brings them all back.
- **Collapsed cards say how much is in them.** Up next shows its number of events and Shortcuts its number of shortcuts, the way *Around the house* shows what needs attention. Family still says how many are home.
- On a landscape tablet, an open Up next now scrolls, so events that don't fit can be reached.

## 2.9.1

- **Frequently Used suggests fewer things nobody would tap.** It leaves out a wall display's own switches and buttons, such as its screensaver, and scripts, scenes and buttons used more than 20 times a day, which are nearly always automations at work. Searching still finds them.

## 2.9.0

- **Dashboard Tutorial.** The practice lesson now starts with how to control things: tap to turn on or off, slide to dim a light or change a fan's speed, and change a light's color with the paintbrush. Press and hold, the menu and Adjust layout follow as before. It's in Settings → This Device → *Touch and lock*, where it was called *How holding works*. Displays that have done the lesson aren't asked again.
- **Find a Device: Frequently Used.** Before you search, it lists what's used most in your home and isn't on this display, whether a person, a remote or an automation uses it. The counts are from the past 7 days of Home Assistant's history. What you hid isn't suggested.
- Find a Device now says that searching finds more than the list.
- **Up next** hides all-day events while it's collapsed. It shows the next event that has a time, or only its title when there is none.
- A light's paintbrush can be used from the keyboard.
- Fixed: on very small displays, a light's paintbrush sat between its icon and its name.

## 2.8.0

- **Find a Device.** Settings has a search over everything in Home Assistant. It says where a device is on this display, or why it isn't there, and can add it to a room or to Home's shortcuts, rename it or show it again. Only this display changes, never Home Assistant.
- **Switches, shades and blinds.** They show in their room's panel, with only the controls each one supports. Add one to the Home room with *Find a Device* to see it on Home. *All off* still means lights and fans. Any sensor can be added to a room's panel too.
- **Choose a room's temperature and humidity sensor.** Settings → Climate & Weather → *Room readings* shows which one each room uses, and why others were left out.
- **Correct a door.** Settings → Security → *Doors & windows* says what each sensor counts as, and what that means for alerts. Change it there if the name was misleading.
- **Regional formats for each display:** °F or °C, 12- or 24-hour time, and imperial or metric weather. Each follows Home Assistant until you choose.
- **Interface lock** stops accidental changes: everything in the house still works, but moving, renaming, hiding and adding aren't offered. It has no PIN and isn't security. Turn it off in Settings.
- **A short practice lesson** after setup shows how to press and hold, on a pretend lamp. Displays that are already set up skip it. It's in Settings → This Device whenever you want it.
- **Updates keep every setting, even by way of an older version.** A display that briefly loaded an older PG Dash, such as a cached copy, could lose settings that version didn't know, like Home's speakers for each room. Each display now keeps its own full copy and puts back what went missing, and settings from a newer version are left untouched.
- **Phone:** Home no longer has the alerts bell. Alerts is under *More*, which shows a red dot when something needs attention.
- Heat and cool can now be set as close as one step apart (at least 1 °F or 0.5 °C), instead of always 2.
- *Who's home* says what it knows about a quiet phone: its last update was a shutdown, its battery may have run out, or Home Assistant has it as unavailable.
- When Home Assistant refuses a command, the tile goes back to how the device really is.
- Fixed: an event that ends at midnight no longer shows on the next day too.
- The README now says which browser versions PG Dash needs and which ones it has been checked on.

## 2.7.0

- **Home's speakers and TVs follow the Home room.** Each room keeps the ones you choose for it, so switching rooms and back brings your choice with it. A room you haven't chosen for shows its own busiest player. The players you had on Home belong to the room that was the Home room when you updated.
- **Change the Home room from Home.** Press and hold the room's card and choose *Change Home room*, on every layout that has the card.
- **One list of speakers and TVs.** Settings → Media decides which ones this display uses, and the Media page, Home, the room panels and *Around the house* all follow it. One that's switched off there no longer shows on Home or in its room.
- **Add any media player.** *Add* in Settings → Media lists every one Home Assistant has, with a search. PG Dash shows a device that Home Assistant has several times as one player; turning on a copy gives it a place of its own. It also adds players in rooms that are off, offline ones, and ones hidden in Home Assistant.
- **Which entity is it?** Press and hold a name in Settings → Media for its exact entity ID, and those of any copies shown as the same player.
- A room's panel shows all of its speakers and TVs, not only the busiest one. A long list folds.
- Fixed: on the Mini layout, a room's panel had a Media heading with no player under it.

## 2.6.0

- **Clock** and **Weather & climate** are now separate cards on every display's Home, so each can be moved or hidden on its own. Weather & climate shows outside and inside as the two tiles the phone has. A saved arrangement keeps it right below the clock. If you had hidden the clock card, the weather now shows until you hide it too.
- **Choose where each tile gets its reading.** Press and hold *Inside* for any thermostat or room temperature sensor, or *Outside* for any of Home Assistant's weather services. *Automatic* works as before. Each display keeps its own choice, and Settings → Climate & Weather has it too. The weather service is also the one used for the forecast and Clock Mode.
- The Mini layout now shows the inside temperature too.

## 2.5.1

- **A tap no longer makes cards shrink.** Cards, rows, tiles and photos press in only while you hold them, on every page. Buttons still show they were pressed.
- **Around the house is on every display's Home,** combined with what used to be *Status*: what needs attention (or *All secure*), the lights that are on and what's playing, each a tap from its page. It replaces the phone's separate card. The Compact and Mini layouts still don't have room for it.
- With no Home room, the room card is now *Speakers & TVs*, since the house has a card of its own.
- **Family collapses** to its title, which still says how many are home. Photos now grow to fill the card.
- **Phone:** the weather and inside temperature are two matching tiles.

## 2.5.0

- **Adjust the layout of any page.** Press and hold an open part of a page and choose *Adjust layout*, or use *Page layout* in that page's section in Settings. Then drag its blocks to any column in landscape, or into order on an upright display or phone. Each kind of layout keeps its own arrangement, and *Standard layout* puts everything back.
  - **Climate:** each thermostat, and Rooms, so the rooms can sit between two thermostats. *Move* on a thermostat opens this too.
  - **Media:** the large player, and the list of speakers and TVs.
  - **Security:** the cameras, the summary, and each list: locks and garage, outside doors, inside doors, and smoke and leaks. Lists next to each other share a card.
  - **Calendar:** the month, and the events.
  - **Tasks:** each to-do list.
  - **Rooms:** each floor, stacked or side by side.
  - **Alerts:** issues in rooms, Home Assistant's own, and devices with no room. Smoke, carbon monoxide and leaks always stay on top.
- **Rooms** has a section of its own in Settings.
- Home's *Card layout* in Settings is now called *Page layout*, like the rest.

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
