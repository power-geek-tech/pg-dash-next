# Features

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

Everything PG Dash does, in one list. To see it, look through the [screenshots](SCREENSHOTS.md) or [try the demo](https://power-geek-tech.github.io/pg-dash-next/demo/).

- 🏠 **Builds itself from your house.** Floors, rooms and devices come straight from Home Assistant's areas, floors and device registry. Add a light in Home Assistant and it shows up in the right room.
- 📱 **One dashboard, every screen.** Each display keeps its own profile: its Home room, layout, theme, shortcuts and which pages it shows. The kitchen tablet, the bedside display and your phone can all look different while sharing one dashboard.
- 📐 **Fits any screen.** Five layouts (wide, compact, mini, portrait and phone) are picked from the screen's own size, so rotating a tablet just works. From a 5″ smart display to a 13″ tablet to a phone.
- 👆 **Made for fingers.** Tap a tile to toggle it, drag it to dim, hold it for details. Big targets, no tiny icons, no hover-only controls. Tiles keep their size whatever their names: a long one is cut short, and holding shows it in full.
- 💡 **Real light control.** Brightness, white temperature, color wheel, swatches, effects and saved presets. Hold an effect, preset or swatch to put it on Home's shortcuts for that light. Light groups, fans with speeds, presets, oscillation and direction, plus switches, shades and blinds.
- 🌡️ **Climate at a glance.** Thermostat dials with dual setpoints (heat/cool), modes and fan, plus every room's temperature and humidity. Drag a knob around the dial to change the temperature, or use + and −; with a keyboard, the arrow keys step a focused knob. On phones and Mini, each thermostat shows its dial and setpoints, and **More** shows the modes and fan. Tap a room (or its reading in the room panel) for a history graph of its sensors. Add up to eight shortcuts to the page, such as a ceiling fan or the shades on a sunny window, in *Settings → Climate & Weather*.
- 🎵 **Media that makes sense.** Every speaker and TV once, even when it appears through Cast, AirPlay, Music Assistant and more, with artwork, a progress bar, volume and a media browser.
- 🏈 **Sports.** A page with a card for each of your teams: live scores, the last play, who has the ball, the chance of winning and a schedule of every game, plus a Sports card on Home. For homes with the TeamTracker integration; PG Dash only reads it, and works the same without it. With the Wrestling Tracker integration, each wrestling promotion gets a card too, and you can add a card for a single show, such as Raw only (see [Settings](SETTINGS.md#wrestling-a-card-for-one-show)).
- 📣 **Announcements.** Speak or type a message to your speakers from any display, through the free [HA-nnounce](https://github.com/fabioscarparo/ha-nnounce) integration: every speaker, a room, a set you saved, or ones you pick. HA-nnounce adds its chime, sets the volume and puts it back, and keeps its quiet hours. Voice works where the browser allows the microphone (Home Assistant over HTTPS, or the Kiosk Satellite app); typed messages work everywhere.
- ⏰ **Alarms for anyone.** An administrator sets alarms for anyone in the house that ring on speakers, tablets or phones, as Home Assistant automations, so they ring with every dashboard closed.
- 📷 **A camera on Home.** Any camera's snapshot or live picture as a card on Home, which you can move or hide.
- ⚡ **Energy on Home.** The power the house is using now and a graph of the last six hours, from the Energy dashboard's grid, solar and battery power sensors or any power sensor you pick.
- 🪟 **Shades, blinds and drapes.** Every room's window coverings on one page, called *Shades*, *Blinds*, *Covers* or *Drapes* (each display picks, and the navigation's name and icon follow), with Open and Close for each room. The Home room's own are a card of their own on Home, which you can move or hide, and a tile is dragged left to right or up and down, as the display chooses.
- 🔒 **Security in one place.** Cameras, locks, the garage, outside and inside doors, windows, the alarm panel, and smoke, CO and leak sensors. Unlocking and opening ask first, unless you switch that off on a display. Tap a lock, garage door, door, window or safety sensor (anywhere but its button) for its history: how often it was opened or unlocked and for how long, a timeline, and each change with who or what made it when Home Assistant knows. Tap a list's title (Locks & garage, Outside doors & windows, Inside doors, Smoke, CO & leaks) to fold it to one line that still says what's open; hold an open part of the page and choose **Adjust layout** to put the alarm and locks above the cameras.
- 🚗 **Your cars.** A card for each car: its photo, fuel or battery and range, odometer, locks, open doors, climate and tires, with Lock, Start and Climate buttons and everything else in Details. Cars stay out of the house's locks, thermostats and alerts. Remote start shows only what the car's integration offers (Start, then Stop and Extend while it runs), asks first with a safety note, and says when the car has started.
- 🔔 **Alerts that matter.** Doors left open, low batteries, offline devices, updates, failed backups and Home Assistant repairs, grouped by room, with quick fixes.
- 🗓️ **Calendar and to-dos.** An agenda on Home, a Calendar page with Day, Week and Month views like Google Calendar's (each display remembers its choice; phones and Mini show each as a list by day), and your Home Assistant to-do lists you can check off from the wall.
- 👨‍👩‍👧‍👦 **Who's home.** Family photos with a ring for home, away or phone offline, and each phone's battery.
- ⛅ **Weather.** Today, the next 24 hours and the week ahead, beside the inside temperature.
- 🎨 **Looks like it belongs on your wall.** Flat, a calm dark or light theme with six accent colors and springy motion; Studio, frosted glass over a shifting background; the Starship and Synthwave themes; Christmas, with twinkling lights around the edge and optional snow; Winter, a snowy night with mountains, pines and falling snow; Spring, Summer, Fall and Halloween; and eight inspired themes with colors of their own: Data Rain (glowing code pouring down on black), Beach House, Mountain Lodge, Ski Chalet, Hyperspace (a space battle with lasers firing), Command Center (heroes before a glowing tube, its lights flashing), Kaiju Alert (a burning city under a giant creature) and Dead End ’77 (a wet city street at night, its train rolling by). A theme schedule changes the theme on dates you pick, and birthday decorations go over any of them.
- 🌙 **Screen Saver.** Night Clock (Clock Mode before 3.0), a dim full-screen clock for the night, and Bitten Fruit, Data Broker, Pixel Saver and Custom (your photo and colors), each with Night Clock's clock faces in its own style, on a schedule.
- 🔎 **Nothing goes missing.** Search for any device to see where it is or why it isn't, and add it to a room on that display.
- 🧭 **Set up in a minute.** A few questions per display, with starting points for the whole home, a bedroom, a kids' room or guests.
- 🏁 **Opens where you want.** Each display has its own Default Page, and returns to it after a minute or two without a tap if you like.
- 💾 **Back up, move or start over.** Export a display's settings, import them on another device, or reset one display to factory settings. Home Assistant and your other displays aren't touched.
- 🔐 **Private by design.** Runs entirely inside Home Assistant. No cloud, no accounts, no tracking, no extra add-ons.

## Safety built in

- A lock that isn't answering is shown as **unconfirmed**, never as locked. The same goes for a garage door opener (never *closed*), a car's locks, climate and tire warning, and the Energy card's total.
- A garage, gate or door never moves on a tap of its tile: the tile opens its controls. On Security, a tap on a row opens its history; only its Lock, Unlock, Open or Close button acts, and still asks first.
- Unlocking a door, opening the garage, and arming or disarming the alarm ask **"Are you sure?"**. Locking and closing don't. Each display can turn this off in *Settings → Security → Confirm sensitive security actions*; Home Assistant permissions and alarm PINs still apply.
- A tablet's own screen exposed as a light is never treated as room lighting, so *All off* can't black out the display.
- Any light, fan or shade can be held out of *All off* (or *Open all* and *Close all*) from its hold menu: **Exclude from All off**. A speaker or TV can be held out of the Media page's **All Media Off** the same way: **Exclude from All Media Off**.
- A washer or dryer's tile shows its cycle (*Rinsing · done 8:39 AM*) and a tap never switches it off.
- A display's own front camera is never shown on the Security page.
- Thermostat taps and drags are gathered and sent once, 0.9 seconds after the last one (at once if you leave the page, Clock Mode opens or the screen turns off), and heat always stays below cool, by one step of the thermostat and at least 1 °F or 0.5 °C.

## Privacy

PG Dash runs entirely in your browser, talking only to your Home Assistant. It has no server, no analytics and no outside requests. Display profiles are stored in Home Assistant's own per-user frontend storage, with a copy in the device's local storage.
