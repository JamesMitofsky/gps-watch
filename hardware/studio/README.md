# Studio model

The watch on a woven band, for pictures. It is a concept, so its colors and band aren't part of the spec.

| Path | Contents |
|---|---|
| `web/` | The model and textures on the dashboard's Gallery page |
| `stills/` | Finished pictures |
| `scripts/` | Python that makes both, using CadQuery and Blender |

`scripts/cad.py` makes the shapes, `tex.py` and `face_time.py` the textures, `shot.py` and `still.py` the pictures, and `web.py` the web model. Run them from `scripts/`. `face_time.py` draws the time from the Plantin shapes in `../models/watch/face_text.svg.txt`. Then, from this folder:

```sh
node ../models/to-glb.mjs studio <watch.js> web/studio.glb
```
