"""The sound design on the cue sheet: interface sounds for what happens on the terminal and in the
schemes (scan, smile, ticks, packets, refusals, the payment), and the cinematic layer (whooshes on
the transitions, risers, impacts, the climax, drones under the dark chapters).

Two buses come out: `fx` (interface and small events) and `cine` (the cinematic layer), each as a
dry signal and a reverb send. Levels are in dB relative to full scale of a normalized clip; the mix
sets the balance of the buses against the score."""
import numpy as np

from . import dsp
from .cues import Film, cue_sheet, key_moments
from .dsp import RATE, Noise, db, mono_to_stereo
from .samples import load


def hz(p):
    return 440.0 * 2 ** ((p - 69) / 12)


D_MAJOR = (62, 66, 69)


class Bus:
    def __init__(self, length):
        self.dry = np.zeros((int(length * RATE), 2), np.float32)
        self.send = np.zeros_like(self.dry)

    def add(self, clip, at, gain_db, verb=0.2):
        if clip.ndim == 1:
            clip = mono_to_stereo(clip)
        dsp.place(self.dry, clip, at, db(gain_db))
        if verb:
            dsp.place(self.send, clip, at, db(gain_db) * verb)


class SoundDesign:
    def __init__(self):
        self.length = Film.DURATION + 4.0
        self.fx = Bus(self.length)
        self.cine = Bus(self.length)
        self.noise = Noise(2026)

    # ---- building blocks ---------------------------------------------------------------------

    def sample(self, bus, key, at, gain_db, verb=0.2, pan=None, lowpass=None, length=None):
        s = load(key)
        clip = s.data
        if length is not None:
            clip = dsp.fade(clip[: int((s.anchor + length) * RATE)].copy(), 0.0, 0.08)
        if lowpass:
            clip = dsp.butter(clip, "lowpass", lowpass)
        if pan is not None:
            mono = clip.mean(axis=1)
            pans = np.linspace(pan[0], pan[1], len(mono)) if isinstance(pan, tuple) else pan
            clip = mono_to_stereo(mono, pans)
        bus.add(clip, at - s.anchor, gain_db, verb)

    def chime(self, at, pitches, gain_db, gap=0.085, release=0.9, verb=0.35):
        for k, p in enumerate(pitches):
            x = dsp.tone([hz(p)], release * 3 + 0.2, attack=0.004, release=release, harmonics=(1.0, 0.12, 0.03))
            self.fx.add(mono_to_stereo(x, 0.15 * (k - (len(pitches) - 1) / 2)), at + k * gap, gain_db, verb)

    def swish(self, n, lo, hi, pans):
        length = n / RATE
        x = self.noise.shaped(n, lambda t: lo * (hi / lo) ** (t / length), lambda t: 0.45 + 0 * t,
                              lambda t: np.sin(np.pi * np.clip(t / length, 0, 1)) ** 2)
        return mono_to_stereo(x, np.linspace(pans[0], pans[1], n))

    def riser(self, end, length, gain_db, top=7000.0):
        n = int(length * RATE)
        x = self.noise.shaped(n, lambda t: 250 * (top / 250) ** (t / length), lambda t: 0.6 - 0.3 * t / length,
                              lambda t: (t / length) ** 2.2)
        rise = sum(dsp.glide(hz(p) * 0.5, hz(p), length, attack=length * 0.9, release=10.0) for p in (50, 57, 62))
        clip = mono_to_stereo(0.7 * x + 0.25 * rise / 3)
        self.cine.add(dsp.fade(clip, 0.2, 0.015), end - length, gain_db, 0.4)

    def reverse_swell(self, end, pitches, length, gain_db, bus=None):
        """A chord sent into the hall and played backwards: it sucks in towards `end`."""
        x = dsp.tone([hz(p) for p in pitches], length, attack=0.003, release=length * 0.25, harmonics=(1.0, 0.3, 0.1),
                     detune=0.002)
        wet = dsp.convolve(mono_to_stereo(np.concatenate([x, np.zeros(int(1.5 * RATE), np.float32)])),
                           dsp.hall(2.8, length=3.0, seed=9))
        rev = wet[::-1][-int(length * RATE):].copy()
        rev = rev / (np.abs(rev).max() + 1e-9)
        (bus or self.cine).add(dsp.fade(rev, 0.3, 0.01), end - length, gain_db, 0.15)

    def shimmer(self, bus, at, pitches, length, gain_db, density=14.0, verb=0.6, seed=1, grain=(0.08, 0.5)):
        bus.add(dsp.shimmer(pitches, length, density, seed, grain), at, gain_db, verb)

    def drone(self, start, end, pitches, gain_db, trem=0.18):
        n = int((end - start) * RATE)
        t = dsp.seconds(n)
        x = dsp.tone([hz(p) for p in pitches], end - start, attack=3.0, release=1e3, harmonics=(1.0, 0.35, 0.12),
                     detune=0.0015, seed=3)
        x *= 1 - trem * (0.5 + 0.5 * np.sin(2 * np.pi * 0.23 * t))
        rumble = dsp.butter(self.noise.white(n), "lowpass", 180, 4) * 0.25
        clip = dsp.fade(mono_to_stereo(x + rumble), 2.5, 3.0)
        self.cine.add(clip / (np.abs(clip).max() + 1e-9), start, gain_db, 0.3)

    # ---- cues --------------------------------------------------------------------------------

    def cue(self, c):
        t, v, pan = c.time, c.value, c.pan
        f = self.fx
        k = c.kind
        if k == "power":
            self.fx.add(dsp.tone([hz(38), hz(50)], 1.4, attack=0.35, release=0.5), t, -27, 0.1)
            self.sample(f, "select", t + 0.3, -28)
        elif k == "face_on":
            self.sample(f, "zoom", t, -24, pan=0.2)
            self.fx.add(dsp.glide(1400, 2100, 0.25, attack=0.02, release=0.08), t, -34, 0.4)
        elif k == "scan":
            n = int((v + 0.4) * RATE)
            x = self.noise.shaped(n, lambda tt: 2600 + 1700 * np.sin(2 * np.pi * tt / 1.5), lambda tt: 0.35 + 0 * tt,
                                  lambda tt: np.clip(tt / 0.3, 0, 1) * np.clip((v + 0.4 - tt) / 0.4, 0, 1))
            self.fx.add(mono_to_stereo(x, 0.25 * np.sin(np.linspace(0, v, n) * 2.0)), t, -32, 0.3)
            self.sample(f, "scanner", t, -27, length=min(v, 4.6), lowpass=9000)
        elif k == "chip":
            self.sample(f, "tick", t, -22, verb=0.1)
            self.fx.add(dsp.tone([hz(93)], 0.35, attack=0.002, release=0.07, harmonics=(1.0,)), t, -32, 0.4)
        elif k == "plate":
            self.sample(f, "window", t, -34, pan=pan)
        elif k == "tap":
            self.sample(f, "select", t, -20)
            self.sample(f, "click", t, -26)
        elif k == "smile":
            n = int((v + 1.2) * RATE)
            air = self.noise.shaped(n, lambda tt: 400 * 6 ** np.clip(tt / max(v, 0.3), 0, 1), lambda tt: 0.5 + 0 * tt,
                                    lambda tt: np.clip(tt / max(v, 0.3), 0, 1) * np.exp(-np.maximum(tt - v, 0) / 0.5))
            self.fx.add(mono_to_stereo(air), t, -29, 0.5)
            x = dsp.tone([hz(p + 12) for p in D_MAJOR], v + 1.2, attack=max(v, 0.3), release=0.6, harmonics=(1.0, 0.08))
            self.fx.add(x, t, -27, 0.6)
        elif k == "smile_off":
            self.fx.add(dsp.glide(hz(81), hz(76), 0.6, attack=0.05, release=0.25), t, -32, 0.5)
        elif k == "confirm":
            self.chime(t, (69, 74), -27)
        elif k == "paid":
            self._paid(t, v)
        elif k == "glint":
            self.shimmer(f, t, (98, 102, 105, 110), 0.7, -36, density=30, grain=(0.04, 0.2), seed=int(t))
        elif k == "emblem":
            self.fx.add(dsp.tone([hz(38)], 3.0, attack=1.2, release=1.5), t, -26, 0.2)
            self.shimmer(f, t + 0.2, (74, 78, 81, 86), 2.6, -34, density=10, seed=4)
            self.sample(f, "window", t, -28)
        elif k == "settle":
            self.sample(f, "thud", t, -33, lowpass=700)
        elif k == "drift":
            self.sample(self.cine, "whoosh_air", t + 0.6, -32, pan=(-0.5, 0.5))
        elif k == "lit":
            self.chime(t, ((74, 78, 81)[int(v) % 3],), -30, release=0.6)
            self.sample(f, "feedback", t, -34)
        elif k == "packet":
            n = int(max(v, 0.4) * RATE)
            self.fx.add(self.swish(n, 1800, 4200, (pan - 0.4, pan + 0.4)), t, -28, 0.3)
            self.sample(f, "glitch_in", t + 0.05, -42, lowpass=7000)
        elif k == "draw":
            self.shimmer(f, t, (74, 78, 81, 86, 90, 93), v, -33, density=9, grain=(0.15, 0.6), seed=6)
        elif k == "consent":
            self.shimmer(f, t, (86, 90, 93, 98), 2.2, -32, density=16, seed=7)
            self.chime(t, (78, 81), -31, gap=0.12)
        elif k == "gate":
            self.sample(f, "window", t, -27)
            self.sample(f, "tick", t + 0.1, -26)
        elif k == "done":
            self.chime(t, (81,), -30, release=0.35)
            self.sample(f, "tick", t, -27)
        elif k == "store":
            self.sample(f, "thud", t, -34, lowpass=600)
            self.sample(f, "data", t, -40, length=0.7, lowpass=6000)
        elif k == "known":
            self.chime(t, (78, 81), -33, gap=0.1, release=0.5)
        elif k == "deny":
            self._deny(t, v, pan)
        elif k == "gate_pass":
            self.sample(f, "tick", t, -25, pan=pan)
            self.fx.add(mono_to_stereo(dsp.glide(hz(74), hz(81), 0.3, attack=0.004, release=0.08), pan), t, -31, 0.3)
        elif k == "token":
            self.sample(f, "whoosh_fast", t + 0.25, -36, pan=(-0.6, -0.2))
        elif k == "data":
            self.sample(f, "data", t, -27, length=min(v, 4.2), lowpass=5000)
        elif k == "dissolve":
            self._dissolve(t, v)
        elif k == "link":
            self.chime(t, (74, 81), -32, gap=0.0, release=0.7)
        elif k == "chain":
            for j in range(int(v / 0.35)):
                self.sample(f, "tick", t + j * 0.35, -21, pan=0.3 * (-1) ** j)
        elif k == "seal":
            self.sample(f, "thud", t, -28, lowpass=900)
            self.chime(t + 0.05, (74, 81, 86), -30, gap=0.06)
        elif k == "theme_flip":
            self.sample(f, "ui_transition", t + 0.3, -25)
            self.sample(f, "reverse_glass", t + 0.25, -31)
        elif k == "card":
            self.sample(self.cine, "whoosh_air", t + 0.35, -34, pan=(0.3, -0.1))
            self.sample(f, "thud", t + 0.4, -32, lowpass=500)
        elif k == "fact":
            self.sample(self.cine, "impact", t, -22, verb=0.4)
            self.sample(self.cine, "boom", t, -26, verb=0.2)
            self.cine.add(mono_to_stereo(dsp.boom(1.8, 70, 36)), t, -20, 0.1)
        elif k == "spark":
            self.riser(t + v, v + 0.2, -24)
            self.sample(self.cine, "riser", t + v, -22, verb=0.3)
            self.shimmer(f, t, (81, 86, 90, 93), v, -40, density=12, seed=8)
        elif k == "climax":
            self._climax(t)
        elif k == "logo":
            self.shimmer(f, t, (74, 78, 81, 86, 90), 3.5, -26, density=14, seed=9)
            self.sample(self.cine, "whoosh_air", t + 0.25, -28)
            self.cine.add(dsp.tone([hz(38), hz(50)], 4.0, attack=0.6, release=1.6), t, -30, 0.2)
        elif k.startswith("cut_"):
            self._transition(k[4:], t, v)
        else:
            raise ValueError(f"no sound for cue {k}")

    def _paid(self, t, size):
        self.chime(t, (69, 74), -27 + 4 * (size - 1))
        self.sample(self.fx, "confirm", t, -31 + 4 * (size - 1))
        self.fx.add(dsp.tone([hz(p) for p in (50, 62, 66, 69)], 2.6, attack=0.04, release=1.2, harmonics=(1.0, 0.15)),
                    t, -35 + 6 * (size - 1), 0.5)
        if size >= 1:
            self.cine.add(mono_to_stereo(dsp.boom(1.6, 72, 38)), t, -22, 0.1)
            self.shimmer(self.fx, t + 0.05, (86, 90, 93, 98), 1.6, -36, density=18, seed=int(t))

    def _deny(self, t, size, pan):
        thud = dsp.boom(0.7, 95, 48, punch=0.006)
        self.fx.add(mono_to_stereo(thud, pan), t, -24 + 4 * (size - 1), 0.15)
        cluster = dsp.butter(dsp.tone([hz(47), hz(48), hz(54)], 0.9, attack=0.01, release=0.3, harmonics=(1.0, 0.4, 0.2)),
                             "lowpass", 1400)
        self.fx.add(mono_to_stereo(cluster, pan), t, -30 + 4 * (size - 1), 0.25)
        self.sample(self.fx, "noisy_impact", t, -34, pan=pan, lowpass=4000)

    def _dissolve(self, t, length):
        self.shimmer(self.fx, t, (98, 100, 102, 105, 107), length, -30, density=55, grain=(0.02, 0.09), seed=12)
        n = int(length * RATE)
        x = self.noise.shaped(n, lambda tt: 7000 * (1200 / 7000) ** (tt / length), lambda tt: 0.4 + 0 * tt,
                              lambda tt: np.exp(-tt / (length * 0.5)))
        self.fx.add(mono_to_stereo(x, np.linspace(-0.2, 0.3, n)), t, -32, 0.4)

    def _climax(self, t):
        self.sample(self.cine, "hit", t, -12, verb=0.35)
        self.sample(self.cine, "impact", t, -18, verb=0.3)
        self.cine.add(mono_to_stereo(dsp.boom(3.8, 60, 28)), t, -12, 0.1)
        self.reverse_swell(t, (50, 57, 62, 66, 69), 2.2, -24)
        self.shimmer(self.fx, t + 0.05, (86, 90, 93, 98, 102), 4.5, -30, density=20, seed=21)

    def _transition(self, kind, t, length):
        c = self.cine
        if kind == "push":
            self.sample(c, "whoosh_low", t, -24, pan=(-0.3, 0.3))
            self.cine.add(mono_to_stereo(dsp.boom(1.4, 70, 40)), t, -26, 0.15)
        elif kind == "dawn":
            self.reverse_swell(t + 0.35, (62, 69, 74, 78), 1.6, -28)
            self.shimmer(self.fx, t, (86, 90, 93, 98), 2.4, -34, density=18, seed=int(t))
            self.sample(c, "whoosh_air", t + 0.2, -32)
        elif kind == "whip":
            self.sample(c, "whoosh_fast", t, -22, pan=(-0.8, 0.8))
            self.sample(c, "whoosh_air", t, -32, pan=(-0.6, 0.6))
        elif kind == "cut":
            self.sample(c, "thud", t, -30, lowpass=900)
        elif kind == "eclipse":
            self.sample(c, "whoosh_heavy", t - 0.15, -26, pan=(0.6, -0.6))
            self.cine.add(mono_to_stereo(dsp.boom(2.4, 64, 32)), t, -22, 0.15)
        elif kind == "sweep":
            self.sample(c, "whoosh_air", t, -26, pan=(-0.7, 0.7))
            self.cine.add(self.swish(int(1.3 * RATE), 3000, 9000, (-0.8, 0.8)), t - 0.65, -34, 0.5)
        elif kind == "fade":
            self.sample(c, "reverse_glass", t - 0.05, -32)
            self.cine.add(mono_to_stereo(dsp.boom(2.0, 55, 30)), t, -30, 0.2)
        else:
            raise ValueError(kind)

    def specials(self):
        """Layers that belong to a stretch of the film rather than one event."""
        k = key_moments()
        self.drone(0.0, 12.6, (35, 47), -30)
        self.drone(175.0, 215.6, (35, 42, 47), -31)
        self.sample(self.cine, "braam", 175.45, -24, verb=0.4, lowpass=6000)
        self.riser(k["path_paid"], 4.0, -28)
        self.sample(self.cine, "hit", k["path_paid"], -20, verb=0.35)
        self.sample(self.cine, "metal_sub", Film.at(7, 30.4), -30, verb=0.3, lowpass=3000)
        self.reverse_swell(k["checkout_paid"], (62, 66, 69, 74), 1.4, -30)

    def build(self):
        for c in cue_sheet():
            self.cue(c)
        self.specials()
        return self.fx, self.cine
