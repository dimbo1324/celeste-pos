"""Two helpers on top of ffmpeg and NumPy: resample a clip, cut the silence around it."""
import subprocess

import numpy as np


def resample(wav, rate_in, rate_out=16000):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(rate_in), "-ac", "1", "-i", "-", "-ar", str(rate_out), "-f", "f32le", "-"],
        input=np.asarray(wav, dtype=np.float32).tobytes(),
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def trim(wav, rate, floor_db=-38):
    """Cuts leading and trailing silence, keeping 20 ms before and 60 ms after the speech."""
    frame = rate // 100
    count = len(wav) // frame
    rms = np.sqrt(np.mean(wav[: count * frame].reshape(count, frame) ** 2, axis=1) + 1e-12)
    loud = np.where(rms > rms.max() * 10 ** (floor_db / 20))[0]
    if len(loud) == 0:
        return wav
    return wav[max(loud[0] - 2, 0) * frame : min(loud[-1] + 6, count) * frame]
