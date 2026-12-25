import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap notice">
      <h1>Deze pagina bestaat niet</h1>
      <p>Misschien is de foto of de serie verwijderd.</p>
      <Link href="/" className="button">
        Naar de voorpagina
      </Link>
    </main>
  );
}
