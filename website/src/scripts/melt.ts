/**
 * Liquid metal: lines of text that heat up, soften, drip and run down to the floor of the forge.
 * The letters become a distance field; each drop is a bead on a thinning neck, both tapered
 * capsules, and everything is joined with a smooth minimum, so a drop really hangs on its letter,
 * pulls a thread and lets go, and the rest of the thread runs back up. The letters keep their shape
 * while they glow and then drain from the top, as their metal goes into the drops. One small WebGL
 * canvas, drawn only while something is molten. Each line has its own clock: forwards it melts,
 * backwards the metal runs up and is text again, and nothing ever stops halfway in the air.
 */
import { clamp, lerp, smooth } from "./motion";

const SIDE = 64; // room beside the lines for the metal that spreads on the floor, px
const PAD = 14; // room around the letters in the distance field, px
const DROPS = 12; // per line
const END = 4.2; // seconds after which nothing of a line is left
const PULL = 380; // px/s²: how fast a hanging drop stretches its neck (thick, slow metal)
const FALL = 1500; // px/s²: free fall once it has let go
const BACK = 2.1; // how much faster the metal runs back up
const SIZE = 19; // px: the letters the numbers below were tuned for

interface Drop {
  line: number;
  /** Across the line, px from its left edge. */
  x: number;
  /** When it starts to form, seconds of its line's clock. */
  from: number;
  radius: number;
  /** How long its neck gets before it snaps, px. */
  snap: number;
  /** When it snaps (from `snap`), seconds after `from`, and how fast it is going then. */
  breakAt: number;
  speed: number;
  landed: boolean;
}

export interface Melt {
  /** Says which lines should be molten now. */
  aim: (hot: boolean[]) => void;
  /** Moves and draws; false when all the lines are solid and nothing is drawn. */
  step: (dt: number) => boolean;
  /** Measures the lines again: after a resize or a change of the font. */
  fit: () => void;
}

const VERTEX = `#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0.0, 1.0); }`;

