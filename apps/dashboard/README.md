# Dashboard

One page with the current watch model, board model and price sheet. It's a [SvelteKit](https://svelte.dev/docs/kit) app that reads the design from the rest of this repo, so a commit to `hardware/` or `docs/` is all it takes to update it.

| On the page | Read from |
| --- | --- |
| Status paragraph and number of open items | `docs/status.md` |
| Case size | `docs/spec.md` |
| Board model, size and revision | `hardware/board/kicad/watch_gps.kicad_pcb` |
| Part names | `hardware/board/docs/parts-list.csv` |
| Watch case | `hardware/case/watch-gps-case.stl` |
| Prices | A private file outside this repo |

The screen, battery, magnets, antenna and cover strip have no files here, so they are plain blocks placed by hand in `src/lib/models/assembly.ts`. Part heights aren't in the board file either, so they are listed in `src/lib/server/kicad.ts`.

## Run it

You need Node 22.17 or later and [pnpm](https://pnpm.io/installation). From the top of the repo:

```sh
pnpm install
pnpm dev
```

`pnpm test` also checks that the spec, the parts list, the board file and the drawn parts agree with each other.

## Prices

Prices are private and this repo is public, so the page hides them until you point it at your own copy of the price sheet:

1. Clone `gps-watch-egregore-memory` next to this repo.
2. In `apps/dashboard`, copy `.env.example` to `.env`, and change the path if yours is different.
3. Restart `pnpm dev`.

The file is read each time the page opens and never during a build, so prices can't end up in the build output. If its totals don't add up, the page says so instead of showing them.

## Hosting

[Vercel](https://vercel.com/docs/git) builds this page from GitHub, and every push to `main` replaces the live version. Its project uses `apps/dashboard` as the root directory.

Every pull request gets a preview too, and each push to it builds a new one. Vercel comments on the pull request with the link, and nobody needs a Vercel account to get one or open it. Pull requests from forks wait for the owner's approval. If a branch is older than the dashboard, press **Update branch** on its pull request first.

**Anyone can open the live page and the previews, so never set `PRICE_SHEET` or upload prices there** unless they are behind a login first.
