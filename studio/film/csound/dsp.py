"""Sound synthesis and processing in NumPy: noise shaped in time and frequency (whooshes, risers),
tones, booms, shimmer, a synthetic hall for convolution reverb, panning, filters, loudness (ITU-R
BS.1770-4) and a true-peak limiter. All signals are float32 stereo arrays of shape (samples, 2) at
`RATE`."""
import numpy as np
from scipy import signal

RATE = 48000


def silence(seconds):
    return np.zeros((int(round(seconds * RATE)), 2), np.float32)


def seconds(n):
    return np.arange(n) / RATE


def mono_to_stereo(x, pan=0.0):
    """Constant-power pan; `pan` from -1 (left) to 1 (right), a number or an array per sample."""
    angle = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    return np.stack([x * np.cos(angle), x * np.sin(angle)], axis=1).astype(np.float32)


def fade(x, fade_in=0.005, fade_out=0.02):
    n = len(x)
    a, b = min(n, int(fade_in * RATE)), min(n, int(fade_out * RATE))
    env = np.ones(n, np.float32)
    if a:
        env[:a] = np.linspace(0, 1, a) ** 2
    if b:
        env[n - b:] *= np.linspace(1, 0, b) ** 2
    return x * (env[:, None] if x.ndim == 2 else env)


def butter(x, kind, freq, order=2):
    sos = signal.butter(order, freq, btype=kind, fs=RATE, output="sos")
    return signal.sosfilt(sos, x, axis=0).astype(np.float32)


def shelf_tilt(x, db_per_octave, pivot=1000.0):
    """A gentle spectral tilt around `pivot` Hz, done in the frequency domain."""
    spec = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    gain = 10 ** (db_per_octave * np.log2(np.maximum(f, 20) / pivot) / 20)
    return np.fft.irfft(spec * gain[:, None], n=len(x), axis=0).astype(np.float32)


