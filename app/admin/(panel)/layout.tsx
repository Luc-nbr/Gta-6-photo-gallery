import Link from "next/link";
import { LogoutButton } from "@/components/admin/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { site } from "@/lib/site";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="site-header wrap">
        <Link href="/" className="brand">
          {site.name}
        </Link>
        <nav aria-label="Beheer">
          <Link href="/admin">Foto’s</Link>
          <Link href="/admin/albums">Albums</Link>
          <Link href="/admin/dagfoto">Foto van de dag</Link>
          <Link href="/admin/gasten">Gastenlijst</Link>
          <Link href="/admin/over">Over jou</Link>
          <Link href="/admin/claude">Claude</Link>
          <LogoutButton />
          <ThemeToggle />
        </nav>
      </header>
      <main className="wrap page">{children}</main>
    </>
  );
}
