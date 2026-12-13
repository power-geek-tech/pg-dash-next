# Tablet and screen size classes

Where the tablet choices in device setup come from (`src/core/device.js`), so the ranges can be revisited as devices are added. Checked 2026-12-12.

The class records what someone has in front of them. It only sets default spacing; the layout always comes from the real viewport, because the same diagonal can report very different viewports depending on pixel density and display-size settings.

## iOS / iPadOS

| Choice | Diagonals it covers | Viewport (points) | Why |
|---|---|---|---|
| iPad mini | 7.9″, 8.3″, 8.5″ | 768 × 1024, 744 × 1133 | One size: the generations differ by about half an inch |
| iPad | 9.7″, 10.2″, 10.9″ (also iPad Air up to 11″) | 768 × 1024 to 820 × 1180 | One size: close enough to share defaults |
| iPad Pro 11″ | 10.5″, 11″ | 834 × 1112 to 834 × 1210 | Split from the 13″, which has about 40% more area |
| iPad Pro 13″ | 12.9″, 13″ (also iPad Air 13″) | 1024 × 1366, 1032 × 1376 | The only iPads with room for roomier spacing |

## Android, Fire tablets and converted smart displays

| Class | Range | Reference devices |
|---|---|---|
| Mini | Under 7″ | **Echo Show 5: 5.5″, 960 × 480** |
| Small | 7–9″ | Fire 7: 7″, 1024 × 600 · Fire HD 8: 8″, 1280 × 800 · Lenovo Tab M8: 8″, 1280 × 800 · Galaxy Tab A9: 8.7″, 1340 × 800 · Echo Show 8: 8″, 1280 × 800 |
| Medium | 10–11″ | **Fire HD 10 (2021, model KFTRWI): 10.1″, 1920 × 1200** · Echo Show 10: 10.1″, 1280 × 800 · Pixel Tablet: 10.9″, 2560 × 1600 · Fire Max 11: 11″, 2000 × 1200 · Galaxy Tab A9+ and Lenovo Tab M11: 11″, 1920 × 1200 |
| Large | 12″ and up | Galaxy Tab S10+: 12.4″ · Galaxy Tab S10 FE+: 13.1″ · Galaxy Tab S10 Ultra: 14.6″ · Echo Show 15: 15.6″ |

Compact tablets cluster at 7–8.7″ and full-size ones at 10.1–11″, with little in between, so the boundaries sit in the gaps. Large starts at 12″ to line up with the 12.9–13″ iPads.

## Computers

Sized by the screen's own resolution instead of inches, and never asked for a device type. Classes split on the total number of pixels, so ultrawide and upright monitors land with their nearest relatives.

| Choice | Pixels | Common resolutions |
|---|---|---|
| Small | under 1.9 million | 1366 × 768 (about 2% of Steam PCs, 5% of web desktops), 1440 × 900, 1600 × 900, 1680 × 1050 |
| Medium | 1.9–3 million | 1920 × 1080 (about half of Steam PCs), 1920 × 1200, 2560 × 1080 |
| Large | 3–8 million | 2560 × 1440 (about a fifth), 2560 × 1600 (5%), 3440 × 1440 (3%), MacBook screens |
| Extra large | 8 million and up | 3840 × 2160 (5%), 4.5K and 5K iMacs and displays |

Web statistics also list 1536 × 864 and 1280 × 720 high up: those are mostly 1920 × 1080 laptops with Windows display scaling at 125% and 150%, which is why setup multiplies by the pixel ratio before choosing.

### Text size

Large and Extra large also enlarge everything (`uiScale` in `src/core/device.js`), so a 1440p or 4K monitor doesn't show tiny text. The limits are 125% and 175%, close to how much denser a 27″ monitor of each resolution is than a 24″ 1080p one. The screen's size in CSS pixels decides how much applies: 4K with Windows at 150% gets 125%, and MacBooks and 4K at 200% get nothing, because the system has already enlarged them. A small window gets less, rather than a tighter layout. Choosing Medium turns it off.

## What setup can detect

