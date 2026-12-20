# Studio

The code that draws, animates and scores everything Celeste shows. No timeline, no project files
from a video editor: a film here is a program, and running it again gives the same film.

| Folder                 | What it makes                                                                   | Runs on                    |
| ---------------------- | ------------------------------------------------------------------------------- | -------------------------- |
| [`film/`](film/)       | The 6:20 film about Celeste: picture, 3D elements, score, sound design, voices  | Python, Blender, MuseScore |
| [`emblem/`](emblem/)   | The whole emblem catalogue: SVG, PNG, ICO, logos, the Android launcher icon     | Python                     |
| [`mascot/`](mascot/)   | The 3D capybara: model, exports, renders, a turntable                           | Blender, Python            |
| [`banner/`](banner/)   | The looping banner at the top of the main README                                | Python, ffmpeg             |
| [`thumbnail/`](thumbnail/) | The cover of a film on YouTube                                              | Python, Chrome             |
| [`face-fx/`](face-fx/) | A five-second effect: a live face turns into a glowing landmark mesh and back   | Python, MediaPipe          |

Fonts, icons and the emblem come from [`../brand/`](../brand/). Media never enters git: every
script writes outside the repository.

## Setup

- **Python 3.14** with the packages of [`requirements.txt`](requirements.txt):

  ```bash
  python -m venv .venv
  .venv/Scripts/python -m pip install -r studio/requirements.txt   # Linux, macOS: .venv/bin/python
  ```

- **ffmpeg** on `PATH` (checked with 9.1).
- **Blender 5.2** for the 3D parts: the film's terminal, laptop and capybara, and the mascot.
- **MuseScore 4** with Muse Sounds for the orchestra of the score.
- `face-fx/` and the voices of the film (`film/cvoice/`) need an environment of their own each, Python
  3.12; see their READMEs.

| Variable        | Meaning                                                   | Default                   |
| --------------- | --------------------------------------------------------- | ------------------------- |
| `CELESTE_VIDEO` | Working folder of the film: 3D frames, sound, the results | `~/Desktop/Celeste-Video` |
| `CELESTE_MEDIA` | Where the mascot is written                               | `~/Celeste-Media`         |
| `MUSESCORE`     | Path to the MuseScore program                             | `C:\Program Files\...`    |

## House rules

- The file you start (`make_*.py`, `__main__.py`) holds an entry point and nothing else; the work is
  in the package next to it.
- Paths live in one module per package, `paths.py`.
- Every sound, font or tool from outside is named with its licence.