const fragment = (lines: number, drops: number) => `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uDensity;
uniform float uScale;
uniform float uTime;
uniform vec4 uLine[${lines}];
uniform float uClock[${lines}];
uniform vec2 uAtlas;
uniform sampler2D uText;
uniform vec4 uDrop[${drops}];
uniform vec4 uNeck[${drops}];
uniform vec4 uMore[${drops}];
out vec4 color;

const float PAD = ${PAD.toFixed(1)};
const vec4 NONE = vec4(99.0, 0.0, -1.0, 0.0);

float uneven(float x, float n) {
  return 0.5 + 0.27 * sin(x * 0.19 + n * 2.3) + 0.23 * sin(x * 0.071 + n * 4.1);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float field(int i, vec2 q) {
  return texture(uText, (vec2(q.x, q.y + float(i) * uAtlas.y) + PAD) / vec2(uAtlas.x, uAtlas.y * ${lines}.0)).r;
}

// Every part is (distance, slope x, slope y, heat); joined, they share all four.
vec4 join(vec4 a, vec4 b, float k) {
  float h = clamp(0.5 + 0.5 * (b.x - a.x) / k, 0.0, 1.0);
  vec4 m = mix(b, a, h);
  m.x -= k * h * (1.0 - h);
  return m;
}

// A vertical capsule from y0 down to y1 whose radius goes from r0 to r1.
vec4 taper(vec2 p, float x, float y0, float y1, float r0, float r1, float heat) {
  vec2 q = vec2(abs(p.x - x), p.y - y0);
  float h = max(y1 - y0, abs(r0 - r1) + 0.01);
  float b = (r0 - r1) / h;
  float a = sqrt(max(1.0 - b * b, 0.0));
  float k = dot(q, vec2(-b, a));
  float d;
  if (k < 0.0) d = length(q) - r0;
  else if (k > a * h) d = length(q - vec2(0.0, h)) - r1;
  else d = dot(q, vec2(a, b)) - r0;
  vec2 v = p - vec2(x, clamp(p.y, y0, y0 + h));
  float l = max(length(v), 0.0001);
  return vec4(d, v / l, heat);
}

vec4 letters(int i, vec2 p) {
  float c = uClock[i];
  vec4 L = uLine[i];
  vec2 q = p - L.xy;
  if (c <= 0.0 || q.y < -24.0 || q.y > L.w + 24.0 * uScale) return NONE;
  float soft = smoothstep(0.15, 1.2, c);
  // Warm metal, not rubber: the foot settles a little, unevenly; the head stays where it was.
  float slump = 7.0 * uScale * soft * soft * uneven(q.x / uScale, float(i));
  float y = q.y - slump * smoothstep(0.25 * L.w, L.w, q.y);
  // The air above the hot metal trembles, barely.
  float haze = 0.35 * soft * sin(q.y * 0.9 + uTime * 9.0 + q.x * 0.05);
  vec2 s = vec2(q.x + haze, y);
  vec2 k = clamp(s, vec2(1.0 - PAD), L.zw + PAD - 1.0);
  float d = field(i, k);
  vec2 e = vec2(0.6, 0.0);
  vec2 slope = vec2(field(i, k + e.xy) - field(i, k - e.xy), field(i, k + e.yx) - field(i, k - e.yx));
  slope /= max(length(slope), 0.0001);
  d += length(s - k);
  // The edges round off as it softens; then the metal leaves the letters from the top down.
  float high = 1.0 - clamp(y / L.w, 0.0, 1.0);
  // Strokes are thin (about 1.3 px from the middle to the edge at the tuned size), so a little
  // is enough: the letters hold while their drops form and fall, and go only at the end.
  d -= uScale * 0.3 * soft;
  d += uScale * 4.0 * smoothstep(1.4, 2.6, c + high * 0.5);
  // It runs away while it is still hot: no dark ghost of the letters is left to cool.
  float heat = smoothstep(0.0, 0.9, c - 0.2 * high - 0.1 * uneven(q.x * 0.7, 3.0));
  heat *= 1.0 - smoothstep(2.9, 3.7, c);
  return vec4(d, slope, heat);
}

vec3 glow(float t) {
  vec3 c = mix(vec3(0.16, 0.03, 0.01), vec3(0.72, 0.15, 0.03), smoothstep(0.0, 0.35, t));
  c = mix(c, vec3(1.0, 0.42, 0.09), smoothstep(0.3, 0.6, t));
  c = mix(c, vec3(1.0, 0.76, 0.34), smoothstep(0.58, 0.82, t));
  return mix(c, vec3(1.0, 0.97, 0.84), smoothstep(0.8, 1.0, t));
}

// Polished metal in front of a furnace: pale sky above, a dark horizon, fire below.
vec3 steel(vec3 n) {
  vec3 c = mix(vec3(1.0, 0.95, 0.9), vec3(0.93, 0.62, 0.42), smoothstep(-0.5, 0.25, n.y));
  c = mix(c, vec3(0.27, 0.1, 0.05), smoothstep(0.2, 0.45, n.y) * (1.0 - smoothstep(0.55, 0.85, n.y)));
  return mix(c, vec3(1.0, 0.56, 0.24), smoothstep(0.65, 1.0, n.y));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDensity - gl_FragCoord.y) / uDensity;
  vec4 m = NONE;
  for (int i = 0; i < ${lines}; i++) m = join(m, letters(i, p), 0.4);
  float script = m.x;

  float reach = 40.0 * uScale;
  float bond = 2.6 * uScale;
  for (int i = 0; i < ${drops}; i++) {
    vec4 D = uDrop[i];
    vec4 N = uNeck[i];
    if (abs(p.x - D.x) > reach) continue;
    vec4 M = uMore[i];
    if (N.z > 0.0) m = join(m, taper(p, D.x, N.x, N.y, N.z, N.w, M.y), bond);
    if (D.w > 0.0) m = join(m, taper(p, D.x, D.y, D.z, M.x, D.w, M.y), bond);
  }

  // What has landed spreads along the floor and cools.
  float rise = 0.0, lean = 0.0, warm = 0.0;
  if (p.y > uSize.y - 40.0) {
    for (int i = 0; i < ${drops}; i++) {
      vec2 M = uMore[i].zw;
      if (M.x <= 0.0) continue;
      float u = (p.x - uDrop[i].x) * M.y;
      float a = M.x * exp(-u * u);
      rise += a;
      lean += -2.0 * u * M.y * a;
      warm = max(warm, a);
    }
    float side = smoothstep(0.0, ${SIDE.toFixed(1)}, min(p.x, uSize.x - p.x));
    rise *= side;
    if (rise > 0.02) {
      vec2 up = normalize(vec2(-lean, -1.0));
      m = join(m, vec4((uSize.y - rise - p.y) * -up.y, up, clamp(0.35 + warm * 0.09, 0.0, 0.95)), 5.0);
    }
  }

  float inside = clamp(0.5 - m.x * uDensity, 0.0, 1.0);
  if (inside <= 0.0 && m.x > 12.0) {
    color = vec4(0.0);
    return;
  }
  // A stroke of a letter is thin, a drop is fat: each is rounded over its own thickness.
  float thick = mix(1.1, 4.4, smoothstep(0.0, 2.5, script - m.x)) * uScale;
  float t = clamp(-m.x / thick, 0.0, 1.0);
  vec2 g = m.yz * (1.0 - t);
  // Liquid metal is never quite smooth: slow ripples run down whatever is molten.
  float liquid = smoothstep(0.25, 0.75, m.w);
  if (liquid > 0.0) {
    vec2 r = p * 0.32 / uScale + vec2(0.0, -uTime * 1.6);
    float n0 = noise(r);
    vec2 rip = vec2(noise(r + vec2(0.35, 0.0)) - n0, noise(r + vec2(0.0, 0.35)) - n0);
    g += rip * 0.9 * liquid * (0.35 + t);
  }
  vec3 n = normalize(vec3(g, sqrt(max(1.0 - dot(g, g), 0.0)) + 0.1));
  float sharp = pow(max(dot(n, normalize(vec3(-0.45, -0.62, 0.64))), 0.0), 80.0);
  float broad = pow(max(dot(n, normalize(vec3(-0.3, -0.5, 0.8))), 0.0), 7.0);
  float back = pow(max(dot(n, normalize(vec3(0.6, 0.72, 0.35))), 0.0), 9.0);
  float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
  float heat = m.w;
  vec3 c = mix(steel(n), glow(heat - 0.35 * (1.0 - n.z)), smoothstep(0.0, 0.5, heat) * 0.82);
  c += sharp * vec3(1.0, 0.97, 0.9) * 1.2 + broad * vec3(1.0, 0.9, 0.75) * 0.18;
  c += back * vec3(1.0, 0.45, 0.14) * 0.3 + rim * vec3(1.0, 0.5, 0.2) * 0.35 * heat;
  // Only a thin glow around it, so the edges stay crisp.
  float halo = exp(-max(m.x, 0.0) / 1.8) * heat * 0.22 * (1.0 - inside);
  color = vec4(min(c, 1.0) * inside + vec3(1.0, 0.4, 0.1) * halo, inside);
}`;

