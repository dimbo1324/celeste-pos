"""Lays the voice lines over the soundtrack of the Celeste film and writes the voiced film.

Runs in the film's environment (Python 3.14, the one `csound` uses), from `studio/film`:

python -m cvoice assemble [--name out.mp4] [--until SECONDS]

`--until` makes a preview: only the film before that second, with the lines that are already spoken.

- each line starts at its anchor in `lines.json`, or after the previous one ends if that is later: 0.35 s for
  the same host, 0.22 s when the other one answers, as people do; a line that runs into the next anchor by
  more than 0.6 s is reported (exit code 1);
- each host is cleaned with their own equaliser, gently compressed and brought to the same loudness; he sits
  slightly left and she slightly right, both in the same small room, so they sound like one conversation;
- under every line the score ducks just as deep as that passage needs (5 to 14 dB) for the voice to stand
  12 LU clear of it, starting 0.35 s early, and stays down between a question and its answer; the effect buses
  dip 3 dB, so whooshes and hits still read;
- the same master as the soundtrack: glue compressor, -14 LUFS, true peak at most -1.5 dBTP;
- the picture of v2 is copied, not encoded; subtitles `.srt` come from the same timing.
"""
import argparse
import json
import subprocess

import numpy as np
import soundfile as sf
import soxr
from pedalboard import Compressor, HighpassFilter, HighShelfFilter, LowShelfFilter, Pedalboard, PeakFilter
from scipy.ndimage import grey_closing, uniform_filter1d

from csound import dsp
from csound.cues import Film
from csound.dsp import RATE, Loudness, db
from csound.mix import Mixer
from csound.paths import OUT, PICTURE, WORK as SOUND

from .lines import LINES
from .paths import WORK

GAP, REPLY_GAP = 0.35, 0.22
HOLD = 1.6
TOLERANCE = 0.6
VOICE_LUFS = -17.0
CLEARANCE_LU = 12.0
DUCK_RANGE_DB = (5.0, 14.0)
FX_DUCK_DB = 3.0
TARGET_LUFS = -14.0
CEILING_DBTP = -1.5
# per host: high-pass Hz, warmth (gain at 180 Hz), clarity (Hz, gain), air above 9 kHz, left and right gain
HOSTS = {
    "m": {"low": 75.0, "warmth": -1.5, "clarity": (3200.0, 1.5), "air": -1.0, "sides": (1.0, 0.9)},
    "f": {"low": 105.0, "warmth": 1.0, "clarity": (2800.0, 1.0), "air": -1.5, "sides": (0.9, 1.0)},
}


