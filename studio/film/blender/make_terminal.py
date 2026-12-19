# -----------
# entry point
# -----------
# Blender: blender -b -P make_terminal.py -- [preview] [view ...]
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from yt3d.cli import run  # noqa: E402

run("terminal", sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
