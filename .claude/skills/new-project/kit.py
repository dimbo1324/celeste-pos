"""Makes the two repositories of a new project out of this one: the same rules, other names.

python new_project.py <passport.json> [--into FOLDER]
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
OURS = json.loads((HERE / "passport.json").read_text(encoding="utf-8"))
OUR_WORDS = OURS.pop("words", [])
CHANNELS = ("telegram", "youtube", "linkedin")
# what is carried over as it is, apart from the names and the parts marked as our own
CARRIED = (
    "AGENTS.md", "CLAUDE.md", "GEMINI.md", "LICENSE.md", ".editorconfig", ".gitattributes", ".gitignore",
    ".github/copilot-instructions.md", ".claude", ".codex", "channels/README.md", "channels/template.md",
    *(f"channels/{c}/README.md" for c in CHANNELS), "downloads/README.md",
)
OWN = re.compile(r"<!-- own: (.*?) -->\n(.*?)<!-- /own -->\n", re.S)
TODO = "> To fill in: "


def tracked(prefix):
    """Files under `prefix` that git knows or would know: nothing local or ignored is carried over."""
    out = subprocess.run(["git", "-C", str(REPO), "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", prefix],
                         capture_output=True, check=True).stdout.decode("utf-8")
    return sorted({f for f in out.split("\0") if f and (REPO / f).is_file()})


class Project:
    def __init__(self, passport):
        missing = [k for k in ("name", "slug") if not passport.get(k)]
        if missing:
            raise SystemExit(f"the passport needs: {', '.join(missing)}")
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", passport["slug"]):
            raise SystemExit("slug: small letters, digits and single hyphens only")
        new = {k: passport.get(k) or "" for k in OURS}
        new["short"] = new["short"] or new["name"]
        new["first_name"] = new["first_name"] or new["owner"].split(" ")[0]
        new["tag"] = new["tag"] or re.sub(r"\W", "", new["name"])
        self.new, self.words, self.absent = new, passport.get("words") or [], [c for c in CHANNELS if not new[c]]
        word = re.sub(r"\W", "", new["short"])
        # the most specific names first: an address before the name that is a part of it
        pairs = [(f"youtube.com/@{OURS['youtube']}", f"youtube.com/@{new['youtube']}"),
                 (f"t.me/{OURS['telegram']}", f"t.me/{new['telegram']}"),
                 (f"linkedin.com/in/{OURS['linkedin']}", f"linkedin.com/in/{new['linkedin']}"),
                 (f"github.com/{OURS['github']}", f"github.com/{new['github'] or '<account>'}"),
                 (OURS["site"], new["site"] or "<address of the website>"),
                 (f"#{OURS['tag']}", f"#{new['tag']}"), (OURS["name"], new["name"]),
                 # our product lives in a folder named after its branch, a new one starts with a plain name
                 ("-dev-main_2", "-dev"), (OURS["slug"], new["slug"]),
                 (OURS["line"], new["line"] or "<slogan>"), (OURS["owner"], new["owner"] or "<owner>"),
                 (OURS["first_name"], new["first_name"] or "<owner>"), (OURS["short"].upper(), word.upper()),
                 (OURS["short"].lower(), word.lower()), (OURS["short"], new["short"])]
        self.names = dict(pairs)
        self.pattern = re.compile("|".join(re.escape(a) for a, _ in pairs))

    def text(self, s):
        s = OWN.sub(lambda m: f"{TODO}{m.group(1)}.\n", s)
        for c in self.absent:
            s = "".join(line for line in s.splitlines(True) if not (line.startswith("|") and (f"channels/{c}/" in line or f"[`{c}/`]" in line)))
        return self.pattern.sub(lambda m: self.names[m.group(0)], s)

    def filled(self, s):
        for link in self.absent + ([] if self.new["site"] else ["website"]):
            s = re.sub(rf"\[[^\]]+\]\[{link}\]( · )?", "", re.sub(rf"(?m)^\[{link}\]: .*\n", "", s))
        s = re.sub(r"(?m) · $", "", s)
        return re.sub(r"\{\{(\w+)\}\}", lambda m: self.new[m.group(1)] or f"<{m.group(1)}>", s)

    def showcase(self, root):
        for prefix in CARRIED:
            for f in tracked(prefix):
                skip = f.startswith(".claude/skills/new-project/") or any(f.startswith(f"channels/{c}/") for c in self.absent)
                if not skip:
                    write(root / f, self.text((REPO / f).read_text(encoding="utf-8")))
        # the kit travels too: the next project can start another one
        for f in tracked(".claude/skills/new-project"):
            text = json.dumps({**self.new, "words": self.words}, indent=2, ensure_ascii=False) + "\n" if f.endswith("/passport.json") else (REPO / f).read_text(encoding="utf-8")
            write(root / f, text)
        self.templates("showcase", root)

    def templates(self, kind, root):
        base = HERE / "template" / kind
        for f in sorted(base.rglob("*.tpl")):
            name = f.relative_to(base).as_posix().removesuffix(".tpl").replace("dot-", ".")
            write(root / name, self.filled(f.read_text(encoding="utf-8")))


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")


def leftovers(root, new):
    """Our names and words that are still in the new project: there must be none outside the kit itself."""
    theirs = " ".join(new.values()).lower()
    names = sorted((v for v in {*OURS.values(), *OUR_WORDS} if v.lower() not in theirs), key=len, reverse=True)
    if not names:
        return
    found = re.compile("|".join(re.escape(n) for n in names), re.I)
    for f in sorted(p for p in root.rglob("*") if p.is_file() and ".git" not in p.relative_to(root).parts and "new-project" not in p.parts):
        for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if found.search(line):
                yield f"{f.relative_to(root.parent).as_posix()}:{n}: {line.strip()[:120]}"


def main(argv):
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(prog="new_project.py", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("passport", type=Path)
    common = subprocess.run(["git", "-C", str(REPO), "rev-parse", "--path-format=absolute", "--git-common-dir"], capture_output=True, text=True, check=True).stdout.strip()
    parser.add_argument("--into", type=Path, default=Path(common).parents[1], help="where both folders appear; by default next to this repository")
    s = parser.parse_args(argv)
    project = Project(json.loads(s.passport.read_text(encoding="utf-8")))
    showcase, product = (s.into / f"{project.new['slug']}{tail}" for tail in ("", "-dev"))
    for root in (showcase, product):
        if root.exists():
            raise SystemExit(f"{root} is already there: nothing was written")
    project.showcase(showcase)
    project.templates("product", product)
    for f in (".editorconfig", ".gitattributes"):
        write(product / f, (REPO / f).read_text(encoding="utf-8"))
    for root in (showcase, product):
        subprocess.run(["git", "init", "-q", "-b", "main", str(root)], check=True)
        print("made", root)
    for root in (showcase, product):
        for f in sorted(root.rglob("*.md")):
            for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
                if line.startswith(TODO):
                    print(f"  {f.relative_to(s.into).as_posix()}:{n}: {line[len(TODO):]}")
    left = [x for root in (showcase, product) for x in leftovers(root, project.new)]
    if left:
        print("of the old project, still there:", *left, sep="\n  ")
    return 1 if left else 0
