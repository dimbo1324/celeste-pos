/**
 * The wall of lamps behind the editors (see Languages.astro), as in a film studio: one long wall, a
 * screen of it for every language, seen at the angle of the camera. On it Go sends its tasks side by
 * side, the camera of the Kotlin terminal looks for a face in rings, the types of TypeScript click
 * into their places and all turn red over a mistake, and Python has numbers, out of which two snakes
 * of light come once the models are ready.
 * One picture made by the graphics card: the lamps, their glow, the light of the emblem in its corner
 * and the grain of the film. Without WebGL the shots keep the plain light of their styles.
 */
export interface WallFrame {
  /** Seconds. */
  time: number;
  /** Where the camera stands: 0 the first language, 1.5 half way from the second to the third. */
  place: number;
  /** How fast it goes, languages a second. */
  speed: number;
  /** The angle of the camera, in degrees, as in the styles of the editor. */
  turn: readonly [x: number, y: number, z: number];
  /** The emblem on the screen, 0..1 from the left and from the top, and how bright it burns. */
  lamp: readonly [x: number, y: number, light: number];
  /** 0..1: how much of the wall is switched on. */
  power: number;
  /** 0..1: the mistake of TypeScript. */
  wrong: number;
  /** Seconds since the models of Python are ready, 0 before that. */
  ready: number;
  /** How near the camera is to the wall: 1 as usual. */
  zoom: number;
}

export interface Wall {
  draw: (frame: WallFrame) => void;
  resize: () => void;
}

const VERTEX = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time, place, speed, power, wrong, ready, side, cell;
uniform vec3 ax, ay, az, lamp;
out vec4 ink;

const float FAR = 6.4;   // the wall, in halves of the height of the screen
const float FOCUS = 4.2;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

/* Go: every row is a task of its own, each at its own pace. */
vec4 go(vec2 m) {
  float r = hash(vec2(m.y, 3.));
  float x = m.x * .021 - time * mix(.16, .62, r * r) + r * 19.;
  float g = fract(x);
  float on = step(.42, hash(vec2(floor(x), m.y)));
  float v = on * pow(g, 7.);
  return vec4(mix(vec3(0., .55, .78), vec3(.86, 1., 1.), smoothstep(.93, 1., g)), v);
}

/* Kotlin: the camera of the terminal looks for a face. */
vec4 kotlin(vec2 m) {
  vec2 p = m - vec2(-6. * side, 2.);
  float d = length(p * vec2(1.12, .86));
  float wave = smoothstep(.55, 1., sin(d * .36 - time * 1.9));
  float v = wave * exp(-d * .021) * smoothstep(5., 15., d) * .85;
  float spark = step(.985, hash(m + floor(time * 1.4 + hash(m) * 6.)));
  return vec4(mix(vec3(.55, .2, 1.), mix(vec3(.95, .08, .72), vec3(1., .42, .3), smoothstep(24., 60., d)), smoothstep(6., 30., d)), v + spark * .5);
}

/* TypeScript: types are blocks, and they click into their places. */
vec4 typescript(vec2 m) {
  vec2 b = vec2(floor(m.x / 7.), floor(m.y / 4.));
  vec2 in_ = vec2(mod(m.x, 7.), mod(m.y, 4.));
  float h = hash(b * 1.7);
  float beat = fract(time * .13 + h * 7.);
  float on = smoothstep(0., .03, beat) * smoothstep(.62, .5, beat) * step(.36, hash(b + 9.));
  float edge = step(in_.x, 5.5) * step(in_.y, 2.5);
  float flash = smoothstep(.12, 0., beat) * smoothstep(0., .01, beat);
  float v = edge * (on * mix(.2, .62, h) + flash * .5);
  vec3 blue = mix(vec3(.1, .32, .72), vec3(.5, .8, 1.), h * .7 + flash);
  float ring = length(m) - wrong * 130.;
  float red = smoothstep(0., -14., ring) * step(.001, wrong);
  float front = exp(-ring * ring * .012) * step(.001, wrong) * step(wrong, .999);
  return vec4(mix(blue, vec3(1., .16, .14), max(red, front)), v * (1. + red * .5) + front * .7);
}

/* A snake of light: it crawls along its own line, the head first, as snakes do. way: where the line
   lies, its slope, how far it swings and how often; back: how far behind the head a lamp is, 0..1. */
