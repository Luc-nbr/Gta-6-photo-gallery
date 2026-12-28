import type { CSSProperties, Ref } from "react";
import { cutOut } from "@/lib/looks/kit";
import { project, SHEET } from "@/lib/atlas/projection";

export const LAND = "/atlas/wereld.svg";

/** Wat er op zee en in de verte rondhangt: figuurtje, breedte, lengte, grootte op het vel. */
const DWELLERS: [name: string, lat: number, lng: number, size: number, water?: boolean][] = [
  ["whale", 40, -41, 118, true],
  ["steamship", 53, -31, 84, true],
  ["sail", 34.4, 19.6, 26, true],
  ["fish", 12, -36, 62, true],
  ["whale", -27, 80, 130, true],
  ["sail", 14, 64, 58, true],
  ["ship", 27, -170, 110, true],
  ["fish", -18, -112, 78, true],
  ["steamship", -33, -18, 96, true],
  ["sail", 71, 5, 44, true],
  ["penguin", -51, 28, 54],
  ["elephant", -13, 23, 74],
  ["giraffe", 5, 37, 62],
  ["pine", 61, 98, 58],
  ["pine", 58, 88, 44],
  ["bear", 62, -112, 76],
  ["pine", 57, -120, 52],
  ["cactus", 27.5, -106, 40],
  ["parrot", -7, -58, 62],
  ["pagoda", 33, 108, 62],
  ["horse", 46.5, 82, 64],
  ["deer", 66, 24.5, 26],
];

/** Het vel zelf: landen van papier, de bezochte in kleur, vouwen en wat er zoal rondzwemt. */
export function Paper({
  sheet,
  visited = [],
  plain = false,
}: {
  sheet: Ref<SVGGElement>;
  /** De landen waar een speldje in zit, op volgorde. */
  visited?: string[];
  /** Zonder figuurtjes en vouwen, voor in het beheer. */
  plain?: boolean;
}) {
  return (
    <svg className="atlas-paper" aria-hidden>
      <g ref={sheet} className="atlas-sheet">
        <use href={`${LAND}#land`} className="atlas-shade" />
        <use href={`${LAND}#land`} className="atlas-land" />
        {visited.map((id, index) => (
          <use
            key={id}
            href={`${LAND}#${id}`}
            className="atlas-been"
            data-tint={index % 6}
            style={{ "--i": index } as CSSProperties}
          />
        ))}
        {!plain && (
          <>
            {DWELLERS.map(([name, lat, lng, size, water], index) => {
              const { box, ratio, shapes } = cutOut(name);
              const { x, y } = project(lat, lng);
              const width = size * Math.sqrt(ratio);
              const height = size / Math.sqrt(ratio);
              return (
                <svg
                  key={index}
                  viewBox={box}
                  x={(x - width / 2).toFixed(1)}
                  y={(y - height / 2).toFixed(1)}
                  width={width.toFixed(1)}
                  height={height.toFixed(1)}
                  overflow="visible"
                >
                  <g
                    className="atlas-dweller"
                    data-water={water || undefined}
                    style={{ "--i": index } as CSSProperties}
                  >
                    {shapes.map(({ tone, d }, part) => (
                      <path key={part} d={d} fill={`var(--k-${tone})`} />
                    ))}
                  </g>
                </svg>
              );
            })}
            {[1, 2, 3, 4, 5, 6, 7].map((fold) => (
              <rect
                key={fold}
                className="atlas-fold"
                x={(fold * SHEET.width) / 8 - 26}
                y={-2000}
                width={52}
                height={SHEET.height + 4000}
                fill={`url(#vouw-${fold % 2})`}
              />
            ))}
          </>
        )}
      </g>
      <defs>
        {/* Om en om een vouw omhoog en een vouw omlaag. */}
        <linearGradient id="vouw-0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".3" />
          <stop offset=".5" stopColor="#2a2010" stopOpacity=".13" />
          <stop offset="1" stopColor="#2a2010" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="vouw-1">
          <stop offset="0" stopColor="#2a2010" stopOpacity="0" />
          <stop offset=".5" stopColor="#2a2010" stopOpacity=".11" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".26" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}
