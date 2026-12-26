# Roadmap

What's planned for PG Dash (Next). Plans can change; ideas and votes are welcome in [Issues](https://github.com/power-geek-tech/pg-dash-next/issues).

Version 2.0 is out: see the [changelog](CHANGELOG.md) for everything in it.

## January 2027

### Doorbell popup (priority)

When someone rings, the doorbell's camera appears over whatever is on the display, live, with a picture straight away while the video starts. It closes by itself after a while, and a pin keeps it open.

- **Buttons you choose.** Add the actions that go with answering the door, such as unlocking the front door, opening the gate or turning on the porch light. Unlocking asks first, as it does everywhere else in PG Dash.
- **Every display or only some.** Choose which displays pop it up, for example the kitchen tablet but not the bedroom clock.
- **Talk back, where the doorbell allows it.** Two-way audio, using the display's microphone, for doorbells whose Home Assistant integration supports it. Displays and doorbells that can't will still show the picture and the buttons.
- On Kiosk Satellite displays, its own UniFi Protect support covers UniFi doorbells in the meantime.

### Shared Family Info

One place for the household, the same on every phone and display:

- a chore chart for the kids that you can set up yourself
- a family to-do list
- a grocery list

Add or check off an item on your phone, and everyone sees it. A summary sits on Home, so what needs doing is clear at a glance.

### Better family location

We're looking at a richer family map built into PG Dash, using your existing Home Assistant connection and nothing extra to install. The idea is a list of people beside a large map: pick someone to see them on the map, and each person's home or away status and battery are clear at a glance. What's included depends on what we find. A **mini map on the large Family tile**, with each person as a pin, is part of it ([issue 30](https://github.com/power-geek-tech/pg-dash-next/issues/30)).

## Next up

