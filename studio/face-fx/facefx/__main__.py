# -----------
# entry point
# -----------
import sys

from facefx.cli import Cli

if __name__ == "__main__":
    sys.exit(Cli().run(sys.argv[1:]))
