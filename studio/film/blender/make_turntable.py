# -----------
# entry point
# -----------
# Blender: blender -b -P make_turntable.py -- [laptop]  (terminal yaws by default)
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from yt3d.cli import run  # noqa: E402

run("turntable", sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
