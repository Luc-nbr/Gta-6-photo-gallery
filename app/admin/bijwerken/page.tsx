export default function UpdatePage() {
  return (
    <main className="wrap notice">
      <h1>Eerst de database bijwerken</h1>
      <p>
        Voer <code>20261229000000_ruigrok.sql</code> uit in de SQL Editor van Supabase. Tot die tijd
        blijft GTA 6 voor iedereen dicht.
      </p>
      <a href="/admin" className="button">
        Gedaan, naar het beheer
      </a>
    </main>
  );
}
