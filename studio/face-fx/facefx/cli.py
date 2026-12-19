"""`python -m facefx <video> [--frames-only]`: analyse, draw the frames, design the sound, encode."""
import argparse
import logging
import shutil
import subprocess
from pathlib import Path

from . import paths


class Cli:
    def run(self, argv):
        parser = argparse.ArgumentParser(prog="python -m facefx")
        parser.add_argument("video", type=Path)
        parser.add_argument("--reanalyse", action="store_true")
        parser.add_argument("--desktop", action="store_true", help="also copy the result to the desktop")
        parser.add_argument("--sound-only", action="store_true", help="keep the drawn frames, redo sound and encoding")
        args = parser.parse_args(argv)
        logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
        from .render import FaceShot
        from .sound import SoundDesign
        from .track import FaceTrack

        cache = paths.WORK / "analysis.npz"
        if args.reanalyse or not cache.exists():
            FaceTrack(args.video).run(cache)
        shot = FaceShot(args.video, cache)
        frames = paths.WORK / "frames"
        if not args.sound_only:
            if frames.exists():
                shutil.rmtree(frames)
            shot.render(frames)
        audio = SoundDesign().build(paths.WORK / "sfx.wav")
        paths.OUT.mkdir(parents=True, exist_ok=True)
        result = paths.OUT / "celeste-face-mesh-test.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", f"{round(shot.fps)}", "-i", str(frames / "f%04d.png"),
                        "-i", str(audio), "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-pix_fmt", "yuv420p",
                        "-movflags", "+faststart", "-c:a", "aac", "-b:a", "256k", "-shortest", str(result)],
                       check=True)
        if args.desktop:
            shutil.copy2(result, Path.home() / "Desktop" / result.name)
        logging.getLogger("facefx").info("written %s", result)
        return 0
