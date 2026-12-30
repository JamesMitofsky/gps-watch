# GPS Watch

Hardware for a thin watch that works out its own location by GPS. It has no Bluetooth or Wi-Fi, and it charges and transfers data through a magnetic cable.

**This is an unbuilt draft, so don't order from it yet.** Nothing here has been made or measured. The battery circuit in particular needs a qualified engineer's check before anyone wears the watch. [docs/status.md](docs/status.md) lists what is holding up the order.

| Path | Contents |
|---|---|
| [`hardware/board`](hardware/board) | Circuit board rev B: KiCad source, schematic, parts list and factory files |
| [`hardware/case`](hardware/case) | 3D-printed case: STEP, STL and print settings |
| [`hardware/stencil`](hardware/stencil) | Solder paste stencil and its printed holder |
| [`docs/decisions.md`](docs/decisions.md) | What has been decided, and why |
| [`docs/status.md`](docs/status.md) | Known problems, open proposals and untested claims |
| [`CLAUDE.md`](CLAUDE.md) | Instructions for Claude sessions working in this repo |

## At a glance

| | |
|---|---|
| Case | 32.4 x 35.15 x 3.7 mm, printed PA12 nylon |
| Screen | Midas MDTR0154A reflective LCD |
| Battery | 70 mAh, LP222025 |
| GPS receiver | u-blox MIA-M10Q |
| Controller | STM32U073KCU6 |
| Board | 32 x 34.65 mm, 4 layers, 0.4 mm; it is also the back of the watch |
| Band | Removable, on quick-release spring bars |
