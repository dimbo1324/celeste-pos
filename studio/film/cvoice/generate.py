"""Two voices of the Celeste film: VoxCPM2 speaks every line of `lines.json` in the voice of its host, Whisper
checks it word for word, UTMOS and the pace pick the most natural take.

Speaking and judging are separate processes: together the models do not fit into 16 GB. Every take is a file
named after its voice and text, so an interrupted run continues where it stopped and an edited line is spoken anew.
"""
import hashlib
import json
import re
import time

import numpy as np
import soundfile as sf

from . import words
from .audio import resample, trim
from .lines import LINES, VOICES
from .models import VOXCPM
from .paths import CANDIDATES, TAKES, WORK

GOOD_MOS = 4.0
PACE_WEIGHT = 1.5


class Speaker:
    """VoxCPM2 alone, without its warm-up and without the judges; see `precision.py` for the rest of the speed."""

    def __init__(self, s):
        import torch
        from huggingface_hub import snapshot_download
        from voxcpm import VoxCPM
        from voxcpm.model.voxcpm2 import VoxCPM2Model

        from . import precision

        torch.set_num_threads(s.threads)
        self.steps, self.seed = s.steps, torch.manual_seed
        with precision.lean(VoxCPM2Model):
            self.model = VoxCPM.from_pretrained(snapshot_download(VOXCPM[0], revision=VOXCPM[1]), load_denoiser=False, optimize=False)
        precision.widen(self.model.tts_model)
        self.rate = self.model.tts_model.sample_rate

    def say(self, path, text, seed, **prompt):
        started = time.time()
        self.seed(seed)
        raw = self.model.generate(text=text, cfg_value=2.0, inference_timesteps=self.steps, **prompt)
        wav = trim(np.asarray(raw, dtype=np.float32), self.rate)
        part = path.with_suffix(".part")
        sf.write(part, wav, self.rate, format="WAV")
        part.replace(path)
        sec = len(wav) / self.rate
        print(f"{time.strftime('%H:%M')} {path.stem} {sec:.1f}s in {time.time() - started:.0f}s ({(time.time() - started) / sec:.0f}x)", flush=True)


class Jury:
    def __init__(self):
        from .listeners import Ears, Naturalness

        self.ears, self.mos = Ears(), Naturalness()

    def score(self, path, text):
        """Scores are kept beside the take, so a second judging only listens to new takes."""
        wav, rate = sf.read(path, dtype="float32")
        note = path.with_suffix(".json")
        if note.exists():
            known = json.loads(note.read_text(encoding="utf-8"))
        else:
            clip = resample(wav, rate)
            known = {"heard": self.ears.hear(clip), "mos": self.mos.mos(clip), "pitch": pitch(wav, rate)}
            note.write_text(json.dumps(known), encoding="utf-8")
        sec = len(wav) / rate
        return {"path": path, "wav": wav, "rate": rate, "sec": sec, "pace": len("".join(words.split(text))) / sec,
                "wer": words.error_rate(text, known["heard"]), **known}

    def split(self, take, texts):
        """Cuts one take into its texts at the quietest moment between their words; None if words do not line up."""
        wav, rate = take["wav"], take["rate"]
        if len(texts) == 1:
            return [wav]
        heard = self.ears.words(resample(wav, rate))
        counts = [len(words.split(t)) for t in texts]
        if len(heard) != sum(counts):
            return None
        width = int(0.06 * rate)
        energy = np.convolve(wav ** 2, np.ones(width) / width, mode="same")
        cuts, k = [0], 0
        for count in counts[:-1]:
            k += count
            left, right = (int((w.start + w.end) / 2 * rate) for w in (heard[k - 1], heard[k]))
            cuts.append(left + int(np.argmin(energy[left:right])))
        cuts.append(len(wav))
        return [trim(wav[x:y], rate) for x, y in zip(cuts, cuts[1:])]


def phrasing(text, heard):
    """How far the pauses and questions Whisper heard are from the script, as a deduction from the score.

    "charges the account today. It talks" instead of "charges the account. Today, it talks" has every word right
    and the wrong meaning: a full stop in the wrong place costs most, a lost pause or question less.
    """
    def marks(line):
        found, count = {}, 0
        for chunk, mark in re.findall(r"(.+?)([.,:;?!](?=\s|$)|$)", line):
            count += len(words.split(chunk))
            found[count] = mark
        return found

    want, got, strong = marks(text), marks(heard), (".", "?", "!", ":")
    lost = [at for at, mark in want.items() if mark in strong and not got.get(at)]
    extra = [at for at, mark in got.items() if mark in strong and want.get(at) not in strong]
    moved = sum(any(abs(at - was) <= 3 for was in lost) for at in extra)
    nowhere = sum(at not in want for at in extra)
    flat = sum(mark == "?" and got.get(at) not in ("?", None, "") for at, mark in want.items())
    return 0.3 * moved + 0.15 * nowhere + 0.08 * len(lost) + 0.08 * flat


def pitch(wav, rate):
    """Median pitch in Hz and its spread in semitones (how lively the line is), by autocorrelation of 40 ms frames."""
    x = resample(wav, rate, 8000)
    frames = [x[i:i + 320] for i in range(0, len(x) - 320, 160)]
    loud = max(float(np.sqrt(np.mean(f ** 2))) for f in frames)
    found = []
    for f in frames:
        if np.sqrt(np.mean(f ** 2)) < 0.15 * loud:
            continue
        f = f - f.mean()
        ac = np.correlate(f, f, "full")[319:]
        lag = 23 + int(np.argmax(ac[23:115]))
        if ac[lag] > 0.5 * ac[0]:
            found.append(8000 / lag)
    if len(found) < 5:
        return [0.0, 0.0]
    semitones = 12 * np.log2(np.array(found) / np.median(found))
    return [round(float(np.median(found)), 1), round(float(np.std(semitones[np.abs(semitones) < 9])), 2)]