def options(argv):
    parser = argparse.ArgumentParser(prog="cvoice assemble", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--name", default="celeste-youtube-en-1080p60-v3-duet.mp4")
    parser.add_argument("--until", type=float, help="preview: stop the film at this second, skip lines not spoken yet")
    return parser.parse_args(argv)


def bus(name, n):
    data, sr = sf.read(str(SOUND / name), always_2d=True, dtype="float32")
    if sr != RATE:
        data = soxr.resample(data, sr, RATE).astype(np.float32)
    out = np.zeros((n, 2), np.float32)
    out[: min(n, len(data))] = data[:n]
    return out


def loudness(x, floor_seconds=1.0):
    """Integrated loudness that also works on a one-word clip (the meter needs 0.4 s blocks)."""
    short = int(floor_seconds * RATE) - len(x)
    return Loudness.integrated(np.concatenate([x, np.zeros((short, 2), np.float32)]) if short > 0 else x)


def clean(wav, sr, host):
    if sr != RATE:
        wav = soxr.resample(wav, sr, RATE).astype(np.float32)
    board = Pedalboard([
        HighpassFilter(host["low"]),
        LowShelfFilter(cutoff_frequency_hz=180.0, gain_db=host["warmth"]),
        PeakFilter(cutoff_frequency_hz=host["clarity"][0], gain_db=host["clarity"][1], q=0.8),
        HighShelfFilter(cutoff_frequency_hz=9000.0, gain_db=host["air"]),
        Compressor(threshold_db=-24.0, ratio=2.2, attack_ms=8.0, release_ms=140.0),
    ])
    wav = board(wav[None, :].astype(np.float32), RATE)[0]
    stereo = np.stack([wav * side for side in host["sides"]], axis=1)
    return stereo * db(VOICE_LUFS - loudness(stereo))


def place(n, preview):
    voice = np.zeros((n, 2), np.float32)
    rows, cursor, speaker = [], 0.0, None
    items = LINES["lines"]
    for i, line in enumerate(items):
        if preview and (line["at"] >= n / RATE or not (WORK / f"l{i + 1:02d}.wav").exists()):
            continue
        wav, sr = sf.read(str(WORK / f"l{i + 1:02d}.wav"), dtype="float32")
        clip = clean(wav, sr, HOSTS[line["voice"]])
        at = max(line["at"], cursor + (GAP if line["voice"] == speaker else REPLY_GAP) if cursor else 0.0)
        end = at + len(clip) / RATE
        limit = items[i + 1]["at"] if i + 1 < len(items) else Film.DURATION - 3.0
        dsp.place(voice, clip, at)
        rows.append({"line": i + 1, "voice": line["voice"], "anchor": line["at"], "start": round(at, 2), "end": round(end, 2),
                     "late": round(at - line["at"], 2), "over": round(max(0.0, end - limit), 2), "text": line["text"]})
        cursor, speaker = end, line["voice"]
    return voice, rows


def presence(voice, lead=0.35, release=0.8):
    """0..1 curve, 1 while the voice speaks; opens `lead` seconds early, closes slowly."""
    level = np.sqrt(np.maximum(uniform_filter1d((voice ** 2).mean(axis=1), int(0.03 * RATE)), 0.0))
    gate = (level > db(-50)).astype(np.float32)
    hop = 240
    g = gate[::hop]
    # a pause shorter than HOLD between two lines is still the same conversation: the score does not jump up in it
    g = grey_closing(g, size=int(HOLD * RATE / hop), mode="constant", cval=0.0)
    curve = np.zeros_like(g)
    up, down = np.exp(-hop / (0.12 * RATE)), np.exp(-hop / (release * RATE))
    for i in range(1, len(g)):
        k = up if g[i] > curve[i - 1] else down
        curve[i] = k * curve[i - 1] + (1 - k) * g[i]
    early = int(lead * RATE / hop)
    curve = np.maximum(curve, np.concatenate([curve[early:], np.zeros(early, np.float32)]))
    return np.repeat(curve, hop)[: len(voice)]


def depths(music, rows):
    """Ducking depth in dB for every moment: per line from the score under it, gliding between lines."""
    times, values = [], []
    for r in rows:
        middle = (r["start"] + r["end"]) / 2
        half = max((r["end"] - r["start"]) / 2, 0.6)
        under = music[int((middle - half) * RATE):int((middle + half) * RATE)]
        depth = float(np.clip(loudness(under) - (VOICE_LUFS - CLEARANCE_LU), *DUCK_RANGE_DB))
        r["score_lufs"], r["duck_db"] = round(loudness(under), 1), round(depth, 1)
        times += [r["start"], r["end"]]
        values += [depth, depth]
    return np.interp(np.arange(len(music)) / RATE, times, values).astype(np.float32)


def room(voice):
    """A small, dark room under the dry voice: about -20 dB, so it is felt rather than heard."""
    return voice + dsp.convolve(voice * 0.1, dsp.hall(0.55, predelay=0.012, seed=77, bright=0.35))


def master(mix, end):
    board = Pedalboard([HighpassFilter(24.0), Compressor(threshold_db=-20.0, ratio=1.7, attack_ms=25.0, release_ms=260.0)])
    mix = board(mix.T.astype(np.float32), RATE).T.astype(np.float32)
    t = np.arange(len(mix)) / RATE
    mix *= (np.clip((end - 0.4 - t) / 2.4, 0, 1) ** 1.5)[:, None]
    gain = 0.0
    for _ in range(5):
        out = dsp.limit(mix * db(gain), CEILING_DBTP)
        lufs = Loudness.integrated(out)
        if abs(lufs - TARGET_LUFS) < 0.1:
            break
        gain += TARGET_LUFS - lufs
    return out, lufs, Loudness.true_peak(out)


def srt(rows, path):
    def stamp(s):
        ms = int(round(s * 1000))
        return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"

    blocks = [f"{i}\n{stamp(r['start'])} --> {stamp(r['end'] + 0.3)}\n{r['text']}\n" for i, r in enumerate(rows, 1)]
    path.write_text("\n".join(blocks), encoding="utf-8")


def main(argv):
    s = options(argv)
    end = s.until or Film.DURATION
    n = int(end * RATE)
    music, fx, cine = bus("bus-music.wav", n), bus("bus-fx.wav", n), bus("bus-cine.wav", n)
    voice, rows = place(n, bool(s.until))
    key = presence(voice)
    voice = room(voice)
    score = Mixer.duck(music, fx + cine)
    score *= db(-depths(score, rows) * key)[:, None]
    effects = (fx + cine) * db(-FX_DUCK_DB * key)[:, None]
    del music, fx, cine
    out, lufs, peak = master(score + effects + voice, end)

    sf.write(str(WORK / "voice-bus.wav"), voice, RATE, subtype="PCM_24")
    track = WORK / "preview.wav" if s.until else SOUND / "celeste-soundtrack-voice.wav"
    sf.write(str(track), out, RATE, subtype="PCM_24")
    target = WORK / "preview.mp4" if s.until else OUT / s.name
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(PICTURE), "-i", str(track),
                    "-t", f"{end}", "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-ar", "48000",
                    "-shortest", "-movflags", "+faststart", str(target)], check=True)
    srt(rows, target.with_suffix(".srt"))
    (WORK / "timing.json").write_text(json.dumps(rows, indent=1), encoding="utf-8")
    for r in rows:
        flag = "  OVER" if r["over"] > TOLERANCE else ""
        print(f"l{r['line']:02d} {r['voice']} {r['start']:7.2f}-{r['end']:7.2f} late {r['late']:4.2f} over {r['over']:4.2f} score {r['score_lufs']:5.1f} duck {r['duck_db']:4.1f}{flag}")
    print(f"{target}: {lufs:.2f} LUFS, true peak {peak:.2f} dBTP")
    return 1 if any(r["over"] > TOLERANCE for r in rows) else 0
