import Link from "next/link";
import { sections, type Section } from "@/lib/site";

/** Wisselt in het beheer tussen het portfolio en GTA 6. */
export function SectionTabs({ path, current }: { path: string; current: Section }) {
  return (
    <nav className="filters section-tabs" aria-label="Onderdeel">
      {(Object.keys(sections) as Section[]).map((id) => (
        <Link
          key={id}
          href={`${path}?deel=${id}`}
          aria-current={id === current ? "page" : undefined}
        >
          {sections[id].name}
        </Link>
      ))}
    </nav>
  );
}