float snake(vec2 p, float head, vec4 way, float turn, out float back) {
  float a = way.w * p.x + turn;
  float d = abs(p.y - way.x - way.y * p.x - way.z * sin(a)) / sqrt(1. + pow(way.y + way.z * way.w * cos(a), 2.));
  back = (head - p.x) / 62.;
  float wide = 3.3 * sqrt(clamp(1. - back, 0., 1.)) * mix(1.22, 1., smoothstep(.0, .13, back));
  wide *= smoothstep(-.012, .05, back);
  float scale = .62 + .38 * step(.5, abs(fract((head - p.x) / 9. + d * .09) - .5) * 2.);
  float eye = 1. - step(abs(back - .055), .012) * step(abs(d - 1.5), .7);
  return smoothstep(wide + .5, wide - .5, d) * step(-.01, back) * step(back, 1.) * scale * eye;
}

/* Python: numbers, and what comes out of them. */
vec4 python(vec2 m) {
  float value = hash(m + floor(time * .55 + hash(m) * 3.) * 3.1);
  vec2 p = vec2(m.x * side, m.y);
  const float WAY = 168.;
  float a, b;
  float go_ = ready * 10.;
  float gold = snake(p, mod(go_, WAY) - 44., vec4(-8., .27, 5.4, .19), 1., a) * step(.001, ready);
  float blue = snake(vec2(-p.x, p.y), mod(go_ - WAY * .42, WAY) - 44., vec4(13., .13, 5., .17), 3.4, b) * step(WAY * .42, go_);
  float field = value * value * mix(.62, .3, smoothstep(0., 2.5, ready));
  vec3 quiet = mix(vec3(.12, .4, .7), vec3(1., .83, .23), smoothstep(.45, .8, value));
  vec3 skin = mix(vec3(1., .8, .16), vec3(1., .97, .8), smoothstep(.16, 0., a));
  vec3 cold = mix(vec3(.22, .56, .92), vec3(.82, .95, 1.), smoothstep(.16, 0., b));
  float v = max(gold * (1. - a * .72), blue * (1. - b * .72)) * (.72 + .28 * value);
  return vec4(mix(quiet, gold * (1. - a) > blue * (1. - b) ? skin : cold, smoothstep(.02, .2, v)), max(field, v * 1.1));
}

/* Dust in the light, a layer of it: soft discs that sink and drift. */
float dust(vec2 p, float many, float large) {
  vec2 g = p * many + vec2(time * .05, -time * .07 * many * .3);
  vec2 c = floor(g);
  float d = length(fract(g) - .25 - .5 * vec2(hash(c), hash(c + 7.3)));
  return smoothstep(large, large * .35, d) * step(.7, hash(c + 3.1)) * (.6 + .4 * sin(time * .8 + c.x * 5.));
}

vec4 lampAt(vec2 c, float i) {
  if (i < .5) return go(c);
  if (i < 1.5) return kotlin(c);
  if (i < 2.5) return typescript(c);
  return python(c);
}

