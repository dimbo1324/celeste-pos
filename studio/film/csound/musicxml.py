"""A small MusicXML writer for MuseScore: parts with staves and voices, notes tied across bar lines,
dynamics, hairpins, the piano pedal and a tempo for every bar.

Time is counted in ticks, 12 to a quarter note, 48 to a 4/4 bar; every note sits on the 16th grid."""
from dataclasses import dataclass, field
from xml.sax.saxutils import escape

from .theory import spell

DIVISIONS = 12
BAR = 48
GRID = 3
SIZES = ((48, "whole", 0), (36, "half", 1), (24, "half", 0), (18, "quarter", 1), (12, "quarter", 0),
         (9, "eighth", 1), (6, "eighth", 0), (3, "16th", 0))
DYNAMIC_LEVEL = {"ppp": 20, "pp": 33, "p": 49, "mp": 64, "mf": 80, "f": 96, "ff": 112, "fff": 126}


@dataclass
class Note:
    start: int
    length: int
    pitches: tuple
    staff: int = 1
    voice: int = 1
    mark: str = ""


@dataclass
class Part:
    """`staves`: clefs per staff, e.g. ("G", "F"); `transpose`: (diatonic, chromatic, octave change) for
    instruments written away from their sound; notes are always given at sounding pitch."""

    name: str
    sound: str
    staves: tuple = ("G",)
    transpose: tuple = None
    notes: list = field(default_factory=list)
    marks: list = field(default_factory=list)

    def add(self, start, length, pitches, staff=1, voice=1, mark=""):
        start, length = round(start / GRID) * GRID, round(length / GRID) * GRID
        if length > 0 and pitches:
            self.notes.append(Note(start, length, tuple(sorted(pitches)), staff, voice, mark))

    def dynamic(self, tick, level, staff=1):
        self.marks.append((round(tick / GRID) * GRID, staff, "dyn", level))

    def hairpin(self, start, end, kind, staff=1):
        self.marks.append((round(start / GRID) * GRID, staff, "wedge", kind))
        self.marks.append((round(end / GRID) * GRID, staff, "wedge", "stop"))

    def pedal(self, start, end):
        self.marks.append((round(start / GRID) * GRID, len(self.staves), "pedal", "start"))
        self.marks.append((max(round(end / GRID) * GRID - GRID, 0), len(self.staves), "pedal", "stop"))


def _pieces(length):
    out = []
    while length > 0:
        for size, kind, dots in SIZES:
            if size <= length:
                out.append((size, kind, dots))
                length -= size
                break
    return out


