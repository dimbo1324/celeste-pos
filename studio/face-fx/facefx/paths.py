"""Where the face test reads and writes: everything stays in the video folder outside git
(`CELESTE_VIDEO`), because the source is a person's face, which is biometric data."""
import os
from pathlib import Path

ROOT = Path(os.environ.get("CELESTE_VIDEO") or Path.home() / "Desktop" / "Celeste-Video")
MODELS = ROOT / "media" / "07-video-tools" / "models"
WORK = ROOT / "work" / "face-test"
OUT = ROOT / "out" / "face-test"
SFX = ROOT / "sfx"
REPO = Path(__file__).resolve().parents[3]
MARK = REPO / "brand" / "emblem" / "png" / "mark" / "celeste-mark-color-on-dark-512.png"
