import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryEditor } from "@/components/admin/story-editor";
import { getStoryDraft } from "@/lib/queries";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Verhaal" };

export default async function AdminStoryPage({ params }: PageProps<"/admin/albums/[id]/verhaal">) {
  await requireAdmin();
  const found = await getStoryDraft((await params).id);
  if (!found) notFound();
  return <StoryEditor album={found.album} saved={found.story} />;
}
