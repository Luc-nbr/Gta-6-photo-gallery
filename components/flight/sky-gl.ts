/**
 * Een wolkendek dat per beeldpunt wordt uitgerekend. Het gaat in twee stappen: de wolken
 * op lage resolutie (die zijn toch zacht), daarna lucht, sterren en letters haarscherp.
 */
const NOISE_SIZE = 256;

const SHARED = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec3 eye;
uniform vec2 tilt;
uniform float night;
out vec4 result;

vec2 level(vec2 at) {
  vec2 uv = (2.0 * at - size) / size.y;
  float c = cos(tilt.x), s = sin(tilt.x);
  return mat2(c, -s, s, c) * uv;
}
vec3 ray(vec2 at) {
  vec3 d = normalize(vec3(level(at), 1.7));
  float c = cos(tilt.y), s = sin(tilt.y);
  d.yz = mat2(c, -s, s, c) * d.yz;
  return d;
}
vec3 lamp() {
  // Overdag de zon, die bij het wisselen van thema ondergaat; daarna komt de maan op.
  return night < 0.5
    ? normalize(vec3(0.44, mix(0.36, 0.02, night * 2.0), 0.9))
    : normalize(vec3(-0.4, mix(0.02, 0.33, night * 2.0 - 1.0), 0.9));
}
float dusk() { return 4.0 * night * (1.0 - night); }
vec3 horizon() {
  return mix(vec3(0.55, 0.73, 0.87), vec3(0.075, 0.11, 0.17), night)
    + dusk() * vec3(0.36, 0.05, -0.12);
}
vec3 sky(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  vec3 top = mix(vec3(0.07, 0.27, 0.57), vec3(0.008, 0.014, 0.034), night);
  vec3 colour = mix(horizon(), top, 1.0 - exp(-up * 4.6));
  float near = max(dot(d, lamp()), 0.0);
  vec3 glow = mix(vec3(1.0, 0.9, 0.72), vec3(0.4, 0.5, 0.68), night) + dusk() * vec3(0.3, -0.1, -0.3);
  colour = 1.0 - (1.0 - colour) * (1.0 - glow * (0.22 * pow(near, 7.0) + 0.3 * pow(near, 60.0) + 0.45 * pow(near, 700.0)) * mix(1.0, 0.45, night));
  return colour;
}
float speck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`;

const CLOUDS = `${SHARED}
uniform sampler2D noise;
uniform float letters;
uniform float time;

float grain(vec3 x) {
  vec3 p = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  vec2 uv = p.xy + vec2(37.0, 17.0) * p.z + f.xy;
  vec2 two = textureLod(noise, (uv + 0.5) / ${NOISE_SIZE}.0, 0.0).yx;
  return mix(two.x, two.y, f.z);
}
float shape(vec3 p) {
  // Grote bulten en dalen, met hier en daar een toren.
  float hill = grain(vec3(p.x * 0.2 + 4.0, 3.0, p.z * 0.2));
  float tower = smoothstep(0.45, 0.9, grain(vec3(p.x * 0.38 + 1.0, 9.0, p.z * 0.38 + 2.0)));
  return -p.y - 1.15 + (hill - 0.4) * 1.7 + tower * 1.55;
}
/** Bolle ruis: ronde koppen met plooien ertussen, zoals bloemkool. */
float puff(vec3 p) { float n = 2.0 * grain(p) - 1.0; return sqrt(n * n + 0.02); }
float base(vec3 q) { return 0.8 * grain(q) + 0.62 * puff(q * 1.7); }
/** Hoe verder weg, hoe minder fijne rafels; anders gaat de verte ruisen. */
float thick(vec3 p, float t) {
  vec3 q = p * 1.05 - vec3(0.0, time * 0.04, 0.0);
  float fine = 1.0 / (1.0 + 0.012 * t * t);
  float f = base(q) + fine * (0.3 * puff(q * 3.7) + 0.15 * puff(q * 7.9) + 0.08 * grain(q * 17.0));
  return clamp((shape(p) + 1.3 * f + (1.0 - fine) * 0.17) * 1.15, 0.0, 1.0);
}
float rough(vec3 p) {
  vec3 q = p * 1.05 - vec3(0.0, time * 0.04, 0.0);
  return clamp((shape(p) + 1.3 * base(q) + 0.17) * 1.15, 0.0, 1.0);
}
void main() {
  vec3 d = ray(gl_FragCoord.xy);
  vec3 light = lamp();
  vec3 far = sky(normalize(vec3(d.x, 0.0, d.z)));
  vec3 lit = mix(vec3(1.0, 0.985, 0.95), vec3(0.4, 0.49, 0.64), night) + dusk() * vec3(0.24, -0.02, -0.12);
  vec3 dim = mix(vec3(0.42, 0.55, 0.71), vec3(0.04, 0.062, 0.105), night) + dusk() * vec3(0.05, -0.08, -0.02);
  const float TOP = 2.5;
  vec4 sum = vec4(0.0);
  float through = 1.0;
  bool passed = false;
  float t = eye.y > TOP ? (d.y < -0.001 ? (TOP - eye.y) / d.y : 1e4) : 0.05;
  t += speck(gl_FragCoord.xy + fract(time)) * max(0.07, 0.028 * t);
  for (int i = 0; i < 90; i++) {
    vec3 p = eye + d * t;
    if (t > 46.0 || sum.a > 0.99 || p.y < -2.8 || (p.y > TOP && d.y > 0.0)) break;
    if (!passed && t > letters) { through = 1.0 - sum.a; passed = true; }
    float stride = max(0.07, 0.028 * t);
    float dense = thick(p, t);
    if (dense > 0.01) {
      // Hoeveel wolk zit er tussen dit punt en de zon?
      float wall = 0.35 * dense + 0.3 * rough(p + light * 0.22) + 0.5 * rough(p + light * 0.6) + 0.75 * rough(p + light * 1.3);
      float shine = 0.8 * exp(-wall * 1.9) + 0.2 * exp(-wall * 0.5);
      float open = smoothstep(-1.6, 1.4, p.y);
      vec3 colour = mix(dim * (0.72 + 0.5 * open), lit, shine);
      // Een dunne rand tegen de zon in gloeit op.
      colour += lit * 0.22 * pow(max(dot(d, light), 0.0), 12.0) * (1.0 - dense);
      colour = mix(colour, far, 1.0 - exp(-0.0028 * t * t));
      float a = 1.0 - exp(-dense * stride * 6.5);
      sum += vec4(min(colour, 1.0) * a, a) * (1.0 - sum.a);
    }
    t += stride;
  }
  if (!passed) through = 1.0 - sum.a;
  result = vec4(sum.rgb + (1.0 - sum.a) * sky(d), through);
}`;

const FINISH = `${SHARED}
uniform sampler2D clouds;
uniform sampler2D words;
uniform vec4 board;
uniform float time;

