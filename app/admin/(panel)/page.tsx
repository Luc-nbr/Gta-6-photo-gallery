import type { Metadata } from "next";
import Link from "next/link";
import { formatMoment } from "@/lib/dates";
import { countLabel, photoAlt, photoUrl } from "@/lib/photo";
import { getLatestPhotos, getPhotoOfTheDay, getStats } from "@/lib/queries";
import { sections, type Section } from "@/lib/site";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Overzicht" };

const ids = Object.keys(sections) as Section[];

function size(bytes: number) {
  const megabytes = bytes / 1024 / 1024;
  const [amount, unit] = megabytes < 1000 ? [megabytes, "MB"] : [megabytes / 1024, "GB"];
  return `${amount.toLocaleString("nl-NL", { maximumFractionDigits: 1 })} ${unit}`;
}

export default async function OverviewPage() {
  await requireAdmin();
  const [stats, daily, ...latest] = await Promise.all([
    getStats(),
    getPhotoOfTheDay(),
    ...ids.map((section) => getLatestPhotos(section, 6, true)),
  ]);
  const recent = latest
    .flat()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6);

  const todo = stats
    ? [
        ...ids.flatMap((id) => {
          const { drafts, untitled, loose, draft_albums } = stats.sections[id];
          const { name } = sections[id];
          const photos = `/admin/fotos?deel=${id}`;
          return [
            { count: drafts, text: `in concept bij ${name}`, href: `${photos}&toon=concept` },
            { count: untitled, text: `zonder titel bij ${name}`, href: `${photos}&toon=titelloos` },
            { count: loose, text: `zonder album bij ${name}`, href: `${photos}&album=none` },
          ]
            .filter(({ count }) => count > 0)
            .map(({ count, text, href }) => ({ text: `${countLabel(count)} ${text}`, href }))
            .concat(
              draft_albums > 0
                ? {
                    text: `${draft_albums === 1 ? "1 album staat" : `${draft_albums} albums staan`} nog niet online bij ${name}`,
                    href: `/admin/albums?deel=${id}`,
                  }
                : [],
            );
        }),
        ...stats.hidden_stories.map(({ id, title }) => ({
          text: `Het verhaal van ${title} is nog verborgen`,
          href: `/admin/albums/${id}/verhaal`,
        })),
      ]
    : [];

  return (
    <>
      <h1>Overzicht</h1>

      {stats && (
        <div className="cms-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Onderdeel</th>
                <th scope="col">Foto’s</th>
                <th scope="col">Concept</th>
                <th scope="col">Ingepland</th>
                <th scope="col">Albums</th>
              </tr>
            </thead>
            <tbody>
              {ids.map((id) => {
                const row = stats.sections[id];
                const photos = `/admin/fotos?deel=${id}`;
                return (
                  <tr key={id} data-section={id}>
                    <th scope="row">{sections[id].name}</th>
                    <td>
                      <Link href={photos}>{row.photos}</Link>
                    </td>
                    <td>
                      <Link href={`${photos}&toon=concept`}>{row.drafts}</Link>
                    </td>
                    <td>
                      <Link href={`${photos}&toon=gepland`}>{row.planned}</Link>
                    </td>
                    <td>
                      <Link href={`/admin/albums?deel=${id}`}>{row.albums}</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="hint">Je foto’s nemen samen {size(stats.bytes)} opslag in.</p>
        </div>
      )}

      {recent.length > 0 && (
        <section>
          <h2>Laatst toegevoegd</h2>
          <ul className="cms-recent">
            {recent.map((photo) => (
              <li key={photo.id}>
                <Link href={`/admin/fotos?deel=${photo.section}&foto=${photo.id}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoUrl(photo.thumb_path)} alt={photoAlt(photo)} />
                  <span>{sections[photo.section].name}</span>
                  <small>{formatMoment(photo.created_at)}</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="cms-pair">
        {stats && (
          <section>
            <h2>Nog te doen</h2>
            {todo.length === 0 ? (
              <p>Niets. Alles heeft een titel en een plek.</p>
            ) : (
              <ul className="cms-todo">
                {todo.map(({ text, href }) => (
                  <li key={href}>
                    <Link href={href}>{text}</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        {daily && (
          <section>
            <h2>Foto van de dag</h2>
            <Link href="/admin/dagfoto" className="cms-daily">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(daily.thumb_path)} alt="" />
              <span>{daily.title || "Zonder titel"}</span>
            </Link>
          </section>
        )}
      </div>
    </>
  );
}
