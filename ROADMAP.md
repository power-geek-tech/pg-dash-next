# Roadmap

What's planned for PG Dash (Next). Plans can change; ideas and votes are welcome in [Issues](https://github.com/power-geek-tech/pg-dash-next/issues). Everything that has shipped is in the [changelog](CHANGELOG.md).

## Next up

- **Localization: PG Dash in your language.** PG Dash's own text is in American English today. This project makes it ready for any language, then adds languages one at a time:
  - **Ready for translation first.** All of PG Dash's text moves into one list that can be translated, with plurals and word order handled properly. English stays exactly as it is.
  - **Dates and times in your language.** Day and month names and the way dates are written follow the language. Units, the clock format and the time zone can still be set for each display.
  - **Follows your Home Assistant profile.** PG Dash uses the language set in your Home Assistant profile, with a choice for each display, and falls back to English for a language it doesn't have yet.
  - **The first languages: Italian, Norwegian, Dutch and Greek,** asked for in [issue 9](https://github.com/power-geek-tech/pg-dash-next/issues/9), [issue 22](https://github.com/power-geek-tech/pg-dash-next/issues/22), [issue 37](https://github.com/power-geek-tech/pg-dash-next/issues/37) and [issue 51](https://github.com/power-geek-tech/pg-dash-next/issues/51). Each one will be checked by people who speak it before it ships. More can follow the same way, and help with translations is welcome.

## Later

Ideas without a date.

**Home and pages**

- **A color or a photo behind the clock tile** ([issue 76](https://github.com/power-geek-tech/pg-dash-next/issues/76)): the clock tile now has Sky, Night and Plain; a color of your own would need a color picker the menus don't have yet, and a photo would bring the Photo and Framing choices to the clock, with the digits harder to read over it
- **A room's panel showing only what its Room tile's status line lists** ([issue 77](https://github.com/power-geek-tech/pg-dash-next/issues/77)): a tap on the line now opens the doors and windows, smoke and leaks, shades or media it's about; a panel filtered to just those would be a mode of its own
- **Pages you make yourself, with PG Dash's own tiles.** Pages of Home Assistant cards are already possible; this would let a page hold PG Dash's own tiles for the devices, readings and actions you choose, such as a Network page with Pi-hole's filtering and a switch for the Wi-Fi.
- **An Energy page.** A page of its own for the house's energy, built on Home Assistant's Energy dashboard: today's use and solar against other days, the grid, solar and battery flow, cost where Home Assistant has prices, and the devices using the most. Home's Energy card stays as the quick look.
- **Calendar upgrades.** Show one person's events at a time, see how long is left on an event that's happening now, see the weather for each day in Week view, and add a calendar that starts hidden until you switch it on. Setups you already have stay as they are.
- **An Appliances page.** One place for the appliances people ask about most: washers and dryers, dishwashers, fridges, ovens and microwaves, grills, kettles, litter boxes and robot vacuums, in tiles that show what each is doing and how long is left. It needs research first into what the popular integrations report.
- **A Pool & Spa page.** For homes with a pool or spa in Home Assistant: water and air temperatures with the setpoint to adjust, pumps, heaters, lights and other controls, water readings, and favorites of your own such as the patio lights. Shown only when such devices exist.
- **A rethink of the dock.** As pages are added, the dock may need to change how it works, perhaps by grouping some pages under one button. This needs a design first.

**Devices and rooms**

- **Talk back at the doorbell, where it allows it.** Two-way audio in the doorbell popup, using the display's microphone, for doorbells whose Home Assistant integration supports it. Displays and doorbells that can't will still show the picture and the buttons.
- **Camera popups from their own triggers.** More than the doorbell: a camera pops up over the display when its own trigger fires, such as a contact, motion, a button or a person detected, for the driveway, the back gate or the garage. Each can play a chime when it pops up by itself, if you want one.
- **Controls for more kinds of device.** 3.12.0 added dehumidifiers, humidifiers and robot vacuums (start, pause, dock, locate, suction); still to come: cleaning chosen rooms where the integration offers them, lawn mowers, valves and water heaters.

**People and family**

- **Arrange the Family page like Home's tiles** ([issue 63](https://github.com/power-geek-tech/pg-dash-next/issues/63)). Today the page's standard layout gives Family the whole top row, but as soon as anything is moved the cards drop into columns. Instead, each card (people, chores, each to-do list) could be Small, Wide or Large like a Home tile, placed where you want it, with the height following from the size so it still fits the screen.
- **Your own family hub on the Family page.** A choice between the Family page PG Dash makes and a page for another family hub's cards, for homes that already use one. Skylight's chores, rewards and meals are being looked at too.
- **Better family location.** A richer family map built into PG Dash, using your existing Home Assistant connection and nothing extra to install: a list of people beside a large map. Pick someone to see them on the map, and each person's home or away status and battery are clear at a glance. What's included depends on what we find.
- **A mini map on the Family tile** ([issue 30](https://github.com/power-geek-tech/pg-dash-next/issues/30)). A Wide or Large Family tile could draw a small dark map behind the faces, in the person popup's style, with a mockup from the issue: zoomed in on the house when everyone's home; when someone's away, either **Fit everyone** (zoom out just enough, the away person dimmed, with distance or zone) or **House stays fixed** (the away person at the edge with only *Away* or the zone name, so a shared wall screen never shows where exactly). The privacy choice would be the default on shared displays.
- **Share a display across Home Assistant users.** Today, Sync works only between devices signed in as the same user, since Home Assistant keeps each user's settings apart. With Home Assistant 2025.12 or newer, an administrator could mark a display as **Shared**, and a device signed in as any user could sync with it, for example fine-tuning on a computer as yourself while the wall panel, signed in as its own user, follows along live. Only administrators could change a shared display, which is Home Assistant's own rule for this storage. Each device would keep its own layout and screen settings, and settings marked *every display* would reach every user's displays. Everyone in the home could see a shared display's settings (names of rooms and devices, never passwords).
- **Clan Radar status on People tiles.** For homes that use the [Clan Radar](https://github.com/hurrell87/Clan-Radar) integration, each person's tile and popup could show what Clan Radar says they're doing, such as *Driving* or *At School*, and since when, plus their speed while driving. Optional: nothing changes without Clan Radar, and PG Dash would find its entities by their unique IDs, so renaming them doesn't break it.

**Screen savers and looks**

- **Photo Album, a screen saver.** Your photos from Home Assistant's media sources (Immich albums, My media folders) as one of the screen savers and on the Schedule: in order or shuffled, a new photo every 15 seconds to 5 minutes, with a soft crossfade. It may start with one album only. This needs research first; if it's too heavy for the dashboard, it's dropped.
- **More ways to personalize.** Palettes, card shapes, navigation styles and presets you can share, with ideas from [myHA Theme Park](https://github.com/jingle-jew/mha-theme-park).

**Behind the scenes**

- **Beta features.** A Beta tab in Settings to try newer features before they're finished, with the stable version as the default.
- **A companion Home Assistant integration,** if some features turn out to need one.
- **A faster start on slow tablets.** PG Dash starts as one file of about 2 MB, which a weak tablet takes one to two seconds to get going. Loading the parts a display doesn't use yet (other pages, Settings, themes) only when they're needed would shorten that.

## Not planned

- **Display scaling.** The size control has been off since 2.0. It returns only if people ask for it.
