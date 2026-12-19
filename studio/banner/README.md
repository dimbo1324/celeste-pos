# The README banner

A camera viewfinder sweeps the banner with a beam, the capybara shows up where the beam has passed,
four corners slide in and become the frame of the emblem, the capybara blinks, and "Pay with a smile"
lights up on the right. A loop of 7.2 seconds, 1280 × 400, about 1.9 MB a file.

The emblem is drawn from `brand/emblem/geometry.json` and the words in Inter from `brand/fonts/`.

```text
python make_banner.py dark ../../assets/celeste-banner-dark.gif
python make_banner.py light ../../assets/celeste-banner-light.gif
python make_banner.py dark out.gif sheet.png     # only a sheet of key frames, no GIF
```

Needs skia-python, NumPy, Pillow and ffmpeg on `PATH`. The main README shows the dark or the light
file by the reader's theme.
