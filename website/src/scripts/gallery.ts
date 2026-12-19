/**
 * The gallery (see Gallery.astro): the line is drawn through the pins and sags between them, the
 * pictures swing with the speed of the row, the buttons and a mouse move it, and a press opens a
 * picture on the whole screen. The buttons go a picture at a time and round: from the last to the
 * first and back. The place in the row is kept over a reload.
 */
import { nextStop } from "../lib/carousel";
import { type Box, type Spot, pickSpot } from "../lib/room";
import { recall, remember, returned } from "./memory";
import { animate, clamp, easeOut, lerp, reducedMotion } from "./motion";

/** The place in the row is noted this long after the scrolling stops, not on every frame. */
const NOTE_AFTER = 200; // ms
/** px the buttons keep from the words and the photos when they look for room. */
const NAV_NEED = 18;
/** px kept free at the bottom of the screen, over the line that follows the scroll. */
const NAV_FLOOR = 34;

/**
 * The round buttons live under the photos. When that place is off the screen (a short window, a
 * big zoom) they go, like the smiley of the form, to free room in the part of the gallery that is
 * on the screen: beside the title, between the words and the photos. With no free room at all they
 * stand at the bottom of what is seen, over the row, so the gallery can always be turned.
 */
function floatNav(root: HTMLElement, reduce: boolean): void {
  const nav = root.querySelector<HTMLElement>(".gallery-nav");
  const foot = root.querySelector<HTMLElement>(".gallery-foot");
  if (!nav || !foot) return;
  const header = document.querySelector<HTMLElement>("[data-header]");
  const words = [...root.querySelectorAll<HTMLElement>(".gallery-head :is(h2, p)")];
  const frames = [...root.querySelectorAll<HTMLElement>("[data-gallery-open]")];
  let dx = 0;
  let dy = 0;
  /** Where it floats, in page coordinates, while it floats. */
  let spot: Spot | null = null;

  const go = (x: number, y: number) => {
    dx = x;
    dy = y;
    nav.style.transform = x || y ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` : "";
    nav.classList.toggle("afloat", Boolean(x || y));
  };

  const taken = (): Box[] => {
    const boxes: Box[] = [];
    const add = (r: DOMRect) => {
      if (r.width && r.height) boxes.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
    };
    const range = document.createRange();
    for (const el of words) {
      range.selectNodeContents(el);
      for (const r of range.getClientRects()) add(r);
    }
    for (const el of frames) add(el.getBoundingClientRect());
    return boxes;
  };

  const place = () => {
    const g = root.getBoundingClientRect();
    const n = nav.getBoundingClientRect();
    const home = { x: n.left - dx, y: n.top - dy };
    const lane = foot.getBoundingClientRect();
    const view = {
      l: lane.left,
      t: Math.max(g.top, (header?.getBoundingClientRect().bottom ?? 0) + 12),
      r: lane.right,
      b: Math.min(g.bottom, innerHeight - NAV_FLOOR),
    };
    // At home when home is seen, or when too little of the gallery is seen to matter.
    const homeSeen = home.y >= view.t && home.y + n.height <= view.b;
    if (homeSeen || view.b - view.t < n.height * 2) {
      spot = null;
      return go(0, 0);
    }
    const prefer = { x: home.x, y: view.b - n.height };
    const current = spot ? { x: spot.x, y: spot.y - scrollY } : null;
    const free = pickSpot(view, n.width, n.height, taken(), prefer, NAV_NEED, 12, current);
    const to = free ?? prefer;
    spot = { x: to.x, y: to.y + scrollY };
    go(to.x - home.x, to.y - home.y);
  };

  let soon = 0;
  const later = (ms = 90) => {
    clearTimeout(soon);
    soon = window.setTimeout(place, ms);
  };
  let near = false;
  new IntersectionObserver(
    ([entry]) => {
      near = Boolean(entry?.isIntersecting);
      if (near) later(0);
    },
    { rootMargin: "20% 0px" },
  ).observe(root);
  addEventListener("scroll", () => near && later(), { passive: true });
  addEventListener("resize", () => near && later(150));
  if (reduce) nav.style.transition = "none";
}

export function initGallery(root: HTMLElement): void {
  const row = root.querySelector<HTMLElement>("[data-gallery-row]");
  const rail = root.querySelector<HTMLElement>("[data-gallery-rail]");
  const rope = root.querySelector<SVGPathElement>("[data-gallery-rope] path");
  const prev = root.querySelector<HTMLButtonElement>("[data-gallery-prev]");
  const next = root.querySelector<HTMLButtonElement>("[data-gallery-next]");
  if (!row || !rail || !rope || !prev || !next) return;
  const pins = [...root.querySelectorAll<HTMLElement>("[data-gallery-pin]")];
  const shots = [...root.querySelectorAll<HTMLElement>("[data-gallery-open]")];
  const reduce = reducedMotion();

  // ---- the line ----
  const draw = () => {
    const from = rail.getBoundingClientRect();
    const points = pins.map((pin) => {
      const r = pin.getBoundingClientRect();
      return { x: r.left + r.width / 2 - from.left, y: pin.offsetTop + r.height / 2 };
    });
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last) return;
    let d = `M-40 ${(first.y - 34).toFixed(1)} Q${(first.x * 0.6).toFixed(1)} ${first.y.toFixed(1)} ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
    points.slice(1).forEach((p, i) => {
      const a = points[i] as { x: number; y: number };
      const w = p.x - a.x;
      // Between two pictures the line rises: it hangs lowest where the weight is.
      const up = Math.min(30, w * 0.07);
      d += ` C${(a.x + w * 0.3).toFixed(1)} ${a.y.toFixed(1)} ${(a.x + w * 0.32).toFixed(1)} ${(a.y - up).toFixed(1)} ${(a.x + w / 2).toFixed(1)} ${(a.y - up).toFixed(1)}`;
      d += ` S${(p.x - w * 0.3).toFixed(1)} ${p.y.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    });
    const end = rail.offsetWidth + 40;
    d += ` Q${lerp(last.x, end, 0.4).toFixed(1)} ${last.y.toFixed(1)} ${end} ${(last.y - 34).toFixed(1)}`;
    rope.setAttribute("d", d);
  };

  const saved = returned() ? recall<number>("gallery") : null;
  new ResizeObserver(draw).observe(rail);
  draw();
  if (saved) row.scrollLeft = saved;

  // ---- the swing: the pictures lag behind the row, then settle ----
  let before = row.scrollLeft;
  let swing = 0;
  let speed = 0;
  let frame = 0;
  const lean = (deg: number) => {
    for (const shot of shots) shot.style.rotate = deg ? `${deg.toFixed(2)}deg` : "";
  };
  const settle = () => {
    const now = row.scrollLeft;
    const push = clamp((now - before) * 0.12, -7, 7);
    before = now;
    speed += (push - swing) * 0.16;
    speed *= 0.86;
    swing += speed;
    lean(swing);
    if (Math.abs(swing) > 0.02 || Math.abs(speed) > 0.02 || push) {
      frame = requestAnimationFrame(settle);
    } else {
      frame = 0;
      lean(0);
    }
  };
  let note = 0;
  row.addEventListener(
    "scroll",
    () => {
      if (!reduce && !frame) frame = requestAnimationFrame(settle);
      clearTimeout(note);
      note = window.setTimeout(() => remember("gallery", Math.round(row.scrollLeft)), NOTE_AFTER);
    },
    { passive: true },
  );

  // A picture at a time, its left edge to where the row begins; past either end, round again.
  const items = [...rail.querySelectorAll<HTMLElement>("li")];
  const step = (way: number) => {
    const max = row.scrollWidth - row.clientWidth;
    const start = parseFloat(getComputedStyle(rail).paddingLeft) || 0;
    const stops = items.map((li) => clamp(li.offsetLeft - start, 0, max));
    const to = nextStop(stops, row.scrollLeft, max, way > 0 ? 1 : -1);
    row.scrollTo({ left: to, behavior: reduce ? "instant" : "smooth" });
  };
  prev.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  floatNav(root, reduce);

  // ---- a mouse pulls the row ----
  let pull: { x: number; left: number; v: number; t: number; moved: boolean } | null = null;
  let glide: (() => void) | null = null;
  let dragged = false;
  row.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    glide?.();
    dragged = false;
    pull = { x: e.clientX, left: row.scrollLeft, v: 0, t: e.timeStamp, moved: false };
  });
  addEventListener("pointermove", (e) => {
    if (!pull) return;
    const dx = e.clientX - pull.x;
    if (!pull.moved && Math.abs(dx) < 6) return;
    pull.moved = dragged = true;
    row.classList.add("dragging");
    const was = row.scrollLeft;
    row.scrollLeft = pull.left - dx;
    const dt = Math.max(1, e.timeStamp - pull.t);
    pull.v = lerp(pull.v, (row.scrollLeft - was) / dt, 0.4);
    pull.t = e.timeStamp;
  });
  const drop = () => {
    if (!pull) return;
    const { v, moved } = pull;
    pull = null;
    row.classList.remove("dragging");
    if (!moved || reduce || Math.abs(v) < 0.1) return;
    const from = row.scrollLeft;
    const way = clamp(v * 420, -900, 900);
    glide = animate((t) => {
      row.scrollLeft = from + way * easeOut(clamp(t / 0.9));
      return t < 0.9 && !pull;
    });
  };
  addEventListener("pointerup", drop);
  addEventListener("pointercancel", drop);
  row.addEventListener("dragstart", (e) => e.preventDefault());

  // ---- the living pictures: they play while they are on the screen, and only then ----
  const clips = [...root.querySelectorAll<HTMLVideoElement>("[data-gallery-clip]")];
  const run = (clip: HTMLVideoElement) => {
    // Its first frame must not flash in white over the photo: it shows once it really plays.
    clip.addEventListener("playing", () => clip.classList.add("alive"), { once: true });
    void clip.play().catch(() => {});
  };
  if (!reduce) {
    const eye = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const clip = target as HTMLVideoElement;
          if (isIntersecting) run(clip);
          else clip.pause();
        }
      },
      { threshold: 0.3 },
    );
    clips.forEach((clip) => eye.observe(clip));
  }

  // ---- the whole screen ----
  const viewer = root.querySelector<HTMLDialogElement>("[data-gallery-viewer]");
  const stage = viewer?.querySelector<HTMLElement>("[data-gallery-stage]");
  const caption = viewer?.querySelector<HTMLElement>("[data-gallery-caption]");
  const count = viewer?.querySelector<HTMLElement>("[data-gallery-count]");
  if (!viewer || !stage || !caption || !count) return;
  let at = 0;

  const show = (i: number, way = 0) => {
    at = (i + shots.length) % shots.length;
    const button = shots[at];
    const shot = button?.querySelector<HTMLElement>("[data-gallery-shot]");
    if (!button || !shot) return;
    const copy = shot.firstElementChild?.cloneNode(true) as HTMLElement | undefined;
    copy?.querySelectorAll("source").forEach((s) => (s.sizes = "92vw"));
    const img = copy?.querySelector("img");
    if (img) {
      img.sizes = "92vw";
      img.loading = "eager";
    }
    // On the whole screen a photo keeps its own shape, not that of its frame.
    const ratio =
      img?.width && img.height ? img.width / img.height : shot.offsetWidth / shot.offsetHeight;
    stage.style.setProperty("--r", ratio.toFixed(4));
    stage.replaceChildren(...(copy ? [copy] : []));
    const film = shot.querySelector("video")?.cloneNode(true) as HTMLVideoElement | undefined;
    if (film && !reduce) {
      film.classList.remove("alive");
      film.muted = true; // a copied element forgets that it was silent
      stage.append(film);
      run(film);
    }
    caption.textContent = button.querySelector(".caption")?.textContent ?? "";
    count.textContent = (viewer.dataset.counter ?? "{n} / {all}")
      .replace("{n}", String(at + 1))
      .replace("{all}", String(shots.length));
    if (way && !reduce) {
      stage.animate(
        [
          { opacity: 0, transform: `translateX(${way * 60}px) rotate(${way * 1.5}deg)` },
          { opacity: 1, transform: "none" },
        ],
        { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    }
  };

  const open = (i: number) => {
    const from = shots[i]?.querySelector("[data-gallery-shot]")?.getBoundingClientRect();
    show(i);
    viewer.showModal();
    if (reduce || !from) return;
    const to = stage.getBoundingClientRect();
    viewer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    stage.animate(
      [
        {
          transform: `translate(${from.x + from.width / 2 - to.x - to.width / 2}px, ${from.y + from.height / 2 - to.y - to.height / 2}px) scale(${from.width / to.width})`,
        },
        { transform: "none" },
      ],
      { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  };

  const close = () => {
    const done = () => {
      viewer.close();
      stage.querySelector("video")?.remove();
      shots[at]?.focus({ preventScroll: true });
    };
    if (reduce) return done();
    viewer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished.then(done, done);
  };

  shots.forEach((button, i) =>
    button.addEventListener("click", () => {
      if (dragged) dragged = false;
      else open(i);
    }),
  );
  viewer.querySelector("[data-viewer-prev]")?.addEventListener("click", () => show(at - 1, -1));
  viewer.querySelector("[data-viewer-next]")?.addEventListener("click", () => show(at + 1, 1));
  viewer.querySelector("[data-viewer-close]")?.addEventListener("click", close);
  viewer.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(at - 1, -1);
    if (e.key === "ArrowRight") show(at + 1, 1);
  });
  viewer.addEventListener("click", (e) => {
    if ((e.target as Element).matches("dialog, figure")) close();
  });
  let touch = 0;
  stage.addEventListener("touchstart", (e) => (touch = e.touches[0]?.clientX ?? 0), {
    passive: true,
  });
  stage.addEventListener("touchend", (e) => {
    const dx = (e.changedTouches[0]?.clientX ?? touch) - touch;
    if (Math.abs(dx) > 44) show(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
}
