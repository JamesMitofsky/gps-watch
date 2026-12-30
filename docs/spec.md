# Technical spec

Watch has a square 1.54″ screen, a 32.4 × 35.15 × 3.7 mm printed plastic case with no chin, and a 70 mAh battery that charges through a magnetic cable.

This is the master copy. It describes board rev B, which has not been built. Reasons are in [decisions.md](decisions.md), and problems and open items are in [status.md](status.md).

> **Outside resource:** a [3D model](https://claude.ai/artifact/DpW8avU4WHghQcAPr8cBSW) of the case, board and cable, and a [draft board design in KiCad](../hardware/board).

> **TODO:** magnetic cable; only a design right now and has no firmware.

## Watch requirements

- know own location
- have no chin
- be as thin as possible

| Area | Requirement |
| --- | --- |
| Location | GPS receiver and antenna inside the watch, checked once an hour |
| Wireless | No Bluetooth and no Wi-Fi |
| Charging and data | One magnetic cable, to a computer’s USB-C port |
| Case size | 32.4 × 35.15 mm on the front, 3.7 mm thick, about 43.7 mm long with the strap lugs |
| Front | Picture starts about 2.5 mm from the case edge at the top and sides, with no chin. A 4.95 mm band stays below it, and 3.15 mm of that is the screen’s own glass |
| Weight | About 7 g without the strap |
| Display | Reflective LCD, always on, 200 × 200, readable without a backlight |
| Battery | Not much smaller than 70 mAh |
| Strap | Standard 22 mm, comes off without tools |
| Strap strength | Holds a 10 kg pull on one strap end, straight out and toward the wrist |

Leave out: buttons, touch, accelerometer, vibration, speaker and backlight.

Not required: water resistance.

## Main components

| Part | Selected | Per watch | Key values |
| --- | --- | --- | --- |
| GPS receiver | [u-blox MIA-M10Q-00B](https://www.digikey.com/en/products/detail/u-blox/MIA-M10Q-00B/16034297) | 1 | 4.5 × 4.5 × 1.0 mm |
| Controller | [ST STM32U073KCU6](https://www.digikey.com/en/products/detail/stmicroelectronics/STM32U073KCU6/22332782), or [STM32U073K8U6](https://www.mouser.com/en/ProductDetail/STMicroelectronics/STM32U073K8U6?qs=ZcfC38r4PouYduJbSz4tEw%3D%3D) | 1 | 5 × 5 mm, USB. 256 KB of program memory, or 64 KB |
| Screen | [Midas MDTR0154A-SPI](https://www.digikey.com/en/product-highlight/m/midas-displays/mono-reflective-tft-displays) | 1 | 29.46 × 31.71 × 0.80 mm, picture 27.66 × 27.66 mm ([data sheet](https://www.farnell.com/datasheets/4416277.pdf)) |
| Ribbon connector | [Hirose FH34SRJ-24S-0.5SH(99)](https://www.digikey.com/en/products/detail/hirose-electric-co-ltd/FH34SRJ-24S-0-5SH-99/5132529) | 1 | 24-way, 0.5 mm spacing, 1.0 mm tall |
| Battery | [LP222025 lithium polymer cell](https://lipolybatteries.com/product/li-polymer-battery-20mah-200mah-sample-order-on-line) | 1 | 70 mAh, 2.2 × 20 × 25 mm |
| Battery charger | [TI BQ25101YFPR](https://www.digikey.com/en/products/detail/texas-instruments/BQ25101YFPR/5022365) | 1 | 4.2 V, 35 mA maximum |
| Battery protection | [TI BQ29700DSER](https://www.digikey.com/en/products/detail/texas-instruments/BQ29700DSER/5973173) with [Diodes DMN2400UV-7](https://www.mouser.com/ProductDetail/Diodes-Incorporated/DMN2400UV-7?qs=2Z08r0Wtf/x7BIVP1r7ccA%3D%3D) | 1 each | Cuts off at about 125 mA, or 70–100 mA in the worst case (calculated) |
| Regulators | [TI TPS7A0231PDQNR](https://www.lcsc.com/product-detail/C2873235.html) | 2 | 3.1 V |
| Clock crystal | [Micro Crystal CM9V-T1A](https://www.digikey.ca/en/products/detail/micro-crystal-ag/CM9V-T1A-32-768KHZ-7PF-20PPM-TA-QC/10500155) | 1 | 32.768 kHz, 7 pF |
| Temperature sensor | [Murata NCU15XH103F60RC](https://www.digikey.com/en/products/detail/murata-electronics/NCU15XH103F60RC/9686714) | 1 | 10 kΩ |
| Spark protection | [TI TPD2E2U06DRLR](https://www.digikey.com/en/products/detail/texas-instruments/TPD2E2U06DRLR/4878710) for data, TI TPD1E10B06DPYR for power | 1 each | |
| Capacitors and resistors | Part numbers in the board’s [parts list](../hardware/board/docs/parts-list.csv) | 23 capacitors, 8 resistors, 1 link | 0402 size |

## Electronics

![Power goes from the magnetic cable to the charger and battery, then to an always-on main supply and a GPS supply that the controller switches. The controller exchanges data with the cable and the GPS receiver, and drives the screen.](images/electronics.svg)

| Item | Requirement |
| --- | --- |
| Cable input | 5 V, with no voltage on the contacts when the cable is off |
| Charging | 4.2 V, 35 mA maximum, blocked outside 0–45 °C |
| Battery protection | Over-charge, over-discharge, over-current and short-circuit cut-off, on the board |
| Main supply | 3.1 V, always on (allowed range 3.0–3.3 V) |
| GPS supply | Separate 3.1 V, switched fully off between checks, with a [28 µA](https://www.mouser.com/datasheet/2/1025/MIA_M10Q_DataSheet_UBX_22015849-3180279.pdf) memory backup |
| Antenna | Phosphor bronze strip, 0.1 × 1.5 mm, about 47 mm long, cut long and trimmed on the wrist at 1,575 MHz |
| Service pads, inside | SWDIO, SWDCLK, reset, 3.1 V, ground, BOOT0 |

### Screen connections

Screen contact n meets connector pad 25 − n, because the ribbon is folded back.

| Signal | Screen contact | Controller pin |
| --- | --- | --- |
| Chip select | 12 | 10 (PA4) |
| Data | 14 | 13 (PA7) |
| Clock | 13 | 11 (PA5) |
| Data or command | 11 | 12 (PA6) |
| Reset | 10 | 18 (PA8) |
| Refresh timing (output) | 9 | 19 (PA9) |
| Logic and analog supply | 15, 16 | 3.1 V |
| Ground | 17 | Ground |

Fit one 1 µF, 25 V capacitor to ground on contacts 5, 15, 16, 18, 20, 21, 22 and 24. Contact 5 is an output, so never feed it.

## Circuit board

Rev B, not built or reviewed. The board is also the back of the watch.

![The four contacts and two magnets sit at one end of the board. The GPS receiver, controller and antenna are at the other, with the screen connector, charger, supplies and battery protection between them.](images/board-layout.svg)

| Item | Requirement |
| --- | --- |
| Size | 32 × 34.65 × 0.4 mm |
| Build | 4 copper layers, gold (ENIG) finish, plugged and covered vias |
| Inside face | 44 soldered parts, 1.0 mm tall at most, and 2 magnets |
| Skin face | Flat, with only the 4 gold contacts |
| Layout check | 0 errors, 0 missing connections, 29 minor warnings |
| GPS receiver pads | All 53 match KiCad’s official footprint, which cites u-blox’s manual |
| Soldering | Solder paste, 0.08 mm steel stencil, hot plate or hot air ([12-step guide](https://claude.ai/artifact/3dsutbDYi6neSD8p5vm6CE), [stencil holder](https://claude.ai/artifact/7v3nECcvkz7xQ1E1Av2i9w)) |
| GPS receiver handling | Moisture level 3: keep it sealed until the day it is soldered |

## Magnetic cable

| Item | Requirement |
| --- | --- |
| Contacts on the watch | 4 gold pads, 1.7 mm across, in a 2 × 2 square 2.2 mm apart |
| Magnets in the watch | 2 N52 discs, 3 × 2 mm, facing opposite ways |
| Magnets in the plug | 2 N52 discs, 3 × 4 mm |
| Pins in the plug | 4 [Mill-Max 0906](https://www.mill-max.com/products/datasheet/0906-2-15-20-75-14-11-0), 60 g each at half travel |
| Plug shell | 3D-printed, 6.2 × 13 × 5 mm |
| Magnet pull | More than the 240 g pin push (calculated 320–460 g) |

## Case

| Item | Requirement |
| --- | --- |
| Frame | One piece, black PA12 nylon (MJF), 3.3 mm deep, 1.2 mm side walls |
| Print tolerance | ±0.3 mm |
| Materials to avoid | Metal, metallic paint and carbon fiber, because they can block GPS |
| Band | 22 mm, on quick-release bars 1.5 mm thick with 0.8 mm tips |
| Band holes | Through the lugs, cleared with a 0.9 mm drill |
| Strap strength | 10 kg (simulated: about 13 kg for a typical print, 10 kg for a poor one) |
| Thickness | Screen 0.80 + tape 0.05 + battery 2.20 + swelling space 0.25 + board 0.40 = **3.70 mm** |

## Firmware

- Check the location once an hour, then turn the receiver fully off. Give up after a set time indoors
- Keep time from the crystal, correct it at each GPS fix, and send the receiver the time at each start
- Show the last known position and its age
- Redraw the face once a minute, then return the screen to low-power mode (command 39h, 1 Hz)
- Warn when the battery is low
- Set the time zone and watch face over the cable
- Accept signed updates over the cable and recover from a failed one
- Load the first program with an SWD probe on the service pads, before the watch is closed. A blank controller should also start ST’s USB loader at power-on, but this is untested. It ignores BOOT0

## Pass or fail tests

| Test | Pass |
| --- | --- |
| Size | 32.4 × 35.15 × 3.7 mm, each within 0.3 mm |
| Location\* | Within 10 m in 60 seconds, on a wrist under open sky |
| Battery life\* | 10 days or more with hourly checks (calculated 12–25) |
| Charging | 35 mA or less, stops at 4.2 V, blocked outside 0–45 °C |
| Protection | Every cut-off works on a bench supply before a cell is connected, and starting the GPS never trips it |
| Cable grip\* | Holds the hanging watch, and comes off by hand |
| Cable reversed\* | Pushed off, with no damage |
| Computer link\* | A Mac recognizes the watch and can update it |
| Timekeeping\* | Within 5 seconds a day without GPS |
| Strap | Holds 10 kg for 10 seconds\*, straight out and toward the wrist |
| Fit | Back sits flat, with no pressure on the battery or glass |

\* Proposed value, not confirmed yet.

## Safety

- Finish the battery circuit review before ordering the board or wearing the watch
- Do the first charges off the wrist, on a surface that won’t burn, with someone watching
- Never charge it while wearing it
- Keep the watch and cable away from pacemakers and other medical implants
