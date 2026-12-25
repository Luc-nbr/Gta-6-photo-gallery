import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryPlayer } from "@/components/story/story-player";
import { photoUrl } from "@/lib/photo";
import { getAlbum, getStory } from "@/lib/queries";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const album = await getAlbum(slug);
  const story = album && (await getStory(album.id));
  return story ? { album, story } : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/albums/[slug]/verhaal">): Promise<Metadata> {
  const found = await load((await params).slug);
  if (!found) return {};
  const title = found.story.title || found.album.title;
  return {
    title,
    description: found.story.intro || undefined,
    openGraph: { title, images: [photoUrl(found.story.scenes[0].photo.large_path)] },
  };
}

export default async function StoryPage({ params }: PageProps<"/albums/[slug]/verhaal">) {
  const found = await load((await params).slug);
  if (!found) notFound();
  const { album, story } = found;
  return (
    <main>
      <StoryPlayer
        story={{ ...story, title: story.title || album.title }}
        exit={`/albums/${album.slug}`}
      />
    </main>
  );
}
