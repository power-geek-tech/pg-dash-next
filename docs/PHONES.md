# Phones and who's home

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

## On your phone

Open the dashboard in the **Home Assistant Companion app** and choose **Settings → Layout & Default Page → Phone** (Auto picks it too). It's saved for that phone only, and works without kiosk mode:

- **Home is regrouped for one hand:** the weather and inside temperature, your next alarm, *Around the house* (anything that needs attention, lights on, what's playing), your shortcuts, what's next on the calendar, then the family. Set **Home room → None** and Home shows no room's devices.
- **A five-button bar** sits at the bottom, clear of the gesture bar, or on any side you choose. Pages that don't fit are a slide away: a thin line under the buttons shows there's more, with a red dot at its end when a page out of view needs you. Opening a page slides its button into view. To keep a fixed bar instead, turn off **Settings → This Device → Scrolling navigation**: the first four stay put and the rest go under **More**, which shows a red dot when something needs you. Clock Mode opens from the moon at the top of Home (under More with the fixed bar).
- **Clock Mode** opens from the clock button at the top of Home (a screen with a clock in it), and on a phone a tap anywhere closes it. **Settings → Clock Mode → Tap anywhere to close** turns that off.
- **Back works:** Android's back gesture closes the open panel, then returns to your default page (normally Home); from there it leaves the dashboard as usual.
- **Panels rise from the bottom** and close with back, ✕, a tap outside or a swipe down.
- Notches, rounded corners, the gesture bar and the on-screen keyboard are all respected.

## Who's home

The family photos on Home use each person's Home Assistant `person` entity: a green ring at home, blue away, and red with a grayed photo when their phone is offline or may be off. Tap a photo for their location and phone battery.

Home Assistant has no state for a phone that's switched off: the Companion app keeps the last known location. So on each **Android** phone that belongs to a person, turn on the **Last update trigger** sensor:

1. Open the Companion app → **Settings → Companion app → Manage sensors**.
2. Turn on **Last update trigger**.

When the phone powers off it reports a shutdown on that sensor, and its ring turns red at once. Keep the **Battery level** sensor on too (on Android it is by default). The ring goes back to green or blue once the phone restarts and reports in.

PG Dash can only go by what the phone last sent, and the panel says which it was:

| What PG Dash sees | What it says |
|---|---|
| The last update was a shutdown | The phone's last update said it was shutting down |
| The last battery reading was 0%, or 3% or less over an hour ago, and it wasn't charging | The battery **may** have run out. It's a guess from an old reading |
| Home Assistant has the tracker as unavailable | Phone is unavailable in Home Assistant |
| Nothing for a day, not charging | Phone hasn't reported in over a day. Not shown as off, since there are many reasons for silence |

A few quiet hours are normal and change nothing. iPhones have no shutdown signal: their ring turns red on an empty battery or an unavailable tracker, and gray after a day without updates. The battery part needs two sensors turned on; see [iPhone and iPad settings](IPHONE-AND-IPAD.md).
