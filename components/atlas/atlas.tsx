"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { MapView, type Point, type View } from "@/lib/atlas/map-view";
import type { Trip } from "@/lib/atlas/trips";
import { useDragScroll } from "@/components/use-drag-scroll";
import { chance, prefersCalm, tear } from "@/lib/playful";
import { Paper } from "./paper";
import { arrange, CROWD, type Pin } from "./pins";
import { onThread, threadPath } from "./thread";
import "@/components/looks/looks.css";
import "./atlas.css";

// De tekeningen van alle thema's zijn pas nodig als er een kaartje opengaat.
const loadCard = () => import("./trip-card").then((module) => module.TripCard);
const TripCard = dynamic(loadCard, { ssr: false });

const HEADS = 6;
/** Zoveel ziet een speld ongeveer om zich heen als je hem aanwijst. */
const CLOSE = 7;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function Atlas({
  trips,
  start,
  plane,
  still = false,
  children,
}: {
  trips: Trip[];
  /** Het album waar de kaart mee opent. */
  start?: string;
  /** Het vliegtuigje dat de reis navliegt. */
  plane?: ReactNode;
  /** Een plaatje van de kaart: niets om vast te pakken. */
  still?: boolean;
  children?: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<SVGGElement>(null);
  const threads = useRef<SVGSVGElement>(null);
  const flyer = useRef<HTMLSpanElement>(null);
  const { list: strip, dragged } = useDragScroll<HTMLUListElement>(!still);
  const map = useRef<MapView>(null);
  /** Hoeveel stukken draad er hangen, en of het vliegtuigje eraan hangt. */
  const drawn = useRef(still ? 0 : trips.length);
  const flying = useRef(false);
  const tour = useRef(0);

  const [pins, setPins] = useState<Map<number, Pin>>(new Map());
  const [open, setOpen] = useState<number | null>(() => {
    const first = trips.findIndex((trip) => trip.slug === start);
    return first < 0 ? null : first;
  });
  const [touring, setTouring] = useState(false);
  const opened = useRef(open);

  const visited = useMemo(
    () => [...new Set(trips.map((trip) => trip.countryId).filter(Boolean))],
    [trips],
  );

  const sort = useCallback(() => {
    const view = map.current;
    if (!view) return;
    const prints = root.current!.querySelectorAll<HTMLElement>(".atlas-print");
    setPins(
      arrange(
        trips.map((trip) => view.toScreen(trip)),
        [...prints].map((print) => ({ w: print.offsetWidth, h: print.offsetHeight })),
        opened.current,
      ),
    );
  }, [trips]);

  /** Zet alles op zijn plek. Dit gaat buiten React om, want het gebeurt bij elk beeldje. */
  const draw = useCallback(
    (view: View) => {
      const { width, height } = map.current!;
      const left = width / 2 - view.x * view.k;
      const top = height / 2 - view.y * view.k;
      sheet.current!.setAttribute(
        "transform",
        `translate(${left.toFixed(2)} ${top.toFixed(2)}) scale(${view.k.toFixed(5)})`,
      );
      sheet.current!.style.setProperty("--thin", String(1 / view.k));
      const points = trips.map((trip) => map.current!.toScreen(trip));
      root.current!.querySelectorAll<HTMLElement>(".atlas-pin").forEach((pin, index) => {
        const { x, y } = points[index];
        pin.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
      // De draad zit net onder de kop van de speld.
      const knots = points.map(({ x, y }) => ({ x, y: y - 17 }));
      const d = threadPath(knots, drawn.current);
      for (const path of threads.current!.children) path.setAttribute("d", d);
      if (flyer.current) {
        const show = flying.current && points.length > 1;
        flyer.current.hidden = !show;
        if (show) {
          const { x, y, angle } = onThread(knots, drawn.current);
          flyer.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${angle.toFixed(1)}deg)`;
        }
      }
    },
    [trips],
  );

  /** Waar een speld moet komen te staan zodat zijn kaartje ernaast past. */
  const spotFor = useCallback((view: MapView): Point => {
    return view.width < 760
      ? { x: view.width / 2, y: Math.max(60, view.height * 0.16) }
      : { x: view.width * 0.4, y: view.height * 0.5 };
  }, []);

  const pads = useCallback(
    (view: MapView) =>
      still
        ? { top: 90, right: 90, bottom: 110, left: 90 }
        : view.width < 760
          ? { top: 210, right: 50, bottom: 190, left: 50 }
          : { top: 110, right: 130, bottom: 190, left: 130 },
    [still],
  );

  const pick = useCallback((index: number | null) => {
    opened.current = index;
    setOpen(index);
  }, []);

  const stopTour = useCallback(() => {
    tour.current++;
    flying.current = false;
    drawn.current = trips.length;
    setTouring(false);
    // Staat de kaart stil, dan moet het vliegtuigje er toch meteen af.
    if (map.current) draw(map.current.view);
  }, [draw, trips.length]);

  const go = useCallback(
    async (index: number) => {
      const view = map.current!;
      stopTour();
      pick(null);
      const k = Math.max(CLOSE, Math.min(view.view.k, 14));
      if (await view.flyTo(view.place(trips[index], k, spotFor(view)))) pick(index);
    },
    [pick, spotFor, stopTour, trips],
  );

  useLayoutEffect(() => {
    const calm = prefersCalm();
    let timer = 0;
    let shown = 0;
    const view = new MapView(
      root.current!,
      (now) => {
        draw(now);
        // Spelden verdringen elkaar alleen bij in- en uitzoomen; slepen verandert daar niets aan.
        if (Math.abs(Math.log(now.k / shown)) < 0.06) return;
        shown = now.k;
        sort();
      },
      { calm, onHold: stopTour },
    );
    map.current = view;
    view.measure();
    if (!still) view.listen();

    const home = () => view.fit(trips, pads(view), 4.5);
    const first = opened.current;
    if (first !== null) {
      view.set(view.place(trips[first], CLOSE, spotFor(view)));
    } else if (still || calm || trips.length === 0) {
      view.set(trips.length ? home() : view.view);
    } else {
      view.set({ ...home(), k: view.smallest });
      timer = window.setTimeout(() => void view.flyTo(home(), { fastest: 1500 }), 500);
    }
    root.current!.dataset.ready = "";

    let size = view.width;
    const resize = new ResizeObserver(() => {
      view.measure();
      const turned = Math.abs(view.width - size) > 1;
      size = view.width;
      if (still) view.set(home());
      else view.set(view.view);
      if (turned || still) sort();
    });
    resize.observe(root.current!);

    // Op de voorpagina wordt de draad pas gespannen als je hem ziet.
    let raf = 0;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!still || !entry.isIntersecting) return;
        seen.disconnect();
        if (calm) {
          drawn.current = trips.length;
          view.set(view.view);
          return;
        }
        const begin = performance.now();
        const time = Math.min(5200, 900 + trips.length * 420);
        const spin = (now: number) => {
          const t = Math.min(1, Math.max(0, now - begin) / time);
          drawn.current = (trips.length - 1) * t;
          flying.current = t < 1;
          draw(view.view);
          if (t < 1) raf = requestAnimationFrame(spin);
        };
        raf = requestAnimationFrame(spin);
      },
      { threshold: 0.45 },
    );
    seen.observe(root.current!);
    const early = still ? 0 : window.setTimeout(() => void loadCard(), 1500);

    return () => {
      clearTimeout(timer);
      clearTimeout(early);
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      view.destroy();
    };
  }, [draw, pads, sort, spotFor, still, stopTour, trips]);

  // De open plek gaat voor bij het ophangen van de afdrukken, en zijn label schuift in beeld.
  useEffect(() => {
    sort();
    const tag = open === null ? null : strip.current?.children[open];
    if (!(tag instanceof HTMLElement) || !strip.current) return;
    strip.current.scrollTo({
      left: tag.offsetLeft + tag.offsetWidth / 2 - strip.current.clientWidth / 2,
      behavior: prefersCalm() ? "auto" : "smooth",
    });
  }, [open, sort, strip]);

  function press(index: number) {
    const view = map.current!;
    if (view.dragged) return;
    const crowd = (pins.get(index)?.members ?? [index]).map((member) => trips[member]);
    const wide = Math.max(
      ...crowd.map((trip) => Math.hypot(trip.x - crowd[0].x, trip.y - crowd[0].y)),
    );
    // Staan ze van dichtbij wel los van elkaar, dan eerst dichterbij.
    if (wide * 24 > CROWD) {
      stopTour();
      pick(null);
      void view.flyTo(view.fit(crowd, pads(view), 24));
    } else if (open === index) pick(null);
    else void go(index);
  }

  async function fly() {
    const view = map.current!;
    stopTour();
    const mine = tour.current;
    setTouring(true);
    pick(null);
    const near = (trip: Trip) => view.place(trip, CLOSE, spotFor(view));
    drawn.current = 0;
    if (!(await view.flyTo(near(trips[0])))) return;
    for (let index = 0; index < trips.length; index++) {
      if (tour.current !== mine) return;
      if (index > 0) {
        pick(null);
        flying.current = true;
        const from = index - 1;
        const landed = await view.flyTo(near(trips[index]), {
          fastest: 1500,
          slowest: 4200,
          onStep: (along) => {
            drawn.current = from + along;
            draw(view.view);
          },
        });
        if (!landed || tour.current !== mine) return;
      }
      pick(index);
      await wait(3400);
    }
    if (tour.current !== mine) return;
    pick(null);
    stopTour();
    void view.flyTo(view.fit(trips, pads(view), 4.5));
  }

  // Albums op precies dezelfde plek delen een kaartje.
  const same =
    open === null
      ? []
      : trips.flatMap((trip, index) =>
          Math.hypot(trip.x - trips[open].x, trip.y - trips[open].y) * 24 <= CROWD ? [index] : [],
        );

  const face = (trip: Trip, index: number, pin: Pin | undefined) => (
    <>
      <span className="atlas-needle">{(pin?.members.length ?? 1) > 1 && pin!.members.length}</span>
      <span className="atlas-print">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={trip.cover} alt="" loading="lazy" onLoad={sort} draggable={false} />
        <span>{(pin?.members.length ?? 1) > 1 ? placeOf(pin!, trips) : trip.place}</span>
      </span>
    </>
  );

  return (
    <div
      ref={root}
      className="atlas"
      data-still={still || undefined}
      tabIndex={still ? undefined : 0}
      role={still ? undefined : "region"}
      aria-label={still ? undefined : "Wereldkaart. Schuif met de pijltjes, zoom met plus en min."}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        stopTour();
        pick(null);
      }}
    >
      <Paper sheet={sheet} visited={visited} />
      <svg ref={threads} className="atlas-thread" aria-hidden>
        <path className="thread-shade" />
        <path className="thread-wool" />
        <path className="thread-twist" />
      </svg>
      <div className="atlas-pins">
        {trips.map((trip, index) => {
          const pin = pins.get(index);
          const props = {
            className: "atlas-stick",
            "data-side": pin?.side ?? undefined,
            style: {
              "--tilt": `${(chance(trip.slug, 5) * 5).toFixed(1)}deg`,
              "--i": index,
            } as CSSProperties,
          };
          return (
            <div
              key={trip.slug}
              className="atlas-pin"
              data-head={index % HEADS}
              data-gone={!pin || undefined}
              data-open={open === index || undefined}
            >
              {still ? (
                <span {...props}>{face(trip, index, pin)}</span>
              ) : (
                <button
                  type="button"
                  {...props}
                  tabIndex={pin ? undefined : -1}
                  aria-expanded={open === index}
                  aria-label={
                    (pin?.members.length ?? 1) > 1
                      ? `${pin!.members.length} albums rond ${trip.place}`
                      : `${trip.title}, ${trip.place}`
                  }
                  onClick={() => press(index)}
                >
                  {face(trip, index, pin)}
                </button>
              )}
              {open === index && (
                <TripCard
                  key={trip.slug}
                  trip={trip}
                  others={same.filter((other) => other !== index).map((other) => trips[other])}
                  onOther={(slug) => pick(trips.findIndex((other) => other.slug === slug))}
                  onClose={() => {
                    stopTour();
                    pick(null);
                    root.current?.focus({ preventScroll: true });
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
      <span ref={flyer} className="atlas-plane" hidden>
        {plane}
      </span>
      {!still && (
        <>
          <div
            className="atlas-head"
            data-off-map
            style={{ clipPath: tear("kaart", "bottom", 12, 0, 40) }}
          >
            {children}
            {trips.length > 1 && (
              <button
                type="button"
                className="torn-button"
                onClick={() => (touring ? stopTour() : void fly())}
              >
                {touring ? "Stop de vlucht" : "Vlieg de reis na"}
              </button>
            )}
          </div>
          <div className="atlas-zoom" data-off-map>
            <button type="button" aria-label="Dichterbij" onClick={() => zoom(1.8)}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M12 4v16M4 12h16" />
              </svg>
            </button>
            <button type="button" aria-label="Verder weg" onClick={() => zoom(1 / 1.8)}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M4 12h16" />
              </svg>
            </button>
            <button type="button" aria-label="Alles in beeld" onClick={overview}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
              </svg>
            </button>
          </div>
          {trips.length > 0 && (
            <ul ref={strip} className="atlas-strip" data-off-map aria-label="Alle plekken">
              {trips.map((trip, index) => (
                <li key={trip.slug} data-head={index % HEADS}>
                  <button
                    type="button"
                    aria-current={open === index || undefined}
                    onClick={() => dragged.current || void go(index)}
                  >
                    {trip.title}
                    <small>{trip.when || trip.country || trip.place}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );

  function zoom(factor: number) {
    stopTour();
    map.current!.zoomTo(factor);
  }
  function overview() {
    stopTour();
    pick(null);
    const view = map.current!;
    void view.flyTo(trips.length ? view.fit(trips, pads(view), 4.5) : { ...view.view, k: 0 });
  }
}

/** "Wenen", of "Wenen en 2 andere" als er meer onder één speld zitten. */
function placeOf(pin: Pin, trips: Trip[]) {
  const places = [...new Set(pin.members.map((member) => trips[member].place))];
  if (places.length === 1) return places[0];
  return places.length === 2 ? places.join(" en ") : `${places[0]} en ${places.length - 1} andere`;
}