void main() {
  vec2 at = gl_FragCoord.xy;
  vec3 d = ray(at);
  vec4 low = texture(clouds, at / size);
  vec3 colour = low.rgb;
  float clear = low.a * smoothstep(0.0, 0.12, d.y);

  if (night > 0.3) {
    vec2 grid = vec2(atan(d.x, d.z), asin(d.y)) * 70.0;
    vec2 cell = floor(grid);
    float chance = speck(cell);
    vec2 spot = fract(grid) - 0.2 - 0.6 * vec2(speck(cell + 7.0), speck(cell + 13.0));
    float twinkle = 0.7 + 0.3 * sin(time * (0.8 + chance * 3.0) + chance * 40.0);
    float star = step(0.86, chance) * smoothstep(0.085, 0.0, length(spot)) * twinkle;
    colour += star * (0.35 + 0.65 * speck(cell + 3.0)) * clear * smoothstep(0.5, 1.0, night);
  }
  // Op het platte beeld gemeten, anders wordt de maan aan de rand een ei.
  vec3 l = lamp();
  float c = cos(tilt.y), s = sin(tilt.y);
  l.yz = vec2(c * l.y - s * l.z, s * l.y + c * l.z);
  float disc = distance(level(at), 1.7 * l.xy / l.z);
  colour = mix(colour, mix(vec3(1.0, 0.98, 0.92), vec3(0.93, 0.95, 0.98), night),
    mix(smoothstep(0.09, 0.02, disc), smoothstep(0.036, 0.033, disc), night) * low.a);

  // De letters staan als borden in de wolken, op board.x afstand.
  if (d.z > 0.0 && board.y > 0.0) {
    vec3 hit = eye + d * (board.x / d.z);
    vec2 spot = vec2((hit.x - eye.x) / board.y + 0.5, (hit.y - board.w) / board.z);
    if (all(greaterThan(spot, vec2(0.0))) && all(lessThan(spot, vec2(1.0)))) {
      float ink = texture(words, vec2(spot.x, 1.0 - spot.y), -0.5).a;
      // De wolk voor de letters iets uitsmeren; losse wolkenpunten zouden de letters korrelig maken.
      vec2 smear = 1.3 / vec2(textureSize(clouds, 0));
      ink *= 0.2 * (low.a + texture(clouds, at / size + smear).a + texture(clouds, at / size - smear).a
        + texture(clouds, at / size + smear * vec2(1.0, -1.0)).a + texture(clouds, at / size - smear * vec2(1.0, -1.0)).a);
      vec3 paint = mix(vec3(1.0), vec3(1.0, 0.86, 0.5), night);
      colour = mix(colour, paint, ink);
    }
  }
  result = vec4(colour + (speck(at) - 0.5) / 255.0, 1.0);
}`;

export type SkyView = {
  time: number;
  /** Plek in de lucht: opzij, hoogte en vooruit. */
  eye: [number, number, number];
  /** Rollen en stampen, in radialen. */
  tilt: [number, number];
  /** 0 is dag, 1 is nacht, ertussen gaat de zon onder. */
  night: number;
};

export type Sky = {
  resize: (width: number, height: number) => void;
  setWords: (source: HTMLCanvasElement | null) => void;
  draw: (view: SkyView) => void;
  /** Minder wolkenpunten als het apparaat het niet bijhoudt. */
  ease: () => boolean;
  free: () => void;
};

export function createSky(canvas: HTMLCanvasElement): Sky | null {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;

  function program(source: string) {
    const made = gl!.createProgram();
    const corners = `#version 300 es
      void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;
    for (const [kind, text] of [
      [gl!.VERTEX_SHADER, corners],
      [gl!.FRAGMENT_SHADER, source],
    ] as const) {
      const shader = gl!.createShader(kind)!;
      gl!.shaderSource(shader, text);
      gl!.compileShader(shader);
      gl!.attachShader(made, shader);
    }
    gl!.linkProgram(made);
    if (!gl!.getProgramParameter(made, gl!.LINK_STATUS)) return null;
    const places = new Map<string, WebGLUniformLocation | null>();
    return {
      use: () => gl!.useProgram(made),
      at(name: string) {
        if (!places.has(name)) places.set(name, gl!.getUniformLocation(made, name));
        return places.get(name)!;
      },
    };
  }
  function texture(wrap: number) {
    const made = gl!.createTexture();
    gl!.bindTexture(gl!.TEXTURE_2D, made);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, wrap);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, wrap);
    return made;
  }

  const cloudy = program(CLOUDS);
  const finish = program(FINISH);
  if (!cloudy || !finish) return null;

  // Ruis waarin de tweede kleur de laag erboven is; zo kost 3D-ruis één keer kijken.
  const bytes = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
  let seed = 7;
  for (let i = 0; i < NOISE_SIZE * NOISE_SIZE; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    bytes[i * 4 + 1] = seed >>> 24;
  }
  for (let y = 0; y < NOISE_SIZE; y++) {
    for (let x = 0; x < NOISE_SIZE; x++) {
      const above = ((y + 17) % NOISE_SIZE) * NOISE_SIZE + ((x + 37) % NOISE_SIZE);
      bytes[(y * NOISE_SIZE + x) * 4] = bytes[above * 4 + 1];
    }
  }
  const noise = texture(gl.REPEAT);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    NOISE_SIZE,
    NOISE_SIZE,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    bytes,
  );
  const low = texture(gl.CLAMP_TO_EDGE);
  const words = texture(gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const buffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, low, 0);

  let budget = 230_000;
  let small: [number, number] = [1, 1];
  let ratio = 0;

  function fit() {
    const scale = Math.min(1, Math.sqrt(budget / (canvas.width * canvas.height)));
    small = [
      Math.max(1, Math.round(canvas.width * scale)),
      Math.max(1, Math.round(canvas.height * scale)),
    ];
    gl!.bindTexture(gl!.TEXTURE_2D, low);
    gl!.texImage2D(
      gl!.TEXTURE_2D,
      0,
      gl!.RGBA,
      small[0],
      small[1],
      0,
      gl!.RGBA,
      gl!.UNSIGNED_BYTE,
      null,
    );
  }

  return {
    resize(width, height) {
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      fit();
    },
    setWords(source) {
      ratio = source ? source.width / source.height : 0;
      if (!source) return;
      gl.bindTexture(gl.TEXTURE_2D, words);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    ease() {
      if (budget < 60_000) return false;
      budget *= 0.62;
      fit();
      return true;
    },
    draw({ time, eye, tilt, night }) {
      const away = 7;
      // Zo breed dat de letters op elk scherm passen, en niet hoger dan het beeld toelaat.
      const view = (2 * away) / 1.7;
      const screen = canvas.width / canvas.height;
      const wide = ratio
        ? Math.min(view * screen * (screen > 1 ? 0.84 : 0.9), view * 0.52 * ratio)
        : 0;
      const high = ratio ? wide / ratio : 0;
      for (const [shader, [width, height]] of [
        [cloudy, small],
        [finish, [canvas.width, canvas.height]],
      ] as const) {
        const last = shader === finish;
        shader.use();
        gl.bindFramebuffer(gl.FRAMEBUFFER, last ? null : buffer);
        gl.viewport(0, 0, width, height);
        gl.uniform2f(shader.at("size"), width, height);
        gl.uniform3f(shader.at("eye"), ...eye);
        gl.uniform2f(shader.at("tilt"), ...tilt);
        gl.uniform1f(shader.at("night"), night);
        gl.uniform1f(shader.at("time"), time);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, last ? low : noise);
        gl.uniform1i(shader.at(last ? "clouds" : "noise"), 0);
        if (last) {
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, words);
          gl.uniform1i(shader.at("words"), 1);
          gl.activeTexture(gl.TEXTURE0);
          gl.uniform4f(shader.at("board"), away, wide, high, 2.6 - Math.min(high * 0.56, 1.3));
        } else gl.uniform1f(shader.at("letters"), away);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    },
    free() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
