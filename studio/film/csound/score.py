"""The score of the Celeste film: a piano-led orchestral piece in D major and B minor that follows the
twelve chapters.

Every section spans a stretch of the film in whole 4/4 bars; its tempo is whatever makes those bars
fill the stretch exactly, so every chapter cut and every key hit (the payments, the climax) falls on a
bar line. Themes: A, the Celeste theme (D major, hopeful), and its minor shape B (B minor, the problem
and the risk). The arc: a quiet question (hook), the theme (meet), light curiosity (idea, checkout),
a build of the machine (path) that lands on the payment, intimacy (smile), tension (security), calm
trust (privacy, enrollment), drive (deployment), reflection (today), the build of the market and the
climax with the logo, then the resolution."""
from dataclasses import dataclass, field

from .arranger import Orchestra
from .cues import key_moments

THEME_A = "F#5:2 E5:1 D5:1 | E5:3 A4:1 | D5:2 C#5:1 B4:1 | D5:1.5 E5:0.5 D5:2 | " \
          "F#5:2 A5:1 F#5:1 | E5:3 C#5:1 | B4:1 D5:1 G5:2 | F#5:2 E5:2"
THEME_B = "D5:2 C#5:1 B4:1 | B4:3 G4:1 | A4:2 F#4:1 D5:1 | C#5:3 E5:1 | " \
          "D5:2 F#5:1 D5:1 | B4:3 G4:1 | G4:1 B4:1 E5:2 | C#5:2 A#4:2"


@dataclass
class Section:
    name: str
    start: float
    end: float
    chords: list
    textures: list = field(default_factory=list)
    bar: int = 0

    @property
    def tempo(self):
        return 60.0 * 4 * len(self.chords) / (self.end - self.start)


