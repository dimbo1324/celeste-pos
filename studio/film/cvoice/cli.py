"""Command line of the voice-over. Run from `studio/film`.

In the voice environment (Python 3.12, `cvoice/requirements.txt`):
python -m cvoice speak-voices      candidate voices read their sample text -> candidates/
python -m cvoice judge-voices      the best pair becomes reference-m.wav and reference-f.wav
python -m cvoice speak [N ...]     takes of every line, or of the lines N -> takes/
python -m cvoice judge             the best take of every line -> lNN.wav and lNN.json; exit code 1 and
                                   the lines that need more takes (then: speak N ... --takes 6)

In the film's environment (Python 3.14, the one `csound` uses):
python -m cvoice assemble          the voices over the soundtrack: the voiced film and its subtitles
"""
import argparse

from .lines import VOICES
from .paths import CANDIDATES, TAKES


def options(argv):
    parser = argparse.ArgumentParser(prog="cvoice", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("step", choices=["speak-voices", "judge-voices", "speak", "judge", "assemble"])
    parser.add_argument("numbers", nargs="*", type=int)
    parser.add_argument("--seeds", type=int, nargs="+", default=[11, 23, 37, 51])
    parser.add_argument("--only", choices=list(VOICES), help="one host only")
    parser.add_argument("--steps", type=int, default=16)
    parser.add_argument("--takes", type=int, default=3)
    parser.add_argument("--threads", type=int, default=6, help="more is slower, see precision.py")
    return parser.parse_args(argv)


def main(argv):
    if argv[:1] == ["assemble"]:
        from . import assemble

        return assemble.main(argv[1:])
    s = options(argv)
    from . import generate

    CANDIDATES.mkdir(parents=True, exist_ok=True)
    TAKES.mkdir(exist_ok=True)
    return {"speak-voices": generate.speak_voices, "judge-voices": generate.judge_voices, "speak": generate.speak, "judge": generate.judge}[s.step](s)
