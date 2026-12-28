/**
 * The latest video. The coin is the play button; after the press it drops onto the track under
 * the video and rolls along it, the track bending a little under it. YouTube loads only now; it has
 * its own controls, so with it the track and the coin are not shown (styles of Video.astro).
 * On wide screens a playing video follows into a corner when its place scrolls away: only the
 * player's position and size change, the iframe is never moved, so it never reloads. The contacts at
 * the end of the page make room for it (`data-mini`, Contacts.astro). On a phone
 * the video stays where it is. Our own file has our own controls; they read the picture under them
 * and turn dark over a bright one.
 */
import { CAPTIONS_OFF, LISTENING, playerMessage } from "../lib/youtube";
import { lerp, reducedMotion } from "./motion";
import { initLiveCover } from "./terminal";

/** How often the controls look at how light the video is under them. */
const LIGHT_EVERY = 250; // ms
/** For this long after a video starts its captions are kept off; later the viewer decides. */
const CAPTIONS_WINDOW = 4000; // ms

/**
 * Every video on the site starts without YouTube's captions, whatever the viewer's YouTube
 * settings say; a viewer who turns them on afterwards keeps them. Only the player's own message
 * channel is used: no script from YouTube runs on the page.
 */
function startWithoutCaptions(frame: HTMLIFrameElement): void {
  const origin = new URL(frame.src).origin;
  const post = (text: string) => frame.contentWindow?.postMessage(text, origin);
  let video = "";
  let until = 0;
  let heard = false;
  const off = () => CAPTIONS_OFF.forEach(post);
  const fresh = () => {
    until = performance.now() + CAPTIONS_WINDOW;
    off();
  };
  addEventListener("message", (e) => {
    if (e.source !== frame.contentWindow || e.origin !== origin) return;
    const message = playerMessage(e.data);
    if (!message) return;
    heard = true;
    if (message.event === "onReady") fresh();
    else if (message.videoId && message.videoId !== video) {
      video = message.videoId;
      fresh();
    } else if (
      performance.now() < until &&
      (message.event === "apiInfoDelivery" ||
        message.event === "onApiChange" ||
        message.state === 1)
    )
      off();
  });
  // The player answers only once it is ready to listen: ask until it does, for a while.
  frame.addEventListener("load", () => {
    let tries = 0;
    const ask = () => {
      if (heard || tries++ > 40) return;
      post(LISTENING);
      setTimeout(ask, 250);
    };
    ask();
  });
}

