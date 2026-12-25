export type Photo = {
  id: string;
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
};

export type Album = {
  id: string;
  slug: string;
  title: string;
  description: string;
  cover_photo_id: string | null;
  is_featured: boolean;
  /** Een id uit lib/fonts.ts; ontbreekt zolang die migratie niet is uitgevoerd. */
  font?: string;
  sort_order: number;
  created_at: string;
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