vec3 glow(float i) {
  if (i < .5) return vec3(0., .62, .85);
  if (i < 1.5) return vec3(.86, .1, .74);
  if (i < 2.5) return mix(vec3(.16, .46, .88), vec3(1., .13, .12), smoothstep(.1, .5, wrong));
  return vec3(.98, .76, .2);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 p = (px * 2. - size) / size.y;
  vec3 ray = vec3(p, -FOCUS);

  /* Where the ray meets the wall, in lamps from its middle. */
  float t = -FAR * az.z / dot(ray, az);
  vec3 hit = ray * t - vec3(0., 0., -FAR);
  vec2 q = vec2(dot(hit, ax), dot(hit, ay)) / cell;
  const float SHARE = 112.;
  q.x += side * place * SHARE;
  vec2 c = floor(q), f = fract(q) - .5;

  float share = side * c.x / SHARE;
  float i = clamp(floor(share + .5), 0., 3.);
  vec4 lit = lampAt(vec2(c.x - side * i * SHARE, c.y), i);
  float seam = smoothstep(.5, .4, abs(share - i));

  /* A round lamp and its glow; in a fast move of the camera the lamps run into lines. */
  float run = min(abs(speed) * .55, 1.);
  float d = length(f * vec2(1. - run * .85, 1. + run * .4));
  float bulb = smoothstep(.36, .24, d) + exp(-d * d * 7.) * .34;
  float distance_ = clamp(1.25 - t * .13, .1, 1.);
  vec3 wall = lit.rgb * lit.a * bulb * seam * distance_;
  wall += glow(i) * smoothstep(.3, .1, length(f)) * .035 * distance_;

  /* The light of the emblem: a glow around it and a beam into the room. */
  vec2 from = p - (lamp.xy * 2. - 1.) * vec2(size.x / size.y, 1.);
  float away = length(from);
  vec2 aim = normalize(vec2(0., 0.) - (lamp.xy * 2. - 1.) * vec2(size.x / size.y, 1.) * vec2(.8, .9));
  float cone = smoothstep(.72, 1., dot(from / max(away, .001), aim));
  float haze = .82 + .18 * sin(from.x * 3.1 + time * .3) * sin(from.y * 4.3 - time * .24);
  vec3 tone = mix(glow(floor(place + .5)), vec3(1.), .12);
  float flash = max(lamp.z - 1., 0.);
  vec3 light = tone * (exp(-away * 1.5) * .42 + cone * exp(-away * .62) * .2 * haze) * lamp.z;
  float floor_ = smoothstep(.25, 1.25, p.y) * exp(-pow((p.x - side * .2) * .62, 2.));
  light += tone * floor_ * .1 * (.35 + .65 * lamp.z);
  light += tone * (dust(p, 1.9, .2) * .035 + dust(p + 4.7, 4.6, .1) * .11) * (.3 + exp(-away * .9)) * (.4 + .6 * min(lamp.z, 1.));
  /* The streak of the lens, for as long as the lamp is brighter than it should be. */
  light += tone * exp(-abs(from.y) * 46.) * exp(-abs(from.x) * .7) * (flash * 1.6 + .05 * lamp.z);

  /* Round the emblem and its figures the wall is quiet. */
  wall *= mix(1., smoothstep(.3, .95, away), .8);
  vec3 sum = wall * (.26 + .6 * power) + light;
  sum *= 1. - .3 * dot(p * vec2(.5, .62), p * vec2(.5, .62));
  sum += (hash(gl_FragCoord.xy + fract(time) * 91.) - .5) * .022;
  ink = vec4(max(sum, 0.) + vec3(.011, .011, .017), 1.);
}`;

const RAD = Math.PI / 180;

export function makeWall(canvas: HTMLCanvasElement, density: number, side: 1 | -1): Wall | null {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  // One triangle that covers the screen.
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.bindAttribLocation(program, 0, "at");
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, "at"), 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    size: at("size"),
    time: at("time"),
    place: at("place"),
    speed: at("speed"),
    wrong: at("wrong"),
    power: at("power"),
    ready: at("ready"),
    side: at("side"),
    cell: at("cell"),
    lamp: at("lamp"),
    axes: [at("ax"), at("ay"), at("az")] as const,
  };
  let lost = false;
  canvas.addEventListener("webglcontextlost", () => (lost = true));

  const resize = () => {
    const width = Math.max(1, Math.round(canvas.clientWidth * density));
    const height = Math.max(1, Math.round(canvas.clientHeight * density));
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
  };
  resize();

  return {
    resize,
    draw({ time, place, speed, turn, lamp, power, wrong, ready, zoom }) {
      if (lost) return;
      const [cx, sx] = [Math.cos(turn[0] * RAD), Math.sin(turn[0] * RAD)];
      const [cy, sy] = [Math.cos(turn[1] * RAD), Math.sin(turn[1] * RAD)];
      const [cz, sz] = [Math.cos(turn[2] * RAD), Math.sin(turn[2] * RAD)];
      // The columns of rotateX · rotateY · rotateZ, as the styles apply them.
      const axes = [
        [cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz],
        [-cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz],
        [sy, -sx * cy, cx * cy],
      ] as const;
      gl.uniform2f(u.size, canvas.width, canvas.height);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.place, place);
      gl.uniform1f(u.speed, speed);
      gl.uniform1f(u.wrong, wrong);
      gl.uniform1f(u.power, power);
      gl.uniform1f(u.ready, ready);
      gl.uniform1f(u.side, side);
      // On a tall screen the lamps are smaller: as many of them fit across it.
      gl.uniform1f(u.cell, (canvas.width < canvas.height ? 0.047 : 0.062) * zoom);
      gl.uniform3f(u.lamp, ...lamp);
      axes.forEach((axis, i) => gl.uniform3f(u.axes[i as 0 | 1 | 2], ...axis));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