/** The same unevenness as in the shader: a drop hangs exactly where its letter has settled. */
const uneven = (x: number, n: number) =>
  0.5 + 0.27 * Math.sin(x * 0.19 + n * 2.3) + 0.23 * Math.sin(x * 0.071 + n * 4.1);

/** Distance to the nearest zero of a row or a column (Felzenszwalb and Huttenlocher). */
function nearest(f: Float32Array, from: number, step: number, n: number): void {
  const v = new Uint16Array(n);
  const z = new Float32Array(n + 1);
  const g = new Float32Array(n);
  for (let q = 0; q < n; q++) g[q] = f[from + q * step] as number;
  let k = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = 0;
    do {
      const r = v[k] as number;
      s = ((g[q] as number) - (g[r] as number) + q * q - r * r) / (q - r) / 2;
    } while (s <= (z[k] as number) && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while ((z[k + 1] as number) < q) k++;
    const r = v[k] as number;
    f[from + q * step] = (g[r] as number) + (q - r) ** 2;
  }
}

/** Signed distance to the edge of the drawn letters, negative inside, in px of the bitmap. */
function distances(alpha: Uint8ClampedArray, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  const inn = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = (alpha[i * 4 + 3] as number) / 255;
    out[i] = a >= 1 ? 0 : a <= 0 ? 1e10 : Math.max(0, 0.5 - a) ** 2;
    inn[i] = a >= 1 ? 1e10 : a <= 0 ? 0 : Math.max(0, a - 0.5) ** 2;
  }
  for (const f of [out, inn]) {
    for (let x = 0; x < w; x++) nearest(f, x, w, h);
    for (let y = 0; y < h; y++) nearest(f, y * w, 1, w);
  }
  return out.map((d, i) => Math.sqrt(d) - Math.sqrt(inn[i] as number));
}

