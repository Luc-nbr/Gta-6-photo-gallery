import Link from "next/link";

export function Pager({
  page,
  pages,
  path,
  params = {},
}: {
  page: number;
  pages: number;
  path: string;
  params?: Record<string, string>;
}) {
  if (pages <= 1) return null;
  const href = (target: number) =>
    `${path}?${new URLSearchParams({ ...params, pagina: String(target) })}`;
  return (
    <nav className="pager" aria-label="Pagina’s">
      {page > 1 ? <Link href={href(Math.min(page - 1, pages))}>Vorige</Link> : <span />}
      <span>
        Pagina {page} van {pages}
      </span>
      {page < pages ? <Link href={href(page + 1)}>Volgende</Link> : <span />}
    </nav>
  );
}
