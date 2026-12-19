# 3D elements of the film (Blender 5.2)

Every model is built by code, so it can be changed and rebuilt. Results go to `3d/<element>/` of the
working folder (`CELESTE_VIDEO`) and never enter git.

## The studio (`yt3d/studio.py`)

- Reflections come from Blender's own `studio.exr` (CC0, Poly Haven); nothing to download.
- A warm key softbox, a cold rim light (`#8FD8FF`) that draws the fur, a fill and a top light. The
  floor only catches shadows, so a render lies on any background of the film.
- Cameras with depth of field, Cycles on the processor, OpenImageDenoise, AgX.

## The capybara (`yt3d/capybara.py`)

- `anatomy.py`: the body after a real capybara: a barrel trunk, a high round rump without a tail, a
  large head with a blunt muzzle, eyes and ears set high, four toes in front and three behind. A shape
  key, `smile`, lifts the cheeks and the corners of the mouth.
- `face.py`: wet dark eyes, the nose with slanted nostrils, the split upper lip, sparse whiskers, claws
  and the white ring of the brand.
- `fur.py`: real hair curves grown by geometry nodes, combed back and down, tapering to the tip.
- `materials.py`: Principled Hair, skin, coated eyes, nose, claws, white silicone.

## Commands

From this folder:

```powershell
$blender = "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"
& $blender -b --factory-startup -P make_capybara.py -- preview hero face   # a draft, about 4 minutes
& $blender -b --factory-startup -P make_capybara.py                        # final, every view
& $blender -b -P make_turntable.py                                         # the terminal, 65 angles
& $blender -b -P make_turntable.py -- laptop                               # the laptop
```

Views of the capybara: `hero`, `face`, `front`, `side`, each calm and smiling (`side` only calm).
