import Link from "next/link";
import { LogoutButton } from "@/components/admin/logout-button";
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
          <LogoutButton />
        </nav>
      </header>
      <main className="wrap page">{children}</main>
    </>
  );
}
