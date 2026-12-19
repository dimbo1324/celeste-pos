# -----------
# entry point
# -----------
# Blender: blender -b -P make_mascot.py -- [out dir] [preview]
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from mascot import build  # noqa: E402

build.main(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