def plan():
    k = key_moments()
    paid4, paid5 = k["checkout_paid"], k["path_paid"]
    climax = k["finale_climax"]
    return [
        Section("hook", 0.0, 12.0, ["Bm", "Bm", "Gmaj7", "Asus4:2 A:2"], [
            ("pad", "pp<mp", False), ("octaves", "p"),
            ("piano_melody", "r:2 D5:1 C#5:1 | B4:4 | r:1 D5:1 F#5:2 | E5:4", "mp")]),
        Section("meet", 12.0, 35.0, ["D", "A/C#", "Bm", "G", "D", "A", "G", "Asus4:2 A:2"], [
            ("arp", "p", "8"), ("piano_melody", THEME_A, "mp"), ("pad", "pp<mf", True, 2),
            ("brass", "p", True, False, 4)]),
        Section("idea", 35.0, 55.0, ["G", "D/F#", "Em", "D", "G", "A", "D"], [
            ("arp", "p", "8"), ("pad", "p<mp"),
            ("piano_melody", "B4:2 D5:1 G5:1 | F#5:3 D5:1 | E5:2 G5:1 B5:1 | A5:3 F#5:1 | G5:2 B5:1 G5:1 | "
                             "E5:2 C#5:1 A4:1 | D5:4", "mp"),
            ("flute", "B4:2 D5:1 G5:1 | F#5:3 D5:1 | E5:2 G5:1 B5:1 | A5:3 F#5:1 | G5:2 B5:1 G5:1 | "
                      "E5:2 C#5:1 A4:1 | D5:4", "p", 0)]),
        Section("checkout", 55.0, paid4, ["D", "Bm", "G", "A", "D", "Bm", "Em", "G", "A:2 Asus4:1 A:1"], [
            ("arp", "p", "8"), ("ostinato", "pp<p", ("vc",), "8"), ("pad", "pp<mp", True, 0, False),
            ("piano_melody", "r:4 | r:2 F#5:1 D5:1 | B4:4 | r:2 C#5:1 E5:1 | A5:4 | r:2 F#5:1 D5:1 | "
                             "G5:3 E5:1 | B4:2 D5:2 | C#5:2 E5:2", "mp")]),
        Section("paid", paid4, 95.0, ["D", "G", "Bm", "A", "A"], [
            ("arp", "mf", "8"), ("pad", "mf>mp", False), ("brass", "mp>p", True, False),
            ("piano_melody", "F#5:2 E5:1 D5:1 | D5:3 B4:1 | D5:2 C#5:1 B4:1 | C#5:4 | r:4", "mf", True),
            ("violins", "F#5:2 E5:1 D5:1 | D5:3 B4:1 | D5:2 C#5:1 B4:1 | C#5:4", "mp")]),
        Section("path", 95.0, paid5, ["Bm", "G", "D", "A", "Bm", "G", "D", "A", "Em", "G", "Bm", "A", "Em", "G",
                                      "Asus4:2 A:2"], [
            ("arp", "p<f", "8"), ("ostinato", "p<f", ("vc",), "8"), ("ostinato", "p<f", ("vla",), "16", 4),
            ("pad", "pp<f", False, 4), ("brass", "p<f", True, False, 8), ("brass", "mp<ff", False, True, 12),
            ("piano_melody", "G4:2 B4:1 E5:1 | D5:3 B4:1 | F#5:2 D5:1 B4:1 | C#5:3 E5:1 | G5:2 E5:1 B4:1 | "
                             "D5:2 B4:1 G4:1 | A4:2 C#5:1 E5:1", "f", True, 8),
            ("violins", "G5:2 B5:1 E6:1 | D6:3 B5:1 | F#6:2 D6:1 B5:1 | C#6:3 E6:1 | G6:2 E6:1 B5:1 | "
                        "D6:2 B5:1 G5:1 | A5:2 C#6:1 E6:1", "mf<f", 8)]),
        Section("approved", paid5, 145.0, ["D", "G", "D"], [
            ("arp", "f>p", "8"), ("pad", "ff>p", True), ("brass", "ff>p", True, True),
            ("piano_chords", "f"), ("piano_melody", "F#5:2 E5:1 D5:1 | D5:3 B4:1 | A4:4", "f", True)]),
        Section("smile", 145.0, 175.0, ["Bm", "G", "D", "A", "Bm", "G", "Em", "F#", "G", "D"], [
            ("arp", "p", "4"), ("piano_melody", THEME_B + " | B4:1 D5:1 G5:2 | F#5:4", "p"),
            ("pad", "pp<p", False, 2), ("violins", "D5:2 F#5:1 D5:1 | B4:3 G4:1 | G4:1 B4:1 E5:2 | "
                                                  "C#5:2 A#4:2 | B4:1 D5:1 G5:2 | F#5:4", "pp<p", 4),
            ("winds", "pp", 8)]),
        Section("security", 175.0, 215.0, ["Bm", "Bm", "G", "F#", "Bm", "Bm", "G", "F#", "Em", "Em", "C", "F#",
                                           "Bm", "G", "A"], [
            ("octaves", "mp"), ("ostinato", "p<f", ("vc", "cb"), "8"), ("ostinato", "p<mf", ("vla",), "16", 4),
            ("brass", "p<f", False, True), ("pad", "pp<mf", False, 4, False),
            ("horn_melody", "E4:4 | G4:2 B4:2 | C5:4 | A#4:2 C#5:2 | B4:4 | D5:2 B4:2 | A4:4", "mf", 8)]),
        Section("privacy", 215.0, 245.0, ["D", "Bm", "G", "A", "D/F#", "G", "Em", "A", "D", "Asus4:2 A:2"], [
            ("arp", "p", "8"), ("pad", "pp<p", True), ("winds", "pp", 4),
            ("piano_melody", "F#5:2 E5:1 D5:1 | D5:2 B4:1 F#4:1 | G4:1 B4:1 D5:2 | C#5:3 r:1 | A4:2 D5:1 F#5:1 | "
                             "G5:2 B4:2 | E5:2 G5:1 E5:1 | C#5:4 | D5:4 | r:4", "p")]),
        Section("enrol", 245.0, 280.0, ["D", "A/C#", "Bm", "G", "D", "A", "G", "A", "Bm", "G", "D", "A"], [
            ("arp", "mp", "8"), ("piano_melody", THEME_A + " | D5:2 F#5:1 B5:1 | B5:2 A5:1 G5:1 | F#5:3 D5:1 | "
                                                            "E5:4", "mf"),
            ("flute", "F#5:2 A5:1 F#5:1 | E5:3 C#5:1 | B4:1 D5:1 G5:2 | F#5:2 E5:2 | D5:2 F#5:1 B5:1 | "
                      "B5:2 A5:1 G5:1 | F#5:3 D5:1 | E5:4", "p", 0, 4),
            ("pad", "p<mf", False), ("brass", "p", True, False, 4)]),
        Section("deploy", 280.0, 310.0, ["G", "D", "A", "Bm", "G", "D", "A", "A", "Em", "G", "A"], [
            ("arp", "mf", "8"), ("ostinato", "mp<f", ("vc", "vla"), "8"), ("pad", "mp<f", True),
            ("horn_melody", "B4:2 D5:2 | A4:4 | C#5:2 E5:2 | E5:4 | G4:2 B4:2 | D5:4 | E5:4", "mf", 4),
            ("brass", "p<mf", False, True, 8)]),
        Section("today", 310.0, 340.0, ["Bm", "G", "D", "A", "Bm", "G", "D", "A", "Em", "G"], [
            ("arp", "p<mp", "4"), ("piano_melody", "D5:2 C#5:1 B4:1 | B4:3 G4:1 | A4:2 F#4:1 D5:1 | C#5:4 | "
                                                    "D5:2 F#5:1 D5:1 | B4:3 G4:1 | A4:2 F#4:1 A4:1 | C#5:4 | "
                                                    "G4:2 B4:1 E5:1 | D5:4", "p"),
            ("pad", "pp<mp", False), ("ostinato", "pp<p", ("vc",), "8", 6)]),
        Section("market", 340.0, 356.0, ["Bm", "G", "D", "A", "Em", "Asus4:2 A:2"], [
            ("arp", "mf<f", "8"), ("ostinato", "mf<ff", ("vc", "cb", "vla"), "16"), ("pad", "mf<ff", True),
            ("brass", "mf<ff", True, True),
            ("piano_melody", "B4:2 D5:2 | D5:2 B4:2 | F#5:2 A5:2 | E5:4 | G5:2 E5:2 | E5:4", "f", True)]),
        Section("breath", 356.0, climax, ["Asus4", "Asus4:2 A:2"], [
            ("pad", "pp<f", True, 0, False), ("piano_melody", "r:2 E5:1 A5:1 | E6:4", "p")]),
        Section("climax", climax, 380.0, ["D", "A/C#", "Bm", "G", "Em7:2 A:2", "D"], [
            ("arp", "ff>p", "8"), ("pad", "ff>pp", False), ("brass", "ff>pp", True, True),
            ("piano_melody", "F#5:2 E5:1 D5:1 | E5:3 A4:1 | D5:2 C#5:1 B4:1 | D5:1.5 E5:0.5 D5:2 | B4:1 C#5:1 E5:2 "
                             "| D5:4", "ff", True),
            ("violins", "F#5:2 E5:1 D5:1 | E5:3 A4:1 | D5:2 C#5:1 B4:1 | D5:1.5 E5:0.5 D5:2 | B4:1 C#5:1 E5:2 "
                        "| D5:4", "ff>p"),
            ("horn_melody", "F#4:2 E4:1 D4:1 | E4:3 A3:1 | D4:2 C#4:1 B3:1 | D4:1.5 E4:0.5 D4:2", "f")]),
    ]


