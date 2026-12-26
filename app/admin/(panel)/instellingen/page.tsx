import type { Metadata } from "next";
import { headers } from "next/headers";
import { PasswordForm } from "@/components/admin/password-form";
import { cmsHost } from "@/lib/env";
import { hostOf, siteOrigin } from "@/lib/origin";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Instellingen" };

export default async function AdminSettingsPage() {
  await requireAdmin();
  const list = await headers();
  return (
    <>
      <h1>Instellingen</h1>
      <div className="cms-settings">
        <section>
          <h2>Adres van het beheer</h2>
          {cmsHost() ? (
            <p>
              Het beheer staat los van de site, op <b>{cmsHost()}</b>. Op {siteOrigin(list)} is het
              niet te vinden.
            </p>
          ) : (
            <>
              <p>
                Het beheer zit nu nog op het adres van de site zelf: {hostOf(list)}/admin. Zo geef
                je het een eigen adres:
              </p>
              <ol>
                <li>
                  Maak bij je domein een A-record <b>beheer</b> dat naar je server wijst.
                </li>
                <li>
                  Zet in Coolify bij Domains achter het bestaande adres een komma en{" "}
                  <b>https://beheer.{hostOf(list).replace(/^www\./, "")}</b>, en klik op Redeploy.
                </li>
                <li>
                  Werkt dat adres? Voeg dan de variabele <b>BEHEER_HOST</b> toe met de waarde{" "}
                  <b>beheer.{hostOf(list).replace(/^www\./, "")}</b> en klik nog eens op Redeploy.
                  Vanaf dan is het beheer op de site zelf weg.
                </li>
              </ol>
            </>
          )}
        </section>
        <section>
          <h2>Back-up</h2>
          <p>
            Eén bestand met al je titels, albums, verhalen, teksten en de planning. De foto’s zelf
            zitten er niet in; bewaar je originelen dus ook ergens anders.
          </p>
          <a href="/admin/back-up" className="button quiet" download>
            Back-up downloaden
          </a>
        </section>
        <section>
          <h2>Wachtwoord wijzigen</h2>
          <PasswordForm />
        </section>
      </div>
    </>
  );
}
