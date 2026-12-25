# Leonida, een GTA 6-fotogalerij

Next.js-site met Supabase voor database, inloggen en opslag van de foto's.

- **Homepage**: een fototafel met de foto van de dag en losse afdrukken om mee te gooien (elke dag andere, of je eigen keuze), uitgelichte albums als
  stapeltjes, favorieten in een diacarrousel en de nieuwste foto's
- **Albums** en **Alle foto's**, met lightbox (pijltjestoetsen en vegen) en een deelbare pagina per foto die je kunt omdraaien
- **Verhalen**: per album een verhaallijn langs de foto's, afgespeeld in een van dertig thema's (theater, politieonderzoek,
  videogame en meer); de thema's staan in `components/story/`
- **Claude erbij**: een MCP-verbinding op `/mcp` waarmee Claude albums en foto's bekijkt en verhalen maakt en aanpast;
  de sleutel maak je op `/admin/claude`
- **Licht en donker thema** (wit met goud, zwart met goud); volgt je systeem tot je zelf kiest
- **Beheer** op `/admin`: meerdere foto's tegelijk uploaden, bewerken, verplaatsen en verwijderen, albums
  maken, uitlichten en op volgorde slepen, per album een omslag en lettertype kiezen, en de foto van de dag inplannen

## Installeren

1. Maak een project op [supabase.com](https://supabase.com).
2. Open daar de **SQL Editor** en voer deze vier bestanden na elkaar uit (inhoud plakken, **Run**):
   [`20261225000000_gallery.sql`](supabase/migrations/20261225000000_gallery.sql),
   [`20261226000000_albums_en_fototafel.sql`](supabase/migrations/20261226000000_albums_en_fototafel.sql),
   [`20261227000000_verhalen.sql`](supabase/migrations/20261227000000_verhalen.sql) en
   [`20261228000000_claude.sql`](supabase/migrations/20261228000000_claude.sql).
   Dit maakt de tabellen, de rechten en de opslagbucket `photos`.
3. Maak jezelf aan bij **Authentication > Users > Add user** (met e-mailadres en wachtwoord) en maak dat account
   beheerder in de SQL Editor:

   ```sql
   insert into public.admins
   select id from auth.users where email = 'jij@voorbeeld.nl';
   ```

4. Kopieer `.env.example` naar `.env.local` en vul de project-URL en de publishable key in.
5. Start de site:

   ```bash
   npm install
   ```

   ```bash
   npm run dev
   ```

   Open http://localhost:3000 en log in op http://localhost:3000/admin.

## Online zetten

**Coolify**: maak een applicatie van deze repository met build pack Nixpacks en poort `3000`. Zet beide
omgevingsvariabelen erin **voor de eerste build** en laat ze ook tijdens het bouwen beschikbaar zijn: Next.js bakt
`NEXT_PUBLIC_`-waarden in de site. Wijzig je ze later, bouw dan opnieuw.

**Vercel**: importeer de repository en vul dezelfde twee omgevingsvariabelen in.

## Goed om te weten

- **Beveiliging** zit in de database: iedereen mag lezen, alleen accounts in `admins` mogen schrijven. Openbare
  registratie heb je niet nodig; zet die uit bij de Auth-instellingen van Supabase.
- **Claude** komt alleen binnen met jouw sleutel, en die geeft in de database alleen toegang tot de verhalen. Gelekt of
  kwijt? Maak op `/admin/claude` een nieuwe; de oude werkt dan meteen niet meer.
- **Formaten**: de browser maakt bij het uploaden een kleine (960 px) en een grote (2560 px) versie. Het originele
  bestand bewaar je alleen als je dat aanvinkt.
- **Foto van de dag**: plan hem in door een foto in het beheer te openen en een datum te kiezen. Zonder planning
  loopt de site elke dag een foto verder. De dag wisselt om middernacht Nederlandse tijd.
- **Naam en teksten** van de site staan in `lib/site.ts`, de kleuren bovenaan `app/globals.css`.
- **Beweging**: de foto van de dag ontwikkelt zich met WebGL (`lib/develop-gl.ts`). Wie in het systeem "minder beweging"
  aan heeft staan, krijgt een rustige versie zonder animaties.
