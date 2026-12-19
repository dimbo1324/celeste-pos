"""Where the Celeste YouTube film reads and writes: fonts, icons and the Celeste brand from brand/ of
the repository; the 3D frames of the terminal and the laptop, the render chunks and the result in
the video folder outside git (`CELESTE_VIDEO`)."""
import os
from pathlib import Path

ROOT = Path(os.environ.get("CELESTE_VIDEO") or Path.home() / "Desktop" / "Celeste-Video")
WORK = ROOT / "work" / "film"
OUT = ROOT / "out"
CAPYBARA = ROOT / "3d" / "capybara" / "v1"
BRAND = Path(__file__).resolve().parents[3] / "brand"
EMBLEM = BRAND / "emblem"
FONTS = BRAND / "fonts"
ICONS = BRAND / "icons" / "lucide"
LOGOS = EMBLEM / "png"
