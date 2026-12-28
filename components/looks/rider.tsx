import { lookVars, type Look } from "@/lib/looks";
import { Figure } from "./figure";

const GAITS: Record<string, string> = {
  lopen:
    "person cat dog bear horse deer sheep elephant giraffe rabbit penguin flamingo owl spotter cup",
  varen: "sail boat ship gondola steamship swan whale fish",
  vliegen:
    "plane jet prop heli bird gull parrot butterfly bee balloon balloonp ufo rocket note heart",
  rollen: "ball flower egg",
};
const gait = (name: string) =>
  Object.keys(GAITS).find((key) => GAITS[key].split(" ").includes(name)) ?? "rijden";

/** Reist onder in beeld mee: links aan het begin van het album, rechts aan het eind. */
export function Rider({ look }: { look: Look }) {
  return (
    <div className="look look-rider" data-gait={gait(look.moves.rider)} style={lookVars(look)}>
      <span>
        <Figure name={look.moves.rider} />
      </span>
    </div>
  );
}
