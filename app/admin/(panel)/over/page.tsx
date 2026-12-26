import type { Metadata } from "next";
import { ProfileForm } from "@/components/admin/profile-form";
import { getProfile } from "@/lib/queries";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Over jou" };

export default async function AdminProfilePage() {
  await requireAdmin();
  return (
    <>
      <h1>Over jou</h1>
      <p className="lead">
        Dit staat op je portfolio en is voor iedereen te lezen. Wat je leeg laat, komt er niet op.
      </p>
      <ProfileForm profile={await getProfile()} />
    </>
  );
}
