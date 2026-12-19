"""Where Blender reads and writes: the video folder (`CELESTE_VIDEO`) outside git."""
import os
from pathlib import Path

ROOT = Path(os.environ.get("CELESTE_VIDEO") or Path.home() / "Desktop" / "Celeste-Video")
THREE_D = ROOT / "3d"
REPO = Path(__file__).resolve().parents[4]
CELESTE_MARK = REPO / "brand" / "emblem" / "png" / "mark"
