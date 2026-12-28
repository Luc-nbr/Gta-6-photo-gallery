import type { CSSProperties } from "react";
import type { Look } from "@/lib/looks";
import { draw, floats, HEIGHT, WIDTH } from "@/lib/looks/kit";

/** Eén uitgeknipt stuk papier, dat op zijn beurt overeind klapt. */
function Piece({ drawing, order, still }: { drawing: string; order: number; still?: boolean }) {
  return (
    <g
      className={still ? undefined : floats(drawing) ? "look-fly" : "look-pop"}
      style={{ "--i": order } as CSSProperties}
    >
      {draw(drawing).map(({ tone, d }, index) => (
        <path key={index} d={d} fill={`var(--k-${tone})`} />
      ))}
    </g>
  );
}

/** Het papieren decor. `small` laat de rij huizen of bomen weg en staat stil. */
export function Scene({ look, small = false }: { look: Look; small?: boolean }) {
  return (
    <svg className="look-scene" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden>
      {look.back && (
        <g className="look-far">
          <Piece drawing={look.back} order={0} still />
        </g>
      )}
      {!small && (
        <g className="look-row">
          {look.row.map((drawing, index) => (
            <Piece key={index} drawing={drawing} order={index} />
          ))}
        </g>
      )}
      <g className="look-hero">
        {look.hero.map((drawing, index) => (
          <Piece key={index} drawing={drawing} order={index * 3 + 9} still={small} />
        ))}
      </g>
      {look.front && <Piece drawing={look.front} order={0} still />}
    </svg>
  );
}

/** Een ansichtkaartje van het thema, dat achter een afdruk uitsteekt. */
export function Postcard({ look }: { look: Look }) {
  return (
    <span className="look-card">
      <span>
        <Scene look={look} small />
      </span>
    </span>
  );
}
