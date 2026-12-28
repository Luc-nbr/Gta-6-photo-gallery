import { SHEET } from "./projection";

export type Point = { x: number; y: number };
/** Het midden van het beeld op het vel, en hoeveel pixels één stap op het vel is. */
export type View = Point & { k: number };

const MAX = 26;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Van het ene beeld naar het andere: eerst wat omhoog, dan opzij, dan weer omlaag (Van Wijk en
 * Nuij). `along` zegt hoe ver je op de rechte lijn tussen begin en eind bent.
 */
function flight(from: View, to: View, width: number) {
  const curve = 1.35;
  const w0 = width / from.k;
  const w1 = width / to.k;
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const still = distance < 0.01;
  const b = (w: number, sign: number) =>
    (w1 ** 2 - w0 ** 2 + sign * curve ** 4 * distance ** 2) / (2 * w * curve ** 2 * distance);
  const r = (value: number) => -Math.asinh(value);
  const r0 = still ? 0 : r(b(w0, 1));
  const length = still ? Math.abs(Math.log(w1 / w0)) / curve : (r(b(w1, -1)) - r0) / curve;
  return {
    length,
    at(t: number): View & { along: number } {
      if (still) return { ...to, k: from.k * (to.k / from.k) ** t, along: t };
      const s = t * length;
      const along =
        ((w0 / curve ** 2) * (Math.cosh(r0) * Math.tanh(curve * s + r0) - Math.sinh(r0))) /
        distance;
      return {
        x: from.x + (to.x - from.x) * along,
        y: from.y + (to.y - from.y) * along,
        k: (from.k * Math.cosh(curve * s + r0)) / Math.cosh(r0),
        along,
      };
    },
  };
}

/** Slepen, scrollen, knijpen, toetsen en vliegen over een vel papier. Tekent zelf niets. */
export class MapView {
  view: View = { x: SHEET.width / 2, y: SHEET.height / 2, k: 0.3 };
  width = 1;
  height = 1;
  /** Net gesleept: de klik die daarna komt telt niet. */
  dragged = false;
  private raf = 0;
  private land: ((done: boolean) => void) | null = null;
  private pointers = new Map<number, Point>();
  private stopListening = new AbortController();

  constructor(
    private element: HTMLElement,
    private draw: (view: View) => void,
    private options: { onHold?: () => void; calm?: boolean } = {},
  ) {}

  /** Meet het element opnieuw op en houdt hetzelfde midden. */
  measure() {
    this.width = this.element.clientWidth || 1;
    this.height = this.element.clientHeight || 1;
  }

  get smallest() {
    return Math.min(this.width / SHEET.width, this.height / 1900);
  }

  set(view: View) {
    const k = Math.min(MAX, Math.max(this.smallest, view.k));
    // Het midden van het beeld blijft op het vel, zodat je de kaart nooit kwijtraakt.
    const room = (size: number, span: number) => Math.min(size / 2, span / 2 / k);
    const rx = room(SHEET.width, this.width);
    const ry = room(SHEET.height, this.height);
    this.view = {
      k,
      x: Math.min(SHEET.width - rx, Math.max(rx, view.x)),
      y: Math.min(SHEET.height - ry, Math.max(ry, view.y)),
    };
    this.draw(this.view);
  }

  toScreen({ x, y }: Point): Point {
    return {
      x: (x - this.view.x) * this.view.k + this.width / 2,
      y: (y - this.view.y) * this.view.k + this.height / 2,
    };
  }

  toSheet({ x, y }: Point): Point {
    return {
      x: (x - this.width / 2) / this.view.k + this.view.x,
      y: (y - this.height / 2) / this.view.k + this.view.y,
    };
  }

  /** Het beeld waar alle punten in passen, met ruimte eromheen in pixels. */
  fit(points: Point[], pad = { top: 60, right: 60, bottom: 60, left: 60 }, most = 5): View {
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const k = Math.max(
      this.smallest,
      Math.min(
        most,
        Math.max(40, this.width - pad.left - pad.right) / Math.max(1, x1 - x0),
        Math.max(40, this.height - pad.top - pad.bottom) / Math.max(1, y1 - y0),
      ),
    );
    return {
      k,
      x: (x0 + x1) / 2 + (pad.right - pad.left) / 2 / k,
      y: (y0 + y1) / 2 + (pad.bottom - pad.top) / 2 / k,
    };
  }

  /** Het beeld waarin een punt op een bepaalde plek van het scherm komt. */
  place(point: Point, k: number, at: Point): View {
    return {
      k,
      x: point.x - (at.x - this.width / 2) / k,
      y: point.y - (at.y - this.height / 2) / k,
    };
  }

  zoomBy(factor: number, at: Point = { x: this.width / 2, y: this.height / 2 }) {
    const under = this.toSheet(at);
    const k = Math.min(MAX, Math.max(this.smallest, this.view.k * factor));
    this.set(this.place(under, k, at));
  }

  zoomTo(factor: number) {
    void this.flyTo({ ...this.view, k: this.view.k * factor }, { fastest: 260 });
  }

