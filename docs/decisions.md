# Decisions

Newest first. When a decision changes, add a new entry and mark the old one as replaced, so the reasoning stays readable. Proposals belong in [status.md](status.md) until they are agreed.

## 2026-12-31: Clip-on probe pads, with a serial port for debugging

The first rev C layout had its probe pads 1.4 mm apart, too close for a common 2.54 mm clip. They are now one row of six: SWDIO, SWDCLK, reset, 3.1 V, ground and debug output (UART TX, PB6). Debug input (UART RX, PB7) is a small separate pad. A serial port makes simple debugging easier, and these were the only unconnected controller pins that could provide one. No parts were added, and the stencil and case don't change.

## 2026-12-30: Build board rev C, the simpler board

An audit of rev B found that it was hard to buy and easy to get wrong. Rev C has two layers, 36 soldered parts instead of 44, and one supply. The battery brings its own protection board, and the charger stops at 45 °C. Updates use ST's built-in USB loader instead of a custom one, and the first program goes in through a probe. The price is about 18 µA more current, or one to three days of battery life (calculated). This replaces rev B.

## 2026-12-31: The watch and its board share one revision

The board can't get a new revision without the watch, or the watch without the board. One letter covers both, so the two can't drift apart.

## 2026-12-31: Costs are public

The price sheet moved here from a private repo, and the dashboard shows it on its own page. Before that they were left out only because this repo is public. The spec still has no costs in it.

## 2026-12-28: The case is 3D-printed plastic

This version aims to be a simple first build, so a printed nylon case replaces machined fiberglass.

## 2026-12-28: The band is removable

The case uses quick-release spring bars. The strap attachment should hold 10 kg without adding bulk.

## 2026-12-28: Keep the reflective LCD

The screen should be very thin and close to square, and readable without a backlight.

## 2026-12-28: Check location once an hour

The watch needs to know where it is, but not continuously.

## 2026-12-28: Charge and transfer data through a magnetic cable

The contacts are built into the back of the board. They are not to be traded for a USB port, and a cable was chosen over a dock.

## 2026-12-28: No chin, even if the watch gets thicker

The chin is the band below the picture. Avoiding it ranks above thinness. Some border remains, because the screen's own glass has a ledge there.

## 2026-12-28: Get thin by building things into the board

Thinness and light weight come next. The circuit board doubles as the back of the watch. The battery sets the thickness, but it shouldn't be made much smaller.

## 2026-12-28: No Bluetooth or Wi-Fi

Location should come from the watch itself instead of depending on a phone. This watch tests whether GPS alone can supply it.
