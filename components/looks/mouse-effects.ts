import type { Moves } from "@/lib/looks/moves";

type Kind = { d: string; color: string; move: string; size: number } | undefined;
type Effect = (root: HTMLElement, kind: Kind) => () => void;

/** Luistert tot het thema weg is. */
function listen(on: (add: typeof window.addEventListener, signal: AbortSignal) => void) {
  const stop = new AbortController();
  on(
    ((type: string, run: EventListener) =>
      window.addEventListener(type, run, {
        signal: stop.signal,
        passive: true,
      })) as typeof window.addEventListener,
    stop.signal,
  );
  return stop;
}

/** Loopt alleen zolang er iets te bewegen valt; `step` geeft false als het klaar is. */
function loop(step: (seconds: number) => boolean) {
  let raf = 0;
  let last = 0;
  function tick(now: number) {
    const seconds = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    raf = step(seconds) ? requestAnimationFrame(tick) : 0;
  }
  return {
    wake() {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    },
    stop: () => cancelAnimationFrame(raf),
  };
}

/** De echte kleur achter een variabele, die overdag en 's nachts anders is. */
function tone(root: HTMLElement, name: string) {
  root.style.color = `var(--k-${name})`;
  return getComputedStyle(root).color;
}

const spin = Math.PI * 2;

/** Een doek over het scherm waarop deeltjes leven tot ze op zijn. */
function particles<P extends { age: number; life: number }>(
  root: HTMLElement,
  draw: (pen: CanvasRenderingContext2D, p: P, seconds: number) => void,
) {
  const canvas = root.appendChild(document.createElement("canvas"));
  const pen = canvas.getContext("2d")!;
  let alive: P[] = [];
  function size() {
    const scale = Math.min(2, window.devicePixelRatio);
    canvas.width = window.innerWidth * scale;
    canvas.height = window.innerHeight * scale;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
  }
  size();
  const { wake, stop } = loop((seconds) => {
    pen.clearRect(0, 0, window.innerWidth, window.innerHeight);
    alive = alive.filter((p) => (p.age += seconds) < p.life);
    for (const p of alive) {
      pen.save();
      draw(pen, p, seconds);
      pen.restore();
    }
    return alive.length > 0;
  });
  return {
    size,
    add(p: P) {
      if (alive.length < 260) alive.push(p);
      wake();
    },
    stop() {
      stop();
      canvas.remove();
    },
  };
}

/** Meldt elke zoveel pixels een stap van de muis, en elke tik op een touchscreen. */
function along(every: number, step: (x: number, y: number, dx: number, dy: number) => void) {
  let last: { x: number; y: number } | null = null;
  return (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const { clientX: x, clientY: y } = event;
    if (!last) last = { x, y };
    const [dx, dy] = [x - last.x, y - last.y];
    if (Math.hypot(dx, dy) < every) return;
    last = { x, y };
    step(x, y, dx, dy);
  };
}

type Bit = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  size: number;
  color: string;
  age: number;
  life: number;
};
function bits(root: HTMLElement, kind: NonNullable<Kind>) {
  const shape = new Path2D(kind.d);
  const rises = kind.move === "rise";
  const still = kind.move === "blink" || kind.move === "wander";
  const pull = rises ? -90 : still ? 6 : 210;
  const doek = particles<Bit>(root, (pen, p, seconds) => {
    p.vy += pull * seconds;
    p.vx *= 1 - 1.6 * seconds;
    p.vy *= 1 - 1.6 * seconds;
    p.x += (p.vx + Math.sin(p.age * 4 + p.spin) * 22) * seconds;
    p.y += p.vy * seconds;
    p.turn += p.spin * seconds;
    const left = 1 - p.age / p.life;
    pen.globalAlpha = Math.min(1, left * 2.2);
    pen.translate(p.x, p.y);
    if (kind.move !== "rain") pen.rotate(p.turn);
    const scale = (p.size / 24) * Math.min(1, p.age * 9 + 0.2);
    pen.scale(scale, scale);
    pen.translate(-12, -12);
    pen.fillStyle = p.color;
    pen.fill(shape);
    // Licht papier heeft op een lichte pagina een randje nodig.
    if (kind.color === "W") {
      pen.strokeStyle = tones.D;
      pen.globalAlpha *= 0.45;
      pen.lineWidth = 1.6;
      pen.stroke(shape);
    }
  });
  const names = kind.color ? [kind.color] : ["A", "B", "C", "Y"];
  let tones: Record<string, string> = {};
  const colors = () => {
    tones = Object.fromEntries([...names, "D"].map((name) => [name, tone(root, name)]));
  };
  colors();
  return {
    ...doek,
    colors,
    throw(x: number, y: number, vx: number, vy: number) {
      doek.add({
        x,
        y,
        vx,
        vy,
        turn: Math.random() * spin,
        spin: (Math.random() - 0.5) * 7,
        size: Math.max(15, Math.min(30, kind.size * 1.25)) * (0.7 + Math.random() * 0.6),
        color: tones[names[Math.floor(Math.random() * names.length)]],
        age: 0,
        life: 0.9 + Math.random() * 0.9,
      });
    },
  };
}

