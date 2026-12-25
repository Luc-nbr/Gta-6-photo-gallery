"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { photoUrl } from "@/lib/photo";
import { chance, prefersCalm } from "@/lib/playful";
import type { Scene, StoryPhoto } from "@/lib/story";
import { Pic, ratio, Typed, useClock, type StageProps } from "./parts";

const vars = (values: Record<string, string | number>) => values as CSSProperties;
const url = (photo: StoryPhoto, small = false) =>
  `url("${photoUrl(small ? photo.thumb_path : photo.large_path)}")`;
const at = (index: number, count: number) =>
  index < 0 ? "begin" : index >= count ? "end" : "scene";

/** Een vak waarin een foto altijd past, hoe hoog of breed het ook is. */
function Slot({
  photo,
  className = "",
  children,
}: {
  photo: StoryPhoto;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`slot ${className}`} style={ratio(photo)}>
      <div className="fill">{children}</div>
    </div>
  );
}

function Words({ scene, typed = false }: { scene: Scene; typed?: boolean }) {
  return (
    <>
      {scene.heading && <h2 data-long={scene.heading.length > 34 || undefined}>{scene.heading}</h2>}
      {scene.body && <p>{typed ? <Typed text={scene.body} /> : scene.body}</p>}
    </>
  );
}

const hasText = (scene: Scene) => Boolean(scene.heading || scene.body);

/* ----------------------------------------------------------------- museum */

const VISITORS = [
  "M50 58a16 16 0 1 1 .1 0ZM28 62q22-16 44 0l7 58H70l-3 80H54l-4-70-4 70H33l-3-80H21Z",
  "M50 57a15 15 0 1 1 .1 0ZM31 60q19-14 38 0l5 40 9 44H67l-2 56H53v-50h-6v50H35l-2-56H17l9-44Z",
];

