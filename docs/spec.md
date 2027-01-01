# Technical spec

Watch has a square 1.54″ screen, a 32.4 × 35.15 × 3.9 mm printed plastic case with no chin, a vibration motor, and a 70 mAh battery that charges through a clip-on cable.

This is the master copy. It describes rev D of the watch and its board, which has not been built. Reasons are in [decisions.md](decisions.md), and problems and open items are in [status.md](status.md).

> **See also:** a [3D model](https://gps-watch.vercel.app/watch) of the case, board and cable, and a [draft board design in KiCad](../hardware/board).

> **TODO:** clip-on cable; only a design right now and has no firmware.

## Watch requirements

- know own location
- have no chin
- be as thin as possible

| Area | Requirement |
| --- | --- |
| Location | GPS receiver and antenna inside the watch, checked once an hour |
| Wireless | No Bluetooth and no Wi-Fi |
| Charging and data | One clip-on cable, to a computer’s USB-C port |
| Case size | 32.4 × 35.15 mm on the front, 3.9 mm thick, about 43.7 mm long with the strap lugs |
| Front | Picture starts about 2.5 mm from the case edge at the top and sides, with no chin. A 4.95 mm band stays below it, and 3.15 mm of that is the screen’s own glass |
| Weight | About 7 g without the strap |
| Display | Reflective LCD, always on, 200 × 200, readable without a backlight |
| Battery | Not much smaller than 70 mAh |
| Alerts | Vibration motor, quiet while the GPS receiver is searching |
| Strap | Standard 22 mm, comes off without tools |
| Strap strength | Holds a 10 kg pull on one strap end, straight out and toward the wrist |

Leave out: buttons, touch, accelerometer, speaker and backlight.

Not required: water resistance.

## Main components

| Part | Selected | Per watch | Key values |
| --- | --- | --- | --- |
| GPS receiver | [u-blox MIA-M10Q-00B](https://www.digikey.com/en/products/detail/u-blox/MIA-M10Q-00B/16034297) | 1 | 4.5 × 4.5 × 1.0 mm |
| Controller | [ST STM32U073KCU6](https://www.digikey.com/en/products/detail/stmicroelectronics/STM32U073KCU6/22332782), or [STM32U073K8U6](https://www.mouser.com/en/ProductDetail/STMicroelectronics/STM32U073K8U6?qs=ZcfC38r4PouYduJbSz4tEw%3D%3D) | 1 | 5 × 5 mm, USB. 256 KB of program memory, or 64 KB |
| Screen | [Midas MDTR0154A-SPI](https://www.digikey.com/en/product-highlight/m/midas-displays/mono-reflective-tft-displays) | 1 | 29.46 × 31.71 × 0.80 mm, picture 27.66 × 27.66 mm ([data sheet](https://www.farnell.com/datasheets/4416277.pdf)) |
| Ribbon connector | [Hirose FH34SRJ-24S-0.5SH(99)](https://www.digikey.com/en/products/detail/hirose-electric-co-ltd/FH34SRJ-24S-0-5SH-99/5132529) | 1 | 24-way, 0.5 mm spacing, 1.0 mm tall |
| Battery | [LP222025 lithium polymer cell](https://lipolybatteries.com/product/li-polymer-battery-20mah-200mah-sample-order-on-line), ordered with its own protection board and wires | 1 | 70 mAh, 2.2 × 20 × 25 mm before the protection board |
| Battery charger | [TI BQ21040DBVT](https://www.digikey.com/en/products/detail/texas-instruments/BQ21040DBVT/6036276) | 1 | 4.2 V, set to about 31 mA ([data sheet](https://www.ti.com/lit/gpn/BQ21040)) |
| Regulator | [TI TPS7A0231PDQNR](https://www.digikey.com/en/products/detail/texas-instruments/TPS7A0231PDQNR/11635662) | 1 | 3.1 V, supplies everything |
| Vibration motor | [Vybronics VCLP0820B004L](https://www.digikey.com/en/products/detail/vybronics-inc/VCLP0820B004L/10285889) | 1 | 8 × 2.1 mm coin, about 30 mA at 3 V, 50 mA at most to start |
| Motor switch and spike guard | [Diodes DMG1012T-7](https://www.digikey.com/en/products/detail/diodes-incorporated/DMG1012T-7/2174582), [Nexperia PMEG3002AEB](https://www.digikey.com/en/products/detail/nexperia-usa-inc/PMEG3002AEB-115/1157685) | 1 each | |
| Clock crystal | [Micro Crystal CM9V-T1A](https://www.digikey.com/en/products/detail/micro-crystal-ag/CM9V-T1A-32-768KHZ-7PF-20PPM-TA-QC/10499103) | 1 | 32.768 kHz, 7 pF |
| Temperature sensor | [Murata NCU15XH103F60RC](https://www.digikey.com/en/products/detail/murata-electronics/NCU15XH103F60RC/9686714) | 1 | 10 kΩ |
| Spark protection | [TI TPD2E2U06DRLR](https://www.digikey.com/en/products/detail/texas-instruments/TPD2E2U06DRLR/4878710) for data, [TI TPD1E10B06DPYR](https://www.digikey.com/en/products/detail/texas-instruments/TPD1E10B06DPYR/3197744) for power | 1 each | |
| Capacitors, 0402 size | Murata, [1 µF](https://www.digikey.com/en/products/detail/murata-electronics/GRM155R61E105KA12D/4905139), [0.1 µF](https://www.digikey.com/en/products/detail/murata-electronics/GRM155R71E104KE14J/4905174), [10 pF](https://www.digikey.com/en/products/detail/murata-electronics/GRM1555C1H100FA01D/3845386), [4.7 µF](https://www.digikey.com/en/products/detail/murata-electronics/GRM155R60J475ME47D/3694656) | 14, 5, 2, 1 | 25 V, 25 V, 50 V, 6.3 V |
| Resistors, 0402 size | Yageo, [17.4 kΩ](https://www.digikey.com/en/products/detail/yageo/RC0402FR-0717K4L/726547), [470 kΩ](https://www.digikey.com/en/products/detail/yageo/RC0402FR-07470KL/726618), [4.7 MΩ](https://www.digikey.com/en/products/detail/yageo/RC0402FR-074M7L/5917697), [0 Ω link](https://www.digikey.com/en/products/detail/yageo/RC0402JR-070RL/726406) | 1, 3, 2, 1 | 1%, except the link |
| Antenna strip | [Phosphor bronze sheet, 0.005″](https://www.onlinemetals.com/en/buy/bronze/005-phosphor-bronze-adhesive-backed-shim-stock-510-spring-tempered/pid/mp-00040307) | 1 strip | 0.127 mm thick, cut to 1.5 × 47 mm |
| Cover strip below the picture | [3M Super 33+ black tape](https://www.digikey.com/en/products/detail/3m/33-SUPER-3-4X20FT/1818731) | 1 strip | 0.18 mm thick, sticks on by itself |
| Battery and screen tape | [3M 467MP transfer tape](https://www.digikey.com/en/products/detail/3m-tc/467MP-0-5-5/2649273) | 2 strips | About 0.06 mm of adhesive |
| Band | [22 mm quick-release silicone](https://www.bartonwatchbands.com/collections/elite-silicone-quick-release), or any that fits | 1 | Measure its bars: 1.5 mm thick, 0.8 mm tips |

The full list with positions is in the board’s [parts list](../hardware/board/docs/parts-list.csv).

## Electronics

![Power goes from the clip-on cable to the charger and the battery. The battery feeds the motor directly, and one always-on supply for the controller, screen and GPS receiver. The controller exchanges data with the cable and the GPS receiver, and drives the screen and the motor.](images/electronics.svg)

| Item | Requirement |
| --- | --- |
| Cable input | 5 V, with no voltage on the contacts when the cable is off |
| Charging | 4.2 V, about 31 mA and never more than 35 mA (calculated 27–35), blocked outside 0–45 °C by the charger itself |
| Battery protection | Over-charge, over-discharge, over-current and short-circuit cut-off, on the battery’s own protection board. Nothing on the watch board disconnects the battery |
| Supply | One 3.1 V supply, always on (allowed range 3.0–3.3 V) |
| Motor | Fed straight from the battery and switched by controller pin 28 (PB5, TIM3_CH2), so pulses can hold it near 3 V. Its limit is 4.0 V |
| GPS receiver between checks | Software standby, about [46 µA](https://content.u-blox.com/sites/default/files/documents/MIA-M10Q_DataSheet_UBX-22015849.pdf). The controller wakes it through EXTINT, and can reset it through RESET_N |
| Antenna | Phosphor bronze strip, 0.13 × 1.5 mm, about 47 mm long, cut long and trimmed on the wrist at 1,575 MHz |
| Service pads, inside | SWDIO, SWDCLK, reset, 3.1 V, ground |

### Screen connections

Screen contact n meets connector pad 25 − n, because the ribbon is folded back.

| Signal | Screen contact | Controller pin |
| --- | --- | --- |
| Chip select | 12 | 10 (PA4) |
| Data | 14 | 13 (PA7) |
| Clock | 13 | 11 (PA5) |
| Data or command | 11 | 14 (PB0) |
| Reset | 10 | 18 (PA8) |
| Refresh timing (output) | 9 | 19 (PA9) |
| Logic and analog supply | 15, 16 | 3.1 V |
| Ground | 17 | Ground |

Fit one 1 µF, 25 V capacitor to ground on contacts 5, 15, 16, 18, 20, 21, 22 and 24. Contact 5 is an output, so never feed it.

## Circuit board

Rev D, not built or reviewed. The board is also the back of the watch.

![The motor sits at one end of the board, with the four contacts behind it and the charger above it. The GPS receiver, controller and antenna are at the other end, with the screen connector and 3.1 V supply between them.](images/board-layout.svg)

| Item | Requirement |
| --- | --- |
| Size | 32 × 34.65 × 0.4 mm |
| Build | 2 copper layers, gold (ENIG) finish, 0.3 mm via holes, plugged and covered vias |
| Inside face | 41 soldered parts. They are 1.0 mm tall at most, except the 2.1 mm motor and the 1.45 mm charger, which sit below the battery and beside the ribbon |
| Skin face | Flat, with only the 4 gold contacts |
| Layout check | 0 errors, 0 missing connections, 28 minor warnings |
| GPS receiver pads | All 53 match KiCad’s official footprint, which cites u-blox’s manual |
| Soldering | Solder paste, 0.08 mm steel stencil, hot plate or hot air ([build guide](build-guide.md), [stencil holder](../hardware/stencil)) |
| GPS receiver handling | Moisture level 3: keep it sealed until the day it is soldered |

## Clip-on cable

| Item | Requirement |
| --- | --- |
| Contacts on the watch | 4 gold pads, 1.7 mm across, in a 2 × 2 square 2.2 mm apart |
| Clip | 3D-printed PA12 nylon (MJF), 35.5 × 7.2 × 12 mm. A bar across the back with a stiff hook at the pins’ end and a thin one that snaps in at the other |
| Notches in the case | 2, each 5 mm long, 0.5 mm deep and 0.8 mm tall, so the clip fits in one place and one way round |
| Pins in the clip | 4 [Mill-Max 0906](https://www.digikey.com/en/products/detail/mill-max-manufacturing-corp/0906-2-15-20-75-14-11-0/1147050), 60 g each at half travel ([data sheet](https://www.mill-max.com/products/datasheet/0906-2-15-20-75-14-11-0)) |
| Lead | [USB-C to micro-B cable](https://www.adafruit.com/products/3878) with the micro-B end cut off. Its USB-C plug already holds the 5.1 kΩ resistor a USB-C port needs, but check that it carries data before cutting it |
| Push to snap on | About 10 N, or 1 kg, for a typical print (simulated) |

## Case

| Item | Requirement |
| --- | --- |
| Frame | One piece, black PA12 nylon (MJF), 3.5 mm deep, 1.2 mm side walls, with a notch in the front edge of each long side for the cable’s clip |
| Print tolerance | ±0.3 mm |
| Materials to avoid | Metal, metallic paint and carbon fiber, because they can block GPS |
| Band | 22 mm, on quick-release bars 1.5 mm thick with 0.8 mm tips |
| Band holes | Through the lugs, cleared with a 0.9 mm drill |
| Strap strength | 10 kg (simulated: about 16 kg for a typical print, estimated 12 kg for a poor one) |
| Thickness | Screen 0.80 + tape 0.05 + battery 2.20 + swelling space 0.45 + board 0.40 = **3.90 mm** |

## Firmware

- Check the location once an hour, then put the receiver in software standby. Give up after a set time indoors
- Keep time from the crystal, correct it at each GPS fix, and send the receiver the time at each start
- Show the last known position and its age
- Don’t redraw the screen while the receiver is searching, because the screen’s signals can drown out the satellites
- Never run the motor while the receiver is searching, for the same reason and to keep the battery’s peak current down
- Pulse the motor so it averages about 3 V, whatever the battery’s voltage
- Redraw the face once a minute otherwise, then return the screen to low-power mode (command 39h, 1 Hz)
- Warn when the battery is low
- Set the time zone and watch face over the cable
- Take updates over the cable with ST’s built-in USB loader, which the running program starts. The probe can still recover a failed update once the back is off
- Load the first program with an [SWD probe](https://www.digikey.com/en/products/detail/stmicroelectronics/STLINK-V3MINIE/16284301) on the service pads, before the watch is closed. A blank controller ignores BOOT0, so USB can’t be relied on for this

## Pass or fail tests

| Test | Pass |
| --- | --- |
| Size | 32.4 × 35.15 × 3.9 mm, each within 0.3 mm |
| Location\* | Within 10 m in 60 seconds, on a wrist under open sky |
| Battery life\* | 10 days or more with hourly checks (calculated 11–22) |
| Charging | 35 mA or less, stops at 4.2 V, blocked outside 0–45 °C |
| Protection | The battery’s own board cuts off over-discharge and a short, and starting the GPS never trips it |
| Cable grip\* | Holds the hanging watch, and comes off by hand |
| Cable reversed\* | Doesn’t clip on |
| Vibration\* | Felt on a wrist while walking |
| Computer link\* | A Mac recognizes the watch and can update it |
| Timekeeping\* | Within 5 seconds a day without GPS |
| Strap | Holds 10 kg for 10 seconds\*, straight out and toward the wrist |
| Fit | Back sits flat, with no pressure on the battery or glass |

\* Proposed value, not confirmed yet.

## Safety

- Never fit a battery without its own protection board
- Finish the battery circuit review before ordering the board or wearing the watch
- Do the first charges off the wrist, on a surface that won’t burn, with someone watching
- Never charge it while wearing it
