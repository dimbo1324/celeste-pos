"""Textures of the score: how a chord progression becomes notes for the piano, strings, brass and winds.

The orchestra is split into four stems (keys, strings, brass, winds), each one MusicXML score that
MuseScore plays with Muse Sounds; the stems share one tempo map, so they line up sample for sample."""
from .musicxml import BAR, Score
from .theory import Chord, Voicer, pitch

Q = 12


def parse_melody(text):
    """`F#5:2 E5:1 | r:1 D5:3` -> [(pitch or None, beats)]; bar lines are only for the reader."""
    out = []
    for token in text.replace("|", " ").split():
        name, _, beats = token.partition(":")
        out.append((None if name == "r" else pitch(name), float(beats)))
    return out


class Orchestra:
    def __init__(self, tempos):
        self.stems = {
            "keys": Score("Celeste: keys", tempos),
            "strings": Score("Celeste: strings", tempos),
            "brass": Score("Celeste: brass", tempos),
            "winds": Score("Celeste: winds", tempos),
        }
        k, s, b, w = (self.stems[n] for n in ("keys", "strings", "brass", "winds"))
        self.piano = k.part("Piano", "keyboard.piano", ("G", "F"))
        self.vn1 = s.part("Violins 1", "strings.violin")
        self.vn2 = s.part("Violins 2", "strings.violin")
        self.vla = s.part("Violas", "strings.viola", ("C",))
        self.vc = s.part("Violoncellos", "strings.cello", ("F",))
        self.cb = s.part("Contrabasses", "strings.contrabass", ("F",), (0, 0, -1))
        self.hn = b.part("Horns", "brass.french-horn", ("G",), (-4, -7, 0))
        self.tbn = b.part("Trombones", "brass.trombone", ("F",))
        self.tba = b.part("Tuba", "brass.tuba", ("F",))
        self.fl = w.part("Flute", "wind.flutes.flute")
        self.ob = w.part("Oboe", "wind.reed.oboe")
        self.cl = w.part("Clarinet in Bb", "wind.reed.clarinet.bflat", ("G",), (-1, -2, 0))
        self.bn = w.part("Bassoon", "wind.reed.bassoon", ("F",))
        self.strings_voicer = Voicer([(50, 64), (57, 72), (64, 81)])
        self.horn_voicer = Voicer([(53, 65), (57, 69), (60, 74)])
        self.trombone_voicer = Voicer([(43, 55), (48, 62)])
        self.winds_voicer = Voicer([(55, 70), (64, 79)])
        self.keys_voicer = Voicer([(57, 67), (60, 71), (64, 76)])
        self.bass_last = 38
        self.cello_last = 45

    # ---- helpers -------------------------------------------------------------------------------

    @staticmethod
    def spans(section):
        """(start tick, length, chord) of every chord of the section."""
        out = []
        for b, bar in enumerate(section.chords):
            t = (section.bar + b) * BAR
            parts = bar.split()
            for token in parts:
                symbol, _, beats = token.partition(":")
                length = int(float(beats) * Q) if beats else BAR // len(parts)
                out.append((t, length, Chord.parse(symbol)))
                t += length
        return out

    @staticmethod
    def level(part, section, value, staff=1):
        if not value:
            return
        lo, _, hi = value.partition(">") if ">" in value else value.partition("<")
        start, end = section.bar * BAR, (section.bar + len(section.chords)) * BAR
        part.dynamic(start, lo, staff)
        if hi:
            part.hairpin(start + Q, end - 3, "diminuendo" if ">" in value else "crescendo", staff)
            part.dynamic(end - 3, hi, staff)

    def _bass(self, chord, low=28, high=43):
        self.bass_last = chord.bass_in(low, high, self.bass_last)
        return self.bass_last

    # ---- textures ------------------------------------------------------------------------------

    def pad(self, section, dyn, violins=True, basses=True):
        """Sustained strings: basses on the bass note, cellos on the root, violas and violins voiced."""
        for p in (self.vla, self.vn2) + ((self.vn1,) if violins else ()):
            self.level(p, section, dyn)
        self.level(self.vc, section, dyn)
        if basses:
            self.level(self.cb, section, dyn)
        for t, length, chord in self.spans(section):
            upper = self.strings_voicer.voice(chord)
            self.vla.add(t, length, (upper[0],))
            self.vn2.add(t, length, (upper[1],))
            if violins:
                self.vn1.add(t, length, (upper[2],))
            self.cello_last = chord.bass_in(36, 52, self.cello_last)
            self.vc.add(t, length, (self.cello_last,))
            if basses:
                self.cb.add(t, length, (self._bass(chord),))

    def arp(self, section, dyn, pattern="8", low=36, high=50):
        """Piano left hand: a rolling figure over each chord, pedalled per chord."""
        figures = {"8": ([0, 1, 2, 3, 4, 3, 2, 1], 6), "4": ([0, 2, 3, 2], 12), "16": ([0, 1, 2, 3] * 2, 3),
                   "2": ([0, 2], 24)}
        steps, size = figures[pattern]
        self.level(self.piano, section, dyn, staff=2)
        for t, length, chord in self.spans(section):
            bass = chord.bass_in(low, high, (low + high) // 2)
            tones = [bass] + [p for p in chord.tones(bass + 1, bass + 30) if p % 12 != bass % 12 or p - bass >= 12][:5]
            n = 0
            for k in range(0, length, size):
                self.piano.add(t + k, size, (tones[steps[n % len(steps)] % len(tones)],), staff=2)
                n += 1
            self.piano.pedal(t, t + length)

    def melody(self, part, section, text, dyn, shift=0, staff=1, voice=1, bar=0, octave_double=False):
        self.level(part, section, dyn, staff)
        t = (section.bar + bar) * BAR
        for p, beats in parse_melody(text):
            length = int(beats * Q)
            if p is not None:
                notes = (p + shift, p + shift - 12) if octave_double else (p + shift,)
                part.add(t, length, notes, staff=staff, voice=voice, mark="tenuto")
            t += length

    def piano_chords(self, section, dyn, every=BAR):
        """Piano right hand: block chords under the melody (voice 2)."""
        for t, length, chord in self.spans(section):
            voiced = self.keys_voicer.voice(chord)
            for k in range(0, length, every):
                self.piano.add(t + k, min(every, length - k), voiced, voice=2)

    def ostinato(self, section, dyn, which=("vc",), pattern="8"):
        """Short strings: staccato eighths or sixteenths on chord tones, an accent on every beat one."""
        figures = {"8": ([0, 0, 1, 0, 2, 0, 1, 0], 6), "16": ([0, 1, 2, 1] * 4, 3), "pulse": ([0] * 8, 6)}
        steps, size = figures[pattern]
        ranges = {"vc": (self.vc, 36, 50), "vla": (self.vla, 50, 64), "cb": (self.cb, 28, 43), "vn2": (self.vn2, 59, 74)}
        for key in which:
            part, low, high = ranges[key]
            self.level(part, section, dyn)
            for t, length, chord in self.spans(section):
                base = chord.bass_in(low, high, (low + high) // 2) if key in ("vc", "cb") else \
                    min(chord.tones(low, high), key=lambda p: abs(p - (low + high) / 2))
                tones = [base] + [p for p in chord.tones(base + 1, base + 19)][:3]
                n = 0
                for k in range(0, length, size):
                    mark = "accent" if (t + k) % BAR == 0 else "staccato"
                    part.add(t + k, size, (tones[steps[n % len(steps)] % len(tones)],), voice=2, mark=mark)
                    n += 1

    def brass(self, section, dyn, horns=True, low=True):
        if horns:
            self.level(self.hn, section, dyn)
        if low:
            self.level(self.tbn, section, dyn)
            self.level(self.tba, section, dyn)
        for t, length, chord in self.spans(section):
            if horns:
                self.hn.add(t, length, self.horn_voicer.voice(chord))
            if low:
                self.tbn.add(t, length, self.trombone_voicer.voice(chord))
                self.tba.add(t, length, (chord.bass_in(29, 43, 36),))

    def winds(self, section, dyn):
        self.level(self.cl, section, dyn)
        self.level(self.ob, section, dyn)
        self.level(self.bn, section, dyn)
        for t, length, chord in self.spans(section):
            a, b = self.winds_voicer.voice(chord)
            self.cl.add(t, length, (a,))
            self.ob.add(t, length, (b,))
            self.bn.add(t, length, (chord.bass_in(36, 52, 43),))
