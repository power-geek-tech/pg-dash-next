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

### Calendar redesign

Today's events and what's next, visible without scrolling. A smaller month grid sits beside an agenda, arranged to suit landscape tablets, portrait displays and phones. Each display keeps its own choice of calendars. The look takes its cue from [Atomic Calendar Revive](https://github.com/totaldebug/atomic-calendar-revive): polished and easy to scan, and simple for everyone in the house. Each event shows whose calendar it's from, in Clock Mode too.

### Better family location

We're looking at a richer family map built into PG Dash, using your existing Home Assistant connection and nothing extra to install. The idea is a list of people beside a large map: pick someone to see them on the map, and each person's home or away status and battery are clear at a glance. What's included depends on what we find.

## Next up

- **Timers.** Start, see and cancel timers without leaving PG Dash, using Home Assistant's timers or the display's own, with a default chosen in Settings. [ha-simple-timer](https://github.com/ArikShemesh/ha-simple-timer) is the inspiration.
- **Doorbell popup.** When someone rings, their picture appears over whatever is on the display, with buttons to talk back and unlock the door. It isn't built yet. On Kiosk Satellite displays, its own UniFi Protect support covers this for UniFi doorbells in the meantime.

## Later

Ideas without a date:

- **Whose task is it?** Tasks and chores with the person they belong to, and a kid's own chores on their Home page.
- **Event details.** Tap an event on the Calendar for its time, address, description and more.
- **Almost anything as a shortcut,** such as a door's status or a camera's picture, and Home sections you name and fill yourself.
- **The display's own alarm.** Show the next alarm set on the tablet or phone itself, and look at other alarm integrations.
- **More languages.** PG Dash is in American English today. Units and the clock format can already be set for each display.
- **A Vehicles page.** A card for each car, laid out like a thermostat card on Climate. Where Climate has its dial, the car's photo sits instead. Directly under it are the car's most important information and controls, such as fuel or battery, range, locks and climate. A **More** button shows the rest of what its integration provides, like mileage, tire pressure and other controls. Since 2.11, cars are kept out of the house's thermostats, locks and alerts.

  ![A mockup of the Vehicles page, with two car cards side by side](docs/roadmap/vehicles-mockup.png)

  *An early mockup, not the final design.*

- **Screen savers you can install.** A screen saver marketplace, like the theme marketplace, with screen savers made for PG Dash. Each has its own settings, and each can show simple widgets such as the time, date, calendar and weather, placed where you choose. First ideas:
  - **Bitten Fruit:** a calm, minimal home screen, with the time and your home's essentials over a soft background.
  - **Data Broker:** bold colors, rounded shapes and big type, in the style of a modern Android phone.
  - **Pixel Saver:** a blocky 8-bit world.
- **A screen saver schedule, with Clock Mode folded in.** Settings → Clock Mode becomes part of a new **Screen Saver** section. A schedule chooses which screen saver shows when. For example, a bedroom display could show its usual screen saver all day and switch to the clock at 9 PM. Clock Mode may get a better name, and its button leaves the dock and its More menu, since the schedule or the PG button starts it.
- **The PG button, your way.** The PG logo becomes a hidden shortcut that you set up in Settings, with one action for a tap and another for a press and hold. It could open a page, run a scene or script, or turn a device on, off or toggle it. By default, a tap starts the screen saver, as it does today.
- **Arrange the dock.** Press and hold a page in the dock and the icons wiggle. Drag them into the order you want, or tap the small red ✕ to hide a page.
- **A rethink of the dock.** As pages are added, the dock may need to change how it works, perhaps by grouping some pages under one button. This needs a design first.
- **Intercom and announcements.** An Announcements page has buttons for announcements you've already made in Home Assistant, such as "Dinner is ready" on the Sonos speakers. You choose which ones appear. A large red **Press to talk** circle records your voice: choose the speakers, hold the circle (it turns green while recording), and let go to play your message on them. The details still need working out.
- **Animated weather.** The weather on Home moves with the weather outside: rain falls from the cloud, the sun gently breathes, and so on, when animations are on. An **Enhanced animations** switch in Settings → Climate & Weather turns on a richer animated weather card, inspired by [cielo-weather-card](https://github.com/fabioscarparo/cielo-weather-card). With it off, the weather stays as it is today.
- **One animation switch.** Instead of several animation settings in different places, one switch in Settings → This Device turns every animation on or off: backgrounds, weather, spinning fans and anything else that moves, whatever the theme. Its description: "Animations use extra resources. Turn them off on low-powered devices."
- **Photos of your rooms.** One switch shows the pictures from Home Assistant's area settings on the Rooms page. A room without one keeps PG Dash's own tile.
- **Change an item's icon.** Press and hold a light, switch, fan or other item and choose *Change icon*. By default this changes the icon on this display only. The picker offers PG Dash's own line icons and Home Assistant's icons (using Home Assistant's icon picker). Admins could also save it in Home Assistant itself, the same way item 2 of the [punch list](PUNCH-LIST.md) offers to move a device in Home Assistant.
- **Pages you make yourself.** Create a page, name it, and fill it with the devices, readings and actions you choose. For example, a Network page with Pi-hole's filtering and a switch for the Wi-Fi.
- **Arrange and resize cards freely.** Drag, resize and move cards and sections, with a reset to put things back. [Panalume](https://github.com/leacho73/panalume) is one example of the idea.
- **Sports scores.** For homes with the [TeamTracker](https://github.com/vasqued2/ha-teamtracker) integration, show your teams' games and scores. PG Dash works the same without it.
- **Beta features.** A Beta tab in Settings lets you try newer features before they're finished. The stable version stays the default, and beta items show in your accent color so they're easy to tell apart.
- **Your settings follow you.** PG Dash asks who you are, or recognizes your Home Assistant user, so what you hide or change on your phone is the same on the tablet you use. A whole-house option stays for shared displays.
- **More ways to personalize.** Palettes, card shapes, navigation styles, backgrounds and presets you can share, with ideas from [myHA Theme Park](https://github.com/jingle-jew/mha-theme-park).
- **Controls for more kinds of device,** such as vacuums.
- **A companion Home Assistant integration,** if some features turn out to need one.

## Not planned

- **A photo slideshow.** There are no plans for one now. If enough people ask, it can be looked at again.
- **Display scaling.** The size control has been off since 2.0. It returns only if people ask for it.
