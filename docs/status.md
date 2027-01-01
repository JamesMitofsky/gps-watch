# Status

Last updated 2027-01-01. The current board is rev D. It has passed the computer checks, but nobody has built or reviewed it, so **don't order the board or stencil yet**. Rev A, rev B and rev C must never be ordered.

## What rev D changed

| Change | Why |
| --- | --- |
| Vibration motor M1, with its switch Q2, spike guard D3, and R9 and C32 | So the watch can buzz. It runs from controller pin 28 |
| No magnets. The cable clips on | The motor takes their place, and its maker says to keep it away from magnets |
| The charger U2 moved up, to just below the battery | The motor takes its old place too |
| The case is 3.9 mm thick instead of 3.7 mm | The motor is 2.1 mm tall. The extra depth also leaves 0.45 mm for the battery to swell |

Checked by computer: 0 layout errors, 0 missing connections, all 180 connections match the circuit drawing, and all 200 stencil openings are above the 0.66 area ratio for clean paste release. The 3D model has no overlaps.

## Open items

Settle these before ordering the board, case or cable clip. Antenna tuning is the exception, because it needs the finished watch.

| Item | To settle it |
| --- | --- |
| Battery circuit | Review by someone experienced with lithium battery charging |
| Battery's protection board | The case leaves 25.4 mm between its ledges for the 25 mm cell, so the protection board can't stay on the end of the cell. The model lays it below the cell, in front of the ribbon, in a space about 14 × 3.6 × 1 mm. Ask the seller for its size, for leads that reach, and for the side the leads come from. If it doesn't fit, the left ledge has to be cut back and the strap tested again |
| Motor strength | The estimate is close to the weakest buzz a wrist can feel. Tape a real motor to something that weighs about 30 g, run it at 3 V on a wrist, and decide before ordering anything else |
| Motor and charger fit | The model leaves about 0.14 mm between the motor and the charger, 0.1 mm from the motor to the case wall, and 0.2 mm from the charger to the battery and from the motor to the − battery pad. Measure real parts first |
| Cable clip | The model shows its shape only, so draw the holes for the four pins and the wires before printing it. Then print one with a case. Check that it snaps on and off without cracking, that all four pins touch, and that it doesn't press on the screen |
| Battery's peak current | One seller rates this cell at 70 mA, but the receiver can briefly draw up to 100 mA as it starts. Ask for the pulse rating, then measure |
| Charging current | R1 is 17.4 kΩ, but TI recommends 0.675 to 10.8 kΩ. The data sheet covers currents down to 10 mA, so it should work with less accuracy. Measure it |
| GPS reception | Test a mock-up with real parts on a wrist, before anything else |
| Antenna tuning | Compare the receiver’s own signal readings while trimming the strip. That will probably do, so a network analyzer that covers 1,575 MHz is optional |
| Charger height | The BQ21040 is up to 1.45 mm tall. The model leaves more than 0.5 mm to the ribbon, but the battery is right beside it, so check with real parts |
| Controller by the case wall | The model leaves 0.18 mm between them, and a print can be off by up to 0.3 mm. Try a printed case, and file the wall if they touch |
| USB lead | Check that the Adafruit cable carries data before cutting it, because its page doesn't say |
| Screen ribbon | Try the 0.75 mm fold on a real screen, and confirm contact 1 and the contact side |
| Screen power | Measure at 1 Hz: 1 mA instead of 40 µA would cut battery life to 2–3 days |
| Battery size | Get a data sheet, then measure a real cell: 2.65 mm is available, swelling included |
| Case fit | Print samples, then test the fit and strap strength |
| Sweat on the contacts | Test with salt water |
| Stencil accuracy | Print the holder and check how accurately it lines the stencil up with the board. The stencil’s two 4 mm holes match its posts, so change both together |
| Stock | Receiver and first-choice controller were out of stock in December 2026. For the 64 KB controller, check that the firmware fits |

## Open questions

- Which license does the firmware need to draw the face in Plantin? [Adobe's](https://helpx.adobe.com/fonts/using/font-licensing.html) covers pictures, but not building the font into an app. Other uses are licensed by the font's maker, Monotype
- Is there already a standard connector for power and data that the cable could use?
