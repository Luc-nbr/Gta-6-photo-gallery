"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import { photoUrl } from "@/lib/photo";
import { chance, prefersCalm } from "@/lib/playful";
import type { Scene, StoryPhoto, ThemeId } from "@/lib/story";
import { moreStages } from "./more-stages";
import { Near, Pic, ratio, Typed, useClock, useSize, type StageProps } from "./parts";

/* ---------------------------------------------------------------- theater */

function Theater({ story, index }: StageProps) {
  const scene = story.scenes[index];
  return (
    <>
      <div className="th-floor" />
      <Near story={story} index={index} className="th-flat fit">
        {(item) => <Pic photo={item.photo} />}
      </Near>
      <div className="th-spot" />
      <div className="th-curtain" data-side="left" />
      <div className="th-curtain" data-side="right" />
      <div className="th-valance" />
      {!scene && (
        <div className="th-title">
          <h1>{index < 0 ? story.title : "Einde"}</h1>
          {index < 0 && <p>{story.intro}</p>}
        </div>
      )}
      <div className="th-audience" />
      {scene && (scene.heading || scene.body) && (
        <div className="th-card" key={index}>
          {scene.heading && <h2>{scene.heading}</h2>}
          <p>{scene.body}</p>
        </div>
      )}
    </>
  );
}

/* ----------------------------------------------------------------- politie */

const CELL = { w: 880, h: 800 };

function Politie({ story, index }: StageProps) {
  const [ref, size] = useSize();
  const count = story.scenes.length;
  const columns = Math.max(1, Math.ceil(Math.sqrt(count * (size.w > size.h ? 1.7 : 0.6))));
  const rows = Math.ceil(count / columns);
  // Als een slang over het bord, zodat de draad nooit helemaal terug hoeft.
  const spots = story.scenes.map(({ photo }, i) => {
    const row = Math.floor(i / columns);
    const column = row % 2 ? columns - 1 - (i % columns) : i % columns;
    return {
      x: (column + 0.5) * CELL.w + chance(photo.id, 5) * 60,
      y: (row + 0.5) * CELL.h + chance(photo.id, 6) * 40,
    };
  });
  // Op een breed scherm hangt het briefje naast de foto, anders eronder.
  const wide = size.w > size.h;
  const long = (story.scenes[index]?.body.length ?? 0) > 200;
  const board = { w: columns * CELL.w, h: rows * CELL.h };
  const overview = index >= count;
  const target = overview
    ? { x: board.w / 2, y: board.h / 2 }
    : {
        x: spots[Math.max(0, index)].x + (wide ? 195 : 0),
        y: spots[Math.max(0, index)].y + (wide ? 25 : long ? 170 : 70),
      };
  const zoom = overview
    ? Math.min(size.w / board.w, size.h / board.h) * 0.94
    : wide
      ? Math.min(size.w / 900, size.h / 560, 1.35)
      : Math.min(size.w / 540, size.h / 790);
  return (
    <div className="po-view" ref={ref}>
      <div
        className="po-board"
        data-wide={wide || undefined}
        style={{
          width: board.w,
          height: board.h,
          transform: `translate(${size.w / 2 - target.x * zoom}px, ${size.h / 2 - target.y * zoom}px) scale(${zoom})`,
        }}
      >
        {story.scenes.map((scene, i) => (
          <div
            key={scene.photo.id}
            className="po-item"
            data-shown={i <= index || undefined}
            style={{ left: spots[i].x, top: spots[i].y }}
          >
            <div
              className="po-photo fit"
              style={{ ...ratio(scene.photo), rotate: `${chance(scene.photo.id, 1) * 5}deg` }}
            >
              <Pic photo={scene.photo} small={i !== index} />
              <span className="po-tag">Bewijsstuk {i + 1}</span>
            </div>
            {(scene.heading || scene.body) && (
              <div
                className="po-note"
                data-long={scene.body.length > 200 || undefined}
                style={{ rotate: `${chance(scene.photo.id, 2) * 4}deg` }}
              >
                {scene.heading && <h2>{scene.heading}</h2>}
                <p>
                  {i === index ? <Typed key={index} text={scene.body} speed={32} /> : scene.body}
                </p>
              </div>
            )}
          </div>
        ))}
        <svg className="po-string" viewBox={`0 0 ${board.w} ${board.h}`}>
          {spots.slice(1).map((to, i) => {
            const from = spots[i];
            const pin = 186;
            return (
              <path
                key={i}
                pathLength={1}
                data-shown={i < index || undefined}
                d={`M${from.x} ${from.y - pin} Q${(from.x + to.x) / 2} ${(from.y + to.y) / 2 - pin + 70} ${to.x} ${to.y - pin}`}
              />
            );
          })}
          {spots.map((spot, i) => (
            <circle
              key={i}
              cx={spot.x}
              cy={spot.y - 186}
              r="11"
              data-shown={i <= index || undefined}
            />
          ))}
        </svg>
      </div>
      <div className="po-lamp" />
      <div className="po-folder">
        <span>Politie Leonida</span>
        <h1>{story.title}</h1>
        <p>{story.intro}</p>
        <b>Vertrouwelijk</b>
      </div>
      {overview && <b className="po-closed">Zaak gesloten</b>}
    </div>
  );
}

