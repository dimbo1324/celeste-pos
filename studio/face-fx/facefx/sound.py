"""Sound effects on the beats of the shot, no music: a soft swell in, the scanner sweep, data blips on
the mesh, the confirmation of the smile, the return whoosh and a low hit under the Celeste mark.
Sources: the Sonniss GDC 2024 bundle and Kenney (CC0). Mixed with pedalboard to -16 LUFS."""
import logging

import numpy as np
import soundfile as sf
from pedalboard import Compressor, Gain, HighpassFilter, Limiter, Pedalboard, Reverb
from pedalboard.io import AudioFile

from . import paths
from .render import Timeline

LOG = logging.getLogger("facefx.sound")
RATE = 48000
B1 = "sonniss/Sonniss.com-GDC2024-GameAudioBundle1of9"
B2 = "sonniss/Sonniss.com-GDC2024-GameAudioBundle2of9"
B6 = "sonniss/Sonniss.com-GDC2024-GameAudioBundle6of9"

CUES = (
    # file, start (s), gain (dB), length limit (s)
    (f"{B1}/BluezoneCorp - Futuristic User Interface/Bluezone_BC0303_futuristic_user_interface_transition_006.wav",
     0.02, -10, 1.2),
    (f"{B6}/Rescopic Sound - Distinct Whooshes/WHSH_Pure SciFi-Whoosh Fast 03_RSCPC_DW.wav",
     Timeline.scan_down[0] - 0.12, -9, 1.2),
    (f"{B1}/DavidDumais - Robotic Creatures Sound FX/UIData_Technology Scanner 05_DDUMAIS_MCSFX.wav",
     Timeline.scan_down[0], -12, Timeline.scan_down[1] - Timeline.scan_down[0] + 0.25),
    (f"{B1}/CB Sounddesign - Activation 2/UIData_Counter mid 54_CB Sounddesign_ACTIVATION2.wav",
     Timeline.scan_down[1] + 0.02, -16, 0.5),
    (f"{B1}/CB Sounddesign - Activation 2/UIMisc_Feedback 36 up_CB Sounddesign_ACTIVATION2.wav",
     Timeline.smile_flash - 0.04, -7, 1.2),
    (f"{B1}/BluezoneCorp - Futuristic User Interface/Bluezone_BC0303_futuristic_user_interface_high_tech_beep_038.wav",
     Timeline.smile_flash + 0.02, -14, 0.8),
    ("sonniss/Sonniss.com-GDC2024-GameAudioBundle6of9/Rogue Waves - Anime Studio/WHSH_Whoosh Synth Noise 28_RogueWaves_AnimeStudio.wav",
     Timeline.scan_up[0] - 0.15, -11, 1.2),
    (f"{B1}/BluezoneCorp - Modern Cinematic Impact/Bluezone_BC0294_modern_cinematic_impact_022.wav",
     Timeline.mark_in - 0.03, -13, 1.6),
)


class SoundDesign:
    def __init__(self, duration=Timeline.duration):
        self.mix = np.zeros((2, int(duration * RATE)), np.float32)

    def _load(self, rel, limit):
        with AudioFile(str(paths.SFX / rel)).resampled_to(RATE) as f:
            audio = f.read(min(f.frames, int(limit * RATE)))
        if audio.shape[0] == 1:
            audio = np.vstack([audio, audio])
        fade = min(audio.shape[1], int(0.08 * RATE))
        audio[:, -fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
        return audio[:2]

    def build(self, path):
        for rel, start, gain, limit in CUES:
            audio = self._load(rel, limit) * (10 ** (gain / 20))
            i = max(0, int(start * RATE))
            n = min(audio.shape[1], self.mix.shape[1] - i)
            self.mix[:, i:i + n] += audio[:, :n]
            LOG.info("cue %.2fs %s", start, rel.rsplit("/", 1)[-1])
        board = Pedalboard([HighpassFilter(40), Reverb(room_size=0.35, wet_level=0.12, dry_level=0.9),
                            Compressor(threshold_db=-18, ratio=2.5), Gain(-2), Limiter(-3.0)])
        out = board(self.mix, RATE)
        end = int(0.25 * RATE)
        out[:, -end:] *= np.linspace(1, 0, end, dtype=np.float32)
        sf.write(str(path), out.T, RATE, subtype="PCM_24")
        return path
