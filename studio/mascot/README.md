# The Celeste mascot: a toy capybara in 3D

A toy blue capybara in the colours of the emblem, with a white collar where the emblem has its white
stripe. The model is built entirely by code.

- `make_mascot.py` (Blender 5.2): the model, the `.blend` file, exports and renders. Arguments after
  `--`: the output folder (by default `mascot/` of `CELESTE_MEDIA`) and `preview`, one rough picture in
  under a minute.
  - `mascot/model.py`: the body from simple solids, a voxel remesh and smoothing; ears, eyes, nostrils,
    mouth and collar are placed on the surface by rays; the fur colours are vertex colours, so glTF and
    FBX carry them.
  - `mascot/scene.py`: three soft lights, a shadow-catching floor, cameras around the mascot, Cycles.
- `finish.py` (Pillow, ffmpeg): crops the renders, puts them on transparent, white and navy
  backgrounds, joins the turntable into a video and a GIF.

```powershell
$blender = "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"
$out = "$HOME\Celeste-Media\mascot"
& $blender -b -P make_mascot.py -- $out preview
& $blender -b -P make_mascot.py -- $out
python finish.py $out
```

A full run takes about 50 minutes on 22 cores. The light part of the result is in
[`../../brand/mascot/`](../../brand/mascot/).