- **Localization: PG Dash in your language.** PG Dash's own text is in American English today. This project makes it ready for any language, then adds languages one at a time:
  - **Ready for translation first.** All of PG Dash's text moves into one list that can be translated, with plurals and word order handled properly. English stays exactly as it is.
  - **Dates and times in your language.** Day and month names and the way dates are written follow the language. Units, the clock format and the time zone can still be set for each display.
  - **Follows your Home Assistant profile.** PG Dash uses the language set in your Home Assistant profile, with a choice for each display, and falls back to English for a language it doesn't have yet.
  - **The first languages: Italian, Norwegian and Dutch,** asked for in [issue 9](https://github.com/power-geek-tech/pg-dash-next/issues/9), [issue 22](https://github.com/power-geek-tech/pg-dash-next/issues/22) and [issue 37](https://github.com/power-geek-tech/pg-dash-next/issues/37). Each one will be checked by people who speak it before it ships. More can follow the same way, and help with translations is welcome.

## Later

Ideas without a date:

- **An Energy page.** A page of its own for the house's energy, built on Home Assistant's Energy dashboard: today's use and solar against other days, the grid, solar and battery flow, cost where Home Assistant has prices, and the devices using the most. Home's Energy card stays as the quick look. Ideas for what it should show are welcome in [Issues](https://github.com/power-geek-tech/pg-dash-next/issues).

- **A remote for TVs and streaming boxes.** A pad with arrows, OK, Home and Back, plus volume, for Apple TV, Roku, Fire TV and the others Home Assistant can control, so a phone or tablet can drive the TV. Suggested in [issue #10](https://github.com/power-geek-tech/pg-dash-next/issues/10).
- **Tap a day for its full forecast.** Each day in the weather popup opens its own details, such as hour by hour, rain and wind. The Weather page itself came in 3.1.0; tapping a day for its details is still to come. Suggested in [issue #10](https://github.com/power-geek-tech/pg-dash-next/issues/10).
- **Sensor tiles on Home.** Put any sensor's reading on Home as a tile. Today only door and window sensors can go there, on a Custom Home room card, plus one temperature sensor as the Inside tile. Other sensors show as a line in a room's popup.
- **Whose task is it?** Tasks and chores with the person they belong to, and a kid's own chores on their Home page.
- **Almost anything as a shortcut,** and more than one Home section you name and fill yourself (2.15.0 has the first: a Custom Home room).
- **Browse everything in Find a Device.** Besides searching, a list you can scroll through of everything in Home Assistant, by room or by kind, for the entity you forgot the name of ([issue 4](https://github.com/power-geek-tech/pg-dash-next/issues/4)).
- **Add a room from PG Dash.** Settings → *Add a room*, with a checkbox for admins to create it in Home Assistant too.
- **The display's own alarm.** Show the next alarm set on the tablet or phone itself, and look at other alarm integrations.
- **A looping video behind Night Clock.** A short looping video from Home Assistant's media behind the clock, such as a starfield behind the Starship theme. Your own photo arrived in 2.41.0. Suggested in [issue #2](https://github.com/power-geek-tech/pg-dash-next/issues/2).
- **The PG button, your way.** The PG logo becomes a hidden shortcut that you set up in Settings, with one action for a tap and another for a press and hold. It could open a page, run a scene or script, or turn a device on, off or toggle it. By default, a tap starts the screen saver, as it does today.
- **A rethink of the dock.** As pages are added, the dock may need to change how it works, perhaps by grouping some pages under one button. This needs a design first.
- **Intercom and announcements.** An Announcements page has buttons for announcements you've already made in Home Assistant, such as "Dinner is ready" on the Sonos speakers. You choose which ones appear. A large red **Press to talk** circle records your voice: choose the speakers, hold the circle (it turns green while recording), and let go to play your message on them. The details still need working out.
- **Change an item's icon.** Press and hold a light, switch, fan or other item and choose *Change icon*. By default this changes the icon on this display only. The picker offers PG Dash's own line icons and Home Assistant's icons (using Home Assistant's icon picker). Admins could also save it in Home Assistant itself, the same way item 2 of the [punch list](PUNCH-LIST.md) offers to move a device in Home Assistant.
- **Pages you make yourself.** Create a page, name it, and fill it with the devices, readings and actions you choose. For example, a Network page with Pi-hole's filtering and a switch for the Wi-Fi.
- **Arrange and resize cards freely.** Drag, resize and move cards, sections and tiles, with a reset to put things back. [Panalume](https://github.com/leacho73/panalume) is one example of the idea.
- **Beta features.** A Beta tab in Settings lets you try newer features before they're finished. The stable version stays the default, and beta items show in your accent color so they're easy to tell apart.
- **Your settings follow you.** PG Dash asks who you are, or recognizes your Home Assistant user, so what you hide or change on your phone is the same on the tablet you use. A whole-house option stays for shared displays.
- **More ways to personalize.** Palettes, card shapes, navigation styles, backgrounds and presets you can share, with ideas from [myHA Theme Park](https://github.com/jingle-jew/mha-theme-park).
- **Controls for more kinds of device,** such as vacuums.
- **A companion Home Assistant integration,** if some features turn out to need one.
- **Photo Album, a screen saver.** Your photos from Home Assistant's media sources (Immich albums, favorites and people, My media folders), chosen in Settings, as one of the screen savers and on the Schedule. In order or shuffled, a new photo every 15 seconds to 5 minutes, filling the screen or shown whole, with a soft crossfade and the same time options as the other savers.
  - *To keep it simple:* it may show one album only. With Immich (for example) in Home Assistant, Photo Album's settings ask you to pick an album and open a browser where you choose it. Then a few basic options: how long each photo stays on screen, swipe for the previous or next photo, seamless transitions, and either a blur of the same photo in the empty space or several photos at once to fill it. This needs research first. If it turns out too heavy for the dashboard, the idea is dropped.

## Not planned

- **Display scaling.** The size control has been off since 2.0. It returns only if people ask for it.