class Composer:
    """Builds the four stems from the plan."""

    def __init__(self):
        self.sections = plan()
        bar = 0
        for s in self.sections:
            s.bar = bar
            bar += len(s.chords)
        self.tempos = [s.tempo for s in self.sections for _ in s.chords]
        self.bar_times = []
        for s in self.sections:
            for b in range(len(s.chords)):
                self.bar_times.append(s.start + b * 240.0 / s.tempo)

    def compose(self):
        orch = Orchestra(self.tempos)
        for s in self.sections:
            arp = any(t[0] == "arp" for t in s.textures)
            for texture in s.textures:
                self._texture(orch, s, texture, arp)
        return orch.stems

    @staticmethod
    def _sub(section, bar):
        """The section from bar `bar` on (a texture that enters late)."""
        return Section(section.name, section.start, section.end, section.chords[bar:], bar=section.bar + bar)

    def _texture(self, o, s, texture, arp):
        kind, *args = texture
        if kind == "pad":
            dyn, violins, enter, basses = (args + [True, 0, True][len(args) - 1:])[:4]
            o.pad(self._sub(s, enter), dyn, violins, basses)
        elif kind == "arp":
            o.arp(s, args[0], args[1])
        elif kind == "octaves":
            o.level(o.piano, s, args[0], staff=2)
            for t, length, chord in o.spans(s):
                b = chord.bass_in(28, 40, 34)
                o.piano.add(t, length, (b, b + 12), staff=2, voice=2)
                if not arp:
                    o.piano.pedal(t, t + length)
        elif kind == "piano_melody":
            text, dyn = args[0], args[1]
            double = args[2] if len(args) > 2 else False
            bar = args[3] if len(args) > 3 else 0
            o.melody(o.piano, self._sub(s, bar), text, dyn, octave_double=double)
        elif kind == "piano_chords":
            o.level(o.piano, s, args[0])
            o.piano_chords(s, args[0])
        elif kind == "violins":
            bar = args[2] if len(args) > 2 else 0
            o.melody(o.vn1, self._sub(s, bar), args[0], args[1])
        elif kind == "flute":
            bar = args[3] if len(args) > 3 else 0
            o.melody(o.fl, self._sub(s, bar), args[0], args[1], shift=args[2])
        elif kind == "horn_melody":
            bar = args[2] if len(args) > 2 else 0
            o.melody(o.hn, self._sub(s, bar), args[0], args[1], voice=2)
        elif kind == "ostinato":
            bar = args[3] if len(args) > 3 else 0
            o.ostinato(self._sub(s, bar), args[0], args[1], args[2])
        elif kind == "brass":
            dyn, horns, low = args[0], args[1], args[2]
            bar = args[3] if len(args) > 3 else 0
            o.brass(self._sub(s, bar), dyn, horns, low)
        elif kind == "winds":
            bar = args[1] if len(args) > 1 else 0
            o.winds(self._sub(s, bar), args[0])
        else:
            raise ValueError(f"unknown texture {kind}")

    def write(self, folder):
        folder.mkdir(parents=True, exist_ok=True)
        paths = {}
        for name, stem in self.compose().items():
            paths[name] = folder / f"{name}.musicxml"
            stem.write(paths[name])
        return paths

    def bar_map(self):
        return [(i + 1, t, self.tempos[i]) for i, t in enumerate(self.bar_times)]
