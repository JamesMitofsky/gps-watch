# GPS Watch

Hardware for a thin GPS watch. Read `docs/spec.md`, `docs/decisions.md` and `docs/status.md` before changing or recommending anything.

## Rules

- This repo is public. Never commit credentials, personal details, private conversations, or costs and quotes. Costs live in the private `gps-watch-egregore-memory` repo.
- It covers the GPS watch only. A separate Bluetooth version exists, and its designs don't belong here.
- Treat entries in `docs/decisions.md` as settled. If a task conflicts with one, say so and ask before going against it.
- Treat the rev C section of `docs/status.md` as a proposal until it is agreed.
- Don't tell anyone to order the rev B board or stencil while `docs/status.md` says to hold.
- Nothing has been built. Label numbers as calculated, estimated or measured.

## Keeping shared context

More than one person works here, each with their own Claude, and chats don't carry over between them. Before ending a session:

- Add any decision a person made to `docs/decisions.md`, with its reason. Record only what a person actually decided.
- Update `docs/status.md` when a problem is found, fixed or tested.
- Update `docs/spec.md` when the design itself changes. It is the master copy of the spec.

If this repo was opened through Egregore, put handoffs, questions and work in progress in its private `memory/`. Settled design decisions still go in `docs/decisions.md`, so there is one place to look.

## Files that must change together

- The board outline is 32 x 34.65 mm and is also the back of the case, so a change affects `hardware/case`.
- Pad positions drive the stencil openings, and the stencil's two 4 mm holes match the posts on its holder.
- After editing the KiCad files, run its design rule check, then regenerate the factory files and the PDFs in `hardware/board/docs`.
