export function Setup() {
  return (
    <main className="wrap notice">
      <h1>Verbind je Supabase-project</h1>
      <p>De site werkt, maar weet nog niet waar je foto’s staan.</p>
      <ol>
        <li>
          Voer de bestanden uit <code>supabase/migrations</code> op volgorde uit in de SQL Editor
          van Supabase.
        </li>
        <li>
          Kopieer <code>.env.example</code> naar <code>.env.local</code> en vul de URL en de
          publishable key in.
        </li>
        <li>Herstart de site. In de README staat hoe je jezelf beheerder maakt.</li>
      </ol>
    </main>
  );
}
