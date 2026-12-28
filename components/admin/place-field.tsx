"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Paper } from "@/components/atlas/paper";
import "@/components/atlas/atlas.css";
import { cityCoords } from "@/lib/atlas/cities";
import { MapView } from "@/lib/atlas/map-view";
import { project, unproject } from "@/lib/atlas/projection";
import { getLook } from "@/lib/looks";
import { prefersCalm } from "@/lib/playful";
import type { Album } from "@/lib/types";

export type PlaceValues = Pick<Album, "place" | "lat" | "lng" | "visited_on" | "on_map">;
type Spot = { lat: number; lng: number };
/** Naam, andere schrijfwijze of vliegveldcode, land, breedte, lengte. */
type Known = [name: string, other: string, country: string, lat: number, lng: number];

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
/** Tot op een kilometer; preciezer hoeft niemand te weten waar je stond. */
const coarse = (value: number) => Math.round(value * 100) / 100;

let known: Promise<Known[]> | null = null;
function loadKnown() {
  known ??= fetch("/atlas/plekken.json").then((response) => {
    if (!response.ok) throw new Error(String(response.status));
    return response.json() as Promise<Known[]>;
  });
  // Mislukt het, dan mag het de volgende keer opnieuw.
  known.catch(() => (known = null));
  return known;
}

function find(list: Known[], search: string) {
  const wanted = plain(search.trim());
  if (wanted.length < 2) return [];
  const rank = ([name, other]: Known) => {
    const names = [plain(name), plain(other)];
    if (names.includes(wanted)) return 0;
    if (names.some((item) => item.startsWith(wanted))) return 1;
    return names.some((item) => item.includes(wanted)) ? 2 : 3;
  };
  // De lijst staat al op grootte; bij een gelijke score wint de grootste plaats.
  return list
    .map((item) => ({ item, score: rank(item) }))
    .filter(({ score }) => score < 3)
    .sort((a, b) => a.score - b.score)
    .slice(0, 7)
    .map(({ item }) => item);
}

