"""Where the cover finds the emblem, the font and the browser."""
import os
import shutil
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
MARK = REPO / "brand" / "emblem" / "svg" / "celeste-mark-black.svg"
FONTS = REPO / "website" / "src" / "assets" / "fonts" / "geologica"
WINDOWS_CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


def chrome():
    found = os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chrome") or shutil.which("chromium")
    return found or WINDOWS_CHROME
