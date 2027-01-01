# GPS Watch

Hardware for a thin GPS watch. Read `docs/spec.md`, `docs/decisions.md` and `docs/status.md` before changing or recommending anything.

## Rules

- This repo is public. Never commit credentials, personal details or private conversations.
- Costs are public. Keep them in `docs/costs.md`, and never in the spec.
- It covers the GPS watch only. A separate Bluetooth version exists, and its designs don't belong here.
- Treat entries in `docs/decisions.md` as settled. If a task conflicts with one, say so and ask before going against it.
- Rev D is the current watch and board. Never suggest ordering rev A, rev B or rev C.
- Don't tell anyone to order the rev D board or stencil while `docs/status.md` says to hold.
- Nothing has been built. Label numbers as calculated, estimated or measured.

## Dashboard

`apps/dashboard` draws its models and figures from `docs/` and `hardware/`. After changing the spec, the status page, the build guide, the costs, the parts list, the board, the case or the 3D models, run `pnpm test` at the top of the repo. It fails if they stop agreeing, or if the dashboard can no longer read them.

Its Costs page comes from `docs/costs.md`, its Open items page from `docs/status.md`, and its Build guide from `docs/build-guide.md`. The guide's steps are matched by position to the scenes in `src/lib/models/guide`, so add, remove or move both together. The build fails if the price sheet's totals don't add up. Every push to `main` puts the site live on Vercel.

Pull requests don't build by themselves. Commenting `/deploy` on an open one triggers a preview deploy of it merged into `main`, and a reply brings the link about a minute later. The comment must start with `/deploy` and come from someone with write access. Comment again after a new push. Builds are limited, so ask for one when there is something to look at, not after every push. Some Claude sessions have the command altered when they post it, so if no reply comes, check the posted comment and ask a person to post it.

Keep the site's own copy to labels and data, with no intro or explanatory text. Links that leave the site go through `OutsideLink.svelte`, so they open in a new tab. Its menu is the `PAGES` list in `PageHeader.svelte`. Open items is only in the menu when the address has `?dev`.

## Keeping shared context

More than one person works here, each with their own Claude, and chats don't carry over between them. Before ending a session:

- Add any decision a person made to `docs/decisions.md`, with its reason. Record only what a person actually decided.
- Update `docs/status.md` when a problem is found, fixed or tested.
- Update `docs/spec.md` when the design itself changes. It is the master copy of the spec.

If this repo was opened through Egregore, put handoffs, questions and work in progress in its private `memory/`. Settled design decisions still go in `docs/decisions.md`, so there is one place to look.

## Files that must change together

- The watch and its board share one revision, so never give one a new revision without the other. The board, schematic, `hardware/case/PRINT-SETTINGS.txt` and spec all state it, and `pnpm test` fails if they differ.
- The board outline is 32 x 34.65 mm and is also the back of the case, so a change affects `hardware/case`.
- Pad positions drive the stencil openings, and the stencil's two 4 mm holes match the posts on its holder.
- The CAD models in `hardware/models` hold the case, the holder and simplified copies of the bought parts. After changing one, follow its README to remake the STEP file, the web copies and the printable files.
- After editing the KiCad files, run its design rule check, then regenerate the factory files and the PDFs in `hardware/board/docs`.
