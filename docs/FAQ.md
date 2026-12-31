# Questions and updating

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

## Updating

New versions appear in Home Assistant under **Settings → Updates**. The Marketplace checks projects added from a link every 48 hours, and only while your GitHub account is connected, so a release can take a couple of days to show. To look for one sooner, open PG Dash in the Marketplace and try **⋮ → Install another version**. After updating, choose **Settings → Backup & Reset → Refresh the dashboard** on each display (if the Companion app keeps the old version, clear its frontend cache in the app's Companion app settings). See the [changelog](../CHANGELOG.md) for what's new.

**Or update from the dashboard.** When a newer version is ready, administrators see a chip in Home's clock card (under the greeting on phones): *PG Dash 2.15.1 is ready*. Tap it for what's new, then **Update now** installs it after asking once (the chip says *Installing…* meanwhile), and the display you pressed it on reloads onto it once Home Assistant has finished installing. Every other display shows *PG Dash … is installed. Reload to use it.* with a **Reload** button, and reloads only when someone taps it (since 4.0.4: PG Dash never reloads a display by itself). If Home Assistant doesn't answer, Alerts says so. **Later** hides the chip on that display until the next version. People who aren't administrators don't see it, and *Settings → About → Update notice on Home* turns it off for a display.

**Updates keep your settings.** Names, order, hidden items, favorites, layouts, added devices and everything else you set on a display stay as you left them. Since 2.8, a display also keeps them if it briefly loads an older PG Dash, such as a cached copy. Use one installation of PG Dash, not both the Marketplace and a manual copy. For a copy of your own, use **Settings → Backup & Reset → Export settings**.

## Questions

### A device is missing from its room.
Search for it in **Settings → Find a Device**. It says why it isn't there, and can add it to a room on this display. To fix it for every display, give the device (or the entity) an area in Home Assistant.

### A room's temperature is missing or wrong.
Open **Settings → Climate & Weather → Room readings** and tap the room. Sensors that were left out say why, and you can choose one.

### A door is in the wrong section, or raises alerts it shouldn't.
PG Dash goes by the sensor's name. On one display, press and hold the door on Security and choose **Change type** (or use **Settings → Security → Doors & windows**). For every display at once, give the sensor a label in Home Assistant (*Settings → Entities*, the sensor, *Labels*) named **Outside door**, **Inside door**, **Window** or **Not a door**. A display's own choice still wins over the label. Smoke, CO and leak sensors are one list, chosen by their *Show as* in Home Assistant.

Hiding a sensor in the room's history panel also leaves it out of the room's reading. Choosing it in *Room readings* shows it again.

### My car's climate control or lock shows up, or a real thermostat is missing.
Search for it in **Settings → Find a Device** and choose **It's part of a car** or **It's part of the house**.

### A speaker or TV shows up twice.
PG Dash merges copies it can recognize as the same hardware. If one still slips through, press and hold it and choose **Hide**, or add it to `exclude`.

### My TV has no Turn on button while it's off.

PG Dash shows **Turn on** only when Home Assistant can turn the TV on. Some TVs, Samsung's Frame and other Samsung models among them, can't turn themselves on over the network once they're off. Since 3.15.0 PG Dash also tries other ways through Home Assistant: another entity on the same device that can (a SmartThings player, or a switch with *power* in its name), or the TV's network address through the **Wake on LAN** integration. To make it work, do one of these in Home Assistant:

- add the **Wake on LAN** integration (Settings → Devices & services → Add integration), and turn on *Wake on LAN* (or *Network standby*) in the TV's own settings, or
- for Samsung TVs, add an automation that starts with the TV's *Device is requested to turn on* trigger and wakes it (with Wake on LAN, or SmartThings).

PG Dash never sends anything to the TV from the browser itself.

### My displays don't share their profiles.
Profiles are stored per Home Assistant user. Displays signed in as different users keep separate lists, which is fine: each display still has its own profile.

### My phone asked to be set up again away from home.
A browser keeps what a site saves apart for each address, so when the Home Assistant app switches from your home address to the outside one (Nabu Casa, or your own), PG Dash doesn't recognize the phone at first. Its settings are still in Home Assistant. Setup asks **Is this the … display?** when the phone looks like one already set up (the same browser and screen); answer **Yes, use its settings**. It can only ask once that display has been opened on 2.31.0 or later.

### Can I lock Settings so kids can't change things?
[Interface lock](SETTINGS.md#interface-lock) prevents accidental changes, but anyone can turn it off. To limit what someone can do, use a separate Home Assistant user on that display, and hide pages you don't want reached from **Settings → Pages & Rooms**.

### Does it work in other languages or with °C?
Temperatures, times and measurements follow Home Assistant, or your choice for each display in [Regional formats](SETTINGS.md#regional-formats). The interface is in American English, with dates written the US way. More languages are planned for a [future release](../ROADMAP.md).

### How do I try it without installing?
[Open the interactive demo](https://power-geek-tech.github.io/pg-dash-next/demo/). It's the real PG Dash on a made-up house: nothing you tap leaves your browser. It starts with setup, as on a new device; **Skip setup** goes straight to a finished display, and **Start over** begins again. Add `?layout=phone` or `?theme=light` to the address to try other looks.
