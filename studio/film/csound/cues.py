"""The cue sheet: every moment the sound follows, in seconds of the film, read from the film's own code
(`cfilm`), so the sound stays in sync when a chapter is retimed.

Old scenes adapted from the investor film run on a time warp; their marks are mapped back to the new
chapter clock by inverting that warp."""
from dataclasses import dataclass

from cfilm import ch01_hook, ch02_meet, ch04_checkout, ch05_path, ch06_smile, ch07_security, ch08_privacy
from cfilm import ch09_enrol, ch10_deploy, ch11_today, ch12a_market, ch12b_final, movie


@dataclass(frozen=True)
class Cue:
    time: float
    kind: str
    value: float = 0.0
    pan: float = 0.0


class Film:
    """Chapter clocks of the film."""

    START = movie.STARTS
    DURATION = movie.DURATION
    TRANSITIONS = movie.TRANSITIONS

    @staticmethod
    def at(chapter, local, old=False):
        """Film seconds of `local` seconds of chapter `chapter` (1-based); `old`: `local` is in the
        clock of the adapted scene, before the time warp."""
        i = chapter - 1
        if old and i in movie.WARPS:
            warp, lo, hi = movie.WARPS[i], 0.0, movie.CHAPTERS[i][1] + 5.0
            for _ in range(60):
                mid = (lo + hi) / 2
                lo, hi = (mid, hi) if warp(mid) < local else (lo, mid)
            local = (lo + hi) / 2
        return movie.STARTS[i] + local


def _hook():
    c = []
    at = lambda t: Film.at(1, t)  # noqa: E731
    c.append(Cue(at(0.5), "power"))
    c.append(Cue(at(ch01_hook.LOOK), "face_on"))
    c.append(Cue(at(ch01_hook.ANALYSE), "scan", ch01_hook.SMILE - ch01_hook.ANALYSE))
    c += [Cue(at(t), "chip") for t in ch01_hook.CHECKS]
    c.append(Cue(at(ch01_hook.SMILE + 0.3), "smile", 0.8))
    c.append(Cue(at(ch01_hook.PAID), "paid", 1.0))
    c.append(Cue(at(ch01_hook.PAID + 0.2), "glint"))
    return c


def _meet():
    at = lambda t: Film.at(2, t)  # noqa: E731
    c = [Cue(at(0.2), "emblem"), Cue(at(1.5), "settle"), Cue(at(2.9), "glint"), Cue(at(ch02_meet.MOVE[0]), "drift")]
    for k, t in enumerate(ch02_meet.LIT):
        c.append(Cue(at(t), "lit", k))
        if k + 1 < len(ch02_meet.LIT):
            c.append(Cue(at(t + 0.35), "packet", ch02_meet.LIT[k + 1] - t - 0.45, 0.25 * k - 0.2))
    c.append(Cue(at(ch02_meet.LIT[2]), "paid", 0.6))
    return c


def _idea():
    at = lambda t: Film.at(3, t, old=True)  # noqa: E731
    return [Cue(at(4.6), "drift"), Cue(at(4.9), "draw", at(8.3) - at(4.9)), Cue(at(8.5), "smile", 1.0),
            Cue(at(10.6), "consent"), *[Cue(at(12.7 + k * 0.32), "chip") for k in range(3)]]


def _checkout():
    at = lambda t: Film.at(4, t, old=True)  # noqa: E731
    c = [Cue(at(2.3), "tap"), Cue(at(2.9), "face_on")]
    c.append(Cue(at(3.8), "scan", at(9.0) - at(3.8)))
    c += [Cue(at(3.95 + i * 0.12), "plate", 0, 0.5) for i in range(4)]
    c += [Cue(at(t), "chip") for t in ch04_checkout.CHECK_AT]
    c.append(Cue(at(10.0), "smile", at(11.4) - at(10.0)))
    c.append(Cue(at(12.6), "confirm"))
    c.append(Cue(at(14.4), "paid", 1.0))
    return c


def _path():
    at = lambda t: Film.at(5, t)  # noqa: E731
    c = []
    for t0, t1, *_ in ch05_path.packets(0.0):
        c.append(Cue(at(t0), "packet", t1 - t0))
    c += [Cue(at(a), "gate") for a, _ in ch05_path.GATE_LIT]
    c += [Cue(at(t), "done") for t, _ in ch05_path.DONE.values()]
    c += [Cue(at(t), "store") for _, (t, _) in ch05_path.STORES.values()]
    c.append(Cue(at(ch05_path.PAID), "paid", 1.0))
    return c