/** Waar een album op de wereldkaart hangt, en wanneer het was. */
export function PlaceField({
  value,
  look,
  onChange,
}: {
  value: PlaceValues;
  /** Het gekozen thema: een stad hangt vanzelf op de goede plek. */
  look: string | null;
  onChange: (value: PlaceValues) => void;
}) {
  const city =
    look && cityCoords[look] ? { name: getLook(look)!.name, at: cityCoords[look] } : null;
  const own = value.lat != null && value.lng != null;
  const [asked, setAsked] = useState(false);
  const mode = value.on_map === false ? "niet" : own || asked ? "zelf" : "vanzelf";
  const [search, setSearch] = useState("");
  const [list, setList] = useState<Known[] | null>(null);
  const [failed, setFailed] = useState(false);
  const found = list ? find(list, search) : [];

  useEffect(() => {
    if (mode !== "zelf") return;
    let gone = false;
    loadKnown().then(
      (items) => !gone && setList(items),
      () => !gone && setFailed(true),
    );
    return () => {
      gone = true;
    };
  }, [mode]);

  function choose(next: string) {
    setAsked(next === "zelf");
    if (next === "niet") onChange({ ...value, on_map: false });
    else if (next === "vanzelf") {
      onChange({ ...value, on_map: true, place: null, lat: null, lng: null });
    } else {
      onChange({
        ...value,
        on_map: true,
        ...(!own && city && { place: city.name, lat: city.at[0], lng: city.at[1] }),
      });
    }
  }

  function put(spot: Spot, place?: string) {
    onChange({
      ...value,
      on_map: true,
      lat: coarse(spot.lat),
      lng: coarse(spot.lng),
      ...(place !== undefined && { place }),
    });
  }

  return (
    <fieldset className="choices place-field" onChange={(event) => event.stopPropagation()}>
      <legend>Op de kaart</legend>
      <div className="segments">
        {(
          [
            ["vanzelf", city ? city.name : "Vanzelf"],
            ["zelf", "Zelf kiezen"],
            ["niet", "Niet op de kaart"],
          ] as const
        ).map(([id, name]) => (
          <label key={id}>
            <input type="radio" name="place" checked={mode === id} onChange={() => choose(id)} />
            <span>{name}</span>
          </label>
        ))}
      </div>
      {mode === "vanzelf" && (
        <p className="hint">
          {city
            ? `Het speldje zit in ${city.name}, omdat dat het thema is.`
            : "Nog niet op de kaart. Kies een stad als thema, of prik zelf een plek."}
        </p>
      )}
      {mode === "zelf" && (
        <>
          <div className="place-search">
            <input
              type="search"
              value={search}
              placeholder="Zoek een plaats of vliegveld"
              aria-label="Zoek een plaats"
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                if (found[0]) take(found[0]);
              }}
            />
            {found.length > 0 && (
              <ul>
                {found.map((item) => (
                  <li key={item.join()}>
                    <button type="button" onClick={() => take(item)}>
                      {item[0]}
                      <small>{item[2] || item[1]}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {list && search.trim().length > 1 && found.length === 0 && (
              <p className="hint">Niet gevonden. Klik de plek dan aan op de kaart.</p>
            )}
            {failed && <p className="hint">Zoeken lukt nu niet. Klik de plek aan op de kaart.</p>}
          </div>
          <PlaceMap spot={own ? { lat: value.lat!, lng: value.lng! } : null} onPut={put} />
          <label>
            Naam bij het speldje
            <input
              value={value.place ?? ""}
              maxLength={80}
              placeholder="Bijvoorbeeld Texel"
              onChange={(event) => onChange({ ...value, place: event.target.value })}
            />
          </label>
          {!own && <p className="hint">Zonder plek komt het album niet op de kaart.</p>}
        </>
      )}
      {mode !== "niet" && (
        <label className="place-date">
          Wanneer was je er?
          <input
            type="date"
            value={value.visited_on ?? ""}
            onChange={(event) => onChange({ ...value, visited_on: event.target.value || null })}
          />
          <small>
            De draad op de kaart volgt deze datum. Leeg: de dag waarop je het album maakte.
          </small>
        </label>
      )}
    </fieldset>
  );

  function take([name, , , lat, lng]: Known) {
    setSearch("");
    put({ lat, lng }, name);
  }
}

function PlaceMap({ spot, onPut }: { spot: Spot | null; onPut: (spot: Spot) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<SVGGElement>(null);
  const pin = useRef<HTMLSpanElement>(null);
  const map = useRef<MapView>(null);
  const now = useRef(spot);
  /** Zelf aangeklikt: dan hoeft de kaart er niet meer heen. */
  const clicked = useRef(false);

  useLayoutEffect(() => {
    const view = new MapView(
      root.current!,
      ({ x, y, k }) => {
        const [left, top] = [view.width / 2 - x * k, view.height / 2 - y * k];
        sheet.current!.setAttribute("transform", `translate(${left} ${top}) scale(${k})`);
        sheet.current!.style.setProperty("--thin", String(1 / k));
        pin.current!.hidden = !now.current;
        if (!now.current) return;
        const at = view.toScreen(project(now.current.lat, now.current.lng));
        pin.current!.style.transform = `translate(${at.x}px, ${at.y}px)`;
      },
      { calm: prefersCalm() },
    );
    map.current = view;
    view.measure();
    view.listen();
    const start = now.current ?? { lat: 50, lng: 9 };
    view.set({ ...project(start.lat, start.lng), k: now.current ? 6 : 1.6 });
    root.current!.dataset.ready = "";
    const resize = new ResizeObserver(() => {
      view.measure();
      view.set(view.view);
    });
    resize.observe(root.current!);
    return () => {
      resize.disconnect();
      view.destroy();
    };
  }, []);

  useEffect(() => {
    const view = map.current!;
    now.current = spot;
    view.set(view.view);
    if (spot && !clicked.current) {
      void view.flyTo({ ...project(spot.lat, spot.lng), k: Math.max(6, view.view.k) });
    }
    clicked.current = false;
  }, [spot?.lat, spot?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="place-map">
      <div
        ref={root}
        className="atlas"
        tabIndex={0}
        role="application"
        aria-label="Kaart. Schuif met de pijltjes, zoom met plus en min, prik met Enter in het midden."
        onClick={(event) => {
          const view = map.current!;
          if (view.dragged) return;
          const box = root.current!.getBoundingClientRect();
          const at = view.toSheet({ x: event.clientX - box.left, y: event.clientY - box.top });
          clicked.current = true;
          onPut(unproject(at.x, at.y));
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          clicked.current = true;
          onPut(unproject(map.current!.view.x, map.current!.view.y));
        }}
      >
        <Paper sheet={sheet} plain />
        <span ref={pin} className="atlas-pin" data-head="0" hidden>
          <span className="atlas-needle" />
        </span>
      </div>
      <div className="atlas-zoom">
        <button type="button" aria-label="Dichterbij" onClick={() => map.current!.zoomTo(2)}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M12 4v16M4 12h16" />
          </svg>
        </button>
        <button type="button" aria-label="Verder weg" onClick={() => map.current!.zoomTo(0.5)}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M4 12h16" />
          </svg>
        </button>
      </div>
    </div>
  );
}
