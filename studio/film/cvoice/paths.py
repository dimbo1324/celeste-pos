"""Where the voice-over reads and writes: the film's working folder outside git (`CELESTE_VIDEO`)."""
import os
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / "lines.json"
ROOT = Path(os.environ.get("CELESTE_VIDEO") or Path.home() / "Desktop" / "Celeste-Video")
WORK = ROOT / "work" / "voice"
CANDIDATES = WORK / "candidates"
TAKES = WORK / "takes"
