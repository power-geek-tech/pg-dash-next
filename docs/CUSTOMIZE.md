# Arranging your dashboard

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

Move, rename and hide things, and choose what Home shows. Jump to: [Favorites](#favorites) · [Layouts](#layouts) · [Home](#arranging-home) · [Other pages](#adjusting-any-pages-layout) · [Media Players](#media-players) · [Home Assistant cards](#home-assistant-cards) · [Around the house](#around-the-house)

## Arrange it your way

Press and hold any tile, favorite, room, player, thermostat, lock, door or camera for one menu. It sinks in slightly while you hold it:

- its own actions (toggle, run, unlock, watch the camera's live video);
- its on/off settings for this display, each a row with a switch like the ones in Settings: **On Home's favorites** (lights, fans, switches, scenes and scripts), **Show on Home** (speakers and TVs) and **Live view** (a camera on Security). The menu stays open, so you see the switch change;
- **Rename**, **Reorder** and **Hide**, saved for this display and this section only;
- **Move to another room** (lights, switches, fans, shades, scenes, scripts, buttons, toggles and sensors), the same room picker as *Find a Device → Change its room*. It moves it on this display only. A Home Assistant administrator also sees **Also move it in Home Assistant**: with it on, PG Dash asks first, then changes the room in Home Assistant itself, so every dashboard, automation and voice assistant that uses rooms sees it. If the device has other entities, you choose between *the whole device* (they move too, and they're named) and *just this one*. If Home Assistant refuses, nothing changes;
- **More settings**, which opens Home Assistant's own panel for it;
- at the very bottom, in small faint text, its Home Assistant entity ID (such as `light.kitchen_island`, or `area: kitchen` for a room), for telling devices apart when troubleshooting. Tap it to copy it. The light, fan and shade popups end with it too. Lists of devices to choose from (a room's sensor, *Volume from*, *Play together*, speakers and TVs, favorites, Find a Device, Tiles' *Add a card*, the Outside and Inside sources, hidden items) show each row's ID at its right end, or under its name on small screens. **Settings → This Device → Lock & IDs → Show entity IDs in menus** turns all of them off.

Home Assistant's own names and areas are never changed, except by *Also move it in Home Assistant* above. Hidden items come back from the arranging bar or **Settings → Hidden Items**.

## Favorites

Home has a **Favorites** panel (called Shortcuts before 3.15.0) for scripts, scenes, lights, switches, toggles and buttons you use every day. Tap **Add +** to pick the first ones from a searchable list. For more, press and hold the panel or any favorite and choose **Add more favorites**, or hold any device and switch on **On Home's favorites**. **Move favorites** in the panel's menu lets you drag them into order, remove them or add more.

**Ask before running** *(since 3.1.0)*: press and hold a script, scene, toggle or switch, wherever it is, and tick **Ask before running** (**Ask before switching** on a toggle or switch). From then on a tap on that display asks *Are you sure?* first, for a panic button or a *Disable automations* script on a wall tablet. It's per display, and the interface lock keeps it from being switched off.

## Layouts

The layout is chosen from the screen's size, so rotation just works. Each display can pick its own instead.

| Layout | When | For example |
|---|---|---|
| Wide | Landscape, 1100 × 700 or larger | 10–13″ tablets (1280 × 800 and up) |
| Compact | Landscape, 560–700 tall | 7″ tablets (1024 × 600) |
| Mini | Landscape, under 560 tall | 5–8″ smart displays (960 × 480, 853 × 533) |
| Portrait | Upright, 560 wide or more | Upright 8–10″ tablets (800 × 1280) |
| Phone | Upright, under 560 wide, or chosen in Settings | Phones, in the Companion app or a browser |

On Mini, popups are sized for the small screen with the page still showing around them: menus, lists and questions are narrow, and panels full of controls (a light, fan, shade, room or history) are wider. The weather, browsing media and a person's page still fill the screen. Under 400 tall (the *tiny* Mini, such as a 5″ display), popups are a little tighter still. Press-and-hold menus are only as wide as their rows on every layout except the phone, where they rise from the bottom. The Rooms page on Mini shows each room as one short row, so more of them fit. Security on Mini is one column: two cameras across the top, the rest three to a row, then the locks and the doors and windows.

## Tiles: another look for Home

**Settings → Home Page → Home style → Tiles** swaps Home's cards for large tiles on up to five screens. Swipe between them, or tap a screen's name under them. It's there on screens whose shorter side is at least 700 pixels (most 10-inch tablets, iPads and monitors); phones, Echo Shows and smaller tablets keep Classic. Switching back to Classic, or a screen that becomes too small, keeps your tiles for next time.

- **Add a card:** press and hold an open part of Home (or right-click it) and **Add a card** opens: search, or pick a kind, then the thing. The search matches names, rooms and entity IDs: `open_outer` finds `script.open_outer_door`, and `cover.` lists every cover *(since 3.1.0)*. Choose Small, Wide or Large and the screen, or **New screen**. When the screen is full, pick the tile it replaces.
- **Change a tile:** press and hold it. The panel PG Dash shows for that thing opens, with **This tile** under it: **Size**, **Move** (earlier, later, or to another screen), **Always show** (so nothing coming forward covers it; a card you add has it on), **Arrange** and **Remove**.
- **Arrange:** drag a tile to where you want it: a placeholder shows where it lands, and only the tiles it covers make way (amber means there's no room there). Tap − to remove one, and **Done**. Tiles keep their places, gaps included; **Move → Earlier** and **Later** put the screen back in reading order.
- **Add a card** puts it in the first free place, or tap a free place in the screen's picture to choose.
- **Lights, fans and shades** work as on Classic: tap to switch, slide to dim, hold for their panel. **Slide to dim** can be up and down instead.
- **Coming forward:** an open door or window (amber) and a finished washer, dryer or timer (green) take a tile on the first screen until they're dealt with. They take a tile nobody chose, never one you added or set to Always show; with no tile free they wait as pills beside the screen names.
- A **Room** tile does more as it grows *(since 3.1.0)*: Small is the summary; Wide adds a chip for each light that's on, and a tap turns it off; Large has a chip for every light, fan and switch in the room, and a tap turns it on or off. All off and the room's scenes are there too. Tap anywhere else on the tile for the whole room.
- An **Announcements** tile *(since 3.2.0, with HA-nnounce and the Announcements page on)* shows your saved speaker groups: tap one to pick its speakers, then **Announce** opens the Announcements page with them chosen, ready to talk or type. Small shows who's picked and Announce.
- **Family tiles** *(since 3.2.0)*: **People → Find a phone** adds **Find Mia**, which rings that person's phone at a tap (Ring device, set up once in Settings → Family) and stops at a second tap, or **Ring Mia's Tablet** for one phone of theirs. A wheel turns while Home Assistant starts it. A **Person** tile can be Wide too: where they are, since when, and their phone's battery. **Calendar & to-dos → Today's chores** (Wide or Large) is the Family page's chores for today, ticked off from the tile. **People → Who came and went** lists the day's arrivals and departures (*Mia got home 3:42 PM*), from Home Assistant's history. **Calendar & to-dos → Quick add to a list** is a box that adds to one list in a step. **People → Message the family**: tap who gets it, type, and Send; it goes to each person's phone with the Home Assistant app, the same one Ring device rings, and the same people may send it. **People → Today for one person** has that person's events (from the calendars given their photo in Settings → Calendar → Photos) and their chores. The **Family** tile in Large lists each person with where they are and **Find**.
- Each screen size keeps its own arrangement, so a synced tablet and a monitor each look right. Tiles travel in an export.

## Arranging Home

Press and hold an empty part of a card on Home and choose **Move**, or open **Settings → Home Page → Page layout → Adjust**. Drag the cards into any column in landscape, or into order in portrait and on a phone; a column left empty gives its space to the others. Each of those layouts keeps its own arrangement on that display, and **Reset** brings back the standard one. The Compact and Mini layouts are fixed.

**Weather & climate** shows outside and inside as two tiles. Tap *Outside* for the forecast, or *Inside* for Climate. Press and hold either one to choose which weather service, thermostat or room temperature sensor this display uses; *Automatic* picks the fullest forecast and the Home room's thermostat. The same choices are in **Settings → Climate & Weather**. On the Mini layout the two tiles are a strip beside the clock, with a small *Outside* or *Inside* above each temperature.

**Shades** (or *Blinds*, *Covers* or *Drapes*, whatever the display calls its Shades page) holds the Home room's shades, blinds and drapes, apart from its lights. It starts above Favorites, and moves and hides like any other card. With two or more there are buttons to open or close them all. Hide the card and they go back into the room card with the lights; on Compact and Mini they're always there.

**Energy** shows the power the house is using now, and a graph of the last six hours with its peak. Where the Energy dashboard knows the grid's, the solar panels' or the batteries' power, it shows what each one gives too, with the battery's charge level where the Energy dashboard has its state of charge sensor. Tap the number for Home Assistant's own panel. It starts above Favorites on a wide screen and above Family elsewhere, and moves and hides like any other card; Compact and Mini have no room for it. Turn it on or off, or pick the sensor, in **Settings → Home Page → Energy**: *Automatic* reads the power sensors set in Home Assistant's Energy dashboard (*Settings → Dashboards → Energy*), or choose any power sensor, such as a whole-house meter or a smart plug. A display set up before 2.38.0 starts with it off.

**Media** (called Speakers & TVs before 3.10.0) holds this display's speakers and TVs, the same ones the room card used to show, with the same controls. It starts below the room card. Its title line says what's playing, with **+** to add another (on a phone, press and hold the card and choose **Add a media player**) and, when two or more are playing, **Pause all**. Press and hold it to choose them or put them in order. Hide the card and they go back into the room card; Compact and Mini keep them where they were. On a phone the card shows only the speakers and TVs you added to it (press and hold an empty part of Home, choose **Add a card**, then **A speaker or TV**); a phone with a Custom Home room keeps them in that room's card. A display set up before 2.42.0 keeps them in the room card until you switch the card on in **Settings → Home Page → Cards on Home**.

**Camera** shows one camera's picture, as on Security: a snapshot that refreshes every 10 seconds, or the live picture where *Live view* is on for that camera (that setting is shared with Security). Tap it for the live video, large, with a badge that says whether it's really live. A UniFi Protect camera that turns (PTZ) also gets its positions, patrols and person tracking there; hold a position or patrol to rename, move or hide it. Any camera's live view can also have its own **Favorites**, under the video on a phone and beside it on larger screens: the porch light, the front door lock, the garage. An admin adds them with **Add favorite**, and holds one to move or remove it; they're the same on every display, and everyone else can use them. A tap works as on Home: a lock locks and asks before it unlocks, and a garage door or gate opens its panel rather than moving. It's off until you choose a camera in **Settings → Home Page → Camera on Home**, or switch on **Show on Home** in a camera's press-and-hold menu on Security. *Main view on Security* follows whichever camera is first there. Press and hold the picture for the camera's menu: Live view, **Change camera**, Rename, and **Hide from Home Screen**, which takes the card off Home (show it again in Settings → Home Page) and leaves the camera on Security. Holding the card's title opens the card's own menu.

**Sports** shows your teams' games from the [TeamTracker](https://github.com/vasqued2/ha-teamtracker) integration. PG Dash only reads TeamTracker's sensors: it installs nothing and gets no scores of its own, and without TeamTracker there's no card. A game that's on comes first, with a red dot, the score and the clock, then the next to start (when, and the channel) and the latest results (Final, and whether your team won). Tap a game for its details (the same popup as on the Sports page); hold the card for **Open the Sports page**. **Settings → Home Page → Sports scores** chooses which teams show, **Show games** *Always* or only on *Game days* (then the card is gone the rest of the week), and **Team logos** (off, each team gets a dot in its color). A display set up before 2.42.0 starts with the card hidden.

**Today's chores** and a **To-do list** card *(since 3.2.0)* can sit on Classic Home too: they start hidden on every display, so press and hold an open part of Home, **Add a card**, and pick them under *Hidden from Home*. The to-do card is the first list on that display's Family page. On a display with a **Primary user** (Settings → This Device), or a phone whose login is a person, Home's chores card and the Tiles chores tile show only that person's chores and *Anyone's*, titled *Mia's chores* and counted for her; the Family page still shows everyone's. To show everyone's on that display, hold the card or tile and turn on **Show everyone's chores** (also Settings → Family → Chores → **Everyone's chores on Home**). *(3.14.0)* The **Family** card has **Find** when someone can be rung: one popup with a Ring button for each person.

**Around the house**, **Calendar**, **Favorites**, **Family**, **Shades**, **Energy**, **Media**, **Camera** and **Sports** have a chevron that collapses them. A collapsed card shows only its title and a number: the events in Up next, the favorites, or what needs attention in Around the house. A collapsed Family says how many are home, Shades how many are open (its Open and Close buttons stay), Energy the power in use now, Media what's playing, and Sports the score of a game that's on, or when the next one starts.

To hide a card, press and hold it and choose **Hide**, or switch it off in **Settings → Home Page → Cards on Home**. Its place is kept for when you show it again.

## Adjusting any page's layout

Every other page can be rearranged too. Press and hold an open part of the page, such as a heading or the space around a list, and choose **Adjust layout**. Or open the page's section in **Settings** and tap **Page layout → Adjust**. Each part of the page becomes a block you can drag:

| Page | Blocks |
|---|---|
| **Rooms** | Each floor |
| **Climate** | Each thermostat, the list of rooms, and its favorites once it has some |
| **Media** | The large player, and the list of speakers and TVs |
| **Security** | The cameras, the summary, and each list of locks, doors and sensors |
| **Family** | Who's home, Chores, each to-do list, Coin flip |
| **Sports** | Each team, and the Schedule |
| **Alerts** | Issues in rooms, Home Assistant's own, and devices with no room |

The Calendar page is one view (Day, Week or Month, or a list on phones and Mini), so it has nothing to rearrange. The switch beside **Today** picks the view, and each display remembers its own.

In landscape there are columns to drag between, and an empty one gives its space to the others. On an upright display or a phone, the blocks go in order from top to bottom. Each kind of layout keeps its own arrangement on that display, and **Standard layout** puts everything back.

## Room cards

**Settings → Rooms → Room tiles** picks the card's size. **Large**, the default, is a square tile for every room. **Short** is one row (icon, name, what's on, temperature), about half as tall, so more rooms fit. **Photos** shows the picture from each area's settings in Home Assistant (*Settings → Areas*): a room with one keeps the large tile with its photo behind the name, and every other room gets a short tile. A photo tile is exactly two short tiles tall, so each floor stays a tidy grid. It has no room icon, so the photo shows. *(3.10.0: the open-door badge that sat in its top-left corner is gone; the room line under the name already says the door is open.)* Photos come straight from Home Assistant, which serves area pictures without a sign-in. On Mini, rooms are always one short row and a photo tile spans two. With **Short**, the room's popup is short too: its lights, fans, switches, shades, locks and doors are one-row tiles, and its speakers and TVs use the compact player row. Large and Photos keep the popup's full-size tiles.

**Settings → Rooms → Device tiles** *(3.7.0)* sizes the tiles of lights, switches, fans and shades: in a room's popup, on Home's room card and Custom Home rooms, and on the Shades page and card. **Large** is the square tile; **Small** is one row (icon, name, state), so a room's devices fit without scrolling; **Round** is Small with the device's photo in a circle in place of its icon; **Photo** shows the photo behind a large tile, and a device without one keeps the large tile. **Round** is where a display starts *(3.7.1)*; every display moved to Round once with 3.7.1, except those on Photo. Home's favorites show their photos the same way *(3.7.1)*. **Auto** is Small on phones and Mini and Large on bigger screens.

To give a light, switch, fan or shade a photo, an administrator holds its tile anywhere and chooses **Add a photo** (scenes, scripts, automations and buttons too, *3.7.1*): in its hold menu, or, where a hold opens the light's, fan's or shade's own panel (as in a room's popup), among the buttons under its controls *(3.7.1)*. In rooms the photo shows with **Round** or **Photo** tiles. The photo is uploaded to Home Assistant (which takes uploads only from administrators), and only its address is kept. A photo belongs to the entity: since 3.7.1 a new one shows on every display, each as its own Device tiles setting says, and turning off **Show on every display** keeps it to the display it was added on and displays synced with it; **Remove photo** takes it away, with Undo. On Tiles, the device's own tile always shows its photo. A photo is in gray while the device is off or the shade is closed, and a light's brightness is a bar along its foot. A washer's or dryer's power switch has no photo, since its tile shows the cycle. On Tile Home, a **thermostat**, an **alarm panel** and a **washer or dryer** tile take a photo too, from the tile's own hold menu *(3.8.0)*; it stays in color, and a thermostat's own photo comes before its room's.

**Room photo in the popup** *(3.7.0; on by default since 3.7.1, and turned on once for displays set up before)*: a room with a picture in its area settings in Home Assistant shows it behind its popup's heading, under a shade so the name and buttons stay readable. Rooms without one look as before. **Settings → Rooms → Room photo in the popup** turns it off.

**Room photos on Classic Home** *(3.7.1)*: **Settings → Home Page → Room photos** (the same setting as Tiles', Plain by default) on **Photo** puts the picture of the Inside reading's room behind the Inside tile, the room of the temperature sensor or thermostat it reads. *Gray when the lights are off* grays it while that room's lights are off.

**Room activity** *(3.7.0)*: the clock button at the top of a room's popup (on a phone too, since 3.7.2) shows what happened in the room, newest first under a heading per day, for **Today**, **Yesterday** or the last **7 days**: lights, fans and switches turned on and off, shades and doors opened and closed, locks, motion, players starting and turning off, the thermostat's mode and its heating or cooling, and the temperature and humidity. Who did it shows when Home Assistant knows (a person or an automation). To keep the list short, motion from one sensor a few minutes apart is one row (*Detected 4 times*), the temperature shows only after it moves a degree and the humidity 5 %, and heating or cooling runs under 10 minutes are left out. Nothing loads until you tap the button, and only what the room shows on this display. **Settings → Rooms → Room activity** turns the button off on a display.

**Airing tips** *(3.7.0, off by default)*: with **Settings → Rooms → Airing tips** on, a room whose air could do with a window open says so in a short line under its name in the popup, and on its Rooms card. In order, the first that holds: **Stuffy** (a CO₂ sensor in ppm at 1,200 or more), **Warm** (26 °C / 79 °F or more, and the weather at least 2 °C / 4 °F cooler) and **Humid** (65 % or more, and the air outside holding at least 1 g/m³ less water, worked out from both temperatures and humidities). They're rules of thumb: never a popup, a sound or an alert. Warm and Humid need the weather entity's temperature (and humidity); without them only Stuffy shows.

**Room camera** *(3.7.0, on by default)*: a room with a camera in its area has a camera button in its popup's heading (on a phone, at the end of the popup). One camera opens its live view, the same as Security's, and closing it goes back to the room; with several, a short list by name comes first, and closing goes back one step at a time. Only cameras Security shows count: hidden and offline ones don't. Nothing streams until a camera is opened. **Settings → Rooms → Room camera** turns the button off.

Each card on the Rooms page says what's going on in that room, in this order: an open door (red for a way into the house, amber for an inside door), an open window or garage door (red), then how many lights, fans and switches are on, *Playing*, and anything offline. With nothing on or open it says *All off*, and a room with nothing to turn on shows just its name and temperature. If there's too much for two lines, what's open and the lights stay and the rest becomes *+2 more*. Only lights make a card glow, and the page's heading still counts lights only.

**Settings → Rooms → Room line** *(3.10.0)*: **Text**, the default, is the line above. **Icons** shows the same things as icons with a count beside each, on every Rooms page tile (Large, Short, Photos and Mini): a door, window or garage door for what's open (in the same red and amber), a bulb for lights on (*bulb 3*), a fan, a plug for switches, a speaker while something plays, a warning sign for anything offline, and the airing tip's own icon. Icons are small, so nothing is cut to *+2 more*, and a room with everything off shows no line. Each icon still says what it means to screen readers, and as a hover label.

Switches count when they're on and shown in the room. To stop an always-on plug (a fridge, the network gear) being counted, press and hold it in the room and choose **Hide**. Scripts, scenes and helpers never count.

## A Custom Home room

A display that isn't in one room, such as a hallway tablet or a phone, can have a room card of its own instead. Choose **Custom (no single room)** as the Home room, in setup, in *Settings → This Device* or from the room card's **Change Home room**, and answer *What should this be called?* (*Garden*, *Doors* or *At a glance*, say).

- **The card looks like a room's:** *This room* on top, with your name under it. Tap **Add devices** to fill it with lights, fans, switches, shades, locks, door and window sensors and garage doors from any room. It has a search, the same one as Find a Device, and buttons to show only one kind. Tap a device again to take it off, or press and hold it on the card and choose *Remove from this card*.
- **Everything a room card does works here too:** *All off* for its lights, fans and switches (appliances such as a fridge or ice maker are left on; *since 3.7.1*), moving, hiding and renaming its tiles, its panel, and *Add a speaker or TV*.
- **The safety rules still apply.** A tap locks a lock, but unlocking asks first. A garage door only opens or closes from its panel, which asks. Door and window sensors only show whether they're open, and a tap shows their history.
- **Rename it** from the card's press-and-hold menu or in Settings. Phones show it too, below *Around the house*.
- Until it has a name or a device, Home looks the way it always did. Every other Home card is unchanged. Choosing a real room later keeps the custom card's name and devices for when you come back to it.

## Home Assistant cards

For an integration PG Dash doesn't show on its own, put any Lovelace card on Home: one of Home Assistant's own cards, or one from the Marketplace such as Mushroom or mini-graph-card.

- **Add one:** press and hold an open part of Home and choose **Add a card**, then **A Home Assistant card** (Tiles: **Other → New Home Assistant card**). Give it a name if you want one over it, paste the card's YAML, and tap **Preview** to see the real card under it. **Add to Home** saves it. On Tiles you choose its size and screen next, like any card.
- **Where the YAML comes from:** the card's own documentation, or a dashboard where you've already set it up. **Copy from a dashboard**, over the YAML box, lists your dashboards and then a dashboard's cards, view by view; pick one and its YAML fills the box. (A dashboard Home Assistant makes by itself, like the default Overview until you take control of it, has no cards to copy.) Or on the dashboard, a card's ⋮ → **Edit** → **Show code editor**, and copy everything. JSON works too.
- **A custom card must be installed first,** from *Settings → Marketplace* in Home Assistant. PG Dash runs inside your dashboard, so it uses whatever is installed there and nothing else needs setting up. A card that isn't installed says so on Home, and shows up as soon as it's installed and the page is reloaded.
- **Where they go:** on Classic and phones, *(since 5.0)* each is a card of its own, placed like PG Dash's: a new one starts after the last one you added (at first, after Home's other cards, in the last column), and you move each to any column and place in **Arrange Home**, or with **Move up**, **Move down** and **Move** in its menu. Several can share a column, with PG Dash's cards between them. A layout from before 5.0 stays as it was, the cards one under another where the one card was. On Tiles, wherever you put each one, at Small, Wide or Large; a taller card scrolls inside its tile. Compact and Mini keep their fixed Home: *(3.14.0)* a button at the foot of Favorites (*2 Home Assistant cards · Show*) opens them in a popup, and a Compact screen at least 850 px tall (a desktop window, not a wall tablet) shows them under the room card, which then takes only the height its devices need.
- **On a page of your own,** the editor also has **Width** (*Fill the page* spans every column; a card that can fit the height, such as Clan Radar in full-page mode, then does) and **Size** (*Auto* is enlarged along with PG Dash on a big desktop screen; a percentage draws the card at that share of its normal size).
- **The card is the card's own:** taps, holds and sliders inside it work as they do on a dashboard. PG Dash's menu is on the name above it, held, or through its **⋯**: **Edit card**, **Add another**, **Delete card** (with Undo) and **Hide from Home Screen** (*since 5.0* only that card; *Add a card* or *Settings → Home Page* brings it back, as it was). They follow your theme's colors where the card uses Home Assistant's theme colors.
- **Each display has its own,** like everything else, and they go along in *Export settings*. A display can have 12. Interface lock stops adding, editing and deleting them, not using them.

**Worth knowing:**

- **PG Dash's safety rules don't apply inside these cards.** A lock card unlocks without asking, and a garage door card opens on a tap. Use PG Dash's own tiles for those if you want the question first.
- **The YAML reader** handles what cards use: keys and values, lists, quotes, `[a, b]` and `{a: b}`, `|` and `>` blocks and comments. It doesn't handle anchors (`&`), aliases (`*`), tags (`!`) or several documents. Anything it can't read is shown with its line number.
- **Some cards look different here:** ones styled with card-mod, ones that need a Sections dashboard's grid around them, and ones that hard-code their own colors. A card's *more info* opens Home Assistant's own dialog, and a *navigate* action leaves PG Dash for that page.
- **Heavy cards slow weak tablets.** Big graphs and many cards on one screen cost more than PG Dash's own tiles.

## Media Players

**Settings → Media** has the one list of speakers and TVs this display uses. The Media page, Home and the room panels show only those that are on.

- **Add** lists every media player in Home Assistant, with a search. Home Assistant often has the same device several times, once for each integration, and PG Dash shows those as one player. Turn on a copy to give it a place of its own, then switch off the other one if you don't want both.
- **Press and hold a name** for its exact entity ID, and those of its copies.
- **The full player:** on Home and in a room's panel, tap a player's picture or what's playing to open all its controls in a popup: seek, shuffle and repeat, source, sound mode, grouping and Browse, for that one player. The buttons beside it (play, skip, Browse) still do just what they say. While a player is on and Home Assistant can turn it off, its card has a power button too. Speakers that can't be turned off, such as Sonos, don't get one.
- **Volume from:** for a TV that plays through a sound bar or speaker, press and hold the TV and choose **Volume from**. Its card then shows and changes that one's volume, with its name beside the slider where there's room. While that one is off, the card goes back to the TV's own volume.
- **Home's players follow the Home room,** and each room keeps the ones you chose for it. To change the Home room, press and hold the room's card on Home and choose **Change Home room**. The Mini layout has no room for players on Home; they're in the room's panel.

## The Sports page

For homes with [TeamTracker](https://github.com/vasqued2/ha-teamtracker), the **Sports** page has a card for each team it follows, in the order the games come: on now, then the next to start, then the latest results. A game that's on is marked *LIVE* and goes to the top, with the clock, the last play, who has the ball and each side's chance of winning, as far as TeamTracker reports them. **Schedule**, beside the cards (below them on upright displays and phones), lists every game by when.

- **Tap** a team's card or its Schedule row for the game's details, with a switch for Home's Sports card and the sensor in Home Assistant.
- **Press and hold** it for **Rename** (this display only), **Move**, **On Home's Sports card**, **Hide** and **Sports settings**. Hidden teams come back from **Hidden** in the bar while adjusting the page, or from **Settings → Sports**.
- The page is in the dock only while Home Assistant has TeamTracker sensors. **Settings → Sports** turns it off and has the layout, logos and Home's card.
- **On Tiles,** a team's tile (or the Sports tile) has both teams' logos large and faint behind the score, or a show's logo behind its name. With logos off, or a team that has none, each side is its short name on a disc in its color, and the sport's icon sits behind instead.

## A car's Details

**What each car's card shows** is up to you. Press and hold a part of the card, such as the odometer or the tires, and choose **Move to Details**. To put something on the card, press and hold it in Details and switch on **On the car’s card**. A trunk or tailgate, a door, the oil life, anything the car reports can go on its card. Each car keeps its own choices; **Settings → Vehicles → On each card** decides for every car at once.

Tap **Details** on a car's card for everything it reports. Long names wrap onto a second line, so the value on the right always shows, even on a phone. Press and hold any reading or control for its menu: open it (history, the map, the tires or Climate), **Rename** it on this display, **Reorder** it (drag the rows by their grip, then **Done**), **Hide** it, or switch **Behind Show more** (for readings) or **Behind More controls** on or off, to choose whether it waits behind that button or shows straight away. Hidden rows come back from **Hidden** at the bottom of Details. All of it is for this display only.

## Around the house

**Around the house** on Home shows anything that needs attention, such as an unlocked door, then how many lights are on and what's playing. Tap a line to open its page. Tap the chevron to collapse or expand the card; collapsed, it shows how many things need attention, and it opens by itself when something new has needed attention for a minute (**Settings → Home Page → Open Around the house for something new**). You can also hide it in **Settings → Home Page → Show Around the house**. Each display remembers its own choice. Lines for pages that are off on the display are left out, and the Compact and Mini layouts don't have room for the card.
