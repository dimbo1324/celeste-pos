"""Draws the cover: three short lines of text, the terminal with the emblem, the line that becomes a smile."""
import argparse
import re
import subprocess
import tempfile
from pathlib import Path

from .paths import FONTS, MARK, chrome

SIZE = (1280, 720)
INK, SKY, SUN = "#14133D", "#A6CFFA", "#F0CA5B"


def emblem():
    """The one-colour emblem in the ink of the cover."""
    body = re.search(r"<svg[^>]*>(.*)</svg>", MARK.read_text(encoding="utf-8"), re.S).group(1)
    return re.sub(r'fill="(?!none)[^"]*"', f'fill="{INK}"', body)


def page(first, second, third, stamp):
    faces = "".join(f"@font-face{{font-family:F;src:url('{f.as_uri()}');font-weight:100 900}}" for f in sorted(FONTS.glob("*.woff2"), reverse=True))
    return f"""<!doctype html><meta charset=utf-8><style>{faces}
*{{margin:0}}body{{width:1280px;height:720px;overflow:hidden;background:{SKY}}}text{{font-family:F;fill:{INK}}}</style>
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
<text x="62" y="222" font-size="140" font-weight="750" letter-spacing="-5">{first}</text>
<text x="62" y="386" font-size="140" font-weight="750" letter-spacing="-5">{second}</text>
<g transform="translate(0 16) rotate(5 985 350)">
 <path d="M874 130V8l18.500 13 18.500-13 18.500 13 18.500-13 18.500 13 18.500-13 18.500 13 18.500-13 18.500 13 18.500-13 18.500 13 18.500-13V130Z" fill="#fff" stroke="{INK}" stroke-width="11" stroke-linejoin="round"/>
 <path d="M908 52H1010M908 76H976M1034 52H1062" stroke="{INK}" stroke-width="10" stroke-linecap="round"/>
 <rect x="766" y="100" width="438" height="118" rx="44" fill="{INK}"/>
 <rect x="852" y="113" width="266" height="13" rx="6.500" fill="{SKY}"/>
 <path d="M793 170H1177V730H793Z" fill="{INK}"/>
 <rect x="821" y="156" width="328" height="580" rx="30" fill="{SUN}"/>
 <svg x="858" y="174" width="254" height="254" viewBox="0 0 1024 1024" fill="{INK}">{emblem()}</svg>
 <rect x="853" y="448" width="264" height="100" rx="50" fill="{INK}"/>
 <text x="886" y="517" font-size="56" font-weight="700" letter-spacing="-1" style="fill:#fff">{stamp}</text>
 <path d="M1033 500l20 21 37-42" fill="none" stroke="{SUN}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
</g>
<path d="M-20 520H620C720 520 752 632 965 632S1200 520 1300 520V740H-20Z" fill="#fff"/>
<path d="M-20 520H620C720 520 752 632 965 632S1200 520 1300 520" fill="none" stroke="{INK}" stroke-width="22"/>
<text x="64" y="650" font-size="88" font-weight="750" letter-spacing="-2.6">{third}</text>
</svg>"""


def main(argv):
    parser = argparse.ArgumentParser(prog="make_thumbnail.py", description=__doc__)
    parser.add_argument("out", type=Path, help="the PNG to write")
    parser.add_argument("--text", nargs=3, default=["No card.", "No phone.", "Just a smile."], metavar=("FIRST", "SECOND", "BOTTOM"))
    parser.add_argument("--stamp", default="Paid", help="the word on the terminal, four letters fit best")
    s = parser.parse_args(argv)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        html = Path(folder) / "cover.html"
        html.write_text(page(*s.text, s.stamp), encoding="utf-8")
        subprocess.run([chrome(), "--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", f"--user-data-dir={folder}/profile",
                        f"--window-size={SIZE[0]},{SIZE[1]}", "--virtual-time-budget=3000", f"--screenshot={s.out.resolve()}", html.as_uri()],
                       capture_output=True, timeout=90, check=True)
    print(s.out, s.out.stat().st_size, "bytes")
    return 0
