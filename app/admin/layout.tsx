import type { Metadata } from "next";
import "@fontsource/sansita/latin-700.css";
import "@fontsource/sansita/latin-ext-700.css";
import "./cms.css";

export const metadata: Metadata = {
  title: { absolute: "Beheer | Ruigbeeld", template: "%s | Beheer Ruigbeeld" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="cms">{children}</div>;
}
