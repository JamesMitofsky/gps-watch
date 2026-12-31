# GPS Watch

Live dashboard: https://gps-watch.vercel.app/

Hardware for a thin watch that works out its own location by GPS. It has no Bluetooth or Wi-Fi, and it charges and transfers data through a magnetic cable.

**This is an unbuilt draft, so don't order from it yet.** Nothing here has been made or measured. The battery circuit in particular needs a qualified engineer's check before anyone wears the watch. [docs/status.md](docs/status.md) lists what is holding up the order.

| Path | Contents |
|---|---|
| [`hardware/board`](hardware/board) | Circuit board rev C: KiCad source, schematic, parts list and factory files |
| [`hardware/case`](hardware/case) | 3D-printed case: STEP, STL and print settings |
| [`hardware/stencil`](hardware/stencil) | Solder paste stencil and its printed holder |
| [`apps/dashboard`](apps/dashboard) | The dashboard site: current models, open items and costs, made with SvelteKit |
| [`docs/spec.md`](docs/spec.md) | The technical spec: size, parts, wiring, firmware and tests |
| [`docs/decisions.md`](docs/decisions.md) | What has been decided, and why |
| [`docs/costs.md`](docs/costs.md) | What five watches cost, shop by shop |
| [`docs/status.md`](docs/status.md) | Known problems, open items and untested claims |
| [`CLAUDE.md`](CLAUDE.md) | Instructions for Claude sessions working in this repo |

## Dashboard

The dashboard has the current models, the open items and the costs. Every push to `main` updates it.

To preview a pull request, comment `/deploy` on it. A reply brings the link about a minute later. Pull requests don't build by themselves, so comment again after a new push. You need write access to this repo, but not a Vercel account.

This is a [pnpm](https://pnpm.io/installation) monorepo. `apps/dashboard`, `docs` and `hardware` are its packages, and the dashboard reads the design straight from the other two. To run it yourself:

```sh
pnpm install
pnpm dev
```

## 3D models

These open in a browser:

- [Watch, with its case, board and cable](https://claude.ai/artifact/DpW8avU4WHghQcAPr8cBSW)
- [Circuit board, with soldering steps](https://claude.ai/artifact/3dsutbDYi6neSD8p5vm6CE)
- [Steel stencil holder](https://claude.ai/artifact/7v3nECcvkz7xQ1E1Av2i9w)
