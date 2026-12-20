"""Comparing a line of the script with what Whisper heard, word by word."""
import re
import unicodedata

# how Whisper writes what the script spells out
SPOKEN = [
    (r"\b3/10(ths)?\b", "three tenths"),
    (r"\b2030\b", "twenty thirty"),
    (r"3\.5", "three and a half"),
    (r"85\s*%", "eighty five percent"),
    (r"\b85\b", "eighty five"),
    (r"\b4\b", "four"),
    (r"\b3\b", "three"),
    (r"%", " percent"),
    (r"\b10\b", "ten"),
    (r"\b2\b", "two"),
    (r"\bgb\b", "gigabytes"),
    (r"\bi\.d\.", "id"),
    (r"\bonto\b", "on to"),
]


def split(text):
    text = unicodedata.normalize("NFC", text.lower())
    for pattern, spoken in SPOKEN:
        text = re.sub(pattern, spoken, text)
    return re.findall(r"[\w']+", text.replace("-", " "))


def error_rate(script, heard):
    """Word error rate: 0 when every word of the script was said and nothing else."""
    ref, hyp = split(script), split(heard)
    row = list(range(len(hyp) + 1))
    for i, r in enumerate(ref, 1):
        previous, row[0] = row[:], i
        for j, h in enumerate(hyp, 1):
            row[j] = min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (r != h))
    return row[len(hyp)] / max(len(ref), 1)
