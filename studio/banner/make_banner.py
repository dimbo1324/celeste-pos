# -----------
# entry point
# -----------
import sys

from readme_banner.render import main

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
