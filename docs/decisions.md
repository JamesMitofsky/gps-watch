# Decisions

Newest first. When a decision changes, add a new entry and mark the old one as replaced, so the reasoning stays readable. Proposals belong in [status.md](status.md) until they are agreed.

## 2027-01-01: Add a vibration motor, and clip the cable on

The watch gets a motor. The only space tall enough for one is where the magnets were, and the motor's maker says to keep it away from magnets, so the magnets go and a printed clip holds the cable instead. The four contacts stay where they are. The case gets 0.2 mm thicker, at 3.9 mm.

The motor is the Vybronics VCLP0820B004L because it runs on about 30 mA. Ordinary 8 mm coin motors take about 80 mA and need up to 120 mA to start, which is more than one seller allows for this battery. The stronger ones are 10 mm wide, or taller and need a driver chip.

This is rev D of the watch and board. It replaces rev C, and the magnets in the 2026-12-28 entry about the cable.

## 2027-01-01: The watch face is set in Plantin

The words on the face use Plantin MT Pro from Adobe Fonts, in every picture and model of the watch that shows them. This replaces a bold sans serif. The font file can't be shared, so the repo holds only the shapes of the words shown, in `hardware/models/watch/face_text.svg.txt`.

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

*Partly replaced on 2027-01-01: the cable now clips on.*

The contacts are built into the back of the board. They are not to be traded for a USB port, and a cable was chosen over a dock.

## 2026-12-28: No chin, even if the watch gets thicker

The chin is the band below the picture. Avoiding it ranks above thinness. Some border remains, because the screen's own glass has a ledge there.

## 2026-12-28: Get thin by building things into the board

Thinness and light weight come next. The circuit board doubles as the back of the watch. The battery sets the thickness, but it shouldn't be made much smaller.

## 2026-12-28: No Bluetooth or Wi-Fi

Location should come from the watch itself instead of depending on a phone. This watch tests whether GPS alone can supply it.
