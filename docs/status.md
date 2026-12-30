# Status

Last updated 2026-12-30. The current board is rev B, and **neither it nor the stencil should be ordered yet**.

## Problems found in rev B

- **Battery protection may trip as GPS starts.** The cutoff is about 125 mA typically and 70 to 100 mA in the worst case, while the receiver can briefly draw up to 100 mA.
- **The charger allows charging up to 60 °C.** The proposal below uses one that stops at 45 °C.
- **Loading the first program over USB is untested.** The controller ignores BOOT0 at its factory setting, but ST documents that a blank one starts its built-in USB loader at power-on ([RM0503](https://www.st.com/resource/en/reference_manual/rm0503-stm32u0-series-advanced-armbased-32bit-mcus-stmicroelectronics.pdf), section 2.5.4). Loader V13.0 can crash if a blank controller is reset, and then needs a full power cycle ([AN2606](https://www.st.com/resource/en/application_note/an2606-stm32-microcontroller-system-memory-boot-mode-stmicroelectronics.pdf), section 95.3). Use an SWD probe on TP1 to TP5 for the first program, and to recover from one that can't restart the loader.
- **Four layers at 0.4 mm is hard to buy.** JLCPCB's order form starts at 0.6 mm for four layers, but offers 0.4 mm with two.

## Proposed rev C (not agreed)

Nothing has been drawn yet, and a two-layer layout hasn't been attempted.

- Two layers instead of four.
- A battery with its own protection board, which removes U3, Q1, R2, R3 and C13.
- One regulator, with the receiver put in software standby. This removes U7 and C27 and costs about 18 µA. RESET_N and EXTINT must be wired.
- A BQ21040 charger, which has visible legs and stops at 45 °C. It is 1.45 mm tall, so it must sit clear of the screen ribbon.
- No R6 or BOOT0 pad. Keep the SWD signals for the first program and for recovery: SWDIO, SWDCLK, NRESET, 3.1 V and ground.
- Space the SWD pads to fit a [6-pin probe clip](https://www.adafruit.com/product/5433): one row of six, 2.54 mm apart and about 1.3 mm across, along the same board edge. Rev B's are 1.4 mm apart, so the clip doesn't fit. Make the sixth pad a second ground or leave it unconnected, and mark pin 1. The row needs about 14 mm, and rev B has about 17.9 mm there between the magnets and the controller. Check that the clip's body clears nearby parts.
- ST's built-in USB loader for updates after the first program, instead of a custom one.
- Keep the receiver from blocking that loader. Its output goes to PA3, which the loader also listens to as a serial port, and with one regulator the receiver stays powered. Its messages could make the loader choose serial over USB. Move the signal to a pin the loader doesn't use, or hold the receiver in reset while the loader starts.

A new board layout also means changing the stencil and its holder.

## Open items

Settle these before ordering the board, case or cable plug. Antenna tuning is the exception, because it needs the finished watch.

| Item | To settle it |
| --- | --- |
| Battery circuit | Review by someone experienced with lithium battery charging. Check that the GPS start-up draw, up to 100 mA, can’t trip the protection |
| Charging above 45 °C | The charger still allows it up to 60 °C, so decide whether to add a cut-off |
| Board thickness | 0.4 mm at PCBWay, or 0.6 mm at JLCPCB with a thicker watch and weaker magnet grip. JLCPCB offers 0.4 mm only with two layers, as in rev C |
| GPS reception | Test a mock-up with real parts on a wrist, before anything else |
| Antenna tuning | Compare the receiver’s own signal readings while trimming the strip. That will probably do, so a network analyzer that covers 1,575 MHz is optional |
| Protection transistors | Check the pin order of Q1 against its data sheet |
| Screen ribbon | Try the 0.75 mm fold on a real screen, and confirm contact 1 and the contact side |
| Screen power | Measure at 1 Hz: 1 mA instead of 40 µA would cut battery life to 2–3 days |
| Battery size | Get a data sheet, then measure a real cell: 2.45 mm is available, swelling included |
| Magnet grip | Weigh a real pair through a 0.4 mm board |
| Case fit | Print samples, then test the fit and strap strength |
| Sweat on the contacts | Test with salt water |
| Stencil accuracy | Print the holder and check how accurately it lines the stencil up with the board. The stencil’s two 4 mm holes match its posts, so change both together |
| First program over USB | Try it on a blank STM32U073 or STM32U083, such as a Nucleo-U083RC with its flash erased and then power-cycled. Until it works, plan on SWD |
| Stock | Receiver and first-choice controller were out of stock in December 2026. For the 64 KB controller, check that the firmware fits |

## Open questions

- Is there already a standard connector for power and data that the magnetic cable could use?
