# Dashboard

A small site with the watch and board models, a build guide, a gallery, the open items and the costs. It's a [SvelteKit](https://svelte.dev/docs/kit) app that reads the design from the rest of this repo, so a commit to `hardware/` or `docs/` is all it takes to update it.

| On the page | Read from |
| --- | --- |
| Open items, and the date on the front page | `docs/status.md` |
| Case size | `docs/spec.md` |
| Board model, board size and watch revision | `hardware/board/kicad/watch_gps.kicad_pcb` |
| Part names | `hardware/board/docs/parts-list.csv` |
| Watch model and strap tests | `hardware/models/web`, plus the board file |
| Build guide | `docs/build-guide.md`, the board file and `hardware/models/web` |
| Gallery | `hardware/studio` |
| Costs | `docs/costs.md` |

Part heights aren't in the board file, so they are listed in `src/lib/server/kicad.ts`.

## Run it

You need Node 22.17 or later and [pnpm](https://pnpm.io/installation). From the top of the repo:

```sh
pnpm install
pnpm dev
```

`pnpm test` also checks that the spec, the parts list, the board file, the build guide and the 3D models agree with each other. If the price sheet's totals don't add up, the build stops, so the live site keeps its last good version.

## Hosting

[Vercel](https://vercel.com/docs/git) builds this page from GitHub, and every push to `main` replaces the live version. Its project uses `apps/dashboard` as the root directory.

To preview a pull request, comment `/deploy` on it. A reply brings the link about a minute later, showing the change merged into `main`. Comment again after a new push. Anyone with write access to this repo can ask for one, without a Vercel account.
