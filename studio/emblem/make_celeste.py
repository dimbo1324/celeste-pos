# -----------
# entry point
# -----------
import sys

from emblem.celeste.build import main

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
