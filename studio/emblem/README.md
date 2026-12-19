# The Celeste emblem

A blue capybara in profile inside the four corners of a face scanner. Its outlines live in the code
in one coordinate space, 1254 × 1254, and everything else is made from them. The finished set is in
[`../../brand/emblem/`](../../brand/emblem/), with an overview in `catalogue.png`.

- `make_celeste.py` writes the whole catalogue: app icons from 16 to 1024 px (a bolder drawing below
  48 px), round icons, avatars, marks without a tile, logos with the word, ICO files,
  `geometry.json` and `catalogue.png`.
- `make_android_icon.py` writes the Android adaptive launcher icon as two vector layers. Standard
  library only.

| Module              | What it does                                                         |
| ------------------- | -------------------------------------------------------------------- |
| `celeste/art.py`    | The outlines                                                         |
| `celeste/geom.py`   | SVG path parsing, strokes, boolean operations, writing paths back    |
| `celeste/compose.py`| Parts with their gaps, the themes `main`, `blue`, `dark`, the layouts |
| `celeste/logo.py`   | The emblem with the word                                             |
| `celeste/render.py` | SVG to PNG                                                           |
| `celeste/build.py`  | Writes the catalogue                                                 |

```powershell
python make_celeste.py "$env:TEMP\celeste-emblem"     # try it in another folder first
python make_celeste.py                                # overwrites brand/emblem/
python make_android_icon.py <folder>
```
