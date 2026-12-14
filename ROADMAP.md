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

Today's events and what's next, visible without scrolling. A smaller month grid sits beside an agenda, arranged to suit landscape tablets, portrait displays and phones. Each display keeps its own choice of calendars.

### Better family location

We're looking at a richer family map built into PG Dash, using your existing Home Assistant connection and nothing extra to install. What's included depends on what we find.

## Next up

- **Doorbell popup.** When someone rings, their picture appears over whatever is on the display, with buttons to talk back and unlock the door. It isn't built yet. On Kiosk Satellite displays, its own UniFi Protect support covers this for UniFi doorbells in the meantime.

## Later

Ideas without a date:

- **Whose task is it?** Tasks and chores with the person they belong to, and a kid's own chores on their Home page.
- **Event details.** Tap an event on the Calendar for its time, address, description and more.
- **Almost anything as a shortcut,** such as a door's status or a camera's picture, and Home sections you name and fill yourself.
- **The display's own alarm.** Show the next alarm set on the tablet or phone itself, and look at other alarm integrations.
- **More languages.** PG Dash is in American English today. Units and the clock format can already be set for each display.
- **A Vehicles page.** Each car with its picture, fuel or battery, range, mileage and locks, and the controls its integration supports. Since 2.11, cars are kept out of the house's thermostats, locks and alerts.
- **Photos of your rooms.** One switch shows the pictures from Home Assistant's area settings on the Rooms page. A room without one keeps PG Dash's own tile.
- **Change an item's icon.** Press and hold a light, switch, fan or other item and choose *Change icon*. By default this changes the icon on this display only. The picker offers PG Dash's own line icons and Home Assistant's icons (using Home Assistant's icon picker). Admins could also save it in Home Assistant itself, the same way item 2 of the [punch list](PUNCH-LIST.md) offers to move a device in Home Assistant.
- **Controls for more kinds of device,** such as vacuums.
- **A companion Home Assistant integration,** if some features turn out to need one.

## Not planned

- **A photo slideshow.** There are no plans for one now. If enough people ask, it can be looked at again.
- **Display scaling.** The size control has been off since 2.0. It returns only if people ask for it.
