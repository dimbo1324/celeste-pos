"""Loading VoxCPM2 in its real size, and float32 for the parts that do most of the work.

Its loader first builds the whole network in float32 with random values (9 GB), converts it and only then
reads the checkpoint (4.4 GB); `lean` skips the random values and builds it in bfloat16 at once.

Measured on a Core Ultra 9 185H: 4 to 8 threads are the fastest (about 11 to 15 s per second of speech), 16 and
21 are slower, and several lines side by side over shared weights gain nothing.
"""
from contextlib import contextmanager

import torch

SMALL = ("feat_decoder", "feat_encoder", "residual_lm")
ALL = SMALL + ("base_lm",)


def _cast(value, dtype):
    if torch.is_tensor(value):
        return value.to(dtype) if value.is_floating_point() else value
    if isinstance(value, dict):
        return {k: _cast(v, dtype) for k, v in value.items()}
    return value


def _border(call, outside, inside=torch.float32):
    def run(*args, **kwargs):
        out = call(*(_cast(a, inside) for a in args), **_cast(kwargs, inside))
        # a language model also returns its cache, which stays in float32
        return (_cast(out[0], outside), *out[1:]) if isinstance(out, tuple) else _cast(out, outside)
    return run


def widen(model, names=SMALL):
    outside = model._dtype()
    for name in names:
        part = getattr(model, name)
        if getattr(part, "_wide", False):
            continue
        if next(part.parameters()).dtype != torch.float32:
            part.to(torch.float32)
        part.forward = _border(part.forward, outside)
        if hasattr(part, "forward_step"):
            part.forward_step = _border(part.forward_step, outside)
            part.setup_cache(1, model.config.max_length, model.device, torch.float32)
        part._wide = True
    return model


@contextmanager
def lean(model_class):
    """Inside, `model_class` is built in bfloat16 without random initialisation: the checkpoint fills it."""
    layers = (torch.nn.Linear, torch.nn.Embedding)
    resets, build = [layer.reset_parameters for layer in layers], model_class.__init__

    def init(self, *args, **kwargs):
        default = torch.get_default_dtype()
        torch.set_default_dtype(torch.bfloat16)
        for layer in layers:
            layer.reset_parameters = lambda self: None
        try:
            build(self, *args, **kwargs)
        finally:
            torch.set_default_dtype(default)
            for layer, reset in zip(layers, resets):
                layer.reset_parameters = reset

    model_class.__init__ = init
    try:
        yield
    finally:
        model_class.__init__ = build

