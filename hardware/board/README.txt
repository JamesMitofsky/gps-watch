WATCH GPS CIRCUIT BOARD, REV D
Draft of 1 January 2027. Nothing here has been built or measured.
Ordering is on hold. See docs/status.md at the top of this repo.

A qualified electronics engineer should check this board before you order it,
and above all the battery and charging circuit before anyone wears it.

WHAT IT IS
The board is also the back of the watch. All parts sit on the inside face. The
outside face, against the skin, has only four gold contacts for the clip-on
cable, two by two. Seen from inside: power is top
right, ground top left, data minus bottom right, data plus bottom left.
There is no Bluetooth or Wi-Fi. The time comes from the satellites.

WHAT CHANGED FROM REV C
  A vibration motor (M1), switched by Q2 from controller pin 28 (PB5). D3 and
  C32 catch its spikes, and R9 keeps it off while the controller starts.
  No magnets. The motor takes their place, and the cable clips onto the case.
  The charger (U2) and the small parts near it moved to make room.
  41 soldered parts instead of 36.
  Outline, contacts, screen connector, receiver, controller and antenna haven't
  moved.
Don't order rev A, rev B or rev C.

WHAT IS IN THIS FOLDER
  watch-gps-gerbers-for-ordering.zip  what a board factory needs
  ../stencil/                         the steel stencil and its printed holder
  docs/schematic.pdf                  the circuit drawing
  docs/soldering-map.pdf              where each part goes
  docs/parts-list.csv                 what to buy, in exact quantities
  docs/part-positions.csv             positions, for machine assembly
  docs/rule-check.txt                 the computer check of the layout
  kicad/                              the editable design, for KiCad 7 or later

WHAT WAS CHECKED BY COMPUTER
  0 errors, 0 missing connections and 28 warnings in the layout check. The
  warnings are 25 tight gaps between parts and 3 clipped printed marks.
  The circuit drawing and the board agree on all 180 connections.
  These checks can't tell whether the circuit works or the parts' own
  drawings were read correctly.

CHECK THESE BEFORE ORDERING
  1. Battery. It must have its own protection board. Get that board's size and
     cut-off currents from the seller. The receiver can draw up to 100 mA for
     a moment as it starts, so check that the cell allows it. The case has no
     room for that board on the end of the cell. It has to lie below the cell,
     in front of the ribbon.
  2. Charging current. R1 is 17.4k for about 31 mA, 35 mA at most. That is
     above the 0.675k to 10.8k TI recommends, so the current may be less exact.
     Measure it before you connect a battery.
  3. Charger height. U2 is up to 1.45 mm tall and must stay clear of the
     battery just above it. The model leaves about 0.2 mm.
  4. GPS receiver pads (U6, MIA-M10Q). All 53 pads match KiCad's official
     footprint, which cites u-blox's manual.
     The receiver soaks up moisture (level 3). Heat it within 7 days of opening
     its bag, or bake it first as the bag's label says.
  5. Screen ribbon. Check pin 1, which side the contacts are on, the length,
     and that it can take a bend of 0.75 mm radius. On this board, ribbon
     contact 1 meets connector pad 24, because the board faces the other way.
  6. Antenna. A metal strip runs beside the screen and battery, close to the
     wrist. All three weaken the signal. Try a mock-up on a wrist before you
     order anything. Then trim the strip while watching the receiver's own
     signal readings. L1, C30 and C31 are there if trimming isn't enough.
  7. Motor. It should draw about 30 mA at 3 V, and 50 mA at most as it starts.
     By estimate its buzz is close to the weakest a wrist can feel, so try a
     real one on a wrist first. It sits about 0.14 mm from the charger and
     0.2 mm from the minus battery pad.
  8. The case and cable. The clip's grip, line-up, skin contact and sweat on
     the contacts are all untested.

PRINTED MARKS
  White corner marks show where the GPS receiver and controller go, white dots
  show pin 1, and a white ring shows where the motor goes. The stencil has
  no openings for C30 and C31, because those two spots stay empty at first.

ORDER SETTINGS
  2 layers, 0.4 mm total thickness, gold finish (ENIG), 1 oz copper.
  Smallest hole 0.3 mm, smallest track and gap 0.1 mm.
  Ask for plugged and covered vias, because the outside touches skin.
  Steel stencil: order it on its own from
  ../stencil/watch-gps-stencil-for-ordering.zip,
  0.08 mm thick, 100 x 100 mm. A rev B or rev C stencil doesn't fit this board. Two 4 mm
  holes in it fit the posts on the printed stencil holder.

FIRST POWER-UP, BEFORE ANY BATTERY
  1. Set a bench supply to 3.7 V and limit it to 50 mA.
  2. Connect it to the battery pads, plus to plus.
  3. TP4 should read about 3.1 V. If the supply hits its limit, stop.
  4. Load a first program with the probe.
  5. Only then try the cable, and connect the battery last.

NOTES FOR THE SOFTWARE
  Load the first program with an SWD probe on TP1 to TP5: SWDIO, SWDCLK,
  NRESET, +3V1 and GND. Later updates can use ST's built-in USB loader, if
  the running program jumps to it.
  Put the receiver in software standby between checks. Wake it with GPS_WAKE
  (PA0). Drive GPS_RESET (PA1) low or leave it floating, never high.
  The receiver has no clock crystal of its own. Send it the time at each
  start, or it takes longer to find its position.
  Don't redraw the screen or run the motor while the receiver is searching.
  Drive MOTOR (PB5, TIM3_CH2) with pulses so the motor averages about 3 V. It
  runs straight from the battery, which reaches 4.2 V, and its limit is 4.0 V.
