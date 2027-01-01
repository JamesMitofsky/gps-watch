# GPS Watch

Live dashboard: https://gps-watch.vercel.app/

Hardware for a thin watch that works out its own location by GPS. It has no Bluetooth or Wi-Fi, and it charges and transfers data through a clip-on cable. A small motor makes it vibrate.

**This is an unbuilt draft, so don't order from it yet.** Nothing here has been made or measured. The battery circuit in particular needs a qualified engineer's check before anyone wears the watch. [docs/status.md](docs/status.md) lists what is holding up the order.

| Path | Contents |
|---|---|
| [`hardware/board`](hardware/board) | Circuit board rev D: KiCad source, schematic, parts list and factory files |
| [`hardware/case`](hardware/case) | 3D-printed case: STEP, STL and print settings |
| [`hardware/stencil`](hardware/stencil) | Solder paste stencil and its printed holder |
| [`hardware/models`](hardware/models) | CAD models of the watch and stencil holder, and the strap tests |
| [`hardware/studio`](hardware/studio) | Studio model and pictures |
| [`apps/dashboard`](apps/dashboard) | The dashboard site: models, build guide, open items and costs, made with SvelteKit |
| [`docs/spec.md`](docs/spec.md) | The technical spec: size, parts, wiring, firmware and tests |
| [`docs/build-guide.md`](docs/build-guide.md) | How to prepare, solder and assemble one |
| [`docs/decisions.md`](docs/decisions.md) | What has been decided, and why |
| [`docs/costs.md`](docs/costs.md) | What five watches cost, shop by shop |
| [`docs/status.md`](docs/status.md) | Known problems, open items and untested claims |
| [`CLAUDE.md`](CLAUDE.md) | Instructions for Claude sessions working in this repo |

## Dashboard

The dashboard has the current models, the build guide, the open items and the costs. Every push to `main` updates it.

To preview a pull request, comment `/deploy` on it. A reply brings the link about a minute later. Pull requests don't build by themselves, so comment again after a new push. You need write access to this repo, but not a Vercel account.

This is a [pnpm](https://pnpm.io/installation) monorepo. `apps/dashboard`, `docs` and `hardware` are its packages, and the dashboard reads the design straight from the other two. To run it yourself:

```sh
pnpm install
pnpm dev
```

## 3D models

- [Watch, with its case, board and cable](https://gps-watch.vercel.app/watch)
- [Build guide, with the soldering steps and stencil holder](https://gps-watch.vercel.app/build)
- [Studio model and pictures](https://gps-watch.vercel.app/gallery)
