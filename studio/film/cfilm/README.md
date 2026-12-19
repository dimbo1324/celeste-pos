# The picture (`cfilm`)

12 chapters, 6:20, in English. The picture is silent; music and effects come from
[`../csound`](../csound/). All texts are in `texts/en.json`.

| Chapter           | Module                              | Seconds | Theme | What happens                                                                    |
| ----------------- | ----------------------------------- | ------- | ----- | ------------------------------------------------------------------------------- |
| 1 Hook            | `ch01_hook.py`                      | 12      | dark  | A payment at the terminal in a few seconds                                      |
| 2 Meet Celeste    | `ch02_meet.py`                      | 23      | dark  | The emblem comes alive, three beats of a payment                                |
| 3 The idea        | `ch03_idea.py`                      | 20      | light | Why a face and a smile                                                          |
| 4 At the checkout | `ch04_checkout.py`                  | 40      | light | What the cashier and the customer see                                           |
| 5 One payment     | `ch05_path.py`                      | 50      | light | The path: terminal, gateway, services, stores, bank                             |
| 6 Why a smile     | `ch06_smile.py`                     | 30      | dark  | A smile is the customer's yes                                                   |
| 7 Security        | `ch07_security.py`                  | 40      | dark  | One lane through four checks, four attempts in turn                             |
| 8 Privacy         | `ch08_privacy.py`                   | 30      | dark  | Frame, template, ID, and the chained journal                                    |
| 9 Enrollment      | `ch09_enrol.py`                     | 35      | light | Turning it on and deleting the face                                             |
| 10 Deployment     | `ch10_deploy.py`                    | 30      | light | Where it runs, themes and languages                                             |
| 11 Today          | `ch11_today.py`                     | 30      | dark  | What works and what is still being built                                        |
| 12 Market, finale | `ch12a_market.py`, `ch12b_final.py` | 16 + 24 | dark  | The market, the logo, the line about a non-commercial project                   |

## How it works

- `movie.py`: the order of chapters, their lengths and transitions, and a piecewise **time warp**: in
  stretched scenes every step appears at its normal speed and only the pauses grow.
- `cinema.py`: the cinematic layer. A living camera in every chapter, three transitions (a flight
  through the frame, a streak of light with an anamorphic flare, a whip pan with motion blur), and the
  final grade: glow of the light elements and a soft vignette.
- `base.py`: drawing helpers, the light and dark themes, the logo, the background.
- `emblem.py`: the living emblem, drawn from `brand/emblem/geometry.json`.
- `device.py`: the 3D terminal from Blender frames, with its screen laid on in 2D; `ui.py`: the
  screens; `head.py`: the wireframe head.

Two rules every diagram follows: nothing overlaps anything, and a connection is long enough for its
movement to be seen.

## Commands

From `studio/film`:

```powershell
$env:FILM_SCALE = 1; $env:FILM_FPS = 30     # draft, 1080p30 (without them: 4K60)
python -m cfilm chapter 6 2                 # contact sheet of chapter 6, every 2 s
python -m cfilm stills 12.5,150             # single frames by the second of the film
python -m cfilm render 7                    # the whole film, 7 processes, chunks of 4 s
```

Finished chunks in `work/film/chunks-<size>-<fps>/` are kept: after editing a chapter delete its
chunks. The result is `out/celeste-youtube-en-<height>p<fps>.mp4`.
