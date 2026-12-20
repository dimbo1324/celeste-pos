# The Celeste film

Six minutes and twenty seconds about paying with a smile, written entirely in code: 12 chapters of
vector graphics, 3D elements from Blender, an original orchestral score, sound design that hits the
picture to the frame, and two hosts who tell the story. [Watch it on YouTube](https://www.youtube.com/watch?v=rZYQWTLAwzA).

<img src="frames.jpg" alt="Six frames of the film: the line No card, no phone, just a smile; the emblem; the terminal asking for a smile; the path of one payment; a wireframe head whose smile is measured; enrollment on a laptop" width="100%">

| Folder                 | Part                                                                  |
| ---------------------- | --------------------------------------------------------------------- |
| [`cfilm/`](cfilm/)     | The picture: chapters, camera, transitions, the final grade           |
| [`csound/`](csound/)   | The sound: score, orchestra, sound design, mix and mastering          |
| [`cvoice/`](cvoice/)   | The voice: two synthetic hosts, the choice of takes, subtitles        |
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
powershell -ExecutionPolicy Bypass -File cvoice/night.ps1   # the voices, the film with voice, subtitles
```