/** Kleuren opnieuw lezen als iemand van licht naar donker gaat. */
function onTheme(run: () => void) {
  const watcher = new MutationObserver(run);
  watcher.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", run);
  return () => {
    watcher.disconnect();
    media.removeEventListener("change", run);
  };
}

const photos = () => [...document.querySelectorAll<HTMLElement>(".lay > li")];

export const mouseEffects: Record<Moves["mouse"], Effect> = {
  spoor(root, kind) {
    const air = bits(root, kind!);
    const off = onTheme(air.colors);
    const stop = listen((on) => {
      on(
        "pointermove",
        along(26, (x, y, dx, dy) => air.throw(x, y, dx * 1.4 + (Math.random() - 0.5) * 60, dy)),
      );
      on("pointerdown", ({ clientX, clientY }) => {
        for (let i = 0; i < 7; i++) {
          air.throw(clientX, clientY, (Math.random() - 0.5) * 260, (Math.random() - 0.7) * 220);
        }
      });
      on("resize", air.size);
    });
    return () => (stop.abort(), off(), air.stop());
  },

  knal(root, kind) {
    const air = bits(root, kind!);
    const off = onTheme(air.colors);
    let over: Element | null = null;
    const burst = (x: number, y: number, count: number, force: number) => {
      for (let i = 0; i < count; i++) {
        const turn = (i / count) * spin + Math.random() * 0.4;
        const speed = force * (0.5 + Math.random() * 0.7);
        air.throw(x, y, Math.cos(turn) * speed, Math.sin(turn) * speed - force * 0.35);
      }
    };
    const stop = listen((on) => {
      on("pointerdown", ({ clientX, clientY }) => burst(clientX, clientY, 34, 480));
      // Een plopje zodra je op een nieuwe foto komt.
      on("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        const now = (event.target as Element).closest?.(".lay li, .look-plate") ?? null;
        if (now && now !== over) burst(event.clientX, event.clientY, 10, 230);
        over = now;
      });
      on("resize", air.size);
    });
    return () => (stop.abort(), off(), air.stop());
  },

  rimpel(root) {
    type Ring = { x: number; y: number; size: number; age: number; life: number };
    let color = "";
    const colors = () => (color = tone(root, "D"));
    colors();
    const doek = particles<Ring>(root, (pen, p) => {
      const t = p.age / p.life;
      pen.strokeStyle = color;
      for (const lag of [0, 0.2, 0.4]) {
        const own = t - lag;
        if (own <= 0) continue;
        pen.globalAlpha = (1 - t) * 0.6;
        pen.lineWidth = 2.4 * (1 - t) + 0.6;
        pen.beginPath();
        pen.ellipse(p.x, p.y, own * p.size, own * p.size * 0.42, 0, 0, spin);
        pen.stroke();
      }
    });
    const off = onTheme(colors);
    const drop = (x: number, y: number, size: number) =>
      doek.add({ x, y, size, age: 0, life: 1.5 });
    const stop = listen((on) => {
      on(
        "pointermove",
        along(70, (x, y) => drop(x, y, 62)),
      );
      on("pointerdown", ({ clientX, clientY }) => drop(clientX, clientY, 190));
      on("resize", doek.size);
    });
    return () => (stop.abort(), off(), doek.stop());
  },

  radar(root) {
    type Ping = { x: number; y: number; size: number; age: number; life: number };
    let color = "";
    const colors = () => (color = getComputedStyle(document.documentElement).color);
    colors();
    const doek = particles<Ping>(root, (pen, p) => {
      const t = p.age / p.life;
      pen.strokeStyle = color;
      pen.fillStyle = color;
      pen.globalAlpha = (1 - t) * 0.8;
      pen.lineWidth = 1.5;
      pen.beginPath();
      pen.arc(p.x, p.y, t * p.size, 0, spin);
      pen.stroke();
      // De draaiende straal van een radarscherm.
      pen.globalAlpha *= 0.28;
      pen.beginPath();
      pen.moveTo(p.x, p.y);
      pen.arc(p.x, p.y, t * p.size, t * 9, t * 9 + 0.7);
      pen.fill();
    });
    const off = onTheme(colors);
    const ping = (x: number, y: number, size: number) =>
      doek.add({ x, y, size, age: 0, life: 1.8 });
    const stop = listen((on) => {
      on(
        "pointermove",
        along(150, (x, y) => ping(x, y, 120)),
      );
      on("pointerdown", ({ clientX, clientY }) => ping(clientX, clientY, 420));
      on("resize", doek.size);
    });
    return () => (stop.abort(), off(), doek.stop());
  },

  krijt(root) {
    type Stroke = {
      x: number;
      y: number;
      fromX: number;
      fromY: number;
      age: number;
      life: number;
    };
    let color = "";
    const colors = () => {
      root.style.color = "var(--gold-text)";
      color = getComputedStyle(root).color;
    };
    colors();
    const doek = particles<Stroke>(root, (pen, p) => {
      pen.strokeStyle = color;
      pen.lineCap = "round";
      pen.lineWidth = 3.4;
      pen.globalAlpha = Math.min(1, 1.6 * (1 - p.age / p.life));
      pen.beginPath();
      pen.moveTo(p.fromX, p.fromY);
      pen.lineTo(p.x, p.y);
      pen.stroke();
    });
    const off = onTheme(colors);
    const line = (fromX: number, fromY: number, x: number, y: number) =>
      doek.add({ x, y, fromX, fromY, age: 0, life: 1.7 });
    const stop = listen((on) => {
      on(
        "pointermove",
        along(7, (x, y, dx, dy) => line(x - dx, y - dy, x, y)),
      );
      // Een klik zet een kruisje, zoals op een plattegrond.
      on("pointerdown", ({ clientX: x, clientY: y }) => {
        line(x - 13, y - 13, x + 13, y + 13);
        line(x + 13, y - 13, x - 13, y + 13);
      });
      on("resize", doek.size);
    });
    return () => (stop.abort(), off(), doek.stop());
  },

  volg(root) {
    const pal = root.querySelector<HTMLElement>(".mouse-pal")!;
    const at = { x: -200, y: window.innerHeight * 0.4 };
    const to = { ...at };
    let side = 1;
    let time = 0;
    const { wake, stop: halt } = loop((seconds) => {
      time += seconds;
      const [dx, dy] = [to.x - at.x, to.y - at.y];
      at.x += dx * Math.min(1, seconds * 3.4);
      at.y += dy * Math.min(1, seconds * 3.4);
      if (Math.abs(dx) > 14) side = Math.sign(dx);
      const lean = Math.max(-24, Math.min(24, dy * 0.12)) * side;
      const bob = Math.sin(time * 5) * 5;
      pal.style.transform = `translate(${at.x}px, ${at.y + bob}px) translate(-50%, -50%) scaleX(${side}) rotate(${lean * side}deg)`;
      return time < 2.5 || Math.hypot(dx, dy) > 1;
    });
    const go = ({ clientX, clientY }: PointerEvent) => {
      // Blijft netjes naast de muis, nooit ervoor.
      to.x = clientX - side * 62;
      to.y = clientY - 46;
      time = Math.min(time, 1);
      pal.dataset.on = "";
      wake();
    };
    const stop = listen((on) => {
      on("pointermove", (event) => event.pointerType === "mouse" && go(event));
      on("pointerdown", go);
    });
    return () => (stop.abort(), halt());
  },

  lamp(root) {
    const lamp = root.querySelector<HTMLElement>(".mouse-lamp")!;
    const at = { x: window.innerWidth * 0.7, y: window.innerHeight * 0.4 };
    const to = { ...at };
    const { wake, stop: halt } = loop((seconds) => {
      at.x += (to.x - at.x) * Math.min(1, seconds * 9);
      at.y += (to.y - at.y) * Math.min(1, seconds * 9);
      lamp.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`;
      return Math.hypot(to.x - at.x, to.y - at.y) > 0.5;
    });
    const go = ({ clientX, clientY }: PointerEvent) => {
      to.x = clientX;
      to.y = clientY;
      lamp.dataset.on = "";
      wake();
    };
    const stop = listen((on) => {
      on("pointermove", go);
      on("pointerdown", go);
    });
    return () => (stop.abort(), halt());
  },

  zoek(root) {
    const finder = root.querySelector<HTMLElement>(".mouse-finder")!;
    const now = { x: 0, y: 0, w: 96, h: 66 };
    let mouse: { x: number; y: number } | null = null;
    let target: Element | null = null;
    const { wake, stop: halt } = loop((seconds) => {
      if (!mouse) return false;
      const box = target?.getBoundingClientRect();
      const to = box
        ? {
            x: box.left + box.width / 2,
            y: box.top + box.height / 2,
            w: box.width + 22,
            h: box.height + 22,
          }
        : { x: mouse.x, y: mouse.y, w: 96, h: 66 };
      const k = Math.min(1, seconds * 13);
      let left = 0;
      for (const key of ["x", "y", "w", "h"] as const) {
        now[key] += (to[key] - now[key]) * k;
        left += Math.abs(to[key] - now[key]);
      }
      finder.style.width = `${now.w}px`;
      finder.style.height = `${now.h}px`;
      finder.style.transform = `translate(${now.x - now.w / 2}px, ${now.y - now.h / 2}px)`;
      finder.toggleAttribute("data-sharp", Boolean(box) && left < 6);
      return left > 0.6;
    });
    const stop = listen((on) => {
      on("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        if (!mouse) Object.assign(now, { x: event.clientX, y: event.clientY });
        mouse = { x: event.clientX, y: event.clientY };
        target =
          (event.target as Element).closest?.(".lay a")?.querySelector(".rows-image") ?? null;
        finder.dataset.on = "";
        wake();
      });
      on("scroll", wake);
      on("pointerdown", () => {
        // De sluiter: één korte klap.
        finder.animate([{ scale: 1 }, { scale: 0.93, offset: 0.3 }, { scale: 1 }], 260);
      });
    });
    return () => (stop.abort(), halt());
  },

  wind() {
    const html = document.documentElement;
    let force = 0;
    let sway = 0;
    let speed = 0;
    const { wake, stop: halt } = loop((seconds) => {
      // Een veer: takken zwiepen door en komen dan tot rust.
      speed += ((force - sway) * 60 - speed * 5) * seconds;
      sway += speed * seconds;
      force *= 1 - Math.min(1, seconds * 4);
      html.style.setProperty("--wind", sway.toFixed(3));
      return Math.abs(sway) + Math.abs(speed) + Math.abs(force) > 0.01;
    });
    const stop = listen((on) => {
      on(
        "pointermove",
        along(8, (_x, _y, dx) => {
          force = Math.max(-1, Math.min(1, force + dx / 160));
          wake();
        }),
      );
      on("pointerdown", ({ clientX }) => {
        force = clientX > window.innerWidth / 2 ? -1 : 1;
        wake();
      });
    });
    return () => (stop.abort(), halt(), html.style.removeProperty("--wind"));
  },

  kantel() {
    let over: HTMLElement | null = null;
    const flat = () => over?.style.removeProperty("transform");
    const stop = listen((on) => {
      on("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        const now = (event.target as Element).closest?.<HTMLElement>(".lay a, .look-plate") ?? null;
        if (now !== over) flat();
        over = now;
        if (!over) return;
        const box = over.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        over.style.transform = `perspective(900px) rotateX(${(-y * 17).toFixed(1)}deg) rotateY(${(x * 17).toFixed(1)}deg) scale(1.03)`;
      });
    });
    return () => (stop.abort(), flat());
  },

  magneet() {
    const mouse = { x: -9999, y: -9999 };
    const pulled = new Map<HTMLElement, { x: number; y: number }>();
    const { wake, stop: halt } = loop((seconds) => {
      let moving = 0;
      for (const item of photos()) {
        const box = item.getBoundingClientRect();
        if (box.bottom < -200 || box.top > window.innerHeight + 200) continue;
        const [dx, dy] = [mouse.x - box.left - box.width / 2, mouse.y - box.top - box.height / 2];
        const far = Math.hypot(dx, dy) || 1;
        const pull = Math.max(0, 1 - far / 620) * Math.min(34, far * 0.3);
        const now = pulled.get(item) ?? { x: 0, y: 0 };
        const k = Math.min(1, seconds * 6);
        const [mx, my] = [((dx / far) * pull - now.x) * k, ((dy / far) * pull - now.y) * k];
        now.x += mx;
        now.y += my;
        moving += Math.abs(mx) + Math.abs(my);
        pulled.set(item, now);
        const link = item.querySelector<HTMLElement>("a");
        if (link) link.style.transform = `translate(${now.x.toFixed(1)}px, ${now.y.toFixed(1)}px)`;
      }
      return moving > 0.05;
    });
    const stop = listen((on) => {
      on("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        mouse.x = event.clientX;
        mouse.y = event.clientY;
        wake();
      });
      on("scroll", wake);
    });
    return () => {
      stop.abort();
      halt();
      for (const item of pulled.keys()) item.querySelector("a")?.style.removeProperty("transform");
    };
  },

  diepte() {
    const html = document.documentElement;
    const at = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };
    const { wake, stop: halt } = loop((seconds) => {
      const k = Math.min(1, seconds * 5);
      at.x += (to.x - at.x) * k;
      at.y += (to.y - at.y) * k;
      html.style.setProperty("--mx", at.x.toFixed(3));
      html.style.setProperty("--my", at.y.toFixed(3));
      return Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.002;
    });
    const stop = listen((on) => {
      const go = ({ clientX, clientY }: PointerEvent) => {
        to.x = clientX / window.innerWidth - 0.5;
        to.y = clientY / window.innerHeight - 0.5;
        wake();
      };
      on("pointermove", go);
      on("pointerdown", go);
    });
    return () => {
      stop.abort();
      halt();
      html.style.removeProperty("--mx");
      html.style.removeProperty("--my");
    };
  },
};
