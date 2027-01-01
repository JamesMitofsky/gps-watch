# Build guide

Last updated 2027-01-01. This is for rev D, which nobody has built or reviewed. The dashboard's [build guide](https://gps-watch.vercel.app/build) shows the same steps in 3D.

## Prepare

### Have the board checked

Someone who knows lithium battery charging should review the circuit before you order, above all the battery and charging parts.

### Try the GPS on a bench

1. Put the receiver on a test board, with the antenna strip beside a real screen and battery.
2. Strap it to a wrist, outdoors and indoors, and time how long a position takes.
3. Order the case and board only once that works, because the strip sits close to metal.

### Measure the real parts

1. Buy the screen and battery first.
2. Measure both with calipers, and match the model to them.
3. Check the ribbon's length, which side its contacts face, and where contact 1 is. The model's ribbon comes from the screen's drawing.

### Choose the battery

1. Buy it only with its own protection board, because this watch has none.
2. Ask the seller for that board's size, and for leads long enough to lay it below the cell.
3. Charge it where you can see it, on something that won't burn.

> **Never heat, bend, squeeze or pierce the cell.** Stop using it if it swells, smells or gets hot.

### Order the board and stencil

1. Board: 0.4 mm thick, 2 layers, plugged and covered holes.
2. Stencil: steel, 0.08 mm thick, from its own file.

### Order the case

PA12 nylon, printed by MJF and dyed black. Metal or carbon-filled plastic would block GPS.

### Clean up the case

1. Brush and blow the powder out of the antenna slot.
2. Turn a 0.9 mm drill by hand through each of the four band holes, from outside.
3. Try the screen in it, and file the inside a little if it's tight.

### Cut the cover strip

1. Lay the tape on its backing without stretching it.
2. Cut round the outline with a new blade.
3. Round the corners a little so they don't lift.

### Make the cable

1. Check that the USB-C to micro-B cable carries data, then cut off the micro-B end.
2. Solder its wires to the four spring pins in the printed clip.
3. Snap the clip on an empty case first. If its thin hook won't bend far enough, sand the hook's slope a little.

### Supplies

- Solder paste, type 4 or 5
- Fine solder, flux and solder braid
- Double-sided tape, about 0.06 mm (3M 467MP)
- Clear flexible glue (B-7000)
- Black electrical tape, 0.18 mm (3M Super 33+)
- Heat-resistant tape
- Isopropyl alcohol wipes
- 22 mm quick-release band, with 1.5 mm bars and 0.8 mm tips
- Four spring contact pins, for the cable's clip

### Tools

- Stencil and its printed holder
- Hot plate or hot air, and a flat metal plate
- Fine-tipped iron
- Tweezers, metal and plastic
- Magnifier or microscope
- Multimeter
- Bench supply with a current limit
- Programming probe (STLINK-V3MINIE)
- Eye protection and ventilation

## Solder

### The parts

> **Unreviewed draft.** Have someone who knows lithium battery charging check the circuit before you order or build it.

Wear eye protection, ventilate the room, and wash your hands after handling paste.

### Line up the board and stencil

1. Wipe off any dust. Push the board against the two springs and lower it in, gold points up.
2. Run a fingertip across the edge. If the board sits lower than the holder, put a strip of paper under it.
3. Drop the sheet's two holes over the posts. They're 1 mm loose on purpose.
4. Nudge the sheet until gold fills every opening, starting with the GPS receiver's 53 dots.
5. Tape down the back edge, then lift the front edge, lower it and check again.

**Keep the GPS receiver dry.** Heat it within 7 days of opening its sealed bag, or bake it first as the label says.

### Spread the paste

1. Put a line of paste across the sheet, behind the openings.
2. Slant a flat blade and pull it toward you once, pressing evenly.
3. Lift the front edge and let the sheet swing up on its tape.
4. Check the receiver's 53 dots. If any are smeared or touching, wipe everything clean with alcohol and start again.
5. Push the board up through the hole under the holder, and pick it up by its edges.
6. Lay it on a flat metal plate, and tape down the bare upper part so it doesn't curl.

### Place the tiny parts

1. Open one packet at a time. **The values look identical**, so go by the label.
2. Measure one with the meter.
3. Place them on the yellow spots, either way round, resistors dark side up.
4. Put away the extras. Throw away any part you aren't sure of.

Leave C30 and C31 empty.

### Place the small chips

