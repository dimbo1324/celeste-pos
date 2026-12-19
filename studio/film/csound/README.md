# The sound (`csound`)

An original score for piano and orchestra, sound design driven by the events on screen, and a mix
mastered for YouTube. Everything starts from the film's own code: move a payment in a chapter and its
sound moves with it.

| Module        | What it does                                                                                                                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cues.py`     | The cue sheet in seconds of the film, read from the chapters of `cfilm`: cuts, payments, face scans, smiles, security checks, packets on the diagrams                                                    |
| `score.py`    | The score: 16 sections, each a whole number of 4/4 bars at its own tempo, so cuts and key hits (the payments at 81.5 s and 135.2 s, the climax at 361.23 s) fall on a bar line; themes in D major, B minor |
| `arranger.py` | Textures: piano (arpeggio, melody, chords, pedal), strings, brass, woodwinds                                                                                                                             |
| `musicxml.py` | Writes MusicXML: voices, ties across bars, dynamics, hairpins, pedal, a tempo for every bar                                                                                                              |
| `dsp.py`      | Synthesis and processing on NumPy: shaped noise, tones, sub hits, shimmer, a synthetic hall, BS.1770-4 loudness, a true-peak limiter                                                                     |
| `samples.py`  | Recorded effects with their path, anchor point and licence                                                                                                                                               |
| `design.py`   | The sound design from the cue sheet: an interface bus and a cinematic bus                                                                                                                                |
| `mix.py`      | The mix: orchestra in the hall, the arc of the story, ducking under the hits, −14 LUFS, true peak at most −1.5 dBTP, muxing with the picture                                                             |

MuseScore 4 plays the orchestra with Muse Sounds. Each of four groups (keys, strings, brass, winds)
is a MusicXML file and a stem of its own; one shared tempo map keeps them together, and the key hits
land within 15 ms of the picture.

## Commands

From `studio/film`:

```powershell
python -m csound cues     # the cue sheet and the bar map
python -m csound all      # score, MuseScore stems, design and mix, the film with sound
```

Step by step: `score`, `render`, `mix`, `mux`. `MUSESCORE` overrides the path to MuseScore. The silent
film is never overwritten.

## Sources and licences

The sounds themselves are not in this repository. To rebuild the soundtrack, take them from their
authors:

- **Score and synthesized layers**: original, the code of this package.
- **Muse Sounds** (MuseHub): its licence allows using the rendered music, commercially included.
- **Sonniss GDC 2024 Game Audio Bundle**: royalty-free, commercial use without attribution.
- **Kenney Interface Sounds**: CC0 1.0.

`samples.py` names every file used, with its path.
