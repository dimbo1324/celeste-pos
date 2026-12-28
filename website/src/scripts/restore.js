// Runs at the end of <body>, before the first paint: after a language switch the new page is
// already under the glass the old one ended with, and scrolled to the section that was at the top,
// as far into it as before. The glass goes once the page is ready (src/scripts/leave.ts).
(() => {
  const d = document.documentElement;
  try {
    const note = sessionStorage.getItem("celeste-glass");
    sessionStorage.removeItem("celeste-glass");
    const glass = note && document.querySelector("[data-leave]");
    if (glass && d.classList.contains("motion") && glass.showPopover) {
      glass.dataset.arrive = note;
      glass.querySelector("[data-leave-line]").setAttribute("d", "M-40 0 Q0 44 40 0");
      const { text, plays, night } = JSON.parse(note);
      glass.querySelector("[data-leave-text]").textContent = text;
      glass.classList.toggle("night", !!night);
      // On the way to Russian a film played in the place of the sign: its last frame.
      if (plays) {
        const last = glass.querySelector("[data-leave-end]");
        last.src = last.dataset.src;
        glass.classList.add("with-film", "arrived");
      }
      glass.showPopover();
      // If the script never comes, the page must not stay covered.
      setTimeout(
        () => glass.matches(":popover-open") && "arrive" in glass.dataset && glass.hidePopover(),
        4000,
      );
    }
  } catch {
    /* no glass: the page is simply there */
  }
  let raw = null;
  try {
    raw = sessionStorage.getItem("celeste-lang");
    sessionStorage.removeItem("celeste-lang");
  } catch {
    return;
  }
  if (!raw) return;
  try {
    const place = JSON.parse(raw);
    if (place.path === location.pathname) {
      const el = place.id ? document.getElementById(place.id) : null;
      const top = el
        ? el.getBoundingClientRect().top +
          scrollY +
          place.ratio * el.offsetHeight -
          innerHeight * 0.25
        : place.scroll || 0;
      scrollTo({ top: Math.max(0, top), behavior: "instant" });
    }
  } catch {
    /* a broken note: stay at the top */
  }
  setTimeout(() => d.classList.remove("lang-in"), 1000);
})();
