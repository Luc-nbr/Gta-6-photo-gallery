import type { CSSProperties, ReactNode } from "react";
import { Letters } from "@/components/letters";
import type { Look } from "@/lib/looks";

/**
 * Verdeelt een lange titel over gelijke regels. Zo sluit het bord strak om de tekst en is
 * vooraf bekend hoe groot de letters mogen zijn zonder het decor te bedekken.
 */
function layOut(title: string, room: number) {
  const wanted = Math.max(13, title.length / Math.ceil(title.length / 22) + 3);
  const lines: string[] = [];
  for (const word of title.split(/\s+/).filter(Boolean)) {
    const last = lines.at(-1);
    if (last && last.length + 1 + word.length <= wanted) lines.push(`${lines.pop()} ${word}`);
    else lines.push(word);
  }
  const longest = Math.max(...lines.map((line) => line.length), 1);
  return { lines, fit: Math.min(1, room / Math.max(longest, lines.length * 5)) };
}

/** Het titelbord: een straatnaambord, tegels, neon, een uithangbord, al naar gelang het thema. */
export function Sign({
  look,
  title,
  as: Tag = "span",
  wrap = (inside) => inside,
}: {
  look: Look;
  title: string;
  as?: "h1" | "h2" | "span";
  wrap?: (inside: ReactNode) => ReactNode;
}) {
  const { lines, fit } = layOut(title, look.sign === "tegel" ? 6.8 : 11);
  return (
    <Tag className="look-sign" data-sign={look.sign}>
      {wrap(
        <span className="look-plate" style={{ "--fit": fit.toFixed(3) } as CSSProperties}>
          {lines.map((line, index) => (
            <span key={index} className="look-line">
              <Letters text={line} />{" "}
            </span>
          ))}
        </span>,
      )}
    </Tag>
  );
}
