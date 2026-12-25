import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Letters } from "@/components/letters";
import { getProfile } from "@/lib/queries";

export const metadata: Metadata = { title: "Over mij" };

export default async function AboutPage() {
  const { about, email, phone, instagram } = await getProfile();
  if (!about && !email && !phone && !instagram) notFound();
  return (
    <div className="wrap folio-page about">
      <h1>
        <Letters text="Over mij" />
      </h1>
      {about && <p className="about-text">{about}</p>}
      {(email || phone || instagram) && (
        <address>
          {email && (
            <a href={`mailto:${email}`} className="pencil-link">
              {email}
            </a>
          )}
          {phone && (
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="pencil-link">
              {phone}
            </a>
          )}
          {instagram && (
            <a href={`https://www.instagram.com/${instagram}/`} className="pencil-link">
              @{instagram}
            </a>
          )}
        </address>
      )}
    </div>
  );
}
