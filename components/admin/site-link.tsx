"use client";

import { createContext, useContext, type ReactNode } from "react";

const SiteOrigin = createContext("");

export function SiteOriginProvider({ origin, children }: { origin: string; children: ReactNode }) {
  return <SiteOrigin value={origin}>{children}</SiteOrigin>;
}

/** Een link naar de openbare site; die opent apart, zodat het beheer blijft staan. */
export function SiteLink({
  path,
  children = "Op de site bekijken",
}: {
  path: string;
  children?: ReactNode;
}) {
  return (
    <a href={useContext(SiteOrigin) + path} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}
