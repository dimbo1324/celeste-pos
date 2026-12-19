"""Where the soundtrack reads and writes: everything lives in the film's working folder outside git
(`CELESTE_VIDEO`): the sound libraries in `sfx/`, the work in `work/sound/`, the result in `out/`."""
import os
from pathlib import Path

ROOT = Path(os.environ.get("CELESTE_VIDEO") or Path.home() / "Desktop" / "Celeste-Video")
SFX = ROOT / "sfx"
WORK = ROOT / "work" / "sound"
SCORE = WORK / "score"
STEMS = WORK / "stems"
OUT = ROOT / "out"
PICTURE = OUT / "celeste-youtube-en-1080p60-v2.mp4"
RESULT = OUT / "celeste-youtube-en-1080p60-v2-sound.mp4"
MUSESCORE = Path(os.environ.get("MUSESCORE") or r"C:\Program Files\MuseScore 4\bin\MuseScore4.exe")
