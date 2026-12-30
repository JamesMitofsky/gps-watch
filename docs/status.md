# Status

Last updated 2026-12-30. The current board is rev B, and **neither it nor the stencil should be ordered yet**.

## Problems found in rev B

- **Battery protection may trip as GPS starts.** The cutoff is about 125 mA typically and 70 to 100 mA in the worst case, while the receiver can briefly draw up to 100 mA.
- **The charger allows charging up to 60 °C.** The proposal below uses one that stops at 45 °C.
- **The first program can't be relied on to load over USB.** The controller ignores BOOT0 at its factory setting, so an SWD probe is required.
- **Four layers at 0.4 mm is hard to buy.** JLCPCB's order form starts at 0.6 mm for four layers, but offers 0.4 mm with two.

## Proposed rev C (not agreed)

Nothing has been drawn yet, and a two-layer layout hasn't been attempted.

- Two layers instead of four.
- A battery with its own protection board, which removes U3, Q1, R2, R3 and C13.
- One regulator, with the receiver put in software standby. This removes U7 and C27 and costs about 18 µA. RESET_N and EXTINT must be wired.
- A BQ21040 charger, which has visible legs and stops at 45 °C. It is 1.45 mm tall, so it must sit clear of the screen ribbon.
- No R6 or TP6.
- ST's built-in USB loader for updates after the first program, instead of a custom one.

A new board layout also means changing the stencil and its holder.

## Untested

- **Antenna.** It sits beside the screen, the battery and the wrist, all of which weaken the signal. Try a mock-up before anything else.
- **Case.** It hasn't been printed. The strap is estimated to hold about 13 kg with a typical print and 10 kg with a poor one.
- **Magnetic cable.** It exists only as a design. The magnets are calculated to pull 1.3 to 1.9 times as hard as the pins push.
- **Stencil holder.** It hasn't been printed. The stencil's two 4 mm holes match its posts, so change both together.
