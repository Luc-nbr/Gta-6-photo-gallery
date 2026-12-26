import { headers } from "next/headers";
import { CmsNav } from "@/components/admin/cms-nav";
import { LogoutButton } from "@/components/admin/logout-button";
import { SiteLink, SiteOriginProvider } from "@/components/admin/site-link";
import { Toaster } from "@/components/admin/toaster";
import { ThemeToggle } from "@/components/theme-toggle";
import { siteOrigin } from "@/lib/origin";
import { getStats } from "@/lib/queries";
import { requireAdmin } from "@/lib/supabase/server";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const stats = await getStats();
  return (
    <SiteOriginProvider origin={siteOrigin(await headers())}>
      <div className="cms-shell">
        <a href="#inhoud" className="skip">
          Naar de inhoud
        </a>
        <CmsNav trash={stats?.trash ?? 0}>
          <SiteLink path="/">Naar de site</SiteLink>
          <LogoutButton />
          <ThemeToggle />
        </CmsNav>
        <main id="inhoud" className="cms-main">
          {!stats && (
            <p className="cms-alert">
              Je database mist nog een update. Voer <code>20261231000000_beheer.sql</code> uit in de
              SQL Editor van Supabase. Tot die tijd werken concepten, de prullenbak en Teksten niet,
              en kun je niets verwijderen.
            </p>
          )}
          {children}
        </main>
        <Toaster />
      </div>
    </SiteOriginProvider>
  );
}
