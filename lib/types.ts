import type { Section } from "./site";

export type Photo = {
  id: string;
  section: Section;
  album_id: string | null;
  title: string;
  caption: string;
  location: string;
  thumb_path: string;
  large_path: string;
  original_path: string | null;
  width: number;
  height: number;
  color: string;
  is_featured: boolean;
  created_at: string;
  /** Zie lib/status.ts; ontbreekt zolang de database-update voor het beheer niet is uitgevoerd. */
  published_at?: string | null;
};

export type Album = {
  id: string;
  section: Section;
  slug: string;
  title: string;
  description: string;
  cover_photo_id: string | null;
  is_featured: boolean;
  /** Een id uit lib/fonts.ts; ontbreekt zolang die migratie niet is uitgevoerd. */
  font?: string;
  /** Een id uit lib/looks, alleen in het portfolio; ontbreekt zolang die migratie niet is uitgevoerd. */
  look?: string | null;
  /** De plek op de wereldkaart; leeg volgt de stad van het thema. Ontbreekt zonder die migratie. */
  place?: string | null;
  lat?: number | null;
  lng?: number | null;
  visited_on?: string | null;
  on_map?: boolean | null;
  sort_order: number;
  created_at: string;
  published_at?: string | null;
  photo_count: number;
  cover_thumb_path: string | null;
  cover_large_path: string | null;
  cover_color: string | null;
  /** Kleine formaten om doorheen te bladeren; alleen gevuld als erom gevraagd is. */
  previews?: string[];
};

/** Wat er voor een dag is ingepland op de fototafel. */
export type PlannedDay = { day: string; photo: Photo | null; loose: number };

/** Wat het beheer over de sleutel van Claude mag weten; de sleutel zelf wordt nergens bewaard. */
export type ClaudeKeyInfo = { created_at: string; last_used_at: string | null };

/** Iemand op de gastenlijst van GTA 6. */
export type Guest = {
  id: string;
  name: string;
  created_at: string;
  adult_since: string | null;
  last_seen_at: string | null;
};

/** Wat er op de site over de fotograaf staat; leeg blijft gewoon weg. */
export type Profile = {
  intro: string;
  about: string;
  email: string;
  phone: string;
  instagram: string;
};

/** Iets in de prullenbak; `data` houdt vast wat nodig is om het terug te zetten. */
export type TrashItem = {
  id: string;
  kind: "photo" | "album";
  title: string;
  section: Section;
  thumb_path: string | null;
  files: string[];
  deleted_at: string;
};

/** De cijfers op het overzicht van het beheer. */
export type SectionStats = {
  photos: number;
  drafts: number;
  planned: number;
  untitled: number;
  loose: number;
  albums: number;
  draft_albums: number;
};
export type CmsStats = {
  sections: Record<Section, SectionStats>;
  hidden_stories: { id: string; title: string }[];
  trash: number;
  bytes: number;
};