Setup tags the choice that matches the device with "Detected". It's a suggestion: nothing is chosen automatically.

- **Size, Android:** from the model the device reports: Fire and Alexa tablets, Echo Shows (by name, or by the codename of a converted one), Galaxy Tab A9 and A9+, Pixel Tablet, and the Lenovo Smart Displays.
- **Size, iPad:** from the screen's size in points, which differs per model. 768 × 1024 gets no tag, because older iPad minis and 9.7″ iPads share it; nor does an iPad using a zoomed display setting.
- **Resolution, computers:** the screen size the browser reports × its pixel ratio, allowing for page zoom. Zoom levels that land exactly on another real resolution (1440p at 150% looks like 4K) can still fool it.
- **Any other tablet** gets no size tag. Pixels can't stand in for inches: a 10.1″ Fire HD 10 works out at 9.4″ and a 10.1″ Lenovo Smart Display at 7.5″.

Add models to `MODEL_SIZES` in `src/core/device.js`.

## Sources

- [useyourloaf.com: iPad 2024 screen sizes](https://useyourloaf.com/blog/ipad-2024-screen-sizes) (points for every iPad size) and [Wikipedia: List of iPad models](https://en.wikipedia.org/wiki/List_of_iPad_models)
- [Amazon: Identify Fire tablet devices](https://developer.amazon.com/docs/device-specs/ft-identify-tablet-devices.html) (every Fire and Alexa tablet's model code and diagonal; KFTRWI is the Fire HD 10, 2021) and [Fire HD specifications](https://developer.amazon.com/docs/device-specs/ft-device-specifications-firehd-models.html); [GSMArena: Fire HD 10 (2021)](https://www.gsmarena.com/amazon_fire_hd_10_(2021)-10881.php)
- [Pocket-lint: Fire 7, HD 8 and HD 10 compared](https://www.pocket-lint.com/tablets/buyers-guides/amazon/135337-amazon-fire-7-vs-fire-hd-8-vs-fire-hd-10-which-fire-tablet-should-you-buy/)
- [Digital Trends: Echo Show 5 vs Echo Show 8](https://www.digitaltrends.com/home/amazon-echo-show-5-vs-8/), [Android Central: Echo Shows](https://www.androidcentral.com/best-amazon-echo-show), [Amazon: Echo Show specifications](https://developer.amazon.com/docs/device-specs/device-specifications-echo-show.html)
- [Wikipedia: Galaxy Tab A9](https://en.wikipedia.org/wiki/Samsung_Galaxy_Tab_A9), [Galaxy Tab S10](https://en.wikipedia.org/wiki/Samsung_Galaxy_Tab_S10); [PhoneArena: Pixel Tablet](https://www.phonearena.com/phones/compare/Google-Pixel-Tablet,Samsung-Galaxy-Tab-S10-Ultra/phones/12021,12418)
- [Kiosk Satellite for Echo Show](https://github.com/jxlarrea/lineageos-echo-kiosk-satellite) (codenames), [TechRadar: Lenovo Smart Display](https://www.techradar.com/reviews/lenovo-smart-display) (10.1″ at 1920 × 1200, 8″ at 1280 × 800), [Samsung: Tab A9](https://www.samsung.com/uk/business/tablets/galaxy-tab-a/galaxy-tab-a9-wifi-graphite-64gb-sm-x110nzaaeua/) (model codes)
- [Steam Hardware Survey](https://store.steampowered.com/hwsurvey/Steam-Hardware-Software-Survey-Welcome-to-Steam), [September 2026 summary](https://obpai.com/en/blog/steam-hardware-survey-2026-tier-list), [StatCounter: desktop resolutions](https://gs.statcounter.com/screen-resolution-stats/desktop/worldwide/)
- [Lenovo: Tab M8](https://psrefstuff.lenovo.com/syspool/Sys/PDF/datasheet/Lenovo_Tab_M8_(3rd_Gen)_datasheet_EN.pdf), [Tab M11](https://psrefstuff.lenovo.com/syspool/Sys/PDF/datasheet/Lenovo-Tab-M11_Tab_Datasheet_EN.pdf)
