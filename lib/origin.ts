/** Het adres waarop de bezoeker de site ziet, ook achter de proxy van Coolify. */
export function originOf(headers: Headers) {
  const first = (name: string) => headers.get(name)?.split(",")[0].trim();
  const host = first("x-forwarded-host") || headers.get("host") || "localhost:3000";
  const protocol = first("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}
