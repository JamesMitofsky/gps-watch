WATCH GPS CIRCUIT BOARD, REV B
Draft of 28 December 2026. Nothing here has been built or measured.
Ordering is on hold. See docs/status.md at the top of this repo.

A qualified electronics engineer should check this board before you order it,
and above all the battery charging and protection circuit before anyone wears it.

WHAT IT IS
The board is also the back of the watch. All parts sit on the inside face. The
outside face, against the skin, has only four gold contacts for the magnetic
cable, two by two, between two hidden magnets. Seen from inside: power is top
right, ground top left, data minus bottom right, data plus bottom left.
There is no Bluetooth or Wi-Fi. The time comes from the satellites.

WHAT CHANGED FROM REV A
The contacts moved to sit between the magnets, and the magnets are taller and
stronger. On rev A the four spring pins would have pushed the cable off.
Don't order rev A.

WHAT IS IN THIS FOLDER
  watch-gps-gerbers-for-ordering.zip  what a board factory needs
  ../stencil/                         the steel stencil and its printed holder
  docs/schematic.pdf                  the circuit drawing
  docs/soldering-map.pdf              where each part goes
  docs/parts-list.csv                 what to buy, with spares
  docs/part-positions.csv             positions, for machine assembly
  docs/rule-check.txt                 the computer check of the layout
  kicad/                              the editable design, for KiCad 7 or later

WHAT WAS CHECKED BY COMPUTER
  0 errors, 0 missing connections and 29 warnings in the layout check. The
  warnings are 26 tight gaps between parts and 3 clipped printed marks.
  The circuit drawing and the board agree on all 192 connections.
  These checks can't tell whether the circuit works or the parts' own
  drawings were read correctly.

CHECK THESE BEFORE ORDERING
  1. GPS receiver pads (U6, MIA-M10Q). All 53 pads match KiCad's official
     footprint, which cites u-blox's manual.
     The receiver soaks up moisture (level 3). Heat it within 7 days of opening
     its bag, or bake it first as the bag's label says.
  2. Screen ribbon. Check pin 1, which side the contacts are on, the length,
     and that it can take a bend of 0.75 mm radius. On this board, ribbon
     contact 1 meets connector pad 24, because the board faces the other way.
  3. Q1, the protection transistors. Check the pin order in its datasheet.
  4. Battery protection. It is expected to cut off at about 125 mA, or
     70 to 100 mA in the worst case. The receiver can draw up to 100 mA for a moment as it starts, so
     a start-up could trip it. Measure this.
  5. Antenna. A metal strip runs beside the screen and battery, close to the
     wrist. All three weaken the signal. A radio engineer should tune it with
     L1, C30 and C31, and it should be tried on a wrist before you order a case.
  6. Charging temperature. The charger still allows a reduced current outside
     0 to 45 C. Check that against the battery maker's limits.
  7. The case and cable. The magnets should pull about 1.3 to 1.9 times as hard
     as the pins push, by calculation. Pull, line-up, skin contact and sweat
     on the contacts are all untested.

PRINTED MARKS
  White corner marks show where the GPS receiver and controller go, white dots
  show pin 1, and two white rings show where the magnets go. The stencil has
  no openings for C30 and C31, because those two spots stay empty at first.

ORDER SETTINGS
  4 layers, 0.4 mm total thickness, gold finish (ENIG), 1 oz outer copper.
  Smallest hole 0.2 mm, smallest track and gap 0.1 mm.
  Ask for plugged and covered vias, because the outside touches skin.
  Confirm that the factory makes 4 layers at 0.4 mm.
  Steel stencil: order it on its own from
  ../stencil/watch-gps-stencil-for-ordering.zip,
  0.08 mm thick, 100 x 100 mm. At 0.1 mm the smallest openings would hold paste
  back. Two 4 mm holes in it fit the posts on the printed stencil holder.

FIRST POWER-UP, BEFORE ANY BATTERY
  1. Set a bench supply to 3.7 V and limit it to 50 mA.
  2. Connect it to the battery pads, plus to plus.
  3. TP4 should read about 3.1 V. If the supply hits its limit, stop.
  4. Only then try the magnetic cable, and connect the battery last.

NOTES FOR THE SOFTWARE
  Load the first program with an SWD probe on TP1 to TP5: SWDIO, SWDCLK,
  NRESET, +3V1 and GND. +3V1 is for the probe's voltage sense pin only, so
  power the board separately. A blank controller should also start ST's USB
  loader at power-on, but this is untested. The controller ignores BOOT0
  (TP6) at its factory setting.
  The receiver has no clock crystal of its own. Send it the time after each
  power-up, or it takes longer to find its position.
