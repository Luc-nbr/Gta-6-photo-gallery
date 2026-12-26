import { cmsHost } from "./env";

/** Het adres waarop de bezoeker de site ziet, ook achter de proxy van Coolify. */
export function hostOf(headers: Headers) {
  const host = headers.get("x-forwarded-host")?.split(",")[0].trim() || headers.get("host");
  return (host || "localhost:3000").toLowerCase();
}

export function originOf(headers: Headers, host = hostOf(headers)) {
  const protocol =
    headers.get("x-forwarded-proto")?.split(",")[0].trim() ||
    (/^([a-z0-9-]+\.)*localhost(:|$)/.test(host) ? "http" : "https");
  return `${protocol}://${host}`;
}

/** Het adres van de openbare site; in het beheer is dat hetzelfde adres zonder "beheer." ervoor. */
export function siteOrigin(headers: Headers) {
  const host = hostOf(headers);
  return originOf(headers, host === cmsHost() ? host.replace(/^[^.]+\./, "") : host);
}

export function cmsOrigin(headers: Headers) {
  return originOf(headers, cmsHost() || hostOf(headers));
}