/* ------------------------------------------------------------------ nieuws */

function Nieuws({ story, index }: StageProps) {
  const scene = story.scenes[index];
  const clock = useClock(false);
  const ticker = story.scenes
    .map((item) => item.heading || item.body)
    .filter(Boolean)
    .join("  •  ");
  return (
    <>
      <Near story={story} index={index} className="nw-shot">
        {(item) => (
          <>
            <Pic photo={item.photo} small />
            <Pic photo={item.photo} />
          </>
        )}
      </Near>
      <div className="nw-wipe" key={index} />
      {scene ? (
        <div className="nw-lower" key={`text${index}`}>
          <b>Laatste nieuws</b>
          {scene.heading && <h2>{scene.heading}</h2>}
          {scene.body && <p>{scene.body}</p>}
        </div>
      ) : (
        <div className="nw-title">
          <b>{index < 0 ? "Extra uitzending" : "Tot zover"}</b>
          <h1>{index < 0 ? story.title : "Dit was het nieuws"}</h1>
          {index < 0 && <p>{story.intro}</p>}
        </div>
      )}
      <div className="nw-top">
        <b>Leonida Nieuws</b>
        <i>Live</i>
        <span>{clock}</span>
      </div>
      <div className="nw-ticker">
        <span>
          {ticker || story.title} {"  •  "} {ticker || story.title} {"  •  "}
        </span>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------- film */

function Film({ story, index }: StageProps) {
  const scene = story.scenes[index];
  return (
    <>
      <Near story={story} index={index} className="fi-shot">
        {(item) => <Pic photo={item.photo} />}
      </Near>
      {!scene && (
        <div className="fi-title" key={index}>
          <h1>{index < 0 ? story.title : "Einde"}</h1>
          {index < 0 && <p>{story.intro}</p>}
        </div>
      )}
      {scene && (scene.heading || scene.body) && (
        <div className="fi-card" key={index}>
          {scene.heading && <h2>{scene.heading}</h2>}
          <p>{scene.body}</p>
        </div>
      )}
      <div className="fi-dirt" />
    </>
  );
}

/* ------------------------------------------------------------------- strip */

function Strip({ story, index }: StageProps) {
  const scene = story.scenes[index];
  return (
    <>
      <div className="st-burst" />
      <Near story={story} index={index} className="st-panel fit">
        {(item) => <Pic photo={item.photo} />}
      </Near>
      {scene ? (
        <div key={index} className="st-text" data-turn={index % 2 ? "right" : "left"}>
          {scene.heading && (
            <h2 data-long={scene.heading.length > 30 || undefined}>{scene.heading}</h2>
          )}
          {scene.body && <p>{scene.body}</p>}
        </div>
      ) : (
        <div className="st-title" key={index}>
          <h1>{index < 0 ? story.title : "Wordt vervolgd!"}</h1>
          {index < 0 && story.intro && <p>{story.intro}</p>}
        </div>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- bewaking */

function Bewaking({ story, index }: StageProps) {
  const scene = story.scenes[index];
  const clock = useClock(true);
  const wall = story.scenes.slice(0, 12);
  return (
    <>
      {scene ? (
        <div className="cam-shot" key={scene.photo.id}>
          <Pic photo={scene.photo} small />
          <Pic photo={scene.photo} />
        </div>
      ) : (
        <div
          className="cam-wall"
          style={{ "--n": Math.ceil(Math.sqrt(wall.length)) } as CSSProperties}
        >
          {wall.map((item, i) => (
            <div key={item.photo.id}>
              <Pic photo={item.photo} small />
              <span>CAM {String(i + 1).padStart(2, "0")}</span>
            </div>
          ))}
        </div>
      )}
      <div className="cam-noise" key={index} />
      <div className="cam-lines" />
      <div className="cam-top">
        <span>{scene ? `CAM ${String(index + 1).padStart(2, "0")}` : "MELDKAMER"}</span>
        <span>
          <i /> REC {clock}
        </span>
      </div>
      <div className="cam-log" key={`log${index}`}>
        {scene ? (
          <>
            {scene.heading && <h2>&gt; {scene.heading}</h2>}
            <p>
              <Typed text={scene.body} />
            </p>
          </>
        ) : (
          <>
            <h1>{index < 0 ? story.title : "Einde van de opname"}</h1>
            {index < 0 && (
              <p>
                <Typed text={story.intro} />
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- roadtrip */

function Roadtrip({ story, index }: StageProps) {
  const scene = story.scenes[index];
  return (
    <>
      <svg className="rt-map" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
        <path
          className="rt-land"
          d="M-20 -20H760C700 90 860 160 800 290S610 420 690 560 560 700 600 820H-20Z"
        />
        <path
          className="rt-road"
          d="M80 820C160 640 420 690 400 520S130 400 240 250 560 200 640 -20"
        />
        <path
          className="rt-line"
          d="M80 820C160 640 420 690 400 520S130 400 240 250 560 200 640 -20"
        />
        <g className="rt-car">
          <animateMotion
            dur="16s"
            repeatCount="indefinite"
            rotate="auto"
            path="M80 820C160 640 420 690 400 520S130 400 240 250 560 200 640 -20"
          />
          <path d="M-26-13H26V13H-26Z" />
          <path fill="#dff1f2" d="M4-9H15V9H4ZM-17-9H-9V9H-17Z" />
        </g>
      </svg>
      {story.scenes.map((item, i) => {
        // Gelezen kaarten blijven liggen, tot vier diep.
        if (i < index - 4 || i > index + 1) return null;
        return (
          <div
            key={item.photo.id}
            className="rt-card fit"
            data-pos={i < index ? "before" : i > index ? "after" : "now"}
            style={
              {
                ...ratio(item.photo),
                "--tilt": `${chance(item.photo.id, 3) * 7}deg`,
                "--dx": chance(item.photo.id, 4),
                "--dy": chance(item.photo.id, 5),
                zIndex: i + 1,
              } as CSSProperties
            }
          >
            <Pic photo={item.photo} />
            {item.heading && (
              <h2 data-long={item.heading.length > 30 || undefined}>
                <small>Groeten uit</small> {item.heading}
              </h2>
            )}
          </div>
        );
      })}
      {scene?.body && (
        <div className="rt-back" key={index}>
          <span className="rt-stamp">
            <Pic photo={scene.photo} small />
          </span>
          <p>
            <Typed text={scene.body} speed={30} />
          </p>
          <svg className="rt-mark" viewBox="0 0 100 60">
            <circle cx="30" cy="30" r="26" />
            <circle cx="30" cy="30" r="18" />
            <path d="M56 18q8-6 16 0t16 0M56 30q8-6 16 0t16 0M56 42q8-6 16 0t16 0" />
          </svg>
        </div>
      )}
      {!scene && (
        <div className="rt-sign" key={index}>
          <h1>{index < 0 ? story.title : "Weer thuis"}</h1>
          {index < 0 && <p>{story.intro}</p>}
        </div>
      )}
    </>
  );
}

/* --------------------------------------------------------------- videogame */

/** Laadt een foto in als grove blokken die steeds fijner worden. */
function PixelPhoto({ photo }: { photo: StoryPhoto }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const image = new Image();
    let timer: ReturnType<typeof setTimeout>;
    const steps = prefersCalm() ? [480] : [16, 28, 48, 84, 150, 260, 480];
    function draw(step: number) {
      const target = canvas.current;
      if (!target) return;
      target.width = steps[step];
      target.height = Math.max(1, Math.round((steps[step] * photo.height) / photo.width));
      target.getContext("2d")?.drawImage(image, 0, 0, target.width, target.height);
      if (step + 1 < steps.length) timer = setTimeout(draw, 130, step + 1);
    }
    image.onload = () => draw(0);
    image.src = photoUrl(photo.large_path);
    return () => {
      image.onload = null;
      clearTimeout(timer);
    };
  }, [photo]);
  return <canvas ref={canvas} style={{ backgroundColor: photo.color }} />;
}

function Videogame({ story, index }: StageProps) {
  const scene = story.scenes[index];
  const count = story.scenes.length;
  const score = String(Math.max(0, Math.min(count, index + 1)) * 250).padStart(6, "0");
  return (
    <>
      <div className="vg-hud">
        <span>Score {score}</span>
        <span>{scene ? `Level ${index + 1}` : index < 0 ? "1 speler" : "Uitgespeeld"}</span>
        <span className="vg-progress">
          {story.scenes.map((item, i) => (
            <i key={item.photo.id} data-done={i <= index || undefined} />
          ))}
        </span>
      </div>
      {scene ? (
        <>
          <div className="vg-screen fit" style={ratio(scene.photo)}>
            <PixelPhoto key={scene.photo.id} photo={scene.photo} />
          </div>
          <div className="vg-box" key={index}>
            <svg className="vg-hero" viewBox="0 0 11 14">
              <path fill="#d1495b" d="M3 0h5v1h2v1H2V1h1Z" />
              <path fill="#f3c39a" d="M3 2h5v3H3Z" />
              <path fill="#14110b" d="M6 3h1v1H6Z" />
              <path fill="#7bd34e" d="M2 5h7v5H2Z" />
              <path fill="#f8f4e3" data-leg="0" d="M2 10h2v3H1v-1h1ZM7 10h2v2h2v1H8v-1H7Z" />
              <path fill="#f8f4e3" data-leg="1" d="M4 10h3v4H4Z" />
            </svg>
            <div className="vg-scroll">
              {scene.heading && <h2>{scene.heading}</h2>}
              <p>
                <Typed text={scene.body} speed={28} />
              </p>
            </div>
          </div>
        </>
      ) : (
        <div className="vg-title" key={index}>
          <h1>{index < 0 ? story.title : "Level gehaald!"}</h1>
          <p>{index < 0 ? story.intro : `Eindscore ${score}`}</p>
        </div>
      )}
    </>
  );
}

/* --------------------------------------------------------------- sprookje */

function Sprookje({ story, index }: StageProps) {
  const [turn, setTurn] = useState({ index, back: false });
  if (turn.index !== index) setTurn({ index, back: index < turn.index });
  const scene = story.scenes[index];
  const count = story.scenes.length;
  return (
    <>
      <div className="bk-candle" />
      <div className="bk-book" data-open={index >= 0 && index < count ? "" : undefined}>
        <div className="bk-pages">
          <div className="bk-page" data-side="left">
            {scene && (
              <div key={index} className="bk-text">
                {scene.heading && <h2>{scene.heading}</h2>}
                <p>{scene.body}</p>
                <span>{index + 1}</span>
              </div>
            )}
          </div>
          <div className="bk-page" data-side="right">
            {scene && (
              <div key={index} className="bk-plate fit" style={ratio(scene.photo)}>
                <Pic photo={scene.photo} />
              </div>
            )}
          </div>
          {scene && index + (turn.back ? 1 : 0) > 0 && (
            <div key={index} className="bk-leaf" data-back={turn.back || undefined} />
          )}
        </div>
        <div className="bk-cover">
          <h1>{index < count ? story.title : "En ze leefden nog lang en gelukkig"}</h1>
          {index < count && <p>{story.intro}</p>}
        </div>
      </div>
      <svg className="bk-moth" viewBox="0 0 40 30">
        <path d="M20 15C10-4-2 2 2 12s10 8 18 4C12 20 6 28 12 29s8-8 8-13c0 5 2 14 8 13s0-9-8-13c8 4 14 6 18-4S30-4 20 15Z" />
      </svg>
    </>
  );
}

/* -------------------------------------------------------------------- chat */

function scrollDown(list: Element | null | undefined) {
  list?.scrollTo({ top: list.scrollHeight, behavior: prefersCalm() ? "auto" : "smooth" });
}

function ChatMessage({ scene, side, fresh }: { scene: Scene; side: string; fresh: boolean }) {
  const [ready, setReady] = useState(!fresh);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setReady(true), prefersCalm() ? 0 : 900);
    return () => clearTimeout(timer);
  }, [ready]);
  useEffect(() => {
    if (fresh && ready) scrollDown(end.current?.closest(".ch-list"));
  }, [fresh, ready]);
  return (
    <div className="ch-row" data-side={side} ref={end}>
      <div className="ch-bubble ch-photo" style={ratio(scene.photo)}>
        <Pic photo={scene.photo} />
      </div>
      {(scene.heading || scene.body) &&
        (ready ? (
          <div className="ch-bubble">
            {scene.heading && <h2>{scene.heading}</h2>}
            {scene.body && <p>{scene.body}</p>}
          </div>
        ) : (
          <div className="ch-bubble ch-dots">
            <i />
            <i />
            <i />
          </div>
        ))}
    </div>
  );
}

function Chat({ story, index }: StageProps) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => scrollDown(list.current), [index]);
  const count = story.scenes.length;
  const backdrop = story.scenes[Math.max(0, Math.min(count - 1, index))].photo;
  return (
    <>
      <div className="ch-back">
        <Pic photo={backdrop} small />
      </div>
      <div className="ch-phone">
        <div className="ch-head">
          <span className="ch-face">
            <Pic photo={story.scenes[0].photo} small />
          </span>
          <h1>{story.title}</h1>
          <span>{index >= 0 && index < count ? "is aan het typen" : `${count} foto’s`}</span>
        </div>
        <div className="ch-list" ref={list}>
          {story.intro && <p className="ch-note">{story.intro}</p>}
          {story.scenes.slice(0, index + 1).map((scene, i) => (
            <ChatMessage
              key={scene.photo.id}
              scene={scene}
              side={i % 2 ? "right" : "left"}
              fresh={i === index}
            />
          ))}
          {index >= count && <p className="ch-note">Iedereen heeft de chat verlaten.</p>}
        </div>
      </div>
    </>
  );
}

export const stages: Record<ThemeId, ComponentType<StageProps>> = {
  theater: Theater,
  politie: Politie,
  nieuws: Nieuws,
  film: Film,
  strip: Strip,
  bewaking: Bewaking,
  roadtrip: Roadtrip,
  videogame: Videogame,
  sprookje: Sprookje,
  chat: Chat,
  ...moreStages,
};
