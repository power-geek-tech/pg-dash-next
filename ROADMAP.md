# Roadmap

What's planned for PG Dash (Next). Plans can change; ideas and votes are welcome in [Issues](https://github.com/power-geek-tech/pg-dash-next/issues).

Version 2.0 is out: see the [changelog](CHANGELOG.md) for everything in it.

## January 2027

### Shared Family Info

One place for the household, the same on every phone and display:

- a chore chart for the kids that you can set up yourself
- a family to-do list
- a grocery list

Add or check off an item on your phone, and everyone sees it. A summary sits on Home, so what needs doing is clear at a glance.

### Better family location

We're looking at a richer family map built into PG Dash, using your existing Home Assistant connection and nothing extra to install. The idea is a list of people beside a large map: pick someone to see them on the map, and each person's home or away status and battery are clear at a glance. What's included depends on what we find.

## Next up

- **Doorbell popup.** When someone rings, their picture appears over whatever is on the display, with buttons to talk back and unlock the door. It isn't built yet. On Kiosk Satellite displays, its own UniFi Protect support covers this for UniFi doorbells in the meantime.
- **More languages, starting with Italian.** PG Dash's own text in Italian, with the aim of following the language set in your Home Assistant profile. It's in American English today; units and the clock format can already be set for each display. Other languages can follow the same way. Requested in [issue 9](https://github.com/power-geek-tech/pg-dash-next/issues/9).

## Later

Ideas without a date:

- **A camera on Home.** Put a camera's feed on Home: a card that shows a camera you choose, as a live view or a snapshot. It can be moved or hidden like any other Home card. Today cameras only show on Security.
- **Speakers & TVs as its own card.** Move it to any column, separately from the room. Today it's built into the room card, and only gets its own card when the display has no Home room. Displays already set up stay as they are until someone changes it.
- **A remote for TVs and streaming boxes.** A pad with arrows, OK, Home and Back, plus volume, for Apple TV, Roku, Fire TV and the others Home Assistant can control, so a phone or tablet can drive the TV. Suggested in [issue #10](https://github.com/power-geek-tech/pg-dash-next/issues/10).
- **Tap a day for its full forecast.** Each day in the weather popup opens its own details, such as hour by hour, rain and wind. A Weather page of its own may follow. Suggested in [issue #10](https://github.com/power-geek-tech/pg-dash-next/issues/10).
- **Sensor tiles on Home.** Put any sensor's reading on Home as a tile. Today only door and window sensors can go there, on a Custom Home room card, plus one temperature sensor as the Inside tile. Other sensors show as a line in a room's popup.
- **Whose task is it?** Tasks and chores with the person they belong to, and a kid's own chores on their Home page.
- **Almost anything as a shortcut,** and more than one Home section you name and fill yourself (2.15.0 has the first: a Custom Home room).
- **Browse everything in Find a Device.** Besides searching, a list you can scroll through of everything in Home Assistant, by room or by kind, for the entity you forgot the name of ([issue 4](https://github.com/power-geek-tech/pg-dash-next/issues/4)).
- **Add a room from PG Dash.** Settings → *Add a room*, with a checkbox for admins to create it in Home Assistant too.
- **The display's own alarm.** Show the next alarm set on the tablet or phone itself, and look at other alarm integrations.
- **A Vehicles page.** A card for each car, laid out like a thermostat card on Climate. Where Climate has its dial, the car's photo sits instead. Directly under it are the car's most important information and controls, such as fuel or battery, range, locks and climate. A **More** button shows the rest of what its integration provides, like mileage, tire pressure and other controls. Since 2.11, cars are kept out of the house's thermostats, locks and alerts.

  ![A mockup of the Vehicles page, with two car cards side by side](docs/roadmap/vehicles-mockup.png)

  *An early mockup, not the final design.*

- **More screen savers.** Screen savers made for PG Dash, built in like the themes. Each has its own settings, and each can show simple widgets such as the time, date, calendar and weather, placed where you choose. First ideas:
  - **Bitten Fruit:** a calm, minimal home screen, with the time and your home's essentials over a soft background.
  - **Data Broker:** bold colors, rounded shapes and big type, in the style of a modern Android phone.
  - **Pixel Saver:** a blocky 8-bit world.
- **Your own picture or video in Clock Mode.** Choose a photo, or a short looping video, from Home Assistant's media to fill the screen behind the clock, such as a starfield behind the Starship theme. Suggested in [issue #2](https://github.com/power-geek-tech/pg-dash-next/issues/2).
- **A screen saver schedule, with Clock Mode folded in.** Settings → Clock Mode becomes part of a new **Screen Saver** section. A schedule chooses which screen saver shows when. For example, a bedroom display could show its usual screen saver all day and switch to the clock at 9 PM. Clock Mode may get a better name, and its button leaves the dock and its More menu, since the schedule or the PG button starts it.
- **The PG button, your way.** The PG logo becomes a hidden shortcut that you set up in Settings, with one action for a tap and another for a press and hold. It could open a page, run a scene or script, or turn a device on, off or toggle it. By default, a tap starts the screen saver, as it does today.
- **A rethink of the dock.** As pages are added, the dock may need to change how it works, perhaps by grouping some pages under one button. This needs a design first.
- **Intercom and announcements.** An Announcements page has buttons for announcements you've already made in Home Assistant, such as "Dinner is ready" on the Sonos speakers. You choose which ones appear. A large red **Press to talk** circle records your voice: choose the speakers, hold the circle (it turns green while recording), and let go to play your message on them. The details still need working out.
- **One animation switch.** Instead of several animation settings in different places, one switch in Settings → This Device turns every animation on or off: backgrounds, weather, spinning fans and anything else that moves, whatever the theme. Its description: "Animations use extra resources. Turn them off on low-powered devices."
- **Change an item's icon.** Press and hold a light, switch, fan or other item and choose *Change icon*. By default this changes the icon on this display only. The picker offers PG Dash's own line icons and Home Assistant's icons (using Home Assistant's icon picker). Admins could also save it in Home Assistant itself, the same way item 2 of the [punch list](PUNCH-LIST.md) offers to move a device in Home Assistant.
- **Pages you make yourself.** Create a page, name it, and fill it with the devices, readings and actions you choose. For example, a Network page with Pi-hole's filtering and a switch for the Wi-Fi.
- **Arrange and resize cards freely.** Drag, resize and move cards, sections and tiles, with a reset to put things back. [Panalume](https://github.com/leacho73/panalume) is one example of the idea.
- **Sports scores.** For homes with the [TeamTracker](https://github.com/vasqued2/ha-teamtracker) integration, show your teams' games and scores. PG Dash works the same without it.
- **Beta features.** A Beta tab in Settings lets you try newer features before they're finished. The stable version stays the default, and beta items show in your accent color so they're easy to tell apart.
- **Your settings follow you.** PG Dash asks who you are, or recognizes your Home Assistant user, so what you hide or change on your phone is the same on the tablet you use. A whole-house option stays for shared displays.
- **More ways to personalize.** Palettes, card shapes, navigation styles, backgrounds and presets you can share, with ideas from [myHA Theme Park](https://github.com/jingle-jew/mha-theme-park).
- **Controls for more kinds of device,** such as vacuums.
- **A companion Home Assistant integration,** if some features turn out to need one.

## Not planned

- **A photo slideshow.** There are no plans for one now. If enough people ask, it can be looked at again.
- **Display scaling.** The size control has been off since 2.0. It returns only if people ask for it.
