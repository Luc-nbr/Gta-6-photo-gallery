"use client";

import { useEffect, useRef, useState } from "react";
import { getDayPlan, saveDayPlan, type DayPlan, type PickPhoto } from "@/lib/admin-api";
import { formatDay } from "@/lib/dates";
import { photoUrl } from "@/lib/photo";
import { TABLE_PHOTOS } from "@/lib/site";
import type { PlannedDay } from "@/lib/types";
import { PhotoPicker } from "./photo-picker";
import { useAction } from "./use-action";

const EMPTY: DayPlan = { big: null, loose: [] };
const longDay = (day: string) => formatDay(day, { weekday: "long", day: "numeric", month: "long" });

/** Per dag kiezen wat er op de fototafel ligt; lege plekken vult de site zelf. */
export function DayPlanner({ today, planned }: { today: string; planned: PlannedDay[] }) {
  const [day, setDay] = useState(today);
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [mode, setMode] = useState<"big" | "loose">("big");
  const [note, setNote] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const { busy, error, run } = useAction();

  useEffect(() => {
    let active = true;
    getDayPlan(day).then(
      (loaded) => active && setPlan(loaded),
      (cause: Error) => active && setLoadError(cause.message),
    );
    return () => {
      active = false;
    };
  }, [day]);

  function choose(next: string) {
    if (!next || next === day) return;
    setPlan(null);
    setNote(null);
    setLoadError(null);
    setDay(next);
  }

  function change(next: DayPlan) {
    setNote(null);
    setPlan(next);
  }

  function pick(photo: PickPhoto) {
    if (!plan) return;
    const others = plan.loose.filter((item) => item.id !== photo.id);
    if (mode === "big") change({ big: photo, loose: others });
    else if (others.length < plan.loose.length) change({ ...plan, loose: others });
    else if (plan.loose.length >= TABLE_PHOTOS)
      setNote(`Er passen ${TABLE_PHOTOS} losse foto’s op tafel. Haal er eerst een weg.`);
    else
      change({
        big: plan.big?.id === photo.id ? null : plan.big,
        loose: [...plan.loose, photo],
      });
  }

  async function save(next: DayPlan, target = day) {
    if (!(await run(() => saveDayPlan(target, next)))) return;
    if (target === day) setPlan(next);
    setNote(
      next.big || next.loose.length > 0
        ? `Opgeslagen voor ${longDay(target)}.`
        : `Op ${longDay(target)} kiest de site zelf.`,
    );
  }

  return (
    <>
      <div className="form day-plan" ref={top}>
        <label className="day-field">
          Dag
          <input
            type="date"
            value={day}
            min={today}
            onChange={(event) => choose(event.target.value)}
          />
        </label>
        <div className="day-spots">
          {plan?.big ? (
            <Spot
              photo={plan.big}
              label="Grote foto weghalen"
              onRemove={() => change({ ...plan, big: null })}
            />
          ) : (
            <span className="spot">Grote foto: de site kiest</span>
          )}
          <div>
            {Array.from({ length: TABLE_PHOTOS }, (_, index) => {
              const photo = plan?.loose[index];
              return photo && plan ? (
                <Spot
                  key={photo.id}
                  photo={photo}
                  label={`Losse foto ${index + 1} weghalen`}
                  onRemove={() =>
                    change({ ...plan, loose: plan.loose.filter((item) => item !== photo) })
                  }
                />
              ) : (
                <span key={index} className="spot">
                  Site kiest
                </span>
              );
            })}
          </div>
        </div>
        <p className="hint">Klik op een gekozen foto om hem weg te halen.</p>
        <div className="form-actions">
          <button
            type="button"
            className="button"
            disabled={busy || !plan}
            onClick={() => plan && save(plan)}
          >
            {busy ? "Opslaan…" : "Opslaan"}
          </button>
          <button
            type="button"
            className="text-button"
            disabled={busy || !plan}
            onClick={() => save(EMPTY)}
          >
            Laat de site alles kiezen
          </button>
        </div>
        {(error ?? loadError) && (
          <p className="error" role="alert">
            {error ?? loadError}
          </p>
        )}
        <p role="status">{note}</p>

        <div className="day-modes" role="radiogroup" aria-label="Wat wil je kiezen?">
          <label className="check">
            <input
              type="radio"
              name="mode"
              checked={mode === "big"}
              onChange={() => setMode("big")}
            />
            <span>Kies de grote foto</span>
          </label>
          <label className="check">
            <input
              type="radio"
              name="mode"
              checked={mode === "loose"}
              onChange={() => setMode("loose")}
            />
            <span>
              Kies losse foto’s ({plan?.loose.length ?? 0} van {TABLE_PHOTOS})
            </span>
          </label>
        </div>
        <div>
          <PhotoPicker
            type={mode === "big" ? "radio" : "checkbox"}
            name="pick"
            isChosen={(photo) =>
              mode === "big"
                ? plan?.big?.id === photo.id
                : Boolean(plan?.loose.some((item) => item.id === photo.id))
            }
            onPick={pick}
          />
        </div>
      </div>

      <h2>Ingepland</h2>
      {planned.length === 0 && <p className="hint">Er is nog niets ingepland.</p>}
      <ul className="rows">
        {planned.map(({ day: planDay, photo, loose }) => (
          <li key={planDay}>
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl(photo.thumb_path)} alt="" loading="lazy" />
            ) : (
              <span className="row-empty" />
            )}
            <div className="row-text">
              <strong>{longDay(planDay)}</strong>
              <span>
                {photo ? photo.title || "Zonder titel" : "Grote foto: de site kiest"}
                {loose > 0 && `, ${loose === 1 ? "1 losse foto" : `${loose} losse foto’s`}`}
              </span>
            </div>
            <div className="row-actions">
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  choose(planDay);
                  top.current?.scrollIntoView({ block: "center" });
                }}
              >
                Aanpassen
              </button>
              <button
                type="button"
                className="text-button"
                disabled={busy}
                onClick={() => save(EMPTY, planDay)}
              >
                Uit planning halen
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Spot({
  photo,
  label,
  onRemove,
}: {
  photo: PickPhoto;
  label: string;
  onRemove: () => void;
}) {
  return (
    <button type="button" className="spot" aria-label={label} title={label} onClick={onRemove}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photoUrl(photo.thumb_path)} alt="" />
    </button>
  );
}
