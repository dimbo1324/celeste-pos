"""Arguments of the Blender entry points: `preview` for a quick pass, then view names."""
import logging


def run(kind, args):
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
    if kind == "turntable":
        from .turntable import LaptopShot, TerminalTurntable

        (LaptopShot() if "laptop" in args else TerminalTurntable()).main()
        return
    if kind == "capybara":
        from .capybara import VIEWS, Capybara as Model
    elif kind == "laptop":
        from .laptop import VIEWS, Laptop as Model
    else:
        from .terminal import VIEWS, Terminal as Model
    model = Model(preview="preview" in args)
    clips = [a.split("=", 1)[1] for a in args if a.startswith("anim=")]
    if clips:
        model.animate(clips[0], fast="cycles" not in args)
        return
    model.main([a for a in args if a in VIEWS] or None)