def public(take):
    return {"path": take["path"].name, **{k: round(take[k], 3) if isinstance(take[k], float) else take[k] for k in ("wer", "mos", "sec", "pace", "pitch", "heard")}}


def groups():
    """(line numbers spoken together, host, their texts, file key): single lines, or neighbours that share a `group`."""
    out = []
    for n, line in enumerate(LINES["lines"], 1):
        before = LINES["lines"][out[-1][-1] - 1] if out else {}
        if line.get("group") and line["group"] == before.get("group"):
            out[-1].append(n)
        else:
            out.append([n])
    for numbers in out:
        rows = [LINES["lines"][n - 1] for n in numbers]
        texts, voice = [r["text"] for r in rows], rows[0]["voice"]
        yield numbers, voice, texts, f"{voice}-{hashlib.md5(' '.join(texts).encode()).hexdigest()[:8]}"


def wanted(s):
    return [g for g in groups() if (not s.numbers or set(g[0]) & set(s.numbers)) and (not s.only or g[1] == s.only)]


def speak_voices(s):
    speaker = Speaker(s)
    for seed in s.seeds:
        for voice, about in VOICES.items():
            for v, description in enumerate(about["designs"]):
                path = CANDIDATES / f"{voice}{v}_s{seed}.wav"
                if not path.exists() and s.only in (None, voice):
                    speaker.say(path, f"({description}){about['reference']}", seed)
    return 0


def judge_voices(s):
    jury, best = Jury(), {}
    for voice, about in VOICES.items():
        rows = [jury.score(p, about["reference"]) for p in sorted(CANDIDATES.glob(f"{voice}?_s*.wav"))]
        for r in rows:
            print(json.dumps(public(r)), flush=True)
        pace = best["m"]["pace"] if voice != "m" else None
        # a voice the owner approved (`pick`) stays; the second host should speak about as fast as the first
        rows = [r for r in rows if r["path"].stem == about.get("pick")] or rows
        best[voice] = max([r for r in rows if r["wer"] == 0] or rows, key=lambda r: r["mos"] - (PACE_WEIGHT * abs(np.log(r["pace"] / pace)) if pace else 0))
        sf.write(WORK / f"reference-{voice}.wav", best[voice]["wav"], best[voice]["rate"])
        (WORK / f"reference-{voice}.txt").write_text(about["reference"], encoding="utf-8")
        print("BEST", voice, best[voice]["path"].name, flush=True)
    return 0


def speak(s):
    prompts = {}
    for voice in VOICES:
        reference = str(WORK / f"reference-{voice}.wav")
        prompts[voice] = {"prompt_wav_path": reference, "reference_wav_path": reference,
                          "prompt_text": (WORK / f"reference-{voice}.txt").read_text(encoding="utf-8")}
    speaker = None
    for take in range(s.takes):
        for numbers, voice, texts, key in wanted(s):
            path = TAKES / f"{key}_{take}.wav"
            if not path.exists():
                speaker = speaker or Speaker(s)
                print(f"line {numbers[0]}", end=" ", flush=True)
                speaker.say(path, " ".join(texts), 100 + take, **prompts[voice])
    return 0


def judge(s):
    jury, again = Jury(), []
    scored = [(g, [jury.score(p, " ".join(g[2])) for p in sorted(TAKES.glob(f"{g[3]}_*.wav"))]) for g in wanted(s)]
    usual = {v: np.median([t["pace"] for g, takes in scored if g[1] == v for t in takes if t["sec"] > 2.5] or [16.0]) for v in VOICES}
    print("usual pace, letters per second:", {v: round(float(p), 2) for v, p in usual.items()}, flush=True)
    tone = {v: np.median([t["pitch"][0] for g, takes in scored if g[1] == v for t in takes if t["pitch"][0]] or [150.0]) for v in VOICES}

    def worth(t):
        """Natural sound first; less for a rushed line and for one where the voice drifts off its usual pitch."""
        rush = max(0.0, np.log(t["pace"] / usual[voice]) - 0.2)
        drift = max(0.0, abs(12 * np.log2(t["pitch"][0] / tone[voice])) - 2.5) if t["pitch"][0] else 0.0
        return t["mos"] - PACE_WEIGHT * rush - 0.12 * drift - phrasing(" ".join(texts), t["heard"])

    for (numbers, voice, texts, key), takes in scored:
        takes.sort(key=lambda t: (t["wer"], -worth(t)))
        chosen, parts = next(((t, p) for t, p in ((t, jury.split(t, texts)) for t in takes) if p), (None, None))
        if chosen is None or chosen["wer"] > 0 or worth(chosen) < GOOD_MOS:
            again.append(numbers[0])
        if chosen is None:
            print(f"l{numbers[0]:02d} no usable take of {len(takes)}", flush=True)
            continue
        for n, text, part in zip(numbers, texts, parts):
            sf.write(WORK / f"l{n:02d}.wav", part, chosen["rate"])
            log = {"text": text, "voice": voice, "sec": round(len(part) / chosen["rate"], 2), "chosen": chosen["path"].name, "takes": [public(t) for t in takes]}
            (WORK / f"l{n:02d}.json").write_text(json.dumps(log, indent=1), encoding="utf-8")
        print(f"l{numbers[0]:02d} {voice} of {len(takes)} wer={chosen['wer']:.2f} mos={chosen['mos']:.2f} worth={worth(chosen):.2f} pitch={chosen['pitch'][0]:.0f} pace={chosen['pace']:.1f} {chosen['sec']:.1f}s: {chosen['heard']}", flush=True)
    print("AGAIN", *again, flush=True)
    return 1 if again else 0
