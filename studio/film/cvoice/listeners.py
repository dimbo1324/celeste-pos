"""Automatic listeners: Whisper (what was said) and UTMOS (how natural it sounds)."""
from pathlib import Path

import numpy as np
import onnxruntime
from faster_whisper import WhisperModel
from huggingface_hub import snapshot_download

from .models import UTMOS, WHISPER


class Ears:
    """Whisper on the processor; takes a 16 kHz clip."""

    def __init__(self, threads=8):
        self.model = WhisperModel(WHISPER, device="cpu", compute_type="int8", cpu_threads=threads)

    def hear(self, wav16k):
        segments, _ = self.model.transcribe(wav16k, language="en", beam_size=5)
        return " ".join(s.text.strip() for s in segments)

    def words(self, wav16k):
        """Every word with its start and end in seconds."""
        segments, _ = self.model.transcribe(wav16k, language="en", beam_size=5, word_timestamps=True)
        return [w for s in segments for w in s.words]


class Naturalness:
    """UTMOS22 strong as ONNX: the predicted mean opinion score of a 16 kHz clip, about 1 to 5.

    It ranks takes of one voice usefully; its absolute numbers do not compare languages or recordings.
    """

    def __init__(self, threads=8):
        options = onnxruntime.SessionOptions()
        options.intra_op_num_threads = threads
        path = Path(snapshot_download(UTMOS[0], revision=UTMOS[1])) / "utmos22_strong.onnx"
        self.session = onnxruntime.InferenceSession(str(path), options, providers=["CPUExecutionProvider"])

    def mos(self, wav16k):
        wave = np.asarray(wav16k, dtype=np.float32)[None, :]
        return float(self.session.run(["mos"], {"wave": wave})[0][0])