export function initVideo(root: HTMLElement): void {
  const player = root.querySelector<HTMLElement>("[data-player]");
  const slot = root.querySelector<HTMLElement>("[data-video-slot]");
  const frame = root.querySelector<HTMLElement>("[data-frame]");
  const coin = root.querySelector<HTMLButtonElement>("[data-play]");
  const track = root.querySelector<SVGSVGElement>("[data-track]");
  const rail = track?.querySelector<SVGPathElement>(".rail");
  const bar = track?.querySelector<SVGPathElement>("[data-progress]");
  const close = root.querySelector<HTMLButtonElement>("[data-video-close]");
  if (!player || !slot || !frame || !coin || !track || !rail || !bar || !close) return;

  const youtube = player.dataset.mode === "youtube";
  const src = player.dataset.src ?? "";
  const wide = matchMedia("(min-width: 64rem)");
  const reduce = reducedMotion();
  let media: HTMLVideoElement | HTMLIFrameElement | null = null;
  let mini = false;
  let inView = true;
  const live = root.querySelector<HTMLElement>("[data-live]");
  const cover = live ? initLiveCover(live) : null;
  const ctl = root.querySelector<HTMLElement>("[data-ctl]");
  const seek = root.querySelector<HTMLInputElement>("[data-seek]");

  const label = (playing: boolean) =>
    coin.setAttribute(
      "aria-label",
      (playing ? coin.dataset.labelPause : coin.dataset.labelPlay) ?? "",
    );

  /** Progress 0..1: the coin rolls, the track sags under it. */
  const setProgress = (p: number) => {
    const hx = 6 + 668 * p;
    const sag = 6 * Math.min(1, p * 16);
    const y = 14 + sag;
    rail.setAttribute(
      "d",
      `M6 14 C${(hx * 0.55).toFixed(1)} 14 ${Math.max(6, hx - 50).toFixed(1)} ${y} ${hx.toFixed(1)} ${y} ` +
        `C${Math.min(674, hx + 50).toFixed(1)} ${y} ${lerp(hx, 674, 0.45).toFixed(1)} 14 674 14`,
    );
    bar.setAttribute(
      "d",
      `M6 14 C${(hx * 0.55).toFixed(1)} 14 ${Math.max(6, hx - 50).toFixed(1)} ${y} ${hx.toFixed(1)} ${y}`,
    );
    const px = (track.clientWidth - 12) * p;
    coin.style.translate = `${px.toFixed(1)}px ${sag}px`;
  };

  const flip = (el: HTMLElement, first: DOMRect, extra: Keyframe[] = []) => {
    if (reduce) return;
    const last = el.getBoundingClientRect();
    const dx = first.left - last.left;
    const dy = first.top - last.top;
    const s = first.width / Math.max(1, last.width);
    el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${s})`, transformOrigin: "0 0" },
        ...extra,
        { transform: "none", transformOrigin: "0 0" },
      ],
      { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  };

  const setMini = (on: boolean) => {
    if (on === mini) return;
    const first = player.getBoundingClientRect();
    if (on) slot.style.minHeight = `${slot.offsetHeight}px`;
    mini = on;
    player.classList.toggle("mini", on);
    document.documentElement.toggleAttribute("data-mini", on);
    if (!on) slot.style.minHeight = "";
    flip(player, first);
  };

  /** A playing video follows the visitor; a paused one stays, unless it is already in the corner. */
  const playing = () =>
    media instanceof HTMLVideoElement ? !media.paused && !media.ended : media !== null;
  const follow = () => setMini(wide.matches && !inView && (mini || playing()));

  /** Our controls for our file. */
  const controls = (v: HTMLVideoElement) => {
    if (!ctl || !seek) return;
    const q = <T extends Element>(sel: string) => ctl.querySelector<T>(sel);
    const toggle = q<HTMLButtonElement>("[data-ctl-play]");
    const time = q<HTMLElement>("[data-ctl-time]");
    const more = q<HTMLButtonElement>("[data-ctl-more]");
    const menu = q<HTMLElement>("[data-ctl-menu]");
    const loop = q<HTMLButtonElement>("[data-ctl-loop]");
    const speeds = [...ctl.querySelectorAll<HTMLButtonElement>("[data-speed]")];
    ctl.hidden = false;
    seek.hidden = false;
    const signal = (ending = new AbortController()).signal;
    const clock = (t: number) =>
      `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

    // Smooth: the line follows the picture, not the rare "timeupdate".
    let frameId = 0;
    const follow = () => {
      const p = v.duration ? v.currentTime / v.duration : 0;
      setProgress(p);
      seek.value = String(Math.round(p * 1000));
      if (time) time.textContent = `${clock(v.currentTime)} / ${clock(v.duration || 0)}`;
      frameId = v.paused ? 0 : requestAnimationFrame(follow);
    };
    const wake = () => {
      if (!frameId) frameId = requestAnimationFrame(follow);
    };
    for (const name of ["play", "seeked", "loadedmetadata"])
      v.addEventListener(name, wake, { signal });

    const play = () => (v.paused ? v.play().catch(() => {}) : v.pause());
    const paint = () => {
      ctl.classList.toggle("paused", v.paused);
      toggle?.setAttribute(
        "aria-label",
        (v.paused ? coin.dataset.labelPlay : coin.dataset.labelPause) ?? "",
      );
    };
    v.addEventListener("play", paint, { signal });
    v.addEventListener("pause", paint, { signal });
    v.addEventListener("click", () => void play(), { signal });
    toggle?.addEventListener("click", () => void play(), { signal });
    seek.addEventListener(
      "input",
      () => {
        if (v.duration) v.currentTime = (Number(seek.value) / 1000) * v.duration;
        wake();
      },
      { signal },
    );

    const fold = (open: boolean) => {
      if (menu) menu.hidden = !open;
      more?.setAttribute("aria-expanded", String(open));
    };
    more?.addEventListener("click", () => fold(Boolean(menu?.hidden)), { signal });
    for (const b of speeds)
      b.addEventListener(
        "click",
        () => {
          v.playbackRate = Number(b.dataset.speed);
          for (const x of speeds) x.setAttribute("aria-pressed", String(x === b));
        },
        { signal },
      );
    loop?.addEventListener(
      "click",
      () => {
        v.loop = !v.loop;
        loop.setAttribute("aria-pressed", String(v.loop));
      },
      { signal },
    );
    q("[data-ctl-full]")?.addEventListener(
      "click",
      () => {
        if (document.fullscreenElement) void document.exitFullscreen();
        else if (player.requestFullscreen) void player.requestFullscreen().catch(() => {});
        // An iPhone knows full screen only for the video itself.
        else
          (
            v as HTMLVideoElement & { webkitEnterFullscreen?: () => void }
          ).webkitEnterFullscreen?.();
      },
      { signal },
    );
    document.addEventListener("fullscreenchange", () => setTimeout(wake, 60), { signal });

    // Out of the way while the video plays and nobody moves.
    let rest = 0;
    const stir = () => {
      player.classList.remove("idle");
      clearTimeout(rest);
      rest = window.setTimeout(
        () => !v.paused && menu?.hidden !== false && player.classList.add("idle"),
        2600,
      );
    };
    for (const name of ["pointermove", "pointerdown", "focusin"])
      player.addEventListener(name, stir, { signal });
    v.addEventListener("pause", stir, { signal });
    v.addEventListener("play", stir, { signal });

    // Dark over a bright picture, yellow over a dark one: look at the strip under the controls.
    const eye = document.createElement("canvas");
    eye.width = 16;
    eye.height = 4;
    const pen = eye.getContext("2d", { willReadFrequently: true });
    const watch = window.setInterval(() => {
      if (!pen || !v.videoWidth) return;
      const h = v.videoHeight * 0.16;
      pen.drawImage(v, 0, v.videoHeight - h, v.videoWidth, h, 0, 0, 16, 4);
      const { data } = pen.getImageData(0, 0, 16, 4);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4)
        sum += 0.2126 * (data[i] ?? 0) + 0.7152 * (data[i + 1] ?? 0) + 0.0722 * (data[i + 2] ?? 0);
      const light = sum / (data.length / 4) / 255;
      // Two thresholds, so the colour does not flicker between them.
      ctl.classList.toggle("bright", light > (ctl.classList.contains("bright") ? 0.42 : 0.52));
    }, LIGHT_EVERY);
    signal.addEventListener("abort", () => {
      clearInterval(watch);
      clearTimeout(rest);
      cancelAnimationFrame(frameId);
      fold(false);
      ctl.hidden = true;
      seek.hidden = true;
      player.classList.remove("idle");
    });
    paint();
    stir();
  };
  let ending = new AbortController();

  const start = () => {
    const first = coin.getBoundingClientRect();
    if (youtube) {
      const f = document.createElement("iframe");
      // The player's message channel answers only a page that names itself.
      f.src = `${src}&origin=${encodeURIComponent(location.origin)}`;
      f.title = player.dataset.title ?? "YouTube";
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      startWithoutCaptions(f);
      media = f;
    } else {
      const v = document.createElement("video");
      v.src = src;
      v.playsInline = true;
      v.preload = "auto";
      controls(v);
      v.addEventListener("play", () => label(true));
      v.addEventListener("pause", () => label(false));
      v.addEventListener("ended", () => setMini(false));
      media = v;
    }
    cover?.stop();
    frame.prepend(media);
    player.classList.add("playing");
    if (youtube) {
      // The YouTube player has its own controls: the coin is away until it closes.
      coin.tabIndex = -1;
      coin.setAttribute("aria-hidden", "true");
    }
    if (media instanceof HTMLVideoElement) media.play().catch(() => label(false));
    setProgress(0);
    const last = coin.getBoundingClientRect();
    if (!reduce && !youtube) {
      coin.animate(
        [
          {
            transform: `translate(${first.left - last.left}px, ${first.top - last.top}px) scale(${first.width / last.width})`,
          },
          { transform: `translate(0, -1.75rem)`, offset: 0.72 },
          { transform: "none" },
        ],
        { duration: 650, easing: "cubic-bezier(0.3, 0.7, 0.4, 1)" },
      );
    }
    follow();
  };

  const stop = () => {
    setMini(false);
    ending.abort();
    media?.remove();
    media = null;
    player.classList.remove("playing");
    coin.style.translate = "";
    coin.tabIndex = 0;
    coin.removeAttribute("aria-hidden");
    label(false);
    setProgress(0);
    rail.setAttribute("d", "M6 14 L674 14");
    bar.setAttribute("d", "M6 14 L7 14");
    coin.focus({ preventScroll: true });
  };

  coin.addEventListener("click", () => {
    if (!media) return start();
    if (media instanceof HTMLVideoElement) {
      if (media.paused) media.play().catch(() => {});
      else media.pause();
    }
  });
  close.addEventListener("click", stop);

  new IntersectionObserver(
    ([entry]) => {
      inView = Boolean(entry?.isIntersecting);
      follow();
    },
    { threshold: 0.15 },
  ).observe(slot);
  wide.addEventListener("change", follow);
}
