"""Turn Blender's raw renders into finished pictures: crop around the mascot, put it on white and on
dark navy, keep a transparent copy, and join the turntable frames into an mp4 and a gif.

python finish.py [mascot folder]   reads <folder>/raw/, writes <folder>/renders/ and <folder>/turntable/
"""
import shutil
import subprocess
from pathlib import Path

from PIL import Image

from .paths import MASCOT

WHITE = (255, 255, 255, 255)
NAVY = (11, 18, 88, 255)
SOLID = 100
MARGIN = 0.12
LOOPS = 3


def solid_box(image):
    """The box around the mascot itself: pixels at least this opaque, so the soft shadow is left out."""
    mask = image.getchannel("A").point(lambda a: 255 if a >= SOLID else 0)
    box = mask.getbbox()
    if box is None:
        raise ValueError("nothing opaque in the render")
    return box


def square(box, size, margin):
    """A square around the box with a margin, kept inside the picture."""
    left, top, right, bottom = box
    side = max(right - left, bottom - top) * (1 + 2 * margin)
    cx, cy = (left + right) / 2, (top + bottom) / 2
    half = min(side / 2, min(size) / 2)
    x0 = max(0, min(size[0] - 2 * half, cx - half))
    y0 = max(0, min(size[1] - 2 * half, cy - half))
    return round(x0), round(y0), round(x0 + 2 * half), round(y0 + 2 * half)


def on(colour, image):
    plate = Image.new("RGBA", image.size, colour)
    plate.alpha_composite(image)
    return plate.convert("RGB")


def views(raw, out):
    out.mkdir(parents=True, exist_ok=True)
    for path in sorted(raw.glob("celeste-mascot-*.png")):
        image = Image.open(path).convert("RGBA")
        crop = image.crop(square(solid_box(image), image.size, MARGIN))
        stem = path.stem
        crop.save(out / f"{stem}-transparent.png")
        on(WHITE, crop).save(out / f"{stem}-on-white.png")
        on(NAVY, crop).save(out / f"{stem}-on-navy.png")


def turntable(raw, out):
    frames = sorted((raw / "turntable").glob("frame-*.png"))
    if not frames:
        return
    images = [Image.open(f).convert("RGBA") for f in frames]
    boxes = [solid_box(im) for im in images]
    union = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    box = square(union, images[0].size, MARGIN / 2)
    work = out / "frames"
    work.mkdir(parents=True, exist_ok=True)
    for i, image in enumerate(images):
        on(WHITE, image.crop(box)).resize((720, 720), Image.Resampling.LANCZOS).save(work / f"{i:03d}.png")
    ffmpeg = shutil.which("ffmpeg") or "ffmpeg"
    pattern = str(work / "%03d.png")
    subprocess.run([ffmpeg, "-y", "-v", "error", "-stream_loop", str(LOOPS - 1), "-framerate", "24", "-i", pattern,
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-movflags", "+faststart",
                    str(out / "celeste-mascot-turntable.mp4")], check=True)
    subprocess.run([ffmpeg, "-y", "-v", "error", "-framerate", "24", "-i", pattern, "-vf",
                    "scale=480:480:flags=lanczos,split[a][b];[a]palettegen=max_colors=192[p];[b][p]paletteuse=dither=sierra2_4a",
                    "-loop", "0", str(out / "celeste-mascot-turntable.gif")], check=True)
    shutil.rmtree(work)


def main(argv):
    folder = Path(argv[0]) if argv else MASCOT
    raw = folder / "raw"
    views(raw, folder / "renders")
    turntable(raw, folder / "turntable")
    return 0
