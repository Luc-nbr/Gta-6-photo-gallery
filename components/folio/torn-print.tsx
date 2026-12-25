import type { CSSProperties, ReactNode } from "react";
import { tear, tornSide } from "@/lib/playful";

/** Een afdruk op papier met één ruwe, gescheurde kant; de rest is strak gesneden. */
export function TornPrint({ id, children }: { id: string; children?: ReactNode }) {
  const side = tornSide(id);
  return (
    <span className="torn">
      <span
        className="torn-paper"
        style={{ clipPath: tear(id, side, 12), "--torn": side } as CSSProperties}
      >
        {children && (
          <span className="torn-image" style={{ clipPath: tear(id, side, 22, 1) }}>
            {children}
          </span>
        )}
      </span>
    </span>
  );
}