function Museum({ story, index }: StageProps) {
  const count = story.scenes.length;
  return (
    <>
      <div className="mu-wall" style={vars({ "--i": index })}>
        <div className="mu-room mu-text" style={vars({ "--at": -1 })}>
          <h1>{story.title}</h1>
          <p>{story.intro}</p>
        </div>
        {story.scenes.map((scene, i) =>
          Math.abs(i - index) > 1 ? null : (
            <div key={scene.photo.id} className="mu-room split" style={vars({ "--at": i })}>
              <Slot photo={scene.photo}>
                <Pic photo={scene.photo} />
              </Slot>
              {hasText(scene) && (
                <div className="mu-label words">
                  <Words scene={scene} />
                </div>
              )}
            </div>
          ),
        )}
        <div className="mu-room mu-text" style={vars({ "--at": count })}>
          <h1>Uitgang</h1>
          <p>Via de museumwinkel, natuurlijk.</p>
        </div>
      </div>
      {VISITORS.map((shape, who) => (
        <svg key={who} className="mu-people" data-who={who} viewBox="0 22 100 180">
          <g>
            <path d={shape} />
          </g>
        </svg>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------- doka */

function Doka({ story, index }: StageProps) {
  const scene = story.scenes[index];
  const dried = story.scenes.slice(Math.max(0, index - 6), Math.max(0, index));
  return (
    <>
      <div className="dk-line">
        {dried.map((item) => (
          <span key={item.photo.id} style={{ rotate: `${chance(item.photo.id, 2) * 5}deg` }}>
            <Pic photo={item.photo} small />
          </span>
        ))}
      </div>
      {scene ? (
        <div className="dk-table split" key={index}>
          <Slot photo={scene.photo} className="dk-tray">
            <Pic photo={scene.photo} />
          </Slot>
          {hasText(scene) && (
            <div className="dk-tape words">
              <Words scene={scene} />
            </div>
          )}
        </div>
      ) : (
        <div className="dk-title">
          <h1>{index < 0 ? story.title : "Alles hangt te drogen"}</h1>
          {index < 0 && <p>{story.intro}</p>}
        </div>
      )}
      <div className="dk-red" />
    </>
  );
}

/* ---------------------------------------------------------------- vertrek */

const FLAPS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** Letters op klepjes die doorratelen tot ze goed staan. */
function Flaps({ text }: { text: string }) {
  const [tick, setTick] = useState(0);
  const target = text.toUpperCase();
  const last = target.length + 9;
  useEffect(() => {
    if (prefersCalm()) {
      const now = setTimeout(setTick, 0, last);
      return () => clearTimeout(now);
    }
    const timer = setInterval(() => setTick((value) => Math.min(last, value + 1)), 55);
    return () => clearInterval(timer);
  }, [last]);
  let position = 0;
  return target.split(" ").map((word, w) => (
    <span key={w} className="vt-word">
      {[...word].map((letter, i) => {
        const place = position++;
        const done = tick >= place + 9 || !/[A-Z0-9]/.test(letter);
        return <i key={i}>{done ? letter : FLAPS[(tick * 7 + place * 11) % FLAPS.length]}</i>;
      })}
    </span>
  ));
}

function Vertrek({ story, index }: StageProps) {
  const clock = useClock(false);
  const count = story.scenes.length;
  const scene = story.scenes[index];
  return (
    <div className="vt-board" data-at={at(index, count)}>
      <div className="vt-top">
        <b>{index < count ? "Vertrek" : "Aangekomen"}</b>
        <span>{clock}</span>
      </div>
      {scene ? (
        <div className="split" key={index}>
          <Slot photo={scene.photo}>
            <div className="vt-tiles">
              {Array.from({ length: 54 }, (_, i) => {
                const column = i % 9;
                const row = Math.floor(i / 9);
                return (
                  <i
                    key={i}
                    style={{
                      backgroundImage: url(scene.photo),
                      backgroundPosition: `${(column / 8) * 100}% ${(row / 5) * 100}%`,
                      animationDelay: `${(column + row * 1.5) * 60 + chance(scene.photo.id, i) * 90}ms`,
                    }}
                  />
                );
              })}
            </div>
          </Slot>
          <div className="words">
            <span className="vt-track">Spoor {index + 1}</span>
            {scene.heading && (
              <h2 data-long={scene.heading.length > 34 || undefined}>
                <Flaps text={scene.heading} />
              </h2>
            )}
            {scene.body && <p>{scene.body}</p>}
          </div>
        </div>
      ) : (
        <div className="vt-title" key={index}>
          <h1>
            <Flaps text={index < 0 ? story.title : "Eindpunt van deze trein"} />
          </h1>
          {index < 0 && <p>{story.intro}</p>}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ krant */

function Krant({ story, index }: StageProps) {
  const count = story.scenes.length;
  const [today, setToday] = useState("");
  useEffect(() => {
    const timer = setTimeout(() =>
      setToday(
        new Date().toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" }),
      ),
    );
    return () => clearTimeout(timer);
  }, []);
  return Array.from({ length: Math.min(3, index + 2) }, (_, depth) => {
    const i = index - depth;
    const scene = story.scenes[i];
    const id = scene?.photo.id ?? story.title;
    return (
      <article
        key={i}
        className="kr-page"
        style={{ zIndex: i + 2, rotate: `${chance(id, 8) * (depth ? 7 : 1.2)}deg` }}
      >
        <header>
          <b>De Leonida Koerier</b>
          <span>{today}</span>
          <span>Nr. {i + 2}</span>
        </header>
        {scene ? (
          <div className="kr-news">
            {scene.heading && <h2>{scene.heading}</h2>}
            <div className="split">
              <Slot photo={scene.photo}>
                <Pic photo={scene.photo} />
                {depth === 0 && (
                  <i className="kr-loupe" style={{ backgroundImage: url(scene.photo) }} />
                )}
              </Slot>
              {scene.body && <p className="words">{scene.body}</p>}
            </div>
          </div>
        ) : (
          <div className="kr-front">
            <h1>{i < 0 ? story.title : `Dat was alles, zegt redactie`}</h1>
            <p>{i < count ? story.intro : "De drukpers staat stil tot het volgende verhaal."}</p>
          </div>
        )}
      </article>
    );
  });
}

/* ----------------------------------------------------------------- puzzel */

const TAB = "c 10 -2 14 -6 10 -14 c -6 -14 26 -14 20 0 c -4 8 0 12 10 14";

/** Eén rand van een puzzelstukje van 100 breed: recht, of met een lipje in of uit. */
function edge(kind: number, turn: number) {
  if (!kind) return ["l 100 0", "l 0 100", "l -100 0", "l 0 -100"][turn];
  const numbers = `l 30 0 ${TAB} l 30 0`;
  return numbers.replace(/(-?\d+) (-?\d+)/g, (_, a: string, b: string) => {
    let [x, y] = [Number(a), Number(b) * kind];
    for (let t = 0; t < turn; t++) [x, y] = [-y, x];
    return `${x} ${y}`;
  });
}

function Puzzle({ photo }: { photo: StoryPhoto }) {
  const id = useId();
  const wide = photo.width >= photo.height;
  const [columns, rows] = wide ? [6, 4] : [4, 6];
  const side = (x: number, y: number, salt: number) =>
    chance(`${photo.id}${x},${y}`, salt) > 0 ? 1 : -1;
  return (
    <svg viewBox={`0 0 ${columns * 100} ${rows * 100}`} preserveAspectRatio="none">
      {Array.from({ length: columns * rows }, (_, i) => {
        const x = i % columns;
        const y = Math.floor(i / columns);
        const path = [
          `M ${x * 100} ${y * 100}`,
          edge(y ? side(x, y, 1) : 0, 0),
          edge(x < columns - 1 ? side(x + 1, y, 2) : 0, 1),
          edge(y < rows - 1 ? -side(x, y + 1, 1) : 0, 2),
          edge(x ? -side(x, y, 2) : 0, 3),
          "z",
        ].join(" ");
        const salt = i + 20;
        return (
          <g
            key={i}
            className="pz-piece"
            style={vars({
              "--x": `${chance(photo.id, salt) * 420}px`,
              "--y": `${chance(photo.id, salt + 50) * 380}px`,
              "--r": `${chance(photo.id, salt + 90) * 200}deg`,
              animationDelay: `${(1 + chance(photo.id, salt + 130)) * 0.75}s`,
              transformOrigin: `${x * 100 + 50}px ${y * 100 + 50}px`,
            })}
          >
            <clipPath id={`${id}${i}`}>
              <path d={path} />
            </clipPath>
            <image
              href={photoUrl(photo.large_path)}
              width={columns * 100}
              height={rows * 100}
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${id}${i})`}
            />
            <path d={path} />
          </g>
        );
      })}
    </svg>
  );
}

function Puzzel({ story, index }: StageProps) {
  const scene = story.scenes[index];
  const cover = story.scenes[0].photo;
  return scene ? (
    <div className="pz-table split" key={index}>
      <Slot photo={scene.photo}>
        <Puzzle photo={scene.photo} />
      </Slot>
      <svg className="pz-paw" viewBox="0 0 120 260">
        <path fill="#3a3532" d="M26 260V92C10 70 14 22 60 20s50 50 34 72v168Z" />
        <path
          fill="#e59aa0"
          d="M44 82q16-22 32 0 4 14-16 14T44 82ZM30 58a8 11 0 1 1 .1 0ZM50 42a8 11 0 1 1 .1 0ZM72 42a8 11 0 1 1 .1 0ZM91 58a8 11 0 1 1 .1 0Z"
        />
      </svg>
      {hasText(scene) && (
        <div className="pz-note words">
          <Words scene={scene} />
        </div>
      )}
    </div>
  ) : (
    <div className="pz-box" key={index}>
      <Pic photo={index < 0 ? cover : story.scenes[story.scenes.length - 1].photo} />
      <div>
        <h1>{index < 0 ? story.title : "Geen stukje kwijt"}</h1>
        {index < 0 && <p>{story.intro}</p>}
      </div>
      <b>{story.scenes.length * 24} stukjes</b>
    </div>
  );
}

/* ---------------------------------------------------------------- gokkast */

function Gokkast({ story, index }: StageProps) {
  const count = story.scenes.length;
  const scene = story.scenes[index];
  const shown = scene ?? story.scenes[index < 0 ? 0 : count - 1];
  return (
    <div className="gk-machine" data-at={at(index, count)}>
      <div className="gk-top">
        <h1>{index < count ? story.title : "Jackpot"}</h1>
      </div>
      <div className="gk-window">
        <Slot photo={shown.photo}>
          <div className="gk-reels" key={index}>
            {[0, 1, 2].map((reel) => (
              <div key={reel}>
                <div
                  className="gk-strip"
                  style={vars({ "--n": 9, animationDuration: `${1.3 + reel * 0.55}s` })}
                >
                  {Array.from({ length: 9 }, (_, i) => {
                    const last = i === 8;
                    const photo = last
                      ? shown.photo
                      : story.scenes[(i * 3 + reel + Math.max(0, index)) % count].photo;
                    return (
                      <i
                        key={i}
                        style={{
                          backgroundImage: url(photo, !last),
                          backgroundPosition: `${reel * 50}% 0`,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Slot>
        <span className="gk-lever" key={`lever${index}`} />
        {index >= 0 && (
          <div className="gk-coins" key={`coins${index}`}>
            {Array.from({ length: 14 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: `${48 + chance("munt", i) * 46}%`,
                  animationDelay: `${2.5 + (1 + chance("munt", i + 40)) * 0.6}s`,
                }}
              />
            ))}
          </div>
        )}
      </div>
      <div className="gk-pay words" key={`text${index}`}>
        {scene ? (
          <Words scene={scene} />
        ) : (
          <p>{index < 0 ? story.intro : "Het huis wint. Meestal."}</p>
        )}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- ruimte */

function Ruimte({ story, index }: StageProps) {
  const count = story.scenes.length;
  const scene = story.scenes[index];
  return (
    <div className="ru-hull split" data-at={at(index, count)}>
      <div className="ru-port slot" style={scene ? ratio(scene.photo) : vars({ "--ratio": 2 })}>
        <div className="fill">
          <div className="ru-stars" />
          <div className="ru-planet" />
          {scene && <Pic key={index} photo={scene.photo} />}
          <div className="ru-hatch" key={`hatch${index}`} data-side="up" />
          <div className="ru-hatch" key={`hatch2${index}`} data-side="down" />
        </div>
      </div>
      <svg className="ru-pen" viewBox="0 0 130 16">
        <path fill="#2b2620" d="M22 1H112V15H22Z" />
        <path fill="#d9b25c" d="M0 8L22 1V15ZM112 3h14v10h-14Z" />
        <path fill="#b8431c" d="M34 1h12v14H34Z" />
      </svg>
      <div className="ru-desk">
        <div className="ru-dials">
          <i style={vars({ "--turn": `${-120 + (240 * (index + 1)) / (count + 1)}deg` })} />
          <i style={vars({ "--turn": `${40 - index * 37}deg` })} />
          <b>
            {scene ? `T+${String(index + 1).padStart(3, "0")}` : index < 0 ? "T−010" : "Geland"}
          </b>
        </div>
        <div className="ru-log words" key={`log${index}`}>
          {scene ? (
            <Words scene={scene} typed />
          ) : (
            <>
              <h1>{index < 0 ? story.title : "Terug op aarde"}</h1>
              {index < 0 && <p>{story.intro}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- schatkaart */

function Schatkaart({ story, index }: StageProps) {
  const count = story.scenes.length;
  const scene = story.scenes[index];
  const spots = story.scenes.map((item, i) => ({
    x: 60 + (880 * (i + 0.5)) / count,
    y: 50 + chance(item.photo.id, 7) * 26,
  }));
  const route = spots
    .map(({ x, y }, i) =>
      i ? `S ${x - 300 / count} ${y + 30 * (i % 2 ? 1 : -1)} ${x} ${y}` : `M ${x} ${y}`,
    )
    .join(" ");
  const ship = spots[Math.max(0, Math.min(count - 1, index))];
  return (
    <div className="sk-scroll" data-open={index >= 0 || undefined}>
      <div className="sk-paper">
        {scene ? (
          <div className="split" key={index}>
            {hasText(scene) && (
              <div className="words">
                <Words scene={scene} />
              </div>
            )}
            <Slot photo={scene.photo}>
              <Pic photo={scene.photo} />
            </Slot>
          </div>
        ) : (
          <div className="sk-title" key={index}>
            <h1>{index < 0 ? story.title : "Hier ligt de schat"}</h1>
            {index < 0 && <p>{story.intro}</p>}
          </div>
        )}
        <svg className="sk-route" viewBox="0 0 1000 100">
          <path d={route} />
          {spots.map((spot, i) =>
            i === count - 1 ? (
              <path
                key={i}
                className="sk-x"
                d={`M${spot.x - 13} ${spot.y - 13}l26 26m0 -26l-26 26`}
              />
            ) : (
              <circle key={i} cx={spot.x} cy={spot.y} r="6" data-done={i <= index || undefined} />
            ),
          )}
          <g style={{ transform: `translate(${ship.x}px, ${ship.y - 12}px)` }}>
            <path className="sk-ship" d="M-26 0H26L16 14H-16ZM-1 -4V-38L22 -8ZM-5 -4V-30L-22 -8Z" />
          </g>
        </svg>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- western */

function Western({ story, index }: StageProps) {
  const count = story.scenes.length;
  const scene = story.scenes[index];
  return (
    <>
      {story.scenes.slice(0, Math.max(0, index + 1)).map((item, i) => (
        <i
          key={item.photo.id}
          className="we-hole"
          style={{
            left: `${i % 2 ? 90 + chance(item.photo.id, 3) * 7 : 10 + chance(item.photo.id, 3) * 7}%`,
            top: `${46 + chance(item.photo.id, 4) * 38}%`,
          }}
        />
      ))}
      {scene && (
        <div
          className="we-poster"
          key={index}
          style={{ rotate: `${chance(scene.photo.id, 1) * 2}deg` }}
        >
          <b>Gezocht</b>
          <div className="split">
            <Slot photo={scene.photo}>
              <Pic photo={scene.photo} />
            </Slot>
            {hasText(scene) && (
              <div className="words">
                <Words scene={scene} />
              </div>
            )}
          </div>
          <span>Beloning ${(index + 1) * 5}.000</span>
        </div>
      )}
      {scene && (
        <svg className="we-weed" viewBox="0 0 100 100">
          <path d="M50 6C90 8 96 60 70 84S10 84 8 48 34 4 60 14 90 62 60 78 18 60 28 36 74 30 72 56 40 70 40 50M14 30Q60 50 88 40M30 88Q50 40 44 8M10 60Q50 74 92 66M66 92Q80 50 62 10" />
        </svg>
      )}
      <div className="we-door" data-side="left" />
      <div className="we-door" data-side="right" />
      {!scene && (
        <div className="we-sign" key={index}>
          <h1>{index < 0 ? story.title : "De zon gaat onder"}</h1>
          {index < count && <p>{story.intro}</p>}
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ vinyl */

function Vinyl({ story, index }: StageProps) {
  const count = story.scenes.length;
  const scene = story.scenes[index];
  const cover = (scene ?? story.scenes[index < 0 ? 0 : count - 1]).photo;
  const half = Math.ceil(count / 2);
  return (
    <div className="vi-room split" data-at={at(index, count)}>
      <svg className="vi-rainbow" viewBox="0 0 1200 700" preserveAspectRatio="xMinYMax slice">
        {["#8a2f1b", "#d3562a", "#ee9a35"].map((color, i) => (
          <circle key={color} cy="700" r={440 + i * 58} stroke={color} />
        ))}
      </svg>
      <Slot photo={cover} className="vi-set">
        <div className="vi-record" key={`r${index}`}>
          <i style={{ backgroundImage: url(cover, true) }} />
        </div>
        <div className="vi-sleeve" key={`s${index}`}>
          <Pic photo={cover} />
        </div>
      </Slot>
      <div className="vi-text words" key={index}>
        {scene ? (
          <>
            <b>
              {index < half ? "A" : "B"}
              {index < half ? index + 1 : index - half + 1}
            </b>
            <Words scene={scene} />
          </>
        ) : (
          <>
            <h1>{index < 0 ? story.title : "Tik, tik, tik"}</h1>
            <p>{index < 0 ? story.intro : "De naald is bij het midden."}</p>
          </>
        )}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- kijkdoos */

function Kijkdoos({ story, index }: StageProps) {
  const count = story.scenes.length;
  const scene = story.scenes[index];
  const photo = (scene ?? story.scenes[index < 0 ? 0 : count - 1]).photo;
  const box = useRef<HTMLDivElement>(null);
  function look(event: PointerEvent) {
    const x = event.clientX / window.innerWidth - 0.5;
    const y = event.clientY / window.innerHeight - 0.5;
    box.current?.style.setProperty("--look-x", `${x * 16}deg`);
    box.current?.style.setProperty("--look-y", `${y * -9}deg`);
  }
  return (
    <div className="kd-table" data-at={at(index, count)} ref={box} onPointerMove={look}>
      <Slot photo={photo}>
        <div className="kd-box" key={index}>
          <div className="kd-back">
            <Pic photo={photo} />
          </div>
          <i data-wall="left" />
          <i data-wall="right" />
          <i data-wall="top" />
          <i data-wall="floor" />
          <svg className="kd-cut" data-layer="sun" viewBox="0 0 100 160">
            <path d="M50 0V90" fill="none" stroke="#fff" strokeWidth="1" />
            <circle cx="50" cy="118" r="28" fill="#f2b632" />
          </svg>
          <svg className="kd-cut" data-layer="palm" viewBox="0 0 120 200">
            <path
              fill="#2f6b45"
              d="M58 70C30 40 12 52 2 76 24 62 40 66 56 76 34 78 22 94 22 116 34 94 48 86 60 82 70 88 86 96 92 120 98 92 84 78 66 74 86 66 102 70 118 84 110 54 86 46 64 68 66 48 54 30 34 28 48 40 56 54 58 70Z"
            />
            <path fill="#8a5a33" d="M56 78q10 60 -4 122h22q6 -62 -10 -122Z" />
          </svg>
          <svg className="kd-cut" data-layer="car" viewBox="0 0 200 90">
            <path
              fill="#d9422f"
              d="M4 66V44q30 -10 46 -12 22 -26 56 -26 30 0 44 26 34 2 46 14v20Z"
            />
            <path fill="#cfe7ee" d="M64 32q14 -16 34 -17v17ZM106 15q22 0 32 17h-32Z" />
            <circle cx="50" cy="68" r="17" fill="#222" />
            <circle cx="152" cy="68" r="17" fill="#222" />
          </svg>
        </div>
      </Slot>
      <div className="kd-lid" />
      <div className="kd-flap words" key={`t${index}`}>
        {scene ? (
          <Words scene={scene} />
        ) : (
          <>
            <h1>{index < 0 ? story.title : "Deksel dicht"}</h1>
            {index < 0 && <p>{story.intro}</p>}
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- billboard */

function Billboard({ story, index }: StageProps) {
  const count = story.scenes.length;
  const scene = story.scenes[index];
  const now = (scene ?? story.scenes[index < 0 ? 0 : count - 1]).photo;
  const before = story.scenes[Math.max(0, Math.min(count - 1, index - 1))].photo;
  const slats = 16;
  return (
    <>
      <svg className="bb-sky" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMin slice">
        {[60, 150].map((y) => (
          <g key={y}>
            <path fill="#fff8e6" d={`M0 ${y}q4-28 36-24 16-32 52-18 34-10 42 20 30-2 32 22Z`} />
          </g>
        ))}
      </svg>
      <div className="bb-road">
        {[0, 1, 2, 3].map((car) => (
          <i key={car} data-car={car} />
        ))}
      </div>
      <div className="bb-scene split" data-at={at(index, count)}>
        <Slot photo={now} className="bb-panel">
          <div className="bb-slats" key={index}>
            {Array.from({ length: slats }, (_, i) => (
              <span key={i} style={{ animationDelay: `${0.3 + i * 0.045}s` }}>
                {[before, now].map((photo, face) => (
                  <i
                    key={face}
                    style={{
                      backgroundImage: url(photo),
                      backgroundPosition: `${(i / (slats - 1)) * 100}% 50%`,
                    }}
                  />
                ))}
              </span>
            ))}
          </div>
        </Slot>
        <div className="bb-sign words" key={`t${index}`}>
          {scene ? (
            <>
              <b>Afrit {index + 1}</b>
              <Words scene={scene} />
            </>
          ) : (
            <>
              <h1>{index < 0 ? story.title : "Einde snelweg"}</h1>
              {index < 0 && <p>{story.intro}</p>}
            </>
          )}
        </div>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- veiling */

function Bid({ to }: { to: number }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => setStep((value) => Math.min(6, value + (prefersCalm() ? 6 : 1))),
      520,
    );
    return () => clearInterval(timer);
  }, []);
  const price = Math.round((to * (0.4 + step * 0.1)) / 500) * 500;
  return (
    <>
      <strong>€ {price.toLocaleString("nl-NL")}</strong>
      {step >= 6 && <em>Verkocht</em>}
    </>
  );
}

function Veiling({ story, index }: StageProps) {
  const scene = story.scenes[index];
  const total = story.scenes.length;
  return (
    <>
      {scene ? (
        <div className="ve-room split" key={index}>
          <Slot photo={scene.photo} className="ve-easel">
            <Pic photo={scene.photo} />
          </Slot>
          <div className="ve-bid">
            <span>Kavel {index + 1}</span>
            <Bid to={20000 + Math.round((1 + chance(scene.photo.id, 9)) * 40) * 1000} />
            <svg className="ve-man" viewBox="0 0 150 190">
              <path fill="#14130a" d="M38 190V96q0-30 36-30t36 30v94Z" />
              <circle cx="74" cy="36" r="24" fill="#d9a77c" />
              <path fill="#3b2415" d="M49 34Q50 8 76 10t24 24Q88 20 68 24 54 24 49 34Z" />
              <path fill="#f7ecc9" d="M62 66h24L74 96Z" />
              <path fill="#b3202b" d="M74 72l-12-6v13ZM74 72l12-6v13Z" />
              <g className="ve-arm">
                <path stroke="#14130a" strokeWidth="17" strokeLinecap="round" d="M96 86L122 122" />
                <path stroke="#8a5a2a" strokeWidth="6" d="M118 128L144 108" />
                <path fill="#8a5a2a" d="M128 94l12-9 20 26-12 9Z" />
              </g>
              <path fill="#6a4322" d="M10 138H140V152H10ZM22 152H128V190H22Z" />
            </svg>
          </div>
          {hasText(scene) && (
            <div className="words">
              <Words scene={scene} />
            </div>
          )}
        </div>
      ) : (
        <div className="ve-title">
          <h1>{index < 0 ? story.title : "Alles onder de hamer"}</h1>
          <p>{index < 0 ? story.intro : `${total} kavels, allemaal verkocht.`}</p>
        </div>
      )}
      <div className="ve-crowd" key={`crowd${index}`}>
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} data-bids={(scene && (i * 5 + index) % 3 === 0) || undefined}>
            <b style={{ animationDelay: `${0.5 + ((i * 7 + index) % 6) * 0.5}s` }}>
              {((i * 37 + index * 13) % 89) + 10}
            </b>
          </i>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------- restaurant */

function Restaurant({ story, index }: StageProps) {
  const count = story.scenes.length;
  const scene = story.scenes[index];
  if (scene) {
    return (
      <div className="re-table split" key={index}>
        <Slot photo={scene.photo} className="re-plate">
          <Pic photo={scene.photo} />
          <svg className="re-fork" viewBox="0 0 40 300" preserveAspectRatio="none">
            <path d="M6 0V70Q6 92 16 96L14 292Q20 300 26 292L24 96Q34 92 34 70V0H29V66H23V0H17V66H11V0Z" />
          </svg>
          <svg className="re-knife" viewBox="0 0 40 300" preserveAspectRatio="none">
            <path d="M14 0Q32 40 30 140H24L26 292Q20 300 14 292Z" />
          </svg>
          <svg className="re-steam" viewBox="0 0 200 160" preserveAspectRatio="none">
            {[50, 100, 150].map((x) => (
              <path key={x} d={`M${x} 158q-26-26 0-52t0-52 0-52`} />
            ))}
          </svg>
          <svg className="re-dome" viewBox="0 0 200 116" preserveAspectRatio="none">
            <circle cx="100" cy="9" r="8" />
            <path d="M4 106V62C4 28 42 16 100 16S196 28 196 62V106Z" />
            <path className="re-shine" d="M22 88C20 50 38 36 72 29" />
            <rect y="104" width="200" height="12" rx="6" />
          </svg>
        </Slot>
        {hasText(scene) && (
          <div className="re-menu words">
            <span>
              {index === 0 ? "Vooraf" : index === count - 1 ? "Nagerecht" : `Gang ${index + 1}`}
            </span>
            <Words scene={scene} />
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="re-card words" data-bill={index >= count || undefined} key={index}>
      <h1>{index < 0 ? story.title : "De rekening"}</h1>
      {index < 0 ? (
        <p>{story.intro}</p>
      ) : (
        <ul>
          {story.scenes.map((item, i) => (
            <li key={item.photo.id}>
              <span>{item.heading || `Gang ${i + 1}`}</span>
              <span>{(12 + Math.round((1 + chance(item.photo.id, 3)) * 14)) * 1},50</span>
            </li>
          ))}
          <li>
            <span>Van het huis</span>
            <span>0,00</span>
          </li>
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------- lift */

function Lift({ story, index }: StageProps) {
  const count = story.scenes.length;
  const scene = story.scenes[index];
  const turn = -80 + (160 * (index + 1)) / (count + 1);
  return (
    <div className="li-hall split" data-at={at(index, count)}>
      <div className="li-shaft">
        <svg className="li-dial" viewBox="0 0 200 104">
          <path d="M8 100A92 92 0 0 1 192 100Z" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d="M100 16V28" transform={`rotate(${-80 + i * 20} 100 100)`} />
          ))}
          <path
            className="li-needle"
            d="M97 100L100 24L103 100Z"
            style={{ rotate: `${turn}deg` }}
          />
        </svg>
        <div className="li-frame">
          <div className="li-inside" key={index}>
            {scene ? (
              <>
                <Pic photo={scene.photo} small />
                <Pic photo={scene.photo} />
              </>
            ) : null}
          </div>
          <i key={`l${index}`} data-side="left" />
          <i key={`r${index}`} data-side="right" />
        </div>
      </div>
      <div className="li-panel" key={`p${index}`}>
        <b>{scene ? index + 1 : index < 0 ? "BG" : "Dak"}</b>
        <div className="words">
          {scene ? (
            <Words scene={scene} />
          ) : (
            <>
              <h1>{index < 0 ? story.title : "Bovenste verdieping"}</h1>
              {index < 0 && <p>{story.intro}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- computer */

function Window({
  title,
  className = "",
  style,
  children,
}: {
  title: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div className={`co-window ${className}`} style={style}>
      <div className="co-title">
        <span>{title}</span>
        <i>_</i>
        <i>×</i>
      </div>
      {children}
    </div>
  );
}

function Computer({ story, index }: StageProps) {
  const clock = useClock(false);
  const count = story.scenes.length;
  const scene = story.scenes[index];
  return (
    <>
      <div className="co-icons">
        {["Mijn foto’s", "Verhalen", "Prullenbak"].map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      {story.scenes.slice(0, index + 1).map((item, i) =>
        i < index - 3 ? null : (
          <Window
            key={item.photo.id}
            className="co-photo"
            title={`foto${String(i + 1).padStart(2, "0")}.bmp`}
            style={vars({ "--step": i % 4, "--back": index - i, ...ratio(item.photo) })}
          >
            <Pic photo={item.photo} small={i !== index} />
          </Window>
        ),
      )}
      {scene && hasText(scene) && (
        <Window key={`t${index}`} className="co-note" title="verhaal.txt">
          <div className="words">
            <Words scene={scene} typed />
          </div>
        </Window>
      )}
      {!scene && (
        <Window
          key={`d${index}`}
          className="co-dialog"
          title={index < 0 ? "Installatie" : "Bericht"}
        >
          <div className="words">
            <h1>{index < 0 ? story.title : "Het verhaal is uit"}</h1>
            <p>
              {index < 0
                ? story.intro
                : "U kunt de computer nu veilig uitzetten. Of het verhaal opnieuw starten."}
            </p>
            <div className="co-load">
              <i />
            </div>
          </div>
        </Window>
      )}
      {scene && (
        <svg className="co-mouse" key={`m${index}`} viewBox="0 0 16 24">
          <path d="M1 1V18L5 14 8 21 11 20 8 13H14Z" />
        </svg>
      )}
      <div className="co-bar">
        <b>Menu</b>
        <span>{index < count ? story.title : "Klaar"}</span>
        <time>{clock}</time>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- zaklamp */

function Zaklamp({ story, index }: StageProps) {
  const scene = story.scenes[index];
  const room = useRef<HTMLDivElement>(null);
  function shine(event: PointerEvent) {
    const area = room.current;
    if (!area || event.pointerType !== "mouse") return;
    const box = area.getBoundingClientRect();
    area.dataset.held = "";
    area.style.setProperty("--lx", `${event.clientX - box.left}px`);
    area.style.setProperty("--ly", `${event.clientY - box.top}px`);
  }
  return (
    <div className="za-room" ref={room} onPointerMove={shine}>
      {scene ? (
        <div className="za-photo" key={index}>
          <Pic photo={scene.photo} />
          <Pic photo={scene.photo} />
        </div>
      ) : (
        <div className="za-door">
          <h1>{index < 0 ? story.title : "De batterij is leeg"}</h1>
          {index < 0 && <p>{story.intro}</p>}
        </div>
      )}
      <div className="za-dark" key={`d${index}`} />
      {[0, 1, 2].map((pair) => (
        <span key={pair} className="za-eyes" data-pair={pair}>
          <i />
          <i />
        </span>
      ))}
      {scene && hasText(scene) && (
        <div className="za-text words" key={`t${index}`}>
          <Words scene={scene} />
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- graffiti */

function Graffiti({ story, index }: StageProps) {
  const id = useId();
  const scene = story.scenes[index];
  if (!scene) {
    return (
      <div className="gr-title" key={index}>
        <h1>{index < 0 ? story.title : "Rennen!"}</h1>
        {index < 0 && <p>{story.intro}</p>}
      </div>
    );
  }
  const { photo } = scene;
  const width = 1000;
  const height = Math.round(width / (ratio(photo) as Record<string, number>)["--ratio"]);
  const strokes = 7;
  const gap = height / strokes;
  const path = Array.from({ length: strokes + 1 }, (_, i) => {
    const y = gap * i;
    return `${i ? "L" : "M"} ${i % 2 ? width - 30 : 30} ${y}`;
  }).join(" ");
  return (
    <div className="gr-wall split" key={index}>
      <Slot photo={photo}>
        <svg viewBox={`-30 -30 ${width + 60} ${height + 130}`}>
          <defs>
            <filter id={`${id}f`} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence baseFrequency="0.035" numOctaves="3" seed={index + 3} />
              <feDisplacementMap in="SourceGraphic" scale="46" />
            </filter>
            <mask
              id={`${id}m`}
              maskUnits="userSpaceOnUse"
              x="-30"
              y="-30"
              width={width + 60}
              height={height + 130}
            >
              <g filter={`url(#${id}f)`}>
                <path
                  className="gr-spray"
                  pathLength={1}
                  d={path}
                  stroke="#fff"
                  strokeWidth={gap * 1.55}
                  fill="none"
                  strokeLinejoin="round"
                />
              </g>
              {[0, 1, 2, 3, 4].map((drip) => (
                <rect
                  key={drip}
                  className="gr-drip"
                  x={120 + drip * 180 + chance(photo.id, drip) * 60}
                  y={height - 40}
                  width="11"
                  height={70 + (1 + chance(photo.id, drip + 9)) * 30}
                  rx="5"
                  fill="#fff"
                />
              ))}
            </mask>
          </defs>
          <image
            href={photoUrl(photo.large_path)}
            width={width}
            height={height + 100}
            preserveAspectRatio="xMidYMid slice"
            mask={`url(#${id}m)`}
          />
          <g className="gr-can">
            <g>
              <animateMotion dur="2.1s" path={path} fill="freeze" />
              <path fill="#e8e4da" d="M14 34H94V190H14Z" />
              <path fill="#9be15d" d="M14 74H94V150H14Z" />
              <path fill="#77726a" d="M24 14H84L94 34H14Z" />
              <path fill="#26221f" d="M38-12H66V14H38Z" />
            </g>
          </g>
        </svg>
      </Slot>
      {hasText(scene) && (
        <div className="gr-text words">
          <Words scene={scene} />
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- sneeuwbol */

function Sneeuwbol({ story, index }: StageProps) {
  const count = story.scenes.length;
  const scene = story.scenes[index];
  const photo = (scene ?? story.scenes[index < 0 ? 0 : count - 1]).photo;
  return (
    <div className="sn-sill split" data-at={at(index, count)}>
      <div className="sn-globe" key={index}>
        <div className="sn-glass" style={ratio(photo)}>
          <Pic photo={photo} />
          {Array.from({ length: 46 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${50 + chance("sneeuw", i) * 50}%`,
                width: 5 + (i % 4) * 2,
                animationDuration: `${3.4 + (1 + chance("sneeuw", i + 60)) * 2.6}s`,
                animationDelay: `${-(1 + chance("sneeuw", i + 120)) * 3}s`,
              }}
            />
          ))}
        </div>
        <div className="sn-base">
          <span>{index < 0 ? "Leonida" : scene ? `Nr. ${index + 1}` : "Souvenir"}</span>
        </div>
      </div>
      <div className="sn-text words" key={`t${index}`}>
        {scene ? (
          <Words scene={scene} />
        ) : (
          <>
            <h1>{index < 0 ? story.title : "De sneeuw is gaan liggen"}</h1>
            {index < 0 && <p>{story.intro}</p>}
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- fotohokje */

function Fotohokje({ story, index }: StageProps) {
  const count = story.scenes.length;
  const scene = story.scenes[index];
  return (
    <>
      <div className="fo-booth split" data-at={at(index, count)}>
        <div className="fo-mirror">
          {scene ? (
            <div className="fo-text words" key={index}>
              <Words scene={scene} />
            </div>
          ) : (
            <div className="fo-text words" key={index}>
              <h1>{index < 0 ? story.title : "Pak je strook"}</h1>
              {index < 0 && <p>{story.intro}</p>}
            </div>
          )}
        </div>
        <div className="fo-slot">
          <div
            className="fo-strip"
            style={vars({ "--i": Math.max(0, Math.min(count - 1, index)) })}
          >
            {story.scenes.map((item, i) => (
              <div key={item.photo.id}>
                {Math.abs(i - index) < 3 && (
                  <>
                    <Pic photo={item.photo} small />
                    <Pic photo={item.photo} small={i !== index} />
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="fo-curtain" data-at={at(index, count)} />
      {scene && (
        <div className="fo-count" key={`c${index}`}>
          <i>3</i>
          <i>2</i>
          <i>1</i>
        </div>
      )}
      {scene && <div className="fo-flash" key={index} />}
    </>
  );
}

export const moreStages = {
  museum: Museum,
  doka: Doka,
  vertrek: Vertrek,
  krant: Krant,
  puzzel: Puzzel,
  gokkast: Gokkast,
  ruimte: Ruimte,
  schatkaart: Schatkaart,
  western: Western,
  vinyl: Vinyl,
  kijkdoos: Kijkdoos,
  billboard: Billboard,
  veiling: Veiling,
  restaurant: Restaurant,
  lift: Lift,
  computer: Computer,
  zaklamp: Zaklamp,
  graffiti: Graffiti,
  sneeuwbol: Sneeuwbol,
  fotohokje: Fotohokje,
};
