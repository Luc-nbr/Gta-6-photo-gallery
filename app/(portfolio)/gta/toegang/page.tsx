import type { Metadata } from "next";
import { Door } from "@/components/folio/door";
import { getProfile, getTexts } from "@/lib/queries";
import { gtaAccess } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "GTA 6, alleen op uitnodiging",
  robots: { index: false, follow: false },
};

export default async function DoorPage({ searchParams }: PageProps<"/gta/toegang">) {
  const [access, profile, texts, query] = await Promise.all([
    gtaAccess(),
    getProfile(),
    getTexts(),
    searchParams,
  ]);
  return (
    <Door
      to={typeof query.naar === "string" ? query.naar : "/gta"}
      text={texts["gta.deur"]}
      email={profile.email}
      inside={access === "open"}
    />
  );
}