class Noise:
    def __init__(self, seed):
        self.rng = np.random.default_rng(seed)

    def white(self, n):
        return self.rng.standard_normal(n).astype(np.float32)

    def shaped(self, n, center, width, level):
        """Noise whose pass band follows `center(t)` Hz with relative width `width(t)` (octaves) and
        loudness `level(t)`; the three are functions of time in seconds over the clip."""
        nper = 1024
        _, _, z = signal.stft(self.white(n + nper), fs=RATE, nperseg=nper)
        freqs = np.fft.rfftfreq(nper, 1 / RATE)
        times = np.arange(z.shape[1]) * (nper // 2) / RATE
        c = np.maximum(center(times), 20.0)
        w = np.maximum(width(times), 0.05)
        logf = np.log2(np.maximum(freqs, 10.0))[:, None]
        mask = np.exp(-0.5 * ((logf - np.log2(c)[None, :]) / w[None, :]) ** 2)
        _, y = signal.istft(z * mask * level(times)[None, :], fs=RATE, nperseg=nper)
        y = y[:n].astype(np.float32)
        return y / (np.abs(y).max() + 1e-9)


def env_ar(n, attack, release, curve=2.0):
    """Attack to the peak, then an exponential-ish release over the rest of the clip."""
    t = seconds(n)
    up = np.clip(t / max(attack, 1e-4), 0, 1) ** curve
    down = np.exp(-np.maximum(t - attack, 0) / max(release, 1e-4))
    return (up * down).astype(np.float32)


def tone(freqs, length, attack=0.01, release=0.4, harmonics=(1.0, 0.18, 0.05), detune=0.0, seed=0):
    """Soft additive tone: each frequency with a few harmonics, a slow random detune per voice."""
    n = int(length * RATE)
    t = seconds(n)
    rng = np.random.default_rng(seed)
    out = np.zeros(n, np.float32)
    for f in np.atleast_1d(freqs):
        drift = 1 + detune * np.sin(2 * np.pi * rng.uniform(0.1, 0.4) * t + rng.uniform(0, 6.28))
        phase = 2 * np.pi * np.cumsum(f * drift) / RATE
        for k, a in enumerate(harmonics, start=1):
            if f * k < RATE / 2.2:
                out += a * np.sin(k * phase + rng.uniform(0, 6.28)).astype(np.float32)
    return (out * env_ar(n, attack, release) / max(1, len(np.atleast_1d(freqs)))).astype(np.float32)


def glide(f0, f1, length, attack=0.01, release=0.3, curve="exp"):
    n = int(length * RATE)
    u = np.linspace(0, 1, n)
    f = f0 * (f1 / f0) ** u if curve == "exp" else f0 + (f1 - f0) * u
    return (np.sin(2 * np.pi * np.cumsum(f) / RATE) * env_ar(n, attack, release)).astype(np.float32)


def boom(length=2.5, f0=62.0, f1=31.0, punch=0.012):
    """A sub drop: a sine falling from f0 to f1 with a short noise click on top."""
    n = int(length * RATE)
    t = seconds(n)
    f = f1 + (f0 - f1) * np.exp(-t / 0.18)
    body = np.sin(2 * np.pi * np.cumsum(f) / RATE) * np.exp(-t / (length * 0.32))
    click = Noise(11).white(n) * np.exp(-t / punch)
    click = butter(click, "lowpass", 2500)
    return (0.9 * body + 0.35 * click).astype(np.float32)


def shimmer(pitches, length, density=14.0, seed=1, grain=(0.08, 0.5), spread=0.8):
    """A cloud of soft sine grains on the given MIDI pitches: light, not bells (slow attacks)."""
    n = int(length * RATE)
    rng = np.random.default_rng(seed)
    out = np.zeros((n, 2), np.float32)
    count = max(1, int(density * length))
    for _ in range(count):
        p = rng.choice(pitches)
        f = 440.0 * 2 ** ((p - 69) / 12) * (1 + rng.normal(0, 0.0015))
        g = rng.uniform(*grain)
        start = rng.uniform(0, max(1e-3, length - g * 0.3))
        m = min(int(g * RATE), n - int(start * RATE))
        if m < 64:
            continue
        tt = seconds(m)
        win = np.sin(np.pi * np.linspace(0, 1, m)) ** 3
        x = np.sin(2 * np.pi * f * tt + rng.uniform(0, 6.28)) * win * rng.uniform(0.4, 1.0)
        s = int(start * RATE)
        out[s:s + m] += mono_to_stereo(x.astype(np.float32), rng.uniform(-spread, spread))
    return out / (np.abs(out).max() + 1e-9)


def hall(rt60=2.4, predelay=0.022, length=None, seed=5, bright=0.55):
    """A synthetic stereo hall: decorrelated noise with a frequency-dependent decay (highs die
    first), a few early reflections and a pre-delay."""
    length = length or rt60 * 1.3
    n = int(length * RATE)
    noise = Noise(seed)
    channels = []
    for ch in range(2):
        x = noise.white(n)
        bands = [(None, 400, 1.25), (400, 3000, 1.0), (3000, None, bright)]
        y = np.zeros(n, np.float32)
        t = seconds(n)
        for lo, hi, k in bands:
            part = butter(x, "lowpass", hi, 4) if lo is None else butter(x, "highpass", lo, 4) if hi is None \
                else butter(x, "bandpass", (lo, hi), 3)
            y += part * np.exp(-6.91 * t / (rt60 * k))
        y *= np.clip(t / 0.012, 0, 1)
        rng = np.random.default_rng(seed + ch)
        for _ in range(9):
            d = int(rng.uniform(0.004, 0.06) * RATE)
            y[d] += rng.uniform(0.2, 0.5) * (1 if rng.random() > 0.5 else -1)
        pad = np.zeros(int(predelay * RATE), np.float32)
        channels.append(np.concatenate([pad, y])[:n])
    ir = np.stack(channels, axis=1)
    return ir / np.sqrt((ir ** 2).sum(axis=0).mean())


def convolve(x, ir):
    """Stereo convolution: left with left, right with right."""
    out = np.stack([signal.oaconvolve(x[:, c], ir[:, c], mode="full")[:len(x)] for c in range(2)], axis=1)
    return out.astype(np.float32)


def place(bus, clip, at, gain=1.0):
    """Mix `clip` into `bus` starting at `at` seconds (negative start is cut)."""
    s = int(round(at * RATE))
    a = max(0, -s)
    s = max(0, s)
    m = min(len(clip) - a, len(bus) - s)
    if m > 0:
        bus[s:s + m] += clip[a:a + m] * gain


def db(x):
    return 10 ** (x / 20)


class Loudness:
    """Integrated loudness by ITU-R BS.1770-4 (K-weighting, 400 ms blocks, absolute and relative
    gates) and a true-peak estimate by 4x oversampling."""

    @staticmethod
    def _k_weight(x):
        b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
        b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
        return signal.lfilter(b2, a2, signal.lfilter(b1, a1, x, axis=0), axis=0)

    @classmethod
    def integrated(cls, x):
        y = cls._k_weight(x)
        block, step = int(0.4 * RATE), int(0.1 * RATE)
        powers = np.array([np.mean(y[i:i + block] ** 2, axis=0).sum() for i in range(0, len(y) - block, step)])
        loud = -0.691 + 10 * np.log10(powers + 1e-12)
        gated = powers[loud > -70]
        rel = -0.691 + 10 * np.log10(gated.mean() + 1e-12) - 10
        gated = powers[(loud > -70) & (loud > rel)]
        return float(-0.691 + 10 * np.log10(gated.mean() + 1e-12))

    @staticmethod
    def true_peak(x):
        return float(20 * np.log10(_oversampled_peaks(x).max() + 1e-12))


def _oversampled_peaks(x, chunk=10.0, pad=0.05):
    """Per-sample peak of both channels at 4x oversampling, computed in chunks to bound memory."""
    n, step, edge = len(x), int(chunk * RATE), int(pad * RATE)
    out = np.empty(n, np.float32)
    for a in range(0, n, step):
        lo, hi = max(0, a - edge), min(n, a + step + edge)
        up = np.abs(signal.resample_poly(x[lo:hi].astype(np.float64), 4, 1, axis=0)).max(axis=1)
        per = up[: (hi - lo) * 4].reshape(-1, 4).max(axis=1)
        out[a:min(n, a + step)] = per[a - lo:a - lo + min(step, n - a)]
    return out


def limit(x, ceiling_db=-1.5, lookahead=0.004, hold=0.03):
    """A look-ahead limiter driven by the 4x oversampled peaks, so the true peak stays under the
    ceiling; the gain is shared by both channels, never rises above what any nearby peak allows and
    moves in ramps of `lookahead` seconds."""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d

    need = np.minimum(1.0, db(ceiling_db) / np.maximum(_oversampled_peaks(x), 1e-9))
    la, h = int(lookahead * RATE), int(hold * RATE)
    gain = minimum_filter1d(need, size=2 * (la + h) + 1, mode="nearest")
    gain = uniform_filter1d(gain, size=la, mode="nearest")
    return (x * gain[:, None]).astype(np.float32)
