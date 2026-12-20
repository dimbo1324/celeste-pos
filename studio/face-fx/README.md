# Face to mesh: a five-second effect

A live face on the film's navy background. A glowing scan line turns it into a mesh of MediaPipe
landmarks (478 points, 2,556 edges), a smile lights the lips green, the line returns, and the smiling
face comes back with the Celeste mark and "Pay with a smile."

> [!IMPORTANT]
> The input is a video of a person's face, which is biometric data. Use it only with that person's
> consent and only on your own computer. Neither the source, nor the frames, nor the result ever enter
> git: everything is written to the working folder (`CELESTE_VIDEO`).

- `facefx/track.py`: landmarks, the smile score from blendshapes, a mask of the person; cached.
- `facefx/render.py`: colour, background, mesh, scan line, sparks, the mark.
- `facefx/sound.py`: sounds on the events of the picture, about −16 LUFS.
- `facefx/cli.py`: analysis, frames, sound, H.264.

Needs Python 3.12 with the packages of [`requirements.txt`](requirements.txt), and two MediaPipe models in
`media/07-video-tools/models/` of the working folder: `face_landmarker.task` and
`selfie_multiclass_256x256.tflite`.

```powershell
python -m facefx <video.mp4> [--sound-only] [--desktop] [--reanalyse]
```
