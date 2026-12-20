# The cover of a film

The 1280 × 720 picture that stands for a film on YouTube: three short lines of text, the terminal with
the emblem, and the line of the brand that bends into a smile. Colours: ink `#14133D`, sky `#A6CFFA`,
sun `#F0CA5B`.

```bash
python make_thumbnail.py cover.png
python make_thumbnail.py cover.png --text "One look." "One smile." "And it's paid." --stamp Paid
```

Needs Python and Google Chrome (`CHROME` names another browser of the same family). The emblem comes
from `brand/emblem/`, the font Geologica from the website.

At the size of a phone list a cover is as small as a stamp: six words at most, and nothing but the
terminal beside them. Covers in use lie in [`../../channels/youtube/`](../../channels/youtube/).