  /** Geeft false als er onderweg iemand aan de kaart zat. */
  flyTo(
    to: View,
    {
      fastest = 700,
      slowest = 2600,
      onStep,
    }: { fastest?: number; slowest?: number; onStep?: (along: number) => void } = {},
  ): Promise<boolean> {
    this.halt();
    const goal = { ...to, k: Math.min(MAX, Math.max(this.smallest, to.k)) };
    if (this.options.calm) {
      this.set(goal);
      onStep?.(1);
      return Promise.resolve(true);
    }
    const path = flight(this.view, goal, Math.max(this.width, this.height));
    const duration = Math.min(slowest, Math.max(fastest, path.length * 620));
    const begin = performance.now();
    return new Promise((resolve) => {
      this.land = resolve;
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, now - begin) / duration);
        const { along, ...view } = path.at(ease(t));
        this.set(view);
        onStep?.(Math.min(1, Math.max(0, along)));
        if (t < 1) this.raf = requestAnimationFrame(step);
        else {
          this.land = null;
          resolve(true);
        }
      };
      this.raf = requestAnimationFrame(step);
    });
  }

  halt() {
    cancelAnimationFrame(this.raf);
    this.land?.(false);
    this.land = null;
  }

  listen() {
    const { element, pointers } = this;
    const { signal } = this.stopListening;
    const on = <K extends keyof HTMLElementEventMap>(
      name: K,
      handler: (event: HTMLElementEventMap[K]) => void,
    ) => element.addEventListener(name, handler, { signal, passive: false });
    const spot = (event: MouseEvent) => {
      const box = element.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const hold = () => {
      this.halt();
      this.options.onHold?.();
    };
    /** Knoppen en kaartjes die op de kaart liggen doen niet mee. */
    const loose = (event: Event) => !(event.target as Element).closest("[data-off-map]");
    let begin: Point = { x: 0, y: 0 };
    let speed: Point = { x: 0, y: 0 };
    let last = 0;

    on("pointerdown", (event) => {
      if (event.button !== 0 || !loose(event)) return;
      hold();
      if (pointers.size === 0) {
        this.dragged = false;
        begin = spot(event);
      }
      speed = { x: 0, y: 0 };
      last = event.timeStamp;
      pointers.set(event.pointerId, spot(event));
    });
    on("pointermove", (event) => {
      const before = pointers.get(event.pointerId);
      if (!before) return;
      const now = spot(event);
      if (!this.dragged) {
        if (pointers.size === 1 && Math.hypot(now.x - begin.x, now.y - begin.y) < 6) return;
        this.dragged = true;
        element.dataset.held = "";
      }
      if (!element.hasPointerCapture(event.pointerId)) element.setPointerCapture(event.pointerId);
      const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
      pointers.set(event.pointerId, now);
      if (other) {
        const span = (point: Point) =>
          Math.max(20, Math.hypot(point.x - other.x, point.y - other.y));
        const middle = (point: Point) => ({
          x: (point.x + other.x) / 2,
          y: (point.y + other.y) / 2,
        });
        const under = this.toSheet(middle(before));
        const k = Math.min(MAX, Math.max(this.smallest, (this.view.k * span(now)) / span(before)));
        this.set(this.place(under, k, middle(now)));
        return;
      }
      const step = { x: now.x - before.x, y: now.y - before.y };
      const time = Math.max(4, event.timeStamp - last);
      last = event.timeStamp;
      speed = {
        x: speed.x * 0.6 + (step.x / time) * 0.4,
        y: speed.y * 0.6 + (step.y / time) * 0.4,
      };
      const { x, y, k } = this.view;
      this.set({ k, x: x - step.x / k, y: y - step.y / k });
    });
    const release = (event: PointerEvent) => {
      if (!pointers.delete(event.pointerId) || pointers.size > 0) return;
      delete element.dataset.held;
      if (!this.dragged || this.options.calm || event.timeStamp - last > 60) return;
      let time = performance.now();
      const glide = (now: number) => {
        const passed = Math.min(40, Math.max(0, now - time));
        time = now;
        const { x, y, k } = this.view;
        this.set({ k, x: x - (speed.x * passed) / k, y: y - (speed.y * passed) / k });
        const slow = 0.994 ** passed;
        speed = { x: speed.x * slow, y: speed.y * slow };
        if (Math.hypot(speed.x, speed.y) > 0.02) this.raf = requestAnimationFrame(glide);
      };
      this.raf = requestAnimationFrame(glide);
    };
    on("pointerup", release);
    on("pointercancel", release);
    on("dragstart", (event) => event.preventDefault());
    on("wheel", (event) => {
      if (!loose(event)) return;
      event.preventDefault();
      hold();
      const lines = event.deltaMode === 1 ? 18 : 1;
      // Knijpen op een trackpad komt binnen als scrollen met ctrl, in veel kleinere stapjes.
      const delta = Math.max(-240, Math.min(240, event.deltaY * lines));
      this.zoomBy(Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.0018)), spot(event));
    });
    on("dblclick", (event) => {
      if (!loose(event) || (event.target as Element).closest("button, a")) return;
      const at = spot(event);
      const k = this.view.k * 2.2;
      void this.flyTo(this.place(this.toSheet(at), Math.min(MAX, k), at), { fastest: 350 });
    });
    on("keydown", (event) => {
      // Alleen als de kaart zelf is aangewezen, zodat knoppen en velden hun eigen toetsen houden.
      if (event.target !== element || event.ctrlKey || event.metaKey || event.altKey) return;
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
        event.key
      ];
      const zoom = { "+": 1.7, "=": 1.7, "-": 1 / 1.7 }[event.key];
      if (!step && !zoom) return;
      event.preventDefault();
      hold();
      const { x, y, k } = this.view;
      if (zoom) this.zoomTo(zoom);
      else if (step) this.set({ k, x: x + (step[0] * 90) / k, y: y + (step[1] * 90) / k });
    });
  }

  destroy() {
    this.halt();
    this.stopListening.abort();
  }
}
