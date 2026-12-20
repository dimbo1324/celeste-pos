# The voice (`cvoice`)

Two hosts, he and she, tell the film as a conversation: 54 lines in English over the score and the
effects of [`../csound`](../csound/). The voices are synthetic, made from a description, and belong to
nobody; a film that uses them says so in its description.

| Module          | What it does                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------ |
| `lines.json`    | The script: who speaks, at which second of the picture, and the description of each voice              |
| `generate.py`   | Speaks every line several times and picks the best take: every word right, then the most natural one   |
| `listeners.py`  | The judges: Whisper hears what was said, UTMOS estimates how natural it sounds                          |
| `words.py`      | Compares the script with what was heard; numbers and letters are written out the way they are spoken   |
| `precision.py`  | Makes the model about ten times faster on a processor without a graphics card                          |
| `assemble.py`   | Places the lines, ducks the music under each one, masters to −14 LUFS, writes the film and its subtitles |
| `models.py`     | The models, pinned to a revision, with the licence of their weights                                    |
| `night.ps1`     | Everything in order, unattended; after an interruption it continues where it stopped                   |

## Setup

Speaking and judging need an environment of their own, Python 3.12. Mixing runs in the film's one.

```powershell
uv venv -p 3.12 "$HOME\.venvs\celeste-voice"
$voice = "$HOME\.venvs\celeste-voice\Scripts\python.exe"
uv pip install -p $voice --index-url https://download.pytorch.org/whl/cpu torch==2.15.0 torchaudio==2.11.1
uv pip install -p $voice -r cvoice/requirements.txt
```

The first run downloads about 7 GB of models. Speaking needs 7 GB of free memory and takes 9 to 13
seconds for each second of speech on a laptop processor; more than six threads make it slower.

## Commands

From `studio/film`, with `CELESTE_VIDEO` set to the working folder:

```powershell
powershell -ExecutionPolicy Bypass -File cvoice\night.ps1   # everything
& $voice -m cvoice speak 12 13 --takes 6                    # more takes of two lines
& $voice -m cvoice judge                                    # choose again
python -m cvoice assemble --until 40                        # hear the first 40 seconds
```

To change a line, edit its `text` in `lines.json` and run `night.ps1`: only that line is spoken anew.

## What we learned

- A voice sounds alive when its description is about talking, not announcing: "like explaining something
  to a colleague". Words such as "premium" or "commercial" bring the announcer back.
- The text for the ear is not the text on the screen: short sentences, numbers in words, a question now
  and then. A single word spoken alone sounds wrong, so short neighbours share a breath (`group`).
- Every word can be right and the meaning wrong: "charges the account today. It talks" instead of
  "charges the account. Today, it talks". The judge counts pauses and questions too.
- Only a person hears accent and irony. Somebody listens to the whole film before it goes out.
