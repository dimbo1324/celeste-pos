"""The script of the two hosts, shared by both environments."""
import json

from .paths import SCRIPT

LINES = json.loads(SCRIPT.read_text(encoding="utf-8"))
VOICES = LINES["voices"]
