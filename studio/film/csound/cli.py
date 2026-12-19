"""Command line of the soundtrack.

python -m csound cues        print the cue sheet (film seconds) and the bar map of the score
python -m csound score       write the four MusicXML stems
python -m csound render      play the stems with MuseScore 4 and Muse Sounds into WAV
python -m csound mix         sound design, mix and master into work/sound/celeste-soundtrack.wav
python -m csound mux         put the soundtrack on the v2 picture: out/celeste-youtube-en-1080p60-v2-sound.mp4
python -m csound all         every step in order
"""
import shutil
import subprocess
import sys


class Cli:
    STEPS = ("cues", "score", "render", "mix", "mux")

    def run(self, argv):
        if not argv or argv[0] not in self.STEPS + ("all",):
            sys.stderr.write(__doc__)
            return 2
        for step in self.STEPS if argv[0] == "all" else (argv[0],):
            getattr(self, step)()
        return 0

    @staticmethod
    def cues():
        from .cues import cue_sheet
        from .score import Composer

        for c in cue_sheet():
            print(f"{c.time:8.3f}  {c.kind:12s} {c.value:6.2f}")
        for bar, t, bpm in Composer().bar_map():
            print(f"bar {bar:3d}  {t:8.3f} s  {bpm:7.3f} bpm")

    @staticmethod
    def score():
        from .paths import SCORE
        from .score import Composer

        for name, path in Composer().write(SCORE).items():
            print(name, path)

    @staticmethod
    def render():
        from .paths import MUSESCORE, SCORE, STEMS

        STEMS.mkdir(parents=True, exist_ok=True)
        for xml in sorted(SCORE.glob("*.musicxml")):
            wav = STEMS / f"{xml.stem}.wav"
            subprocess.run([str(MUSESCORE), "-o", str(wav), str(xml)], check=True, capture_output=True)
            print("stem", wav)

    @staticmethod
    def mix():
        from .design import SoundDesign
        from .mix import Mixer, write_wav
        from .paths import STEMS, WORK

        mixer = Mixer(STEMS)
        fx, cine = mixer.effects(*SoundDesign().build())
        music = mixer.music()
        write_wav(WORK / "bus-music.wav", music)
        write_wav(WORK / "bus-fx.wav", fx)
        write_wav(WORK / "bus-cine.wav", cine)
        out, lufs, peak = mixer.master(music, fx, cine)
        write_wav(WORK / "celeste-soundtrack.wav", out)
        print(f"soundtrack {WORK / 'celeste-soundtrack.wav'}: {lufs:.2f} LUFS, true peak {peak:.2f} dBTP")

    @staticmethod
    def mux():
        from pathlib import Path

        from .mix import measure, mux
        from .paths import PICTURE, RESULT, WORK

        mux(PICTURE, WORK / "celeste-soundtrack.wav", RESULT)
        copy = Path.home() / "Desktop" / RESULT.name
        shutil.copy2(RESULT, copy)
        sources = RESULT.with_name(RESULT.stem + "-SOURCES.md")
        sources.write_text(Cli.sources(), encoding="utf-8")
        print("film", RESULT, measure(RESULT))
        print("copy", copy)
        print("sources", sources)

    @staticmethod
    def sources():
        from .samples import used

        lines = ["# Sound sources of celeste-youtube-en-1080p60-v2-sound.mp4", "",
                 "- Score: original, written by `studio/film/csound/score.py`, played by MuseScore 4.7.8 "
                 "with Muse Sounds (Muse Keys, Strings, Brass, Woodwinds); Muse Sounds EULA allows using the "
                 "rendered music, commercially included.",
                 "- Synthesized layers (tones, booms, risers, shimmer, halls): original, `csound/dsp.py`, `design.py`.",
                 "- Recorded effects below, each under the licence named.", ""]
        lines += [f"- `{key}`: `sfx/{rel}`. {licence}." for key, rel, licence in used()]
        return "\n".join(lines) + "\n"
