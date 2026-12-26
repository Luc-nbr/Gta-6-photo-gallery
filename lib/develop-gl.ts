/*
 * Ontwikkelt foto's zoals een afdruk in de doka: vanuit één punt trekt een
 * goudtonige afdruk over het papier, en daarachter komt de kleur op.
 * De muis buigt het vloeistofoppervlak en legt er wat licht op.
 */

const VERTEX = `attribute vec2 a; varying vec2 v;
void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

const FRAGMENT = `precision highp float;
varying vec2 v;
uniform sampler2D from, to;
uniform vec2 fromFit, toFit, mouse, drag, origin;
uniform float hasFrom, progress, aspect, light;
uniform vec3 paper, tone;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ return noise(p) * .55 + noise(p * 2.1 + 7.) * .28 + noise(p * 4.7 + 3.) * .17; }
vec3 gold(vec3 c){
  float l = dot(c, vec3(.299, .587, .114));
  return l < .5 ? mix(tone * .07, tone, l * 2.) : mix(tone, mix(tone, vec3(1.), .78), l * 2. - 1.);
}
void main(){
  vec2 square = vec2(aspect, 1.);
  vec2 toMouse = (v - mouse) * square;
  float near = exp(-dot(toMouse, toMouse) * 12.);
  vec2 uv = (v - .5) * .965 + .5 + (mouse - .5) * .022 - drag * near;
  vec3 next = texture2D(to, (uv - .5) * toFit + .5).rgb;
  vec3 base = mix(paper, texture2D(from, (uv - .5) * fromFit + .5).rgb, hasFrom);

  vec2 grid = v * square;
  float reach = length((v - origin) * square) / length(max(origin, 1. - origin) * square);
  float field = reach * .66 + fbm(grid * 3.2) * .34;
  float behind = progress * 1.55 - field;
  float wet = smoothstep(0., .012, behind);
  float colour = smoothstep(.12, .5, behind);
  vec3 print = mix(base, mix(gold(next), next, colour), wet);

  // Bladgoud: verwrongen vlekken in plaats van een regelmatig raster.
  vec2 warp = vec2(fbm(grid * 9.), fbm(grid * 9. + 19.)) * 2.4;
  mat2 turn = mat2(.8, .6, -.6, .8);
  float flakes = smoothstep(.36, .66, fbm(turn * grid * 21. + warp) * .8 + noise(turn * turn * grid * 210.) * .2);
  float edge = wet * (1. - smoothstep(.012, .075, behind)) * (1. - smoothstep(.9, 1., progress));
  print = mix(print, mix(tone * .84, mix(tone, vec3(1.), .66), flakes), edge * (.45 + .55 * flakes));
  gl_FragColor = vec4(print * (1. + near * light * .13), 1.);
}`;

type Loaded = { texture: WebGLTexture; ratio: number };

export type Developer = {
  show: (url: string, origin?: [number, number]) => Promise<void>;
  point: (x: number, y: number) => void;
  leave: () => void;
  resize: () => void;
  destroy: () => void;
};

/** Geeft null als WebGL hier niet werkt; de gewone <img> blijft dan zichtbaar. */
export function createDeveloper(canvas: HTMLCanvasElement): Developer | null {
  const context = canvas.getContext("webgl", { antialias: false, alpha: true });
  if (!context) return null;
  const gl = context;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "a");
  gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniform = {
    from: at("from"),
    to: at("to"),
    fromFit: at("fromFit"),
    toFit: at("toFit"),
    mouse: at("mouse"),
    drag: at("drag"),
    origin: at("origin"),
    hasFrom: at("hasFrom"),
    progress: at("progress"),
    aspect: at("aspect"),
    light: at("light"),
    paper: at("paper"),
    tone: at("tone"),
  };

  let from: Loaded | null = null;
  let to: Loaded | null = null;
  let started = 0;
  let duration = 0;
  let request = 0;
  let frame = 0;
  let last = 0;
  let destroyed = false;
  const target = { x: 0.5, y: 0.5, light: 0 };
  const mouse = { x: 0.5, y: 0.5, light: 0, dx: 0, dy: 0 };

  async function load(url: string): Promise<Loaded> {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = url;
    await image.decode();
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return { texture, ratio: image.naturalWidth / image.naturalHeight };
  }

  /** Zelfde uitsnede als object-fit: cover. */
  function fit(location: WebGLUniformLocation | null, item: Loaded, aspect: number) {
    if (item.ratio > aspect) gl.uniform2f(location, aspect / item.ratio, 1);
    else gl.uniform2f(location, 1, item.ratio / aspect);
  }

  function draw(now: number) {
    frame = 0;
    if (destroyed || !to || canvas.width === 0) return;
    // Onafhankelijk van de verversingssnelheid van het scherm.
    const step = 1 - Math.exp(-Math.min(50, now - last || 16) / 130);
    last = now;
    const dx = (target.x - mouse.x) * step;
    const dy = (target.y - mouse.y) * step;
    mouse.x += dx;
    mouse.y += dy;
    mouse.light += (target.light - mouse.light) * step;
    mouse.dx += (dx * 1.6 - mouse.dx) * step;
    mouse.dy += (dy * 1.6 - mouse.dy) * step;

    const linear = Math.min(1, (now - started) / duration);
    const aspect = canvas.width / canvas.height;
    gl.uniform1f(uniform.progress, 1 - Math.pow(1 - linear, 1.8));
    gl.uniform1f(uniform.aspect, aspect);
    gl.uniform2f(uniform.mouse, mouse.x, mouse.y);
    gl.uniform2f(uniform.drag, mouse.dx, mouse.dy);
    gl.uniform1f(uniform.light, mouse.light);
    gl.uniform1f(uniform.hasFrom, from ? 1 : 0);
    fit(uniform.toFit, to, aspect);
    if (from) fit(uniform.fromFit, from, aspect);
    gl.uniform1i(uniform.from, 0);
    gl.uniform1i(uniform.to, 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, to.texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, (from ?? to).texture);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const moving =
      Math.abs(target.x - mouse.x) + Math.abs(target.y - mouse.y) > 0.0005 ||
      Math.abs(mouse.dx) + Math.abs(mouse.dy) > 0.0002 ||
      Math.abs(target.light - mouse.light) > 0.005;
    // Staat alles stil, dan kost de hero geen rekenkracht meer.
    if (linear < 1 || moving) wake();
  }

  function wake() {
    if (!frame && !destroyed) frame = requestAnimationFrame(draw);
  }

  return {
    async show(url, origin = [0.5, 0.45]) {
      const ticket = ++request;
      const loaded = await load(url);
      if (destroyed || ticket !== request) {
        gl.deleteTexture(loaded.texture);
        return;
      }
      if (from) gl.deleteTexture(from.texture);
      from = to;
      to = loaded;
      const style = getComputedStyle(canvas);
      for (const [place, colour] of [
        [uniform.paper, style.backgroundColor],
        [uniform.tone, style.color],
      ] as const) {
        const [r, g, b] = (colour.match(/[\d.]+/g) ?? [0, 0, 0]).map(Number);
        gl.uniform3f(place, r / 255, g / 255, b / 255);
      }
      gl.uniform2f(uniform.origin, origin[0], origin[1]);
      duration = from ? 2200 : 3000;
      started = performance.now();
      wake();
    },
    point(x, y) {
      target.x = x;
      target.y = 1 - y;
      target.light = 1;
      wake();
    },
    leave() {
      target.x = 0.5;
      target.y = 0.5;
      target.light = 0;
      wake();
    },
    resize() {
      const scale = Math.min(window.devicePixelRatio, 2, 2560 / Math.max(1, canvas.clientWidth));
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      wake();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
