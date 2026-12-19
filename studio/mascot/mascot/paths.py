"""Where the mascot is written: outside git, under the media folder (`CELESTE_MEDIA`)."""
import os
from pathlib import Path

MEDIA = Path(os.environ.get("CELESTE_MEDIA") or Path.home() / "Celeste-Media")
MASCOT = MEDIA / "mascot"
