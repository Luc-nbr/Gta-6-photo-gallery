/**
 * Het strand van Vice City: lucht, skyline, zee die alles weerspiegelt en branding die
 * uitloopt op de pagina zelf. Palmen en gebouwen staan als silhouet in één plaatje:
 * rood is palm, groen is gebouw, blauw is een raam waar licht brandt.
 */
/** Waar de zee ophoudt, van onder gemeten. */
const HORIZON = 0.36;

const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time;
uniform float night;
uniform vec2 look;
uniform vec3 page;
uniform sampler2D shapes;
out vec4 result;

const float SEA = ${HORIZON};

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, part = 0.5;
  for (int i = 0; i < 5; i++) { sum += part * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; part *= 0.5; }
  return sum;
}
vec2 sun() { return vec2(0.3 * size.x / size.y, SEA + mix(0.13, -0.03, night)); }

vec3 sky(vec2 p) {
  float up = clamp((p.y - SEA) / (1.0 - SEA), 0.0, 1.0);
  vec3 day = mix(vec3(1.0, 0.78, 0.66), vec3(1.0, 0.86, 0.8), smoothstep(0.0, 0.25, up));
  day = mix(day, vec3(0.62, 0.86, 0.87), smoothstep(0.2, 0.75, up));
  day = mix(day, vec3(0.38, 0.75, 0.8), smoothstep(0.7, 1.0, up));
  vec3 late = mix(vec3(1.0, 0.45, 0.28), vec3(0.86, 0.2, 0.38), smoothstep(0.0, 0.16, up));
  late = mix(late, vec3(0.34, 0.09, 0.32), smoothstep(0.1, 0.45, up));
  late = mix(late, vec3(0.07, 0.04, 0.14), smoothstep(0.4, 0.95, up));
  vec3 colour = mix(day, late, night);

  // Lange, uitgewaaide wolken die van onderaf licht vangen.
  vec2 q = vec2(p.x * 1.15 - time * 0.006, (p.y - SEA) * 5.2);
  float cloud = smoothstep(0.42, 0.78, fbm(q + 1.4 * fbm(q * 0.6 + 4.0))) * smoothstep(0.02, 0.2, up);
  float under = smoothstep(0.42, 0.78, fbm(q + vec2(0.0, 0.34) + 1.4 * fbm(q * 0.6 + 4.0)));
  vec3 bright = mix(vec3(1.0, 0.97, 0.93), vec3(1.0, 0.46, 0.42), night);
  vec3 shade = mix(vec3(0.95, 0.72, 0.72), vec3(0.2, 0.07, 0.24), night);
  colour = mix(colour, mix(bright, shade, under * mix(0.75, smoothstep(0.0, 0.5, up) * 0.6 + 0.4, night)), cloud * mix(0.8, 0.72 - 0.5 * up, night));

  float far = distance(p, sun());
  colour += mix(vec3(0.3, 0.2, 0.08), vec3(0.5, 0.16, 0.02), night) * exp(-far * 3.6);
  colour = mix(colour, vec3(1.0, 0.98, 0.9), smoothstep(0.058, 0.054, far) * (1.0 - night));
  return colour;
}
/** Kleur van de skyline op deze plek, of de lucht als er niets staat. */
vec3 town(vec2 p, vec3 behind) {
  vec2 uv = vec2(p.x * size.y / size.x + look.x * 0.004, p.y);
  vec3 s = texture(shapes, uv).rgb;
  vec3 wall = mix(vec3(0.88, 0.6, 0.62), vec3(0.17, 0.05, 0.2), night);
  vec3 near = mix(vec3(0.62, 0.42, 0.53), vec3(0.075, 0.025, 0.11), night);
  vec3 colour = mix(behind, wall, smoothstep(0.1, 0.4, s.g) * mix(0.75, 0.85, night));
  colour = mix(colour, near, smoothstep(0.6, 0.9, s.g));
  float cell = hash(floor(uv * vec2(260.0, 200.0)));
  vec3 lamp = mix(vec3(1.0, 0.8, 0.45), cell > 0.72 ? vec3(0.3, 0.95, 0.9) : vec3(1.0, 0.36, 0.62), step(0.55, cell));
  return colour + lamp * s.b * night * (0.75 + 0.25 * sin(time * 0.7 + cell * 40.0));
}
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  float wide = size.x / size.y;
  vec2 p = vec2(uv.x * wide, uv.y);
  vec3 colour;

  if (p.y > SEA) colour = town(p, sky(p));
  else {
    // Hoe verder van de horizon, hoe groter de golven in beeld.
    float deep = (SEA - p.y) / SEA;
    float reach = 0.16 / (deep + 0.03);
    vec2 w = vec2(p.x * reach * 2.4, reach * 5.0);
    float wave = noise(w * vec2(1.0, 2.0) + vec2(time * 0.22, time * 0.55)) + 0.5 * noise(w * vec2(2.3, 4.6) - vec2(time * 0.3, -time * 0.8)) - 0.75;
    vec2 back = vec2(p.x + wave * 0.022 * (0.3 + deep), 2.0 * SEA - p.y + wave * 0.1 * (0.1 + deep));
    back.y = max(back.y, SEA + 0.002);
    vec3 above = sky(back);
    vec3 mirror = mix(town(back, above), above, smoothstep(0.04, 0.4, deep));
    vec3 water = mix(vec3(0.13, 0.66, 0.67), vec3(0.05, 0.05, 0.15), night);
    colour = mix(mirror, water, mix(0.24, 0.72, pow(deep, 0.7)) * mix(1.0, 0.72, night));
    colour += (wave > 0.24 ? 1.0 : 0.0) * mix(vec3(0.09, 0.1, 0.09), vec3(0.08, 0.02, 0.05), night);
    // Het pad van licht onder de zon.
    float path = exp(-pow(abs(back.x - sun().x) / (0.05 + 0.16 * deep), 2.0)) * smoothstep(0.02, 0.4, wave + 0.16);
    colour += mix(vec3(0.5, 0.42, 0.3), vec3(0.85, 0.3, 0.16), night) * path * (1.0 - deep * 0.7);

    // Branding: elke golf loopt uit op het strand, en het strand is de pagina.
    float swing = 0.5 + 0.5 * sin(time * 0.55 + 1.6 * noise(vec2(p.x * 1.3, 2.0)));
    float edge = 0.045 + 0.035 * swing + 0.022 * noise(vec2(p.x * 2.6, time * 0.12)) + 0.006 * noise(vec2(p.x * 13.0, time * 0.4));
    float wet = 0.108 + 0.022 * noise(vec2(p.x * 2.6, 0.0));
    vec3 sand = mix(page, page * mix(vec3(0.9, 0.82, 0.8), vec3(1.5, 1.2, 1.3), night), smoothstep(0.02, 0.05, p.y) * smoothstep(wet + 0.02, wet - 0.03, p.y));
    vec3 foam = mix(vec3(1.0), vec3(0.98, 0.72, 0.82), night);
    float lace = smoothstep(0.34, 0.62, noise(vec2(p.x * 34.0, p.y * 60.0 - time * 0.3)) * 0.6 + noise(vec2(p.x * 80.0, p.y * 120.0)) * 0.4);
    float past = p.y - edge;
    colour = mix(colour, sand, smoothstep(0.09, 0.0, past) * 0.5);
    colour = mix(colour, foam, smoothstep(0.075, 0.0, past) * lace * 0.75);
    colour = mix(colour, foam, smoothstep(0.012, 0.003, past));
    colour = mix(colour, sand, smoothstep(0.0015, -0.0015, past));
  }

  // De palmen staan vooraan en buigen naar boven toe steeds meer mee.
  float tall = max(0.0, uv.y - 0.05);
  float gust = sin(time * 0.8 + p.x * 2.2) + 0.6 * sin(time * 1.9 + p.x * 5.0 + 1.0);
  vec2 bend = vec2(gust * 0.0065 * tall * tall + 0.0016 * tall * sin(time * 3.3 + p.y * 34.0 + p.x * 20.0), 0.0);
  bend.x += look.x * 0.012 * tall;
  float palm = texture(shapes, (uv + bend - 0.5) * vec2(0.965, 1.0) + 0.5).r;
  // De stam verdwijnt schuin in een hoopje zand.
  palm *= smoothstep(0.0, 0.012, uv.y - 0.058 - 0.016 * noise(vec2(p.x * 26.0, 5.0)));
  colour = mix(colour, mix(vec3(0.05, 0.27, 0.29), vec3(0.035, 0.012, 0.06), night), palm);
  result = vec4(colour + (hash(gl_FragCoord.xy) - 0.5) / 200.0, 1.0);
}`;

function dice(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

type Pen = CanvasRenderingContext2D;

function drawTown(pen: Pen, width: number, height: number) {
  const ground = height * (1 - HORIZON);
  const unit = height / 100;
  const roll = dice(11);
  // Achteraan de torens van downtown, vooraan de lage hotels met trapgevels.
  for (const [colour, low, high, thin] of [
    ["rgb(0 90 0)", 7, 23, 3.2],
    ["rgb(0 255 0)", 2.6, 10, 5],
  ] as const) {
    const front = high === 10;
    for (let x = -unit * 2; x < width;) {
      const w = unit * (thin + roll() * thin);
      const middle = Math.abs(x / width - 0.62);
      const tall =
        unit *
        (low + (high - low) * roll() ** 1.6 * (front ? 1 : Math.max(0.3, 1.25 - middle * 2)));
      pen.fillStyle = colour;
      pen.fillRect(x, ground - tall, w, tall + 1);
      if (roll() > 0.45) {
        // Een trapje bovenop, en soms een spits.
        pen.fillRect(x + w * 0.2, ground - tall - unit * 0.9, w * 0.6, unit);
        pen.fillRect(x + w * 0.38, ground - tall - unit * 1.9, w * 0.24, unit * 1.1);
        if (roll() > 0.55)
          pen.fillRect(
            x + w * 0.48,
            ground - tall - unit * 4,
            Math.max(1, unit * 0.14),
            unit * 2.4,
          );
      }
      const cell = unit * (front ? 0.95 : 0.75);
      for (let a = x + cell * 0.5; a < x + w - cell * 0.6; a += cell) {
        for (let b = ground - tall + cell * 0.6; b < ground - cell * 0.5; b += cell * 1.15) {
          if (roll() > 0.62) {
            pen.fillStyle = `rgb(0 0 ${Math.round(120 + roll() * 135)})`;
            pen.fillRect(a, b, cell * 0.42, cell * 0.5);
          }
        }
      }
      x += w + (roll() > 0.7 ? unit * roll() * 2.5 : 0);
    }
  }
}

function drawPalm(pen: Pen, x: number, base: number, tall: number, lean: number, seed: number) {
  const roll = dice(seed);
  const top = { x: x + lean, y: base - tall };
  const knee = { x: x + lean * 0.18, y: base - tall * 0.55 };
  const along = (t: number) => ({
    x: (1 - t) ** 2 * x + 2 * t * (1 - t) * knee.x + t * t * top.x,
    y: (1 - t) ** 2 * base + 2 * t * (1 - t) * knee.y + t * t * top.y,
  });
  pen.fillStyle = "#f00";
  const rings = 64;
  for (let i = 0; i < rings; i++) {
    const [a, b] = [along(i / rings), along((i + 1.2) / rings)];
    const w = tall * (0.012 + 0.009 * (1 - i / rings) + 0.009 * Math.max(0, 1 - i / 9) ** 2.4);
    pen.beginPath();
    pen.moveTo(a.x - w * 0.93, a.y);
    pen.lineTo(b.x - w, b.y);
    pen.lineTo(b.x + w, b.y);
    pen.lineTo(a.x + w * 0.93, a.y);
    pen.fill();
  }
  const count = 17;
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * (-0.17 + (1.34 * (i + 0.5 * roll())) / count);
    const long = tall * (0.36 + 0.12 * roll());
    const tip = {
      x: top.x + Math.cos(angle) * long,
      y: top.y + Math.sin(angle) * long * 0.72 + long * (0.3 + 0.22 * Math.abs(Math.cos(angle))),
    };
    const arch = {
      x: top.x + Math.cos(angle) * long * 0.6,
      y: top.y + Math.sin(angle) * long * 0.85 - long * 0.16,
    };
    const leaves = 44;
    let last = top;
    for (let j = 1; j <= leaves; j++) {
      const t = j / leaves;
      const here = {
        x: (1 - t) ** 2 * top.x + 2 * t * (1 - t) * arch.x + t * t * tip.x,
        y: (1 - t) ** 2 * top.y + 2 * t * (1 - t) * arch.y + t * t * tip.y,
      };
      const way = Math.atan2(here.y - last.y, here.x - last.x);
      const w = tall * 0.0042 * (1.15 - t);
      pen.beginPath();
      pen.lineWidth = w * 2;
      pen.strokeStyle = "#f00";
      pen.moveTo(last.x, last.y);
      pen.lineTo(here.x, here.y);
      pen.stroke();
      // Blaadjes aan beide kanten; de zwaartekracht trekt ze naar beneden.
      const size =
        long * 0.3 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)) ** 0.7 * (0.8 + 0.4 * roll());
      for (const side of [-1, 1]) {
        const out = way + side * (0.95 - 0.45 * t);
        const end = {
          x: here.x + Math.cos(out) * size * 0.8,
          y: here.y + Math.sin(out) * size * 0.62 + size * 0.42,
        };
        const thick = tall * 0.0034;
        pen.beginPath();
        pen.moveTo(here.x - Math.cos(way) * thick, here.y - Math.sin(way) * thick);
        pen.lineTo(end.x, end.y);
        pen.lineTo(here.x + Math.cos(way) * thick, here.y + Math.sin(way) * thick);
        pen.fill();
      }
      last = here;
    }
  }
  // Kokosnoten.
  for (let i = 0; i < 4; i++) {
    pen.beginPath();
    pen.arc(top.x + (i - 1.5) * tall * 0.016, top.y + tall * 0.014, tall * 0.0125, 0, 7);
    pen.fill();
  }
}

function silhouettes(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, width, height);
  drawTown(pen, width, height);
  // Optellen, zodat een palm voor een gebouw het gebouw niet uitwist.
  const front = document.createElement("canvas");
  front.width = width;
  front.height = height;
  const palms = front.getContext("2d")!;
  const base = height * 0.955;
  if (width > height) {
    drawPalm(palms, width * 0.985, base, height * 0.82, -height * 0.1, 5);
    drawPalm(palms, width * 0.93, base, height * 0.52, height * 0.05, 23);
    drawPalm(palms, width * 0.335, base, height * 0.86, height * 0.07, 71);
  } else {
    drawPalm(palms, width * 0.94, base, height * 0.76, -height * 0.05, 5);
    drawPalm(palms, width * 0.05, base, height * 0.46, height * 0.03, 23);
  }
  pen.globalCompositeOperation = "lighter";
  pen.drawImage(front, 0, 0);
  return canvas;
}

export type Coast = {
  resize: (width: number, height: number) => void;
  draw: (view: {
    time: number;
    night: number;
    look: [number, number];
    page: [number, number, number];
  }) => void;
  free: () => void;
};

export function createCoast(canvas: HTMLCanvasElement): Coast | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const [size, time, night, look, page] = ["size", "time", "night", "look", "page"].map((name) =>
    gl.getUniformLocation(program, name),
  );

  return {
    resize(width, height) {
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const shapes = silhouettes(canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, shapes);
    },
    draw(view) {
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform1f(time, view.time);
      gl.uniform1f(night, view.night);
      gl.uniform2f(look, ...view.look);
      gl.uniform3f(page, ...view.page);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    free() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
