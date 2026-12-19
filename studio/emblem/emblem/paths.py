"""Where the emblem scripts find the fonts and write the catalogue: brand/ of the repository."""
from pathlib import Path

BRAND = Path(__file__).resolve().parents[3] / "brand"
FONTS = BRAND / "fonts"
EMBLEM = BRAND / "emblem"
