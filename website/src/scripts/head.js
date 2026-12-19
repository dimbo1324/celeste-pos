// Runs in <head> before the first paint: theme without a flash, the motion flag, the first
// screen's remembered day, and the page curtain of cross-document View Transitions.
(() => {
  const d = document.documentElement;
  const mq = (q) => matchMedia(q).matches;
  const read = (store, key) => {
    try {
      return window[store].getItem(key);
    } catch {
      return null;
    }
  };

  let theme = read("localStorage", "celeste-theme");
  if (theme !== "light" && theme !== "dark")
    theme = mq("(prefers-color-scheme: dark)") ? "dark" : "light";
  d.dataset.theme = theme;
  d.classList.add("js");

  const calm = read("localStorage", "celeste-motion") === "calm";
  const reduce = calm || mq("(prefers-reduced-motion: reduce)");
  if (calm) d.classList.add("calm");
  if (!reduce) d.classList.add("motion");

  if (d.dataset.page === "home" && read("sessionStorage", "celeste-hero") === "day") {
    d.dataset.hero = "day";
    d.dataset.top = "sky";
  }

  const langSwitch = read("sessionStorage", "celeste-lang");
  // Under the glass the headings need no entrance of their own.
  if (langSwitch && !read("sessionStorage", "celeste-glass")) d.classList.add("lang-in");

  // The curtain: the new page rises from below, its top edge bent into the same smile, with a
  // sun-coloured line along the edge.
  const NS = "http://www.w3.org/2000/svg";
  const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const curtain = (vt) => {
    const W = innerWidth;
    const H = innerHeight;
    const k = H / 810;
    const duration = 1000;
    const stroke = Math.max(8, Math.min(14, W / 100));
    const geometry = (e) => {
      const bend = 170 * k * Math.sin(Math.PI * e);
      const edge = H + 30 + (-200 * k - H - 30) * e;
      const shift = 190 * k * (1 - e);
      return { bend, y: edge - shift, shift };
    };
    const frames = [];
    const old = [];
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      const e = io(i / steps);
      const { bend, y, shift } = geometry(e);
      frames.push({
        offset: i / steps,
        transform: `translateY(${shift}px)`,
        clipPath: `path("M0 ${y} Q${W / 2} ${y + 2 * bend} ${W} ${y} L${W} ${H * 3} L0 ${H * 3}Z")`,
      });
      old.push({ offset: i / steps, transform: `translateY(${-130 * k * e}px)` });
    }
    const options = { duration, easing: "linear", fill: "both" };
    const anim = d.animate(frames, { ...options, pseudoElement: "::view-transition-new(root)" });
    d.animate(old, { ...options, pseudoElement: "::view-transition-old(root)" });

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "vt-line");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const path = document.createElementNS(NS, "path");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "#FFC83D");
    path.setAttribute("stroke-width", String(stroke));
    path.setAttribute("stroke-linecap", "round");
    svg.append(path);
    (document.body || d).append(svg);
    const draw = () => {
      const t = Math.min(1, (Number(anim.currentTime) || 0) / duration);
      const { bend, y } = geometry(io(t));
      const yl = y + stroke / 2;
      path.setAttribute("d", `M-20 ${yl} Q${W / 2} ${yl + 2 * bend} ${W + 20} ${yl}`);
      if (t < 1) requestAnimationFrame(draw);
    };
    draw();
    vt.finished.finally(() => svg.remove());
  };
  addEventListener("pageswap", (event) => reduce && event.viewTransition?.skipTransition());
  addEventListener("pagereveal", (event) => {
    const vt = event.viewTransition;
    if (!vt) return;
    if (reduce || langSwitch) {
      vt.ready.catch(() => {});
      vt.skipTransition();
      return;
    }
    vt.ready.then(() => curtain(vt)).catch(() => {});
  });
})();
