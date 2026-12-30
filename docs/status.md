# Status

Last updated 2026-12-30. The current board is rev C. It has passed the computer checks, but nobody has built or reviewed it, so **don't order the board or stencil yet**. Rev A and rev B must never be ordered.

## What rev C fixed

| Problem in rev B | In rev C |
| --- | --- |
| Four layers at 0.4 mm was hard to buy | Two layers. JLCPCB's order form offers 0.4 mm with two |
| The protection could trip as the GPS started | The battery brings its own protection board, so U3, Q1, R2, R3 and C13 are gone |
| The charger allowed charging up to 60 °C | The BQ21040 stops at 45 °C, and its legs are visible after soldering |
| Two supplies | One supply. The receiver sleeps in software standby, which costs about 18 µA. U7 and C27 are gone |
| The first program can't be relied on to load over USB | An SWD probe is required, so BOOT0's R6 and TP6 are gone |

Checked by computer: 0 layout errors, 0 missing connections, all 168 connections match the circuit drawing, and all 191 stencil openings are above the 0.66 area ratio for clean paste release.

## Open items

Settle these before ordering the board, case or cable plug. Antenna tuning is the exception, because it needs the finished watch.

| Item | To settle it |
| --- | --- |
| Battery circuit | Review by someone experienced with lithium battery charging |
| Battery's protection board | Ask the seller for its size, wire side and cut-off currents. The watch has about 30 mm of length for the 25 mm cell and its board |
| Battery's peak current | One seller rates this cell at 70 mA, but the receiver can briefly draw up to 100 mA as it starts. Ask for the pulse rating, then measure |
| Charging current | R1 is 17.4 kΩ, but TI recommends 0.675 to 10.8 kΩ. The data sheet covers currents down to 10 mA, so it should work with less accuracy. Measure it |
| Magnet pull through the board | JLCPCB offers the 0.4 mm board. Compare the real pull with the calculated 320 to 460 g |
| GPS reception | Test a mock-up with real parts on a wrist, before anything else |
| Antenna tuning | Compare the receiver’s own signal readings while trimming the strip. That will probably do, so a network analyzer that covers 1,575 MHz is optional |
| Charger height | The BQ21040 is up to 1.45 mm tall. The model leaves 0.3 mm to the ribbon and to the support sheet, so check with real parts |
| USB lead | Check that the Adafruit cable carries data before cutting it, because its page doesn't say |
| Screen ribbon | Try the 0.75 mm fold on a real screen, and confirm contact 1 and the contact side |
| Screen power | Measure at 1 Hz: 1 mA instead of 40 µA would cut battery life to 2–3 days |
| Battery size | Get a data sheet, then measure a real cell: 2.45 mm is available, swelling included |
| Magnet grip | Weigh a real pair through a 0.4 mm board |
| Case fit | Print samples, then test the fit and strap strength |
| Sweat on the contacts | Test with salt water |
| Stencil accuracy | Print the holder and check how accurately it lines the stencil up with the board. The stencil’s two 4 mm holes match its posts, so change both together |
| Stock | Receiver and first-choice controller were out of stock in December 2026. For the 64 KB controller, check that the firmware fits |

## Open questions

- Is there already a standard connector for power and data that the magnetic cable could use?
