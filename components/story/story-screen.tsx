import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { albumPath, photoUrl } from "@/lib/photo";
import { getAlbum, getStory } from "@/lib/queries";
import type { Section } from "@/lib/site";
import { StoryPlayer } from "./story-player";

async function load(section: Section, slug: string) {
  const album = await getAlbum(section, slug);
  const story = album && (await getStory(album));
  return story ? { album, story } : null;
}

export async function storyMetadata(section: Section, slug: string): Promise<Metadata> {
  const found = await load(section, slug);
  if (!found) return {};
  const title = found.story.title || found.album.title;
  if (section === "gta") return { title, robots: { index: false, follow: false } };
  return {
    title,
    description: found.story.intro || undefined,
    openGraph: { title, images: [photoUrl(found.story.scenes[0].photo.large_path)] },
  };
}

export async function StoryScreen({ section, slug }: { section: Section; slug: string }) {
  const found = await load(section, slug);
  if (!found) notFound();
  const { album, story } = found;
  return (
    <main>
      <StoryPlayer
        story={{ ...story, title: story.title || album.title }}
        exit={albumPath(album)}
      />
    </main>
  );
}
