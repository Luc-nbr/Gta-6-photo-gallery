"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { sectionOf, sections, type Section } from "@/lib/site";

type Item = { name: string; href: string; count?: number };

export function CmsNav({ trash, children }: { trash: number; children: React.ReactNode }) {
  const pathname = usePathname();
  const query = useSearchParams();
  const menu = useRef<HTMLDetailsElement>(null);
  const here = `${pathname}?${query}`;

  // Op de telefoon klapt het menu dicht zodra je ergens naartoe gaat.
  useEffect(() => menu.current?.removeAttribute("open"), [here]);

  const groups: { name?: string; section?: Section; items: Item[] }[] = [
    { items: [{ name: "Overzicht", href: "/admin" }] },
    ...(Object.keys(sections) as Section[]).map((section) => ({
      name: sections[section].name,
      section,
      items: [
        { name: "Foto’s", href: `/admin/fotos?deel=${section}` },
        { name: "Albums", href: `/admin/albums?deel=${section}` },
        ...(section === "gta"
          ? [
              { name: "Foto van de dag", href: "/admin/dagfoto" },
              { name: "Gastenlijst", href: "/admin/gasten" },
            ]
          : []),
      ],
    })),
    {
      name: "De site",
      items: [
        { name: "Teksten", href: "/admin/teksten" },
        { name: "Over jou", href: "/admin/over" },
        { name: "Claude", href: "/admin/claude" },
      ],
    },
    {
      name: "Beheer",
      items: [
        { name: "Prullenbak", href: "/admin/prullenbak", count: trash },
        { name: "Instellingen", href: "/admin/instellingen" },
      ],
    },
  ];

  function isHere(href: string) {
    const [path, search] = href.split("?");
    if (!search) return pathname === path;
    const same = search === `deel=${sectionOf(query.get("deel"))}`;
    return same && (pathname === path || pathname.startsWith(`${path}/`));
  }

  const list = (
    <>
      {groups.map(({ name, section, items }) => (
        <div key={name ?? "start"} className="cms-group" data-section={section}>
          {name && <h2>{name}</h2>}
          <ul>
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  prefetch={false}
                  aria-current={isHere(item.href) ? "page" : undefined}
                >
                  {item.name}
                  {Boolean(item.count) && <span className="cms-count">{item.count}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="cms-foot">{children}</div>
    </>
  );

  return (
    <>
      <nav className="cms-side" aria-label="Beheer">
        <Link href="/admin" className="cms-brand">
          Ruigbeeld <small>beheer</small>
        </Link>
        {list}
      </nav>
      <nav className="cms-top" aria-label="Beheer">
        <Link href="/admin" className="cms-brand">
          Ruigbeeld <small>beheer</small>
        </Link>
        <details ref={menu}>
          <summary>Menu</summary>
          <div className="cms-menu">{list}</div>
        </details>
      </nav>
    </>
  );
}