def _smile():
    at = lambda t: Film.at(6, t)  # noqa: E731
    return [Cue(at(3.0), "known"), Cue(at(11.0), "smile", 1.0), Cue(at(17.0), "smile_off"),
            Cue(at(21.0), "deny", 0.6), Cue(at(24.4), "smile", 0.9), Cue(at(25.6), "paid", 0.7)]


def _security():
    at = lambda t: Film.at(7, t)  # noqa: E731
    c = []
    for (_, start, _), (_, marks, end) in zip(ch07_security.ATTEMPTS, ch07_security.PLANS):
        c.append(Cue(at(start), "token"))
        for gate, (kind, t) in sorted(marks.items()):
            pan = (ch07_security.GATES[gate] - 960) / 960
            c.append(Cue(at(t), "gate_pass" if kind == "pass" else "deny", 1.0, pan))
        if all(kind == "pass" for kind, _ in marks.values()) and len(marks) == len(ch07_security.GATES):
            c.append(Cue(at(end), "paid", 0.7))
    return c


def _privacy():
    at = lambda t: Film.at(8, t)  # noqa: E731
    d0, d1 = ch08_privacy.DISSOLVE
    return [Cue(at(0.8), "face_on"), Cue(at(4.2), "data", 4.8), Cue(at(5.1), "lit", 1), Cue(at(d0), "dissolve", d1 - d0),
            Cue(at(12.85), "link"), Cue(at(19.8), "chain", 3.5), Cue(at(23.5), "seal")]


def _enrol():
    at = lambda t: Film.at(9, t, old=True)  # noqa: E731
    c = [Cue(at(t), "packet", ch09_enrol.LEG, -0.6) for t in ch09_enrol.SEND_AT]
    c.append(Cue(at(5.4), "scan", 1.5))
    c.append(Cue(at(9.4), "consent"))
    c += [Cue(at(t), "packet", ch09_enrol.LEG, -0.6) for t in ch09_enrol.DELETE_AT]
    c.append(Cue(at(ch09_enrol.DELETED), "dissolve", 1.0))
    return c


def _deploy():
    at = lambda t: Film.at(10, t)  # noqa: E731
    return [*[Cue(at(t), "lit", 0) for t in ch10_deploy.STEP_AT], Cue(at(ch10_deploy.DARK_AT[0]), "theme_flip"),
            *[Cue(at(ch10_deploy.DARK_AT[1] + i * 0.3), "chip") for i in range(3)]]


def _today():
    at = lambda t: Film.at(11, t)  # noqa: E731
    first = ch11_today.CARD_AT[0]
    c = [Cue(at(t), "card") for t in ch11_today.CARD_AT]
    c += [Cue(at(first + 0.9 + k * 0.45 + 0.15), "chip") for k in range(len(ch11_today.WORKING))]
    return c


def _market():
    at = lambda t: Film.at(12, t, old=True)  # noqa: E731
    return [Cue(at(t), "fact") for t in ch12a_market.FACT_AT]


def _finale():
    at = lambda t: Film.at(13, t, old=True)  # noqa: E731
    hit = ch12b_final.HIT
    return [Cue(at(1.0), "spark", at(hit) - at(1.0)), Cue(at(hit), "climax"), Cue(at(hit + 1.0), "glint"),
            Cue(at(hit + 3.0), "logo"), *[Cue(at(hit + 6.6 + i * 0.78), "chip") for i in range(4)],
            Cue(at(hit + 12.2), "glint")]


def _transitions():
    c = []
    for i, (kind, before, after) in Film.TRANSITIONS.items():
        c.append(Cue(Film.START[i], "cut_" + kind, before + after))
    return c


def cue_sheet():
    cues = []
    for part in (_hook, _meet, _idea, _checkout, _path, _smile, _security, _privacy, _enrol, _deploy, _today,
                 _market, _finale, _transitions):
        cues += part()
    return sorted(cues, key=lambda c: c.time)


def key_moments():
    """Named moments the score lands on and the report lists."""
    hit = ch12b_final.HIT
    return {
        "hook_paid": Film.at(1, ch01_hook.PAID),
        "checkout_paid": Film.at(4, 14.4, old=True),
        "path_paid": Film.at(5, ch05_path.PAID),
        "finale_climax": Film.at(13, hit, old=True),
        "finale_logo": Film.at(13, hit + 3.0, old=True),
    }