/** Where an element stands in the frame, whatever transforms it has now. */
function place(el: HTMLElement, frame: HTMLElement): { x: number; y: number } {
  let x = 0;
  let y = 0;
  for (let e: HTMLElement | null = el; e && e !== frame; e = e.offsetParent as HTMLElement | null) {
    x += e.offsetLeft;
    y += e.offsetTop;
  }
  return { x, y };
}

/** Runs `task` when the browser has a moment, or within a second at the latest. */
export const whenIdle = (task: () => void): void => {
  if ("requestIdleCallback" in window) requestIdleCallback(task, { timeout: 1000 });
  else setTimeout(task, 200);
};

/** How far a hanging drop has stretched its neck after `t` seconds, px. */
const stretch = (t: number, scale: number) =>
  5 * scale * smooth(clamp(t / 0.45)) + (PULL / 2) * Math.max(0, t - 0.35) ** 2;

export function makeMelt(
  canvas: HTMLCanvasElement,
  frame: HTMLElement,
  words: HTMLElement[],
  density: number,
  /** How high the floor is above the lower edge of the frame. */
  floor: () => number,
  /** Called when a line starts to melt or is whole again. */
  turned: (line: number, molten: boolean) => void,
  /** Called when a drop hits the floor, with its place in the frame. */
  landed: (x: number, y: number) => void,
): Melt | null {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const count = words.length;
  const all = count * DROPS;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment(count, all)],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  // The driver may take its time with the shader: it works aside, and the page goes on.
  const aside = gl.getExtension("KHR_parallel_shader_compile");
  let u: Record<
    "size" | "density" | "scale" | "time" | "line" | "clock" | "atlas" | "drop" | "neck" | "more",
    WebGLUniformLocation | null
  > | null = null;
  let broken = false;

  /** True once the program is there and set up. */
  const set = (): boolean => {
    if (u) return true;
    if (broken || gl.isContextLost()) return false;
    if (aside && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      broken = true;
      return false;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "at");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    u = {
      size: uniform("uSize"),
      density: uniform("uDensity"),
      scale: uniform("uScale"),
      time: uniform("uTime"),
      line: uniform("uLine"),
      clock: uniform("uClock"),
      atlas: uniform("uAtlas"),
      drop: uniform("uDrop"),
      neck: uniform("uNeck"),
      more: uniform("uMore"),
    };
    return true;
  };

  const clocks = new Float32Array(count);
  const hot = words.map(() => false);
  const boxes = new Float32Array(count * 4);
  const dropData = new Float32Array(all * 4);
  const neckData = new Float32Array(all * 4);
  const moreData = new Float32Array(all * 4);
  let drops: Drop[] = [];
  let origin = { x: 0, y: 0 };
  let height = 1;
  let scale = 1;
  let time = 0;
  let measured = false;
  let fitting = false;
  let drawn = false;

  const fit = () => {
    if (!set() || !u) return;
    const style = getComputedStyle(words[0] as HTMLElement);
    const size = parseFloat(style.fontSize);
    scale = size / SIZE;
    const places = words.map((el) => place(el, frame));
    const widest = Math.max(...words.map((el) => el.offsetWidth));
    const tall = Math.max(...words.map((el) => el.offsetHeight));
    const left = Math.min(...places.map((p) => p.x)) - SIDE;
    const top = Math.min(...places.map((p) => p.y)) - 30;
    if (!widest || !tall) return;
    origin = { x: left, y: top };
    height = frame.clientHeight - floor() - top;
    const width = widest + 2 * SIDE;
    canvas.style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px`;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    gl.viewport(0, 0, canvas.width, canvas.height);

    // All the lines in one bitmap, one under another, as the page itself has set them; finer than
    // the screen, so thin strokes keep their shape in the field.
    // A computer can afford three samples per pixel; a phone two (the field is built on the CPU).
    const fine = Math.max(density > 1.5 ? 3 : 2, density);
    const cell = { w: Math.ceil(widest + 2 * PAD), h: Math.ceil(tall + 2 * PAD) };
    const sheet = document.createElement("canvas");
    sheet.width = Math.round(cell.w * fine);
    sheet.height = Math.round(cell.h * count * fine);
    const pen = sheet.getContext("2d", { willReadFrequently: true });
    if (!pen) return;
    pen.scale(fine, fine);
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if ("letterSpacing" in pen) pen.letterSpacing = style.letterSpacing;
    const ink = pen.measureText("H");
    const base =
      (tall - ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2 +
      ink.fontBoundingBoxAscent;
    words.forEach((el, i) => {
      pen.fillText(el.textContent?.trim() ?? "", PAD, PAD + base + i * cell.h);
      const p = places[i] as { x: number; y: number };
      boxes.set([p.x - left, p.y - top, el.offsetWidth, tall], i * 4);
    });
    const { data } = pen.getImageData(0, 0, sheet.width, sheet.height);
    const far = distances(data, sheet.width, sheet.height).map((d) => d / fine);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R16F,
      sheet.width,
      sheet.height,
      0,
      gl.RED,
      gl.FLOAT,
      new Float32Array(far),
    );

    // Drops hang where there is metal at the foot of the letters.
    const row = (i: number) => Math.round((PAD + base - size * 0.08 + i * cell.h) * fine);
    const metal = (i: number, x: number) =>
      (far[row(i) * sheet.width + Math.round((PAD + x) * fine)] ?? 9) < 0.2;
    drops = words.flatMap((el, i) =>
      Array.from({ length: DROPS }, (_, n) => {
        const step = el.offsetWidth / DROPS;
        let x = step * (n + 0.2 + Math.random() * 0.6);
        for (let off = 0; off < step; off += 0.5)
          if (metal(i, x + off)) {
            x += off;
            break;
          } else if (metal(i, x - off)) {
            x -= off;
            break;
          }
        const radius = (2.2 + Math.random() * 2.4) * scale;
        const snap = (26 + Math.random() * 24) * scale;
        // The neck keeps stretching until it is `snap` long, then it lets go.
        const breakAt = 0.35 + Math.sqrt((2 * Math.max(snap - 5 * scale, 1)) / PULL);
        return {
          line: i,
          x,
          // Two waves: the first beads, then what is left of the letters.
          from: (n % 2 ? 1.05 : 0.55) + Math.random() * 0.7,
          radius,
          snap,
          breakAt,
          speed: PULL * (breakAt - 0.35),
          landed: false,
        };
      }),
    );

    gl.uniform2f(u.size, width, height);
    gl.uniform1f(u.density, density);
    gl.uniform1f(u.scale, scale);
    gl.uniform4fv(u.line, boxes);
    gl.uniform2f(u.atlas, cell.w, cell.h);
    measured = true;
  };

  const pour = () => {
    drops.forEach((drop, k) => {
      const clock = clocks[drop.line] as number;
      const t = clock - drop.from;
      const box = drop.line * 4;
      const x = (boxes[box] as number) + drop.x;
      if (t <= 0 || clock >= END) {
        dropData.fill(0, k * 4, k * 4 + 4);
        neckData.fill(0, k * 4, k * 4 + 4);
        moreData.fill(0, k * 4, k * 4 + 4);
        drop.landed = false;
        return;
      }
      const soft = smooth(clamp((clock - 0.15) / 1.05));
      const slump = 7 * scale * soft * soft * uneven(drop.x / scale, drop.line);
      const foot = (boxes[box + 1] as number) + (boxes[box + 3] as number) * 0.78 + slump * 0.85;
      const r = drop.radius * smooth(clamp(t / 0.35));
      // Once the letter above has drained there is nothing left to hold a neck.
      const holds = 1 - smooth(clamp((clock - 2.3) / 0.5));
      const heat = (letter: number) => lerp(0.95, 0.62, clamp(letter / 520));

      let bottom: number;
      let top: number;
      let topRadius: number;
      if (t < drop.breakAt) {
        // A bead swells at the foot and slowly pulls a neck that gets thinner as it grows.
        const s = stretch(t, scale);
        const pinch = clamp(s / drop.snap);
        bottom = foot + r * 0.6 + s;
        top = bottom - r * 0.5;
        topRadius = r * 0.7;
        neckData.set(
          [foot - 2 * scale, top, r * lerp(0.8, 0.38, pinch) * holds, r * lerp(0.62, 0.1, pinch)],
          k * 4,
        );
        moreData[k * 4 + 1] = heat(s);
      } else {
        // It has let go: a falling drop, drawn out a little by its speed, while the rest of the
        // neck runs back up into the letter.
        const since = t - drop.breakAt;
        const fallen = drop.snap + drop.speed * since + (FALL / 2) * since * since;
        const v = drop.speed + FALL * since;
        bottom = foot + r * 0.6 + fallen;
        top = bottom - r * (0.7 + Math.min(1.1, v * 0.0016));
        topRadius = r * 0.42;
        const back = drop.snap * 0.5 * (1 - smooth(clamp(since / 0.2)));
        neckData.set(
          back > 0.5 * scale
            ? [foot - 2 * scale, foot + back, r * 0.36 * holds, r * 0.06]
            : [0, 0, 0, 0],
          k * 4,
        );
        moreData[k * 4 + 1] = heat(fallen);
      }
      const gone = top >= height;
      dropData.set(
        [x, Math.min(top, height + 4), Math.min(bottom, height + 4), gone ? 0 : r],
        k * 4,
      );
      moreData[k * 4] = topRadius;
      // On the floor: a splash that spreads and goes out.
      const down = bottom - height;
      const since = down > 0 ? down / Math.sqrt(2 * FALL * Math.max(height - foot, 1)) : 0;
      const splash = since
        ? drop.radius * 2.3 * smooth(clamp(since / 0.07)) * Math.exp(-2.6 * since)
        : 0;
      moreData[k * 4 + 2] = splash;
      moreData[k * 4 + 3] = 1 / ((9 + 62 * Math.sqrt(since)) * scale);
      const hit = down > 0;
      if (hit && !drop.landed && hot[drop.line]) landed(origin.x + x, origin.y + height);
      drop.landed = hit;
    });
  };

  canvas.addEventListener("webglcontextlost", () => {
    broken = true;
    u = null;
    clocks.fill(0);
    words.forEach((_, i) => turned(i, false));
  });

  return {
    aim: (now) => now.forEach((on, i) => (hot[i] = on)),
    fit() {
      measured = false;
    },
    step(dt) {
      if (!set() || !u) return false;
      // Measuring builds the distance field, the heavy part: never inside a frame of the scroll.
      if (!measured) {
        if (!fitting) {
          fitting = true;
          whenIdle(() => {
            fit();
            fitting = false;
          });
        }
        return false;
      }
      let busy = false;
      clocks.forEach((clock, i) => {
        const next = clamp(clock + (hot[i] ? dt : -dt * BACK), 0, END);
        if (next > 0 !== clock > 0) turned(i, next > 0);
        if (next !== clock) busy = true;
        clocks[i] = next;
      });
      if (!busy && !drawn) return false;
      time += dt;
      pour();
      gl.uniform1f(u.time, time);
      gl.uniform1fv(
        u.clock,
        clocks.map((c) => (c >= END ? 0 : c)),
      );
      gl.uniform4fv(u.drop, dropData);
      gl.uniform4fv(u.neck, neckData);
      gl.uniform4fv(u.more, moreData);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      drawn = busy;
      return busy;
    },
  };
}
