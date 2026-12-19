"""Mixing and mastering: the four orchestra stems in a synthetic hall, a loudness ride per section
of the score, the two effect buses with their own halls, the score ducked under the effect hits, a
glue compressor, loudness for YouTube (-14 LUFS integrated) and a true-peak ceiling of -1.5 dBTP
(margin for the AAC encoder under the -1 dBTP limit)."""
import subprocess

import numpy as np
import soundfile as sf
import soxr
from pedalboard import Compressor, HighpassFilter, Pedalboard
from scipy import signal
from scipy.ndimage import uniform_filter1d

from . import dsp
from .cues import Film
from .dsp import RATE, Loudness, db
from .score import Composer

TARGET_LUFS = -14.0
CEILING_DBTP = -1.5
# loudness of the score per section before mastering, LUFS: the dramatic arc of the film
ARC = {"hook": -25, "meet": -21, "idea": -21.5, "checkout": -22.5, "paid": -18, "path": -18.5, "approved": -15.5,
       "smile": -23.5, "security": -19.5, "privacy": -22.5, "enrol": -20, "deploy": -18, "today": -22.5,
       "market": -15.5, "breath": -21, "climax": -14.5}
# per stem: gain dB, high-pass Hz, hall send
STEMS = {"keys": (0.0, 30, 0.16), "strings": (-1.0, 30, 0.26), "brass": (-2.0, 40, 0.24), "winds": (-3.0, 80, 0.3)}
FX_GAIN, CINE_GAIN = 6.0, 6.0


class Mixer:
    def __init__(self, stems_dir, log=print):
        self.stems_dir = stems_dir
        self.n = int(Film.DURATION * RATE)
        self.log = log

    def _fit(self, x):
        out = np.zeros((self.n, 2), np.float32)
        m = min(self.n, len(x))
        out[:m] = x[:m]
        return out

    def load_stem(self, name):
        data, sr = sf.read(str(self.stems_dir / f"{name}.wav"), always_2d=True, dtype="float32")
        if sr != RATE:
            data = soxr.resample(data, sr, RATE).astype(np.float32)
        return self._fit(data)

    def music(self):
        hall = dsp.hall(2.6, seed=21, bright=0.6)
        dry = np.zeros((self.n, 2), np.float32)
        send = np.zeros_like(dry)
        for name, (gain, hp, verb) in STEMS.items():
            x = dsp.butter(self.load_stem(name), "highpass", hp) * db(gain)
            dry += x
            send += x * verb
        mix = dry + dsp.convolve(send, hall)
        return self.ride(mix)

    def ride(self, x):
        """Gain per section so each one sits at its loudness in the arc; changes glide over one
        second around the section borders; at most 9 dB either way."""
        sections = Composer().sections
        points = []
        for s in sections:
            a, b = int(s.start * RATE), int(s.end * RATE)
            measured = Loudness.integrated(x[a:b]) if b - a > RATE else ARC[s.name]
            g = float(np.clip(ARC[s.name] - measured, -9, 9))
            points.append((s.start, s.end, g))
            self.log(f"ride {s.name:9s} measured {measured:6.1f} LUFS -> {g:+5.1f} dB")
        t = np.arange(self.n) / RATE
        curve = np.zeros(self.n, np.float32)
        for k, (a, b, g) in enumerate(points):
            curve[(t >= a) & (t < b)] = g
        width = int(1.0 * RATE)
        kernel = np.hanning(width)
        curve = signal.fftconvolve(np.pad(curve, width, mode="edge"), kernel / kernel.sum(), mode="same")[width:-width]
        return x * db(curve)[:, None].astype(np.float32)

    @staticmethod
    def duck(music, key, threshold_db=-30.0, depth_db=3.5, ratio=0.4):
        """Lower the score while `key` (effects now, a voice later) is loud: up to `depth_db`."""
        level = np.sqrt(np.maximum(uniform_filter1d((key ** 2).mean(axis=1), 480), 0)) + 1e-9
        level_db = 20 * np.log10(level)
        reduction = np.clip((level_db - threshold_db) * ratio, 0, depth_db)
        smooth = np.zeros_like(reduction)
        g, att, rel = 0.0, np.exp(-1 / (0.01 * RATE)), np.exp(-1 / (0.35 * RATE))
        step = 48
        for i in range(0, len(reduction), step):
            r = reduction[i:i + step].max()
            g = r + (g - r) * (att ** step if r > g else rel ** step)
            smooth[i:i + step] = g
        return music * db(-smooth)[:, None].astype(np.float32)

    def effects(self, fx, cine):
        fx_out = self._fit(fx.dry) + dsp.convolve(self._fit(fx.send), dsp.hall(1.9, seed=31, bright=0.75))
        cine_out = self._fit(cine.dry) + dsp.convolve(self._fit(cine.send), dsp.hall(3.4, seed=41, bright=0.5))
        return fx_out * db(FX_GAIN), cine_out * db(CINE_GAIN)

    def master(self, music, fx, cine):
        effects = fx + cine
        music = self.duck(music, effects)
        mix = music + effects
        board = Pedalboard([HighpassFilter(24.0), Compressor(threshold_db=-20.0, ratio=1.7, attack_ms=25.0,
                                                             release_ms=260.0)])
        mix = board(mix.T.astype(np.float32), RATE).T.astype(np.float32)
        t = np.arange(self.n) / RATE
        tail = np.clip((Film.DURATION - 0.4 - t) / 2.4, 0, 1) ** 1.5
        mix *= tail[:, None]
        gain = 0.0
        for _ in range(4):
            out = dsp.limit(mix * db(gain), CEILING_DBTP)
            lufs = Loudness.integrated(out)
            self.log(f"master gain {gain:+.2f} dB -> {lufs:.2f} LUFS")
            if abs(lufs - TARGET_LUFS) < 0.1:
                break
            gain += TARGET_LUFS - lufs
        return out, lufs, Loudness.true_peak(out)


def write_wav(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(path), x, RATE, subtype="PCM_24")


def mux(picture, sound, out):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(picture), "-i", str(sound), "-map", "0:v:0", "-map",
                    "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-shortest",
                    "-movflags", "+faststart", str(out)], check=True)


def measure(path):
    """Integrated loudness and true peak as ffmpeg's EBU R128 meter reports them."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-map", "0:a:0", "-af",
                        "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    lines = r.stderr.splitlines()
    tail = lines[next(i for i, s in enumerate(lines) if "Summary:" in s):]
    get = lambda key: float(next(s for s in tail if s.strip().startswith(key + ":")).split(":")[1].split()[0])  # noqa: E731
    return {"integrated": get("I"), "range": get("LRA"), "true_peak": get("Peak")}
