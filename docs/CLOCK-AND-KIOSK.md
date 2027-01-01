# Screen Saver and Kiosk Satellite

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

## Screen Saver

Since 3.0, **Clock Mode** is called **Night Clock**, and it's one of the screen savers in **Settings → Screen Saver** (the section Clock Mode used to be). A new display starts with **Data Broker**, all day. A display updating to 3.0 keeps Night Clock, and its old Clock Mode schedule becomes a Schedule time for Night Clock, so nothing changes until you change it.

The page, top to bottom:

1. **Screen saver**: the choices, as cards.
   - **None**: PG Dash shows no screen saver of its own and leaves the screen to your kiosk browser's own screensaver, if it has one. (A tap on the PG logo still shows Night Clock.)
   - **Night Clock**: the dim amber clock for the night.
   - **Bitten Fruit**: calm and minimal, thin type over three soft fields of color that drift slowly, the date above the time and one quiet line of weather, the next event and the alarm. Colors: Dawn, Sea, Moss or Dusk.
   - **Data Broker**: bold and friendly, the hours and minutes very large in two colors beside rounded tiles (the weather in a scalloped badge that turns very slowly, the date in a pill, the next event, the alarm). Colors: Sky, Lime, Coral or Grape.
   - **Pixel Saver**: a little blocky world with a house, hills and pines, whose sky follows the sun (Home Assistant's `sun.sun`, or the hour): dawn, day, dusk and a starry night with the window lit. Clouds drift and the chimney smokes.
   - **Custom**: your own photo (uploaded to Home Assistant, which needs an administrator) with a blur if you like, or without one a deep wash of color, and an **Accent color** (White, Amber, Mint, Sky, Rose or Violet) on the date, the icons and the minute hand.
     - **Video** (3.1.0, experimental, and not recommended for older or slower tablets): a short video that loops behind the clock, in place of the photo. MP4 or WebM, up to 60 seconds and 16 MB (Home Assistant's upload limit). **Video sound** is Off unless you turn it on; if the browser won't play sound nobody tapped for, the video plays silently. The video is kept in Home Assistant's media folder, which needs an administrator and a media folder. It's read into the display once when the saver opens and loops from there, then let go when the saver closes. It holds on its first frame while this display's motion is off, and dims at night like the photo. **Clear video** removes the file as well.
2. **(Name) Options**, for the saver chosen above: its colors, then the same time options for every saver. **Show the time**, **Clock face** (Digital, Big, Analog or Bolt, each drawn in that saver's own style; Pixel Saver's dial is drawn in pixels, and it has no Bolt), **Dial**, **Seconds hand**, **Time size**, **Text strength** and **Position**. Only Custom takes a photo; a Night Clock photo set before 3.0 stays until it's cleared. Options shows only the saver chosen above, and nothing for None; to change a saver used only in the Schedule, choose it above for a moment.
3. **Schedule**: **Add a time** gives a start, an end and a screen saver; up to four. Each time starts its saver by itself (once nobody has touched the display for a minute) and closes it at its end, as Clock Mode's schedule did. Closed early, it comes back after 5 minutes without a tap. Outside the times, the saver chosen at the top is the one that shows. A time can be **None** too, such as None by day and Night Clock at night.
4. **General settings**, for every saver: **Start by itself** (after 1 to 30 minutes without a tap; off by default), **Date**, **Weather**, **Upcoming events**, **Quick actions**, **Tap anywhere to close**, **Reduce burn-in**, and on a kiosk **Dim the screen** (Night Clock's).

The one **Preview** button, at the top right of the page, shows the saver whose Options are open until it's closed.

All the savers are drawn by PG Dash itself, move only while this display's Animation is on, and look finished as a still picture. Only Night Clock dims its text at night and lowers a kiosk's backlight.

Tap the **PG** logo to start the screen saver due now (unless the display gave the logo another job: press and hold it, or see **Settings → Layout & Pages → PG button**). On a phone it's the button with a screen and a clock at the top of Home, or **Screen saver** under **More** with Scrolling dock off; everywhere, **Settings → Screen Saver → Preview** shows it. Tap it to show its buttons, then tap anywhere outside them to close it (or, with **Tap anywhere to close** off, tap **Close**). Escape, or Back on a phone, closes it too. The first tap never presses anything, so a tap in the dark is safe.

## Night Clock's details

- **Quick actions**: up to four scripts, scenes, lights, toggles or buttons, plus *Lights off* for the Home room and *Timer*, which closes the screen saver and opens the Timer popup.
- **Tap anywhere to close** (on by default since 2.39.0). With quick actions, the first tap only shows the buttons, with *Tap anywhere again to close the screen saver* under them; a tap outside the bottom row then closes it. Turned off, the row has a **Close** button instead. A tap in the bottom row never closes it.
- **Events** come from the calendars on for that display. With more than one calendar on, each has a dot in its calendar's color and the calendar's short name.
- **Background photo**: since 3.0 a new photo goes on **Custom**. A Night Clock photo set before 3.0 stays, with **Clear background**, **Photo blur** None, Weak, Medium or Strong, The text gets a soft dark halo, and at night the photo dims with the text.
- **Clock face**: Digital; Big (huge numbers, with only the date and weather under them); Analog, with a **Dial** of Plain, Numbers or Minimal; and Bolt, the same dial with Bolt, an original robot whose arms are the hands. **Seconds hand** (the dials, off until switched on) sweeps only while Animation is on.
- **Reduce burn-in** moves the time to a new spot every minute, staying inside the screen. With a background photo, **What moves** chooses Clock, Photo or Both.

*Return to the default page* keeps working underneath, so closing the screen saver lands where the display would have been anyway.

A popup left open never waits behind the screen saver: when any screen saver starts (PG Dash's own or Kiosk Satellite's), the popup closes first. And a popup nobody has touched for a while closes by itself, even with *Return to the default page* off: a minute, unless you choose 30 seconds, 2 or 5 minutes, or Off, under **Settings → Layout & Pages → Close popups**. Off leaves popups open until you close them or the screen saver starts. A camera's live view and a Home Assistant page inside a popup stay open until the screen saver or the return to the default page, and a popup you've started typing in is never closed.

On **Kiosk Satellite**, its own screensaver runs as usual unless PG Dash's is open, starts by itself on this display, or is in its set times; then Kiosk Satellite's waits, so only one is ever in charge. Night Clock also lowers the screen to its lowest brightness there; a tap brightens it while the buttons show, and closing it puts your own brightness back. **Dim the screen** in its settings turns that off. Other browsers don't let a page change the backlight, so there only the text dims.

## Opening a page from an automation

*(Since 2.35.0.)* An automation can bring a display to a page, for example Security when a camera sees someone or the alarm goes off. There are two ways:

- **Follow a helper.** Make an `input_select` or `input_text` helper for the display, then choose it in **Settings → Layout & Pages → Follow a helper**. When the helper changes to a page's name, the display opens that page, closing Clock Mode if it's showing. Use the page's name as the display shows it (*Security*, *Climate*, or *Blinds* if that's what you call Shades) or its key (`home`, `rooms`, `climate`, `covers`, `media`, `security`, `calendar`, `tasks`, `vehicles`, `alerts`), in any case. Any other value is ignored. Only a change counts, so people can still leave the page, and **Return to the default page** brings the display back as usual. To ask for the same page twice, set the helper to something else in between, such as an empty text or an option called `none`. A dashboard that's just loading also follows a change made in the last minute.
- **The address.** Add `?page=security` to the dashboard's address, for example `http://homeassistant.local:8123/pg-dash/0?page=security`. The display opens on that page when it loads. A kiosk browser such as Fully Kiosk can load that address on command, at the cost of a reload.
- **A camera** *(since 3.1.0)*. Set the same helper to a camera's entity ID, such as `camera.garage`, and the display opens that camera's live view, the same as tapping it, on whatever page it's showing: the garage camera when the garage door opens, the doorbell's when it rings. Or add `?camera=camera.garage` to the address. A camera Home Assistant doesn't have is ignored. As with pages, set the helper to something else in between to ask for the same camera twice.

A page that's switched off on that display is never opened.

```yaml
# The wall tablet shows Security when the alarm goes off.
triggers:
  - trigger: state
    entity_id: alarm_control_panel.house
    to: triggered
actions:
  - action: input_text.set_value
    target: {entity_id: input_text.wall_tablet_page}
    data: {value: ""}
  - action: input_text.set_value
    target: {entity_id: input_text.wall_tablet_page}
    data: {value: security}
```

## Timer, Alarm and Stopwatch

**Tap the clock** on Home (the clock card, the Tiles clock, or the time under a phone's greeting) for one popup with three tabs: **Timer**, **Alarm** and **Stopwatch**. It opens on the tab you used last. Holding the clock card still opens its menu.

While something is going, the clock card shows it as a pill: each running timer with the time left, the stopwatch, the next alarm (this display's alarm clock, else the next Home Assistant alarm for this display's person or everyone), and a washer or dryer. With nothing going, the card shows no pills at all. A pill opens what it shows: a timer's pill opens the Timer tab, with **Pause** or **Resume**, **+1** (one more minute) and **Cancel**; a ringing timer's pill is **Dismiss**. Timers and the stopwatch also show as pills in the screen saver.

The **Timer** tab: 1, 5, 10, 15 or 30 minutes or an hour, or a length of your own with −5, −1, +1 and +5, then **Start**.

The **Stopwatch** tab: **Start**, then **Lap** and **Pause**; stopped, **Resume** and **Reset**. Laps are listed newest first, with each lap's own time and the total; the fastest is green and the slowest red once there are three. The stopwatch belongs to the display (it's kept in its browser, not in Home Assistant), and keeps going through a reload.

The **Alarm** tab is the household's Alarms list (below).

- **On Kiosk Satellite**, timers are the kiosk's own: they ring on the display, can have a name ("Pasta"), and include timers set by voice. A ringing one has **Dismiss**.
- **Everywhere else**, PG Dash starts a Home Assistant **Timer helper** (Settings → Devices & services → Helpers → Timer) that's sitting idle, and shows every helper that's running or paused. A helper doesn't ring by itself; an automation on `timer.finished` can announce it. With no helper and no kiosk, the Timer tab says how to add one.
- **Settings → Home Page → Timer** chooses where this display starts a timer: *Automatic* (the kiosk's own timers, else the first free helper), *This display (Kiosk Satellite)*, or a particular helper. A chosen helper that's already running gives way to another free one, then to the kiosk, so a timer always starts. A kiosk that can't start timers right now gives way to a helper.

## Voice assistant button (Kiosk Satellite)

On wall tablets running **Kiosk Satellite** with its voice assistant on, Home shows a microphone button: green while it listens for the wake word, red while muted. It follows the device's *VS Mute* switch in Home Assistant, so mutes from automations or the tablet show up too. Everywhere else the button is hidden.
