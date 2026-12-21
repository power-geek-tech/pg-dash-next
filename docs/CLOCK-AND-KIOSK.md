# Clock Mode and Kiosk Satellite

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

## Clock Mode

Tap the **PG** logo for a dim, full-screen clock. (On a phone it's the clock button (a screen with a clock) at the top of Home, or under **More** with Scrolling navigation off; everywhere, **Settings → Clock Mode → Open now** opens it.) Tap the clock to show its buttons, then tap anywhere outside them to close it (or, with **Tap anywhere to close** off, tap **Exit Clock Mode**). Escape, or Back on a phone, closes it too. The first tap never presses anything, so a tap in the dark is safe.

Each display has its own choices in **Settings → Clock Mode**:

- **Use as screensaver** opens it after 1 to 30 minutes without a tap. It's off by default.
- **Schedule** opens and closes it at set times, such as 10 PM to 6 AM. It waits until nobody has touched the display for a minute. If you close it early, it returns after 5 minutes without a tap.
- **Date**, **Weather** and **Upcoming events** can each be switched off. Events come from the calendars on for that display. With more than one calendar on, each event has a dot in its calendar's color and the calendar's short name after the title ("Mia's Calendar" shows as *Mia*); on a phone the name sits under the title. Two calendars can share a color, so the name is what tells them apart for sure.
- **Quick actions**: up to four scripts, scenes, lights, toggles or buttons, plus *Lights off* for the Home room and *Timer*, which closes Clock Mode and opens the Timer popup.
- **Tap anywhere to close** (on by default since 2.39.0, and switched on then for every display; turn it off here). With quick actions, the first tap still only shows the buttons, with *Tap anywhere again to exit Clock Mode* under them, and a tap anywhere outside the bottom row of buttons then closes Clock Mode. Turned off, the row has an **Exit Clock Mode** button instead. With no quick actions, one tap closes it. A tap in the bottom row never closes it, even between buttons or on a grayed-out one. Closing this way counts as closing by hand, so a schedule brings it back after 5 minutes without a tap.
- **Background photo** (since 2.41.0): **Upload a background photo** puts a picture from this device behind the clock instead of black; then the button becomes **Clear background**. **Photo blur** shows it as it is (**None**) or blurred, **Weak**, **Medium** or **Strong** (since 2.41.2; Weak just softens it, Strong leaves mostly colors and shapes). The text gets a soft dark halo so it stays readable over any photo, and at night the photo dims with the text. It's uploaded to Home Assistant (shrunk to at most 1920 pixels first), which needs an administrator. On a screen that can burn in, keep **Reduce burn-in** on.
- **Reduce burn-in** moves the clock to a new spot every minute, staying inside the screen. Without animations or with reduced motion, it moves in a step instead of gliding. With a background photo, **What moves** chooses **Clock**, **Photo** or **Both** (the default, since 2.41.1): the photo shifts a few pixels every 5 minutes, never more than 4 either way, too little to notice.

*Return to Default Page* keeps working underneath, so closing Clock Mode lands where the display would have been anyway.

On **Kiosk Satellite**, its own screensaver runs as usual unless Clock Mode is open, is this display's screensaver, or is in its scheduled hours; then Kiosk Satellite's waits, so only one is ever in charge. Clock Mode also lowers the screen to its lowest brightness there; a tap brightens it while the buttons show, and closing Clock Mode puts your own brightness back. **Dim the screen** in its settings turns that off. Other browsers don't let a page change the backlight, so there only the text dims.

## Opening a page from an automation

*(Since 2.35.0.)* An automation can bring a display to a page, for example Security when a camera sees someone or the alarm goes off. There are two ways:

- **Follow a helper.** Make an `input_select` or `input_text` helper for the display, then choose it in **Settings → Layout & Default Page → Follow a helper**. When the helper changes to a page's name, the display opens that page, closing Clock Mode if it's showing. Use the page's name as the display shows it (*Security*, *Climate*, or *Blinds* if that's what you call Shades) or its key (`home`, `rooms`, `climate`, `covers`, `media`, `security`, `calendar`, `tasks`, `vehicles`, `alerts`), in any case. Any other value is ignored. Only a change counts, so people can still leave the page, and **Return to Default Page** brings the display back as usual. To ask for the same page twice, set the helper to something else in between, such as an empty text or an option called `none`. A dashboard that's just loading also follows a change made in the last minute.
- **The address.** Add `?page=security` to the dashboard's address, for example `http://homeassistant.local:8123/pg-dash/0?page=security`. The display opens on that page when it loads. A kiosk browser such as Fully Kiosk can load that address on command, at the cost of a reload.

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

## Timers

Running timers show on Home's clock card (on a phone, under the greeting) with the time left, a bar, and **Pause** or **Resume**, **+1** (one more minute) and **Cancel**, and in Clock Mode as a pill under the time. **Timer** on the clock card (the clock button on a phone) opens the Timer popup: 1, 5, 10, 15 or 30 minutes or an hour, or a length of your own with −5, −1, +1 and +5, then **Start**.

- **On Kiosk Satellite**, timers are the kiosk's own: they ring on the display, can have a name ("Pasta"), and include timers set by voice. A ringing one has **Dismiss**.
- **Everywhere else**, PG Dash starts a Home Assistant **Timer helper** (Settings → Devices & services → Helpers → Timer) that's sitting idle, and shows every helper that's running or paused. A helper doesn't ring by itself; an automation on `timer.finished` can announce it. With no helper and no kiosk, Home shows no Timer button.
- **Settings → Home Page → Timer** chooses where this display starts a timer: *Automatic* (the kiosk's own timers, else the first free helper), *This display (Kiosk Satellite)*, or a particular helper. A chosen helper that's already running gives way to another free one, then to the kiosk, so a timer always starts. A kiosk that can't start timers right now gives way to a helper.

## Voice assistant button (Kiosk Satellite)

On wall tablets running **Kiosk Satellite** with its voice assistant on, Home shows a microphone button: green while it listens for the wake word, red while muted. It follows the device's *VS Mute* switch in Home Assistant, so mutes from automations or the tablet show up too. Everywhere else the button is hidden.
