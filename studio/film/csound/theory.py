"""Pitches, chord symbols and voice leading: the small amount of music theory the score needs.

Pitches are MIDI numbers (60 = C4). A chord symbol is a root, a quality and an optional bass:
`Bm`, `Gmaj7`, `Asus4`, `D/F#`, `Em7`, `Dadd9`."""
from dataclasses import dataclass
from itertools import product

NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
QUALITIES = {
    "": (0, 4, 7), "m": (0, 3, 7), "maj7": (0, 4, 7, 11), "m7": (0, 3, 7, 10), "7": (0, 4, 7, 10),
    "sus4": (0, 5, 7), "sus2": (0, 2, 7), "add9": (0, 4, 7, 14), "madd9": (0, 3, 7, 14), "5": (0, 7),
    "6": (0, 4, 7, 9), "m6": (0, 3, 7, 9), "maj9": (0, 4, 7, 11, 14),
}


def pc(name):
    base = NAMES[name[0]]
    for ch in name[1:]:
        base += 1 if ch == "#" else -1 if ch == "b" else 0
    return base % 12


def pitch(text):
    """`F#5` -> 78."""
    i = 1
    while i < len(text) and text[i] in "#b":
        i += 1
    return 12 * (int(text[i:]) + 1) + pc(text[:i])


def spell(p):
    """MIDI -> (step, alter, octave), sharps preferred (the score lives in D major and B minor)."""
    steps = ("C", 0), ("C", 1), ("D", 0), ("D", 1), ("E", 0), ("F", 0), ("F", 1), ("G", 0), ("G", 1), ("A", 0), \
        ("A", 1), ("B", 0)
    step, alter = steps[p % 12]
    return step, alter, p // 12 - 1


@dataclass(frozen=True)
class Chord:
    root: int
    intervals: tuple
    bass: int

    @classmethod
    def parse(cls, symbol):
        main, _, bass = symbol.partition("/")
        i = 2 if len(main) > 1 and main[1] in "#b" else 1
        root = pc(main[:i])
        return cls(root, QUALITIES[main[i:]], pc(bass) if bass else root)

    @property
    def classes(self):
        return {(self.root + iv) % 12 for iv in self.intervals}

    @property
    def third(self):
        for iv in self.intervals:
            if iv in (3, 4):
                return (self.root + iv) % 12
        return None

    def tones(self, low, high):
        """Every chord tone in [low, high], ascending."""
        return [p for p in range(low, high + 1) if p % 12 in self.classes]

    def bass_in(self, low, high, near=None):
        options = [p for p in range(low, high + 1) if p % 12 == self.bass]
        return min(options, key=lambda p: abs(p - (near if near is not None else (low + high) / 2)))


class Voicer:
    """Voice leading for a group of voices with ranges: each new chord takes the tones nearest to the
    previous ones, covering the third and as many distinct pitch classes as possible."""

    def __init__(self, ranges):
        self.ranges = ranges
        self.last = None

    def voice(self, chord):
        options = [chord.tones(lo, hi) for lo, hi in self.ranges]
        best, best_cost = None, None
        for combo in product(*options):
            if any(b < a for a, b in zip(combo, combo[1:])):
                continue
            classes = {p % 12 for p in combo}
            cost = 0.0
            if self.last:
                cost += sum(abs(a - b) for a, b in zip(combo, self.last))
            else:
                cost += sum(abs(p - (lo + hi) / 2) for p, (lo, hi) in zip(combo, self.ranges)) * 0.3
            if chord.third is not None and chord.third not in classes:
                cost += 14
            cost += 5 * (len(combo) - len(classes))
            cost += sum(4 for a, b in zip(combo, combo[1:]) if b - a < 3)
            if best_cost is None or cost < best_cost:
                best, best_cost = combo, cost
        self.last = best
        return list(best)
