# Clock Mode and Kiosk Satellite

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

## Clock Mode

Tap the **PG** logo for a dim, full-screen clock. (On a phone it's the clock button (a screen with a clock) at the top of Home, or under **More** with Scrolling navigation off; everywhere, **Settings → Clock Mode → Open now** opens it.) Tap the clock to show its buttons, then **Exit Clock Mode**. Escape, or Back on a phone, closes it too. The first tap never presses anything, so a tap in the dark is safe.

Each display has its own choices in **Settings → Clock Mode**:

- **Use as screensaver** opens it after 1 to 30 minutes without a tap. It's off by default.
- **Schedule** opens and closes it at set times, such as 10 PM to 6 AM. It waits until nobody has touched the display for a minute. If you close it early, it returns after 5 minutes without a tap.
- **Date**, **Weather** and **Upcoming events** can each be switched off. Events come from the calendars on for that display. With more than one calendar on, each event has a dot in its calendar's color and the calendar's short name after the title ("Mia's Calendar" shows as *Mia*); on a phone the name sits under the title. Two calendars can share a color, so the name is what tells them apart for sure.
- **Quick actions**: up to four scripts, scenes, lights, toggles or buttons, plus *Lights off* for the Home room and *Timer*, which closes Clock Mode and opens the Timer popup.
- **Tap anywhere to close** (off by default). With quick actions, the first tap still only shows the buttons, and a tap anywhere outside the bottom row of buttons then closes Clock Mode. With no quick actions, one tap closes it. A tap in the bottom row never closes it, even between buttons or on a grayed-out one. Closing this way counts as closing by hand, so a schedule brings it back after 5 minutes without a tap.
- **Reduce burn-in** moves the clock to a new spot every minute, staying inside the screen. Without animations or with reduced motion, it moves in a step instead of gliding.

*Return to Default Page* keeps working underneath, so closing Clock Mode lands where the display would have been anyway.

On **Kiosk Satellite**, its own screensaver runs as usual unless Clock Mode is open, is this display's screensaver, or is in its scheduled hours; then Kiosk Satellite's waits, so only one is ever in charge. Clock Mode also lowers the screen to its lowest brightness there; a tap brightens it while the buttons show, and closing Clock Mode puts your own brightness back. **Dim the screen** in its settings turns that off. Other browsers don't let a page change the backlight, so there only the text dims.

## Timers

Running timers show on Home's clock card (on a phone, under the greeting) with the time left, a bar, and **Pause** or **Resume**, **+1** (one more minute) and **Cancel**, and in Clock Mode as a pill under the time. **Timer** on the clock card (the clock button on a phone) opens the Timer popup: 1, 5, 10, 15 or 30 minutes or an hour, or a length of your own with −5, −1, +1 and +5, then **Start**.

- **On Kiosk Satellite**, timers are the kiosk's own: they ring on the display, can have a name ("Pasta"), and include timers set by voice. A ringing one has **Dismiss**.
- **Everywhere else**, PG Dash starts a Home Assistant **Timer helper** (Settings → Devices & services → Helpers → Timer) that's sitting idle, and shows every helper that's running or paused. A helper doesn't ring by itself; an automation on `timer.finished` can announce it. With no helper and no kiosk, Home shows no Timer button.
- **Settings → Home Page → Timer** chooses where this display starts a timer: *Automatic* (the kiosk's own timers, else the first free helper), *This display (Kiosk Satellite)*, or a particular helper. A chosen helper that's already running gives way to another free one, then to the kiosk, so a timer always starts. A kiosk that can't start timers right now gives way to a helper.

## Voice assistant button (Kiosk Satellite)

On wall tablets running **Kiosk Satellite** with its voice assistant on, Home shows a microphone button: green while it listens for the wake word, red while muted. It follows the device's *VS Mute* switch in Home Assistant, so mutes from automations or the tablet show up too. Everywhere else the button is hidden.