class Score:
    def __init__(self, title, tempos, fifths=2):
        self.title = title
        self.tempos = tempos
        self.fifths = fifths
        self.parts = []

    def part(self, *args, **kwargs):
        p = Part(*args, **kwargs)
        self.parts.append(p)
        return p

    def write(self, path):
        bars = len(self.tempos)
        out = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" '
               '"http://www.musicxml.org/dtds/partwise.dtd">',
               '<score-partwise version="4.0">',
               f"<work><work-title>{escape(self.title)}</work-title></work>", "<part-list>"]
        for i, p in enumerate(self.parts):
            out.append(f'<score-part id="P{i + 1}"><part-name>{escape(p.name)}</part-name>'
                       f'<score-instrument id="P{i + 1}-I1"><instrument-name>{escape(p.name)}</instrument-name>'
                       f"<instrument-sound>{p.sound}</instrument-sound></score-instrument></score-part>")
        out.append("</part-list>")
        for i, p in enumerate(self.parts):
            out.append(f'<part id="P{i + 1}">')
            streams = self._streams(p, bars)
            for m in range(bars):
                out.append(f'<measure number="{m + 1}">')
                if m == 0:
                    out.append(self._attributes(p))
                if i == 0:
                    bpm = f"{self.tempos[m]:.4f}".rstrip("0").rstrip(".")
                    out.append(f'<direction placement="above"><direction-type><words/></direction-type>'
                               f'<sound tempo="{bpm}"/></direction>')
                first = True
                for (staff, voice), items in sorted(streams.items()):
                    if not first:
                        out.append(f"<backup><duration>{BAR}</duration></backup>")
                    first = False
                    out.extend(self._measure(p, staff, voice, items[m], m))
                out.append("</measure>")
            out.append("</part>")
        out.append("</score-partwise>")
        path.write_text("\n".join(out), encoding="utf-8")

    def _attributes(self, p):
        a = [f"<attributes><divisions>{DIVISIONS}</divisions><key><fifths>{self.fifths}</fifths></key>"
             "<time><beats>4</beats><beat-type>4</beat-type></time>"]
        if len(p.staves) > 1:
            a.append(f"<staves>{len(p.staves)}</staves>")
        for k, clef in enumerate(p.staves):
            line = 2 if clef == "G" else 4 if clef == "F" else 3
            a.append(f'<clef number="{k + 1}"><sign>{clef}</sign><line>{line}</line></clef>')
        if p.transpose:
            d, c, o = p.transpose
            a.append(f"<transpose><diatonic>{d}</diatonic><chromatic>{c}</chromatic>"
                     + (f"<octave-change>{o}</octave-change>" if o else "") + "</transpose>")
        a.append("</attributes>")
        return "".join(a)

    def _streams(self, p, bars):
        """Notes of every (staff, voice) cut into bars: per bar a list of (offset, length, pitches, mark,
        tie_in, tie_out); a voice keeps one line, a later note cuts an earlier one short."""
        keys = sorted({(n.staff, n.voice) for n in p.notes}) or [(1, 1)]
        for k in range(1, len(p.staves) + 1):
            if not any(s == k for s, _ in keys):
                keys.append((k, 1))
        streams = {}
        for key in keys:
            notes = sorted((n for n in p.notes if (n.staff, n.voice) == key), key=lambda n: n.start)
            clean = []
            for n in notes:
                if clean and clean[-1].start == n.start:
                    clean[-1] = n
                    continue
                if clean and clean[-1].start + clean[-1].length > n.start:
                    clean[-1].length = n.start - clean[-1].start
                clean.append(n)
            per_bar = [[] for _ in range(bars)]
            for n in clean:
                t, end = n.start, min(n.start + n.length, bars * BAR)
                while t < end:
                    m = t // BAR
                    cut = min(end, (m + 1) * BAR)
                    per_bar[m].append((t - m * BAR, cut - t, n.pitches, n.mark if t == n.start else "",
                                       t > n.start, cut < end))
                    t = cut
            streams[key] = per_bar
        return streams

    def _directions(self, p, staff, m, lo, hi, first_voice):
        if not first_voice:
            return []
        out = []
        for tick, st, kind, value in p.marks:
            if st != staff or not (m * BAR + lo <= tick < m * BAR + hi):
                continue
            offset = tick - m * BAR - lo
            off = f"<offset>{offset}</offset>" if offset else ""
            if kind == "dyn":
                out.append(f'<direction placement="below"><direction-type><dynamics><{value}/></dynamics>'
                           f"</direction-type>{off}<staff>{staff}</staff>"
                           f'<sound dynamics="{DYNAMIC_LEVEL[value]}"/></direction>')
            elif kind == "wedge":
                out.append(f'<direction placement="below"><direction-type><wedge type="{value}"/>'
                           f"</direction-type>{off}<staff>{staff}</staff></direction>")
            else:
                out.append(f'<direction placement="below"><direction-type><pedal type="{value}" line="yes"/>'
                           f"</direction-type>{off}<staff>{staff}</staff></direction>")
        return out

    def _measure(self, p, staff, voice, items, m):
        out, cursor = [], 0
        first_voice = voice == min(v for s, v in self._voices(p) if s == staff)
        for off, length, pitches, mark, tie_in, tie_out in items + [(BAR, 0, (), "", False, False)]:
            if off > cursor:
                out.extend(self._directions(p, staff, m, cursor, off, first_voice))
                out.extend(self._rest(cursor, off - cursor, staff, voice))
                cursor = off
            if not length:
                break
            out.extend(self._directions(p, staff, m, off, off + length, first_voice))
            pieces = _pieces(length)
            shift = (p.transpose[1] + 12 * p.transpose[2]) if p.transpose else 0
            for k, (size, kind, dots) in enumerate(pieces):
                t_in = tie_in or k > 0
                t_out = tie_out or k < len(pieces) - 1
                for j, pch in enumerate(pitches):
                    step, alter, octave = spell(pch - shift)
                    x = ["<note>", "<chord/>" if j else "",
                         f"<pitch><step>{step}</step>" + (f"<alter>{alter}</alter>" if alter else "")
                         + f"<octave>{octave}</octave></pitch><duration>{size}</duration>",
                         '<tie type="stop"/>' if t_in else "", '<tie type="start"/>' if t_out else "",
                         f"<voice>{voice}</voice><type>{kind}</type>", "<dot/>" * dots, f"<staff>{staff}</staff>"]
                    notations = []
                    if t_in:
                        notations.append('<tied type="stop"/>')
                    if t_out:
                        notations.append('<tied type="start"/>')
                    if mark and k == 0:
                        notations.append(f"<articulations><{mark}/></articulations>")
                    if notations:
                        x.append("<notations>" + "".join(notations) + "</notations>")
                    x.append("</note>")
                    out.append("".join(x))
            cursor = off + length
        return out

    @staticmethod
    def _voices(p):
        keys = {(n.staff, n.voice) for n in p.notes}
        for k in range(1, len(p.staves) + 1):
            keys.add((k, 1)) if not any(s == k for s, _ in keys) else None
        return keys

    @staticmethod
    def _rest(start, length, staff, voice):
        if length == BAR:
            return [f'<note><rest measure="yes"/><duration>{BAR}</duration><voice>{voice}</voice>'
                    f"<staff>{staff}</staff></note>"]
        out = []
        for size, kind, dots in _pieces(length):
            out.append(f"<note><rest/><duration>{size}</duration><voice>{voice}</voice><type>{kind}</type>"
                       + "<dot/>" * dots + f"<staff>{staff}</staff></note>")
        return out
