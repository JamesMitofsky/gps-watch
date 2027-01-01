# 3D models

The CAD models of the watch and of the stencil holder. Nobody has built or tested either one, so have someone qualified check the design before you make or wear anything from these files.

| Path | Contents |
|---|---|
| `watch/watch.step` | The whole watch, for any CAD program |
| `watch/*.part.txt`, `watch/main.asm.txt` | The same model as editable text, in Partdown |
| `watch/face_text.svg.txt` | The words on the watch face as shapes, set in Plantin MT Pro Regular. It's an SVG, and the studio model uses it too. To show other words, export their shapes on a computer that has the font. Don't add the font itself |
| `watch/strap_pull*.test.txt`, `*.stress.txt` | The three 10 kg strap tests and their simulated results |
| `stencil-holder/` | The stencil holder, as STEP and as Partdown |
| `web/` | Small copies that the dashboard draws, made by `to-glb.mjs` |

Partdown is the text format of Claude's 3D Builds artifacts. To change a model, edit the text there or give the files to Claude. Without it, edit the STEP file instead. Only 3D Builds can rerun the strap tests.

After changing a model, export its STEP file and its built `.json` from 3D Builds, then remake the copies from this folder:

```sh
node to-glb.mjs model <watch.json> watch web/watch.glb
node to-glb.mjs model <holder.json> stencil-holder web/stencil-holder.glb
node to-glb.mjs strap-tests watch web/strap-tests.glb
```

The case and holder to print are separate files, in [`../case`](../case) and [`../stencil`](../stencil), so replace those too.
