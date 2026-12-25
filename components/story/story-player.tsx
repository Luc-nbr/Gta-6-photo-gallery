"use client";

import "@fontsource/im-fell-english/latin-400.css";
import "@fontsource/special-elite/latin-400.css";
import "@fontsource/special-elite/latin-ext-400.css";
import "@fontsource/vt323/latin-400.css";
import "@fontsource/vt323/latin-ext-400.css";
import "@fontsource/unifrakturcook/latin-700.css";
import "./story.css";
import "./more.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { photoUrl } from "@/lib/photo";
import { themeId, type Story } from "@/lib/story";
import { stages } from "./stages";

/** Wat er op de knoppen staat aan het begin en het eind van elk thema. */
const words = {
  theater: ["Doek open", "Nog een voorstelling"],
  politie: ["Open het dossier", "Heropen de zaak"],
  nieuws: ["Start de uitzending", "Herhaal de uitzending"],
  film: ["Start de projector", "Nog een keer"],
  strip: ["Sla open", "Lees opnieuw"],
  bewaking: ["Speel de beelden af", "Terugspoelen"],
  roadtrip: ["Vertrek", "Nog een rondje"],
  videogame: ["Press start", "Speel opnieuw"],
  sprookje: ["Sla het boek open", "Lees het nog eens"],
  chat: ["Open de chat", "Lees terug"],
  museum: ["Loop naar binnen", "Nog een rondgang"],
  doka: ["Licht uit", "Opnieuw afdrukken"],
  vertrek: ["Instappen", "Volgende reis"],
  krant: ["Lees de krant", "Herdruk"],
  puzzel: ["Doos open", "Opnieuw leggen"],
  gokkast: ["Trek aan de hendel", "Nog een gokje"],
  ruimte: ["Lancering", "Opnieuw lanceren"],
  schatkaart: ["Rol de kaart uit", "Zoek opnieuw"],
  western: ["Duw de deuren open", "Rij terug"],
  vinyl: ["Zet de naald erop", "Draai de plaat om"],
  kijkdoos: ["Gluur naar binnen", "Kijk nog eens"],
  billboard: ["Rij erlangs", "Keer om"],
  veiling: ["Open de veiling", "Volgende veiling"],
  restaurant: ["Aan tafel", "Nog een ronde"],
  lift: ["Stap in", "Terug naar beneden"],
  computer: ["Opstarten", "Opnieuw opstarten"],
  zaklamp: ["Knip de lamp aan", "Ga weer naar binnen"],
  graffiti: ["Schud de spuitbus", "Nieuwe laag"],
  sneeuwbol: ["Schudden", "Nog eens schudden"],
  fotohokje: ["Gordijn dicht", "Nog een strook"],
} as const;

/**
 * Speelt een verhaal af. Index -1 is de opening, daarna komt elke scène en tot slot
 * het slot. Hoe het eruitziet bepaalt het thema; zie stages.tsx en story.css.
 */
export function StoryPlayer({ story, exit }: { story: Story; exit: string | (() => void) }) {
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const router = useRouter();
  const touch = useRef<{ x: number; y: number } | null>(null);
  const count = story.scenes.length;
  const theme = themeId(story.theme);
  const Stage = stages[theme];
  const scene = story.scenes[index];
  const [begin, again] = words[theme];

  function go(step: number) {
    setIndex((now) => Math.max(-1, Math.min(count, now + step)));
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const onControl = (event.target as Element).closest?.("button, a, input, textarea");
      if (event.key === "ArrowRight" || (event.key === " " && !onControl)) {
        event.preventDefault();
        setIndex((now) => Math.min(count, now + 1));
      } else if (event.key === "ArrowLeft") setIndex((now) => Math.max(-1, now - 1));
      else if (event.key === "Escape" && typeof exit === "string") router.push(exit);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, exit, router]);

  // Vanzelf verder, met genoeg tijd om de tekst te lezen.
  useEffect(() => {
    if (!playing || index < 0 || index >= count) return;
    const { heading, body } = story.scenes[index];
    const timer = setTimeout(
      () => setIndex((now) => now + 1),
      4200 + (heading.length + body.length) * 62,
    );
    return () => clearTimeout(timer);
  }, [playing, index, count, story]);

  // De volgende foto's alvast ophalen, zodat een wissel niet hapert.
  useEffect(() => {
    for (const next of story.scenes.slice(index + 1, index + 3)) {
      new Image().src = photoUrl(next.photo.large_path);
    }
  }, [index, story]);

  const leave =
    typeof exit === "string" ? (
      <Link href={exit} aria-label="Terug naar het album">
        Album
      </Link>
    ) : (
      <button type="button" onClick={exit}>
        Sluiten
      </button>
    );

  return (
    <section
      className="story"
      data-story={theme}
      data-at={index < 0 ? "begin" : index >= count ? "end" : "scene"}
      aria-label={story.title}
    >
      <p className="sr-only" aria-live="polite">
        {index < 0
          ? `${story.title}. ${story.intro}`
          : scene
            ? `Scène ${index + 1} van ${count}. ${scene.heading}. ${scene.body}`
            : "Einde"}
      </p>
      <div
        className="story-stage"
        aria-hidden
        onClick={(event) => go(event.clientX < window.innerWidth * 0.28 ? -1 : 1)}
        onTouchStart={(event) => {
          touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
        }}
        onTouchEnd={(event) => {
          const start = touch.current;
          touch.current = null;
          if (!start) return;
          const dx = event.changedTouches[0].clientX - start.x;
          const dy = event.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
        }}
      >
        <Stage story={story} index={index} />
      </div>
      <div className="story-bar">
        {index < 0 ? (
          <button type="button" className="story-main" onClick={() => go(1)}>
            {begin}
          </button>
        ) : index >= count ? (
          <button type="button" className="story-main" onClick={() => setIndex(-1)}>
            {again}
          </button>
        ) : (
          <>
            <button type="button" className="story-step" aria-label="Vorige" onClick={() => go(-1)}>
              <Arrow back />
            </button>
            <span className="story-count">
              {index + 1} / {count}
            </span>
            <button
              type="button"
              className="story-step"
              aria-label="Volgende"
              onClick={() => go(1)}
            >
              <Arrow />
            </button>
            <button type="button" aria-pressed={playing} onClick={() => setPlaying(!playing)}>
              {playing ? "Pauze" : "Vanzelf"}
            </button>
          </>
        )}
        {leave}
      </div>
    </section>
  );
}

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" aria-hidden>
      <path strokeWidth="2.4" d={back ? "M20 12H4m7-7-7 7 7 7" : "M4 12h16m-7-7 7 7-7 7"} />
    </svg>
  );
}
