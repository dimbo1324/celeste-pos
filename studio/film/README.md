# The Celeste film

Six minutes and twenty seconds about paying with a smile, written entirely in code: 12 chapters of
vector graphics, 3D elements from Blender, an original orchestral score and sound design that hits
the picture to the frame.

| Folder                 | Part                                                                  |
| ---------------------- | --------------------------------------------------------------------- |
| [`cfilm/`](cfilm/)     | The picture: chapters, camera, transitions, the final grade           |
| [`csound/`](csound/)   | The sound: score, orchestra, sound design, mix and mastering          |
| [`blender/`](blender/) | The 3D elements: the payment terminal, the laptop and the capybara    |

## From nothing to a film

Run from this folder. `CELESTE_VIDEO` names the working folder; nothing is written into the
repository.

```powershell
$blender = "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"
& $blender -b -P blender/make_turntable.py              # 65 angles of the terminal
& $blender -b -P blender/make_turntable.py -- laptop    # the laptop
python -m cfilm render 7                                # the silent film, 7 processes
python -m csound all                                    # score, orchestra, design, mix, film with sound
```
