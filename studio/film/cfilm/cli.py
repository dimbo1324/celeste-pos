"""Command line of the film.

python -m cfilm stills <t1,t2,...> [folder]     check frames at these seconds of the film
python -m cfilm chapter <n> [step]               a contact sheet of one chapter every `step` seconds
python -m cfilm render [workers] [out.mp4]       the silent film in chunks (done chunks are kept)
"""
import sys
from pathlib import Path


class Cli:
    def run(self, argv):
        if not argv or argv[0] not in ("stills", "chapter", "render"):
            sys.stderr.write(__doc__)
            return 2
        from . import movie
        from .paths import OUT, WORK

        if argv[0] == "stills":
            folder = argv[2] if len(argv) > 2 else str(WORK / "stills")
            Path(folder).mkdir(parents=True, exist_ok=True)
            movie.stills([float(v) for v in argv[1].split(",")], folder)
        elif argv[0] == "chapter":
            movie.contact_sheet(int(argv[1]), float(argv[2]) if len(argv) > 2 else 2.0, WORK / "sheets")
        else:
            workers = int(argv[1]) if len(argv) > 1 else 8
            out = argv[2] if len(argv) > 2 else str(OUT / f"celeste-youtube-en-{movie.PH}p{movie.FPS}.mp4")
            OUT.mkdir(parents=True, exist_ok=True)
            movie.render(out, workers=workers)
        return 0