1. Line up the dot, notch or bevel on each chip with the red dot, which is pin 1. Only the crystal, Y1, works either way round.
2. Don't slide a chip once it's in the paste. Lift it and try again.

### Place the big parts

1. Match the red dots again.
2. Line up the receiver and controller with their white corner marks, then lower each part straight down.
3. Check that every part sits flat on its paste, and that C30 and C31 are empty.

### Heat the board

1. Keep the board taped flat.
2. Follow the paste maker's temperature chart. Leaded paste melts at about 183 °C, and common lead-free paste at about 217 °C.
3. Warm up slowly, pass the melting point only briefly, and never go above 260 °C.
4. Don't touch the board until the solder is solid again.

> **No motor and no battery yet.** The motor isn't made for the hot plate, and a battery must never be heated.

### Look for bridges and gaps

1. Add flux, lay solder braid on the bridge and touch it with the iron.
2. Look for contacts with no shine, and for parts standing on one end.
3. With the power off, check that these pairs don't beep as joined: + and −, 3V1 and GND, and the power and ground contacts on the back.
4. Clean off the flux with alcohol and a soft brush, never in an ultrasonic bath.

### Test it without the battery

1. Set the supply to 3.7 V with a 50 mA limit. Clip it to + and −, the right way round.
2. Check that 3V1 reads about 3.1 V against GND.
3. Load the firmware with the probe on DIO, CLK, RST, 3V1 and GND.
4. Raise the limit to 150 mA and switch the GPS on. 3V1 should stay near 3.1 V.
5. Test the charger with a dummy load. It must stay at or below 35 mA and stop at 4.2 V.

> **Stop if anything fails or gets hot.** Have someone qualified check the charging results before you connect a battery.

### Solder the antenna strip

1. Bend it to match the slot in the case. Leave it long, because you trim it later to tune it.
2. Put a little solder on the pad at the right edge and on the strip's end.
3. Stand the strip on the pad, touch both with the iron, and hold it still until the solder sets.
4. Put a little solder on the + and − battery pads too.
5. Power the board from the bench supply outdoors, and wait for a position.

### Fit the motor

1. Peel the motor's tape and stick it inside the white ring, wires toward the two small pads. Don't let it touch the charger.
2. Trim the two wires, and strip about 1 mm.
3. Solder the plus wire to +, then the other to −. The motor's data sheet shows which is which.
4. Power the board from the bench supply and run the motor from the firmware.

## Assemble

### Set the screen in the frame

1. Put a thin line of glue on the ledges inside the frame.
2. Feed the ribbon through from the front.
3. Lower the screen in evenly. Press near the edges, never on one corner.

### Stick on the cover strip

1. Wipe the step below the picture clean.
2. Line up the strip's narrow edge with the step.
3. Press lightly, because there is bare glass under it.

### Get the battery's wires ready

1. Find plus and minus with a meter. Don't trust the wire colors.
2. Trim one wire to about 20 mm, then the other.
3. Cover each bare end with tape as soon as it's cut.

### Lay the battery in

1. Turn the watch face down on a soft cloth.
2. Stick the battery behind the screen with thin tape, wires toward the ribbon.
3. Lay its protection board flat in front of the ribbon, wrapped in heat-resistant tape.
4. Press gently, only on its flat face.

### Solder the battery wires

1. Unplug everything. Stand the board beside the case, with heat-resistant tape over the battery.
2. Check plus and minus again with the meter, and keep the other wire's end taped.
3. Solder − first, then +. Come in from above and keep the iron off the motor, which sits only 0.2 mm from the − pad.

> **Never heat, bend or pierce the battery.** Do the first charge off your wrist, on a surface that won't burn, and stay with it.

### Close the back

1. Slide the ribbon fully into its connector and close the lock bar.
2. Test the screen, a position outdoors and one full charge.
3. Glue the board down like a lid, with the antenna in its slot. Hold it with tape for a day.

### Fit the band

1. Put the bar's plain tip in its hole.
2. Slide the small lever in, line up the other tip, and let go.
3. Tug each side hard before you wear it.

### Attach the cable

1. Wipe the sweat off the contacts.
2. Hook the clip's stiff side into the notch on the left, seen from the front.
3. Press the other side until its thin hook snaps in. It fits only one way round.
4. To take it off, squeeze the lever beside the thin hook.

### Look after it

1. Take the watch off to charge it.
2. Keep it out of water, because the case has no tested seal.

> **If the back lifts or bulges, stop using it and don't charge it.**
