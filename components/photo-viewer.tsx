"use client";

import { useState, type CSSProperties } from "react";
import { downloadUrl } from "@/lib/photo";
import type { Photo } from "@/lib/types";
import { Loupe } from "./loupe";

/** Eén afdruk op tafel. Draai hem om en lees wat er achterop staat. */
export function PhotoViewer({ photo, children }: { photo: Photo; children: React.ReactNode }) {
  const [loupe, setLoupe] = useState(false);
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="viewer">
      <div
        className="flip"
        data-flipped={flipped || undefined}
        style={{ "--ratio": photo.width / photo.height } as CSSProperties}
      >
        <div className="paper front" inert={flipped}>
          <Loupe photo={photo} active={loupe && !flipped} onToggle={() => setLoupe(!loupe)} />
        </div>
        <div className="paper back" inert={!flipped}>
          {children}
        </div>
      </div>
      <div className="viewer-actions">
        <button type="button" className="tape" onClick={() => setFlipped(!flipped)}>
          {flipped ? "Terug naar de foto" : "Draai om"}
        </button>
        <button
          type="button"
          className="tape loupe-button"
          aria-pressed={loupe}
          disabled={flipped}
          onClick={() => setLoupe(!loupe)}
        >
          {loupe ? "Loep wegleggen" : "Pak de loep"}
        </button>
        <a className="tape" href={downloadUrl(photo)}>
          Download
        </a>
      </div>
    </div>
  );
}
