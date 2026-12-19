"""Where the banner script finds the emblem geometry and the fonts: brand/ of the repository."""
from pathlib import Path

BRAND = Path(__file__).resolve().parents[3] / "brand"
EMBLEM = BRAND / "emblem"
FONTS = BRAND / "fonts"
