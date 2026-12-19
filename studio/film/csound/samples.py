"""Recorded sound effects used under the synthesized layers, with their source and licence.

Every file comes from a library whose licence allows commercial use: the Sonniss GDC 2024 Game Audio
Bundle (royalty-free, commercial use without attribution; `License - GDC Game Audio.pdf` in each part)
and Kenney (CC0). A sample is aligned to its cue by its anchor: `attack` (the first moment it reaches
a third of its peak), `peak`, or a fixed second."""
from functools import lru_cache

import numpy as np
import soundfile as sf
import soxr

from .dsp import RATE
from .paths import SFX

SONNISS = "sonniss/Sonniss.com-GDC2024-GameAudioBundle"
LICENCE = {
    "sonniss": "Sonniss GDC 2024 Game Audio Bundle: royalty-free, commercial use, no attribution required",
    "kenney": "Kenney: CC0 1.0",
}

# key: (path under sfx/, anchor, seconds kept after the anchor)
CATALOGUE = {
    "hit": (f"{SONNISS}2of9/Mechanical Wave - Cinematic Feel/DSGNBoom_Cinematic Hit_MWSFX_CF 05.wav", "attack", 6.0),
    "boom": (f"{SONNISS}1of9/BluezoneCorp - Modern Cinematic Impact/Bluezone_BC0294_modern_cinematic_impact_boom_003.wav",
             "attack", 4.8),
    "impact": (f"{SONNISS}1of9/BluezoneCorp - Modern Cinematic Impact/Bluezone_BC0294_modern_cinematic_impact_022.wav",
               "attack", 6.0),
    "thud": (f"{SONNISS}1of9/BluezoneCorp - Modern Cinematic Impact/"
             "Bluezone_BC0294_modern_cinematic_impact_percussion_009.wav", "attack", 1.8),
    "braam": (f"{SONNISS}2of9/Mechanical Wave - Cinematic Feel/DSGNBram_Cinematic Horn_MWSFX_CF 05.wav", "attack", 6.5),
    "riser": (f"{SONNISS}2of9/Orbital Emitter - Cinematic Transitions for Editors Volume 2/112,StringsSectionRiser.wav",
              "peak", 1.2),
    "whoosh_air": (f"{SONNISS}6of9/Rescopic Sound - Distinct Whooshes/WHSH_Airy-Whoosh Wind Gust 11_RSCPC_DW.wav",
                   "peak", 2.3),
    "whoosh_fast": (f"{SONNISS}6of9/Rescopic Sound - Distinct Whooshes/WHSH_Pure SciFi-Whoosh Fast 03_RSCPC_DW.wav",
                    "peak", 0.9),
    "whoosh_low": (f"{SONNISS}1of9/Chupapsound - Essential Scifi/WHOOSH PASS SF LOW.wav", "peak", 1.2),
    "whoosh_heavy": (f"{SONNISS}2of9/Mechanical Wave - Cinematic Feel/WHSH_Sci-Fi Heavy Whoosh_MWSFX_CF 29.wav", "peak",
                     2.3),
    "confirm": (f"{SONNISS}6of9/Rescopic Sound - User Interaction/UIAlert_Confirm Middle 12_RSCPC_USIN.wav", "attack",
                0.8),
    "select": (f"{SONNISS}6of9/Rescopic Sound - User Interaction/UIClick_Select Middle 29_RSCPC_USIN.wav", "attack", 0.4),
    "window": (f"{SONNISS}6of9/Rescopic Sound - User Interaction/UIMvmt_Window Open Thin 05_RSCPC_USIN.wav", "attack",
               0.75),
    "feedback": (f"{SONNISS}1of9/CB Sounddesign - Activation 2/UIMisc_Feedback 36 up_CB Sounddesign_ACTIVATION2.wav",
                 "attack", 0.6),
    "zoom": (f"{SONNISS}1of9/CB Sounddesign - Activation 2/UIMvmt_UI Zooms 103_CB Soudndesign_ACTIVATION2.wav", "peak",
             0.2),
    "scanner": (f"{SONNISS}1of9/DavidDumais - Robotic Creatures Sound FX/UIData_Technology Scanner 05_DDUMAIS_MCSFX.wav",
                0.0, 4.75),
    "data": (f"{SONNISS}1of9/BluezoneCorp - Retrofuturistic Computer/"
             "Bluezone_BC0304_retrofuturistic_computer_data_processing_006.wav", 0.0, 4.3),
    "glitch_in": (f"{SONNISS}1of9/BluezoneCorp - Alien Interface/Bluezone_BC0300_alien_interface_sci_fi_transition_008.wav",
                  "peak", 0.5),
    "ui_transition": (f"{SONNISS}1of9/BluezoneCorp - Futuristic User Interface/"
                      "Bluezone_BC0303_futuristic_user_interface_transition_006.wav", "peak", 0.85),
    "reverse_glass": (f"{SONNISS}2of9/Mechanical Wave - Glass/GLASMisc_Reverse Glass Effect_04_MWSFX_GL.wav", "peak", 0.8),
    "noisy_impact": (f"{SONNISS}1of9/Doex Studio - Qantum UI/UI_Noisy_Impact_09.wav", "attack", 0.7),
    "metal_sub": (f"{SONNISS}2of9/Jake Fielding - Haunted Metal Vol.1 - Cinematic Hits & Impacts/"
                  "DSGNBoom_Cinematic Metallic Hit, Boom, Trailer, Sub_JF_Haunted Metal Vol 1_60.wav", "attack", 5.5),
    "click": ("kenney/kenney_interface-sounds/Audio/click_001.ogg", "attack", 0.3),
    "tick": ("kenney/kenney_interface-sounds/Audio/tick_002.ogg", "attack", 0.3),
}


class Sample:
    def __init__(self, data, anchor):
        self.data = data
        self.anchor = anchor


@lru_cache(maxsize=None)
def load(key):
    """The sample as float32 stereo at RATE, cut from just before its anchor; `anchor` in seconds
    from the start of the returned clip."""
    rel, rule, keep = CATALOGUE[key]
    data, sr = sf.read(str(SFX / rel), always_2d=True, dtype="float32")
    if data.shape[1] == 1:
        data = np.repeat(data, 2, axis=1)
    data = data[:, :2]
    if sr != RATE:
        data = soxr.resample(data, sr, RATE).astype(np.float32)
    level = np.abs(data).max(axis=1)
    if rule == "attack":
        at = int(np.argmax(level >= level.max() / 3))
    elif rule == "peak":
        at = int(np.argmax(level))
    else:
        at = int(rule * RATE)
    start = 0 if rule == "peak" or isinstance(rule, float) else max(0, at - int(0.004 * RATE))
    end = min(len(data), at + int(keep * RATE))
    clip = data[start:end] / (level.max() + 1e-9)
    tail = min(len(clip), int(0.05 * RATE))
    clip[len(clip) - tail:] *= np.linspace(1, 0, tail)[:, None]
    return Sample(clip.astype(np.float32), (at - start) / RATE)


def used():
    """(key, path, licence) of every catalogue entry, for the sources file next to the media."""
    out = []
    for key, (rel, _, _) in CATALOGUE.items():
        out.append((key, rel, LICENCE[rel.split("/")[0]]))
    return out
