# Getting Home Assistant ready

[← PG Dash home](../README.md) · [All guides](../README.md#guides)

What to set up in Home Assistant so PG Dash shows your rooms and devices correctly, and what each feature needs.

## Set up your Home Assistant first

**PG Dash uses your Home Assistant Areas as its rooms.** It has no room list of its own, so what you set up there is what you see.

- [ ] **Create an Area for every room** in *Settings → Areas, labels & zones*. Add Floors too if you can: rooms are grouped by floor.
- [ ] **Assign every device to its Area** in *Settings → Devices & services → Devices*.
- [ ] **Assign standalone entities too.** Helpers, scenes, groups and template or YAML entities often have no device, so set the Area on the entity itself. An entity's own Area wins over its device's.
- [ ] **Use clear names** for devices and entities, such as "Kitchen Ceiling" or "Front Door". PG Dash drops the room's name inside that room, so "Kitchen Ceiling" reads "Ceiling" there.
- [ ] **Enable what you want to see.** Disabled entities can't be shown. Hidden ones, and those Home Assistant marks as configuration or diagnostic, are left out until you add them on a display with [Find a Device](SETTINGS.md#find-a-device).
- [ ] **On each person's Android phone, turn on *Last update trigger*** in the Companion app (see [Who's home](PHONES.md#whos-home)).
- [ ] **On each iPhone and iPad, check the [iPhone and iPad settings](IPHONE-AND-IPAD.md).** New installs of the iOS app send no sensors until you turn them on.

> [!WARNING]
> Missing or misconfigured Areas, device assignments, entities or required sensors can keep PG Dash's views and controls from working as intended. A light with no Area, for example, appears in no room. If something is missing or in the wrong place, check its Area in Home Assistant first, or look it up in **Settings → Find a Device**, which says why.

After changing Areas or names, reload the dashboard. Otherwise it picks them up within 30 minutes.

## What each feature needs

**Basic operation** needs only Areas with lights, fans, scenes or media players in them. Everything below is optional, and a feature without its entities stays empty or hidden.

| Feature | What it needs in Home Assistant |
|---|---|
| **Room temperature and humidity** | A `sensor` with device class `temperature` or `humidity`, assigned to the room's Area. A sensor with no device class counts too (a template helper made without one): a temperature by its unit (°F, °C or K), humidity by % and *humid* in its name. With several, the middle reading is shown. Readings outside 45–95 °F (7–35 °C) or 5–95 % are ignored, and so are sensors whose names suggest an appliance or the outdoors, such as *fridge*, *freezer*, *oven*, *CPU*, *battery*, *water*, *pool*, *outdoor* or *weather*. *Outdoor*, *outside* and *weather* don't count against a sensor that you put in the Area yourself without a device, such as a helper. **Settings → Climate & Weather → Room readings** shows which sensor each room uses and why others were left out, and lets you choose one. |
| **Sensor history** graphs | The Recorder integration (on by default) keeping those temperature and humidity sensors. |
| **Thermostats** | A `climate` entity. Assign it to an Area, and that Area to a floor: Home shows the thermostat in its own room, or else one on the same floor. The heating and cooling colors need the thermostat to report what it's doing (`hvac_action`). |
| **Doors and windows** | A `binary_sensor` with device class `door`, `window`, `garage_door` or `opening`. A door counts as **outside** when its name includes a word such as *front*, *back*, *side*, *garage*, *patio*, *porch*, *basement*, *gate* or *exterior*; any other door is an inside door, and those raise no alert when left open. Names with words such as *fridge*, *cabinet*, *washer* or *mailbox* are ignored. If a guess is wrong, correct it in **Settings → Security → Doors & windows**. |
| **Locks and garage** | `lock` entities, and `cover` entities with device class `garage`, `gate` or `door`. |
| **Switches** | `switch` entities with an Area, in their room's panel. Switches that are an option of another device (such as a child lock) are left out, and a wall display's own screen always is. |
| **Power** | For Home's Energy card: the power sensors set in the Energy dashboard (grid, solar, battery), or any `sensor` with *Show as* Power, in W or kW. Its graph comes from Home Assistant's history. |
| **Shades, blinds and other covers** | `cover` entities with an Area, in their room's panel, with the controls each one supports: open, close, stop, position and slats. |
| **Cameras** | `camera` entities that are available. Security shows up to five, and Home can show one. |
| **Sports scores** | The [TeamTracker](https://github.com/vasqued2/ha-teamtracker) integration, one sensor per team. PG Dash only reads those sensors; without them there's no Sports card. |
| **Smoke, CO, gas and leaks** | A `binary_sensor` with device class `smoke`, `carbon_monoxide`, `gas` or `moisture`. |
| **Alarm panel** | An `alarm_control_panel`, chosen on each display in *Settings → Security*. It's off until then. |
| **Media** | `media_player` entities. Progress, artwork, volume, shuffle, repeat, inputs, sound modes, grouping and browsing appear when the player supports them. Speakers group with others from the same integration. |
| **Who's home** | A `person` for each family member, linked to their phone's `device_tracker` from the Companion app. iPhones also need [these settings](IPHONE-AND-IPAD.md). |
| **Phone turned off or out of battery** | **Required on Android: the Companion app's *Last update trigger* sensor.** Keep *Battery level* on too. Without them, a phone that's off can still look at home. iPhones have no shutdown signal; see [iPhone and iPad settings](IPHONE-AND-IPAD.md). |
| **Ring device** | The person's phone linked to them as a Companion app `device_tracker` (as for Who's home), with notifications allowed. An administrator taps **Set up** once, which adds the script `script.pg_dash_find_device` (*PG Dash: Ring device*) to Home Assistant. That script does the repeating, every 30 seconds for up to 10 minutes. On an iPhone, allow **Critical Alerts** for the Home Assistant app (iOS Settings → Notifications → Home Assistant), or it rings only when the phone isn't on silent. Android needs nothing extra. Watches aren't rung. The popup lists only the phones in that person's **Track device** list (Settings → People); someone with none shows how to add one. |
| **Next alarm** | The Companion app's *Next alarm* sensor, which only Android has (its entity id ends in `next_alarm`). Assign it to the Home room's Area, or choose it in *Settings → Home Page → Alarm clock → Whose alarm*. |
| **Weather** | A `weather` entity with forecasts; hourly ones fill the next 24 hours. |
| **Weather warnings** | Optional: [CAP Alerts](https://github.com/seevee/cap_alerts) (from the Marketplace; choose your country's weather service), NWS Alerts or the built-in MeteoAlarm. Warnings show in a forecast day's details. |
| **Calendar and Family** | `calendar` and `todo` entities. Names on list items need a list that keeps notes (Local To-do and most others). Chores need an administrator once, to write their automation. |
| **Low battery and offline alerts** | Entities that belong to a device, with a `battery` sensor in %. Repairs and backup links need an administrator's account. |
| **Microphone button** | [Kiosk Satellite](CLOCK-AND-KIOSK.md#voice-assistant-button-kiosk-satellite) on that display, added to Home Assistant through ESPHome, with its voice assistant on and its *VS Mute* switch enabled. The device's name in Home Assistant must match the name in Kiosk Satellite. |
| **Shortcuts** | `script`, `scene`, `light`, `fan`, `switch`, `input_boolean`, `button` or `input_button` entities. |

PG Dash has no controls for other kinds of device, such as vacuums, humidifiers, valves and remotes. [Find a Device](SETTINGS.md#find-a-device) finds them, says so, and opens Home Assistant's own page for them. For one-tap actions, such as *start cleaning*, make a Home Assistant script: scripts can be shortcuts on Home.

<!-- ha-marketplace:exclude-start -->
