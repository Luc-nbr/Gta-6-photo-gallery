# Ruigbeeld

Next.js-site met Supabase voor database, inloggen en opslag van de foto's. De site heeft deze onderdelen:

- **Portfolio** (`/`, openbaar): de naam als beeldmerk ("Ruig" gescheurd uit papier, "beeld" geknipt uit de
  bovenste foto), een stapel afdrukken die zich voor je ogen ontwikkelen, een foto met een verschuifbare scheur van
  ruwe afdruk naar beeld, stroken en een muur vol foto's (favorieten eerst, de rest ligt elke dag anders), de openbare
  verhalen, series als stroken die je opzij trekt, **Werk** met alle series en foto's, en **Over mij**
  met je eigen tekst en contactgegevens. Elk album kan een van de 231 thema's krijgen: 92 Europese steden, 12 keer
  vliegtuigspotten en 127 andere. Een thema bepaalt het papieren decor, het titelbord, de kleuren, de letters, de
  lijstjes, de indeling van de foto's, wat er gebeurt bij het scrollen en wat de muis doet
- **Kaart** (`/kaart`, openbaar): een wereldkaart van geknipt papier met een speld per portfolio-album, een draad wol op
  volgorde van de reis en een vliegtuigje dat hem navliegt. Een album met een stad als thema hangt er vanzelf; andere
  plekken prik je in het beheer
- **Flightsim** (`/flightsim`, openbaar): je begint boven een wolkendek dat meebeweegt met je muis, zakt al scrollend
  door de wolken en landt op de baan. Foto's rijden heel en onbijgesneden voorbij op een bagageband, albums staan op
  een klapperend vertrekbord
- **GTA 6** (`/gta`, 18+ en alleen voor de gastenlijst): het strand van Vice City,
  overdag in pastel en 's avonds in neon, met een fototafel met de foto van de dag, albums als stapeltjes,
  favorieten in een diacarrousel en foto's die je kunt omdraaien

Verder:

- **Gastenlijst** in het beheer: iedereen krijgt een eigen code of link, en bevestigt bij de deur 18 jaar of
  ouder te zijn. Van de lijst af is meteen weer buiten
- **Verhalen**: per album een verhaallijn langs de foto's, afgespeeld in een van dertig thema's (theater,
  politieonderzoek, videogame en meer); de thema's staan in `components/story/`
- **Claude erbij**: een MCP-verbinding op `/mcp` waarmee Claude albums en foto's bekijkt en verhalen maakt en aanpast;
  de sleutel maak je in het beheer bij Claude
- **Licht en donker thema**; volgt je systeem tot je zelf kiest
- **Beheer** op een eigen adres, los van de site: per onderdeel uploaden en bewerken, zoeken en filteren, concepten en
  inplannen, albums op volgorde slepen, de foto van de dag, teksten van de site, een prullenbak met terugzetten en een
  back-up. De site zelf verwijst er nergens naar

## Installeren

1. Maak een project op [supabase.com](https://supabase.com).
2. Open daar de **SQL Editor** en voer deze negen bestanden na elkaar uit (inhoud plakken, **Run**):
   [`20261225000000_gallery.sql`](supabase/migrations/20261225000000_gallery.sql),
   [`20261226000000_albums_en_fototafel.sql`](supabase/migrations/20261226000000_albums_en_fototafel.sql),
   [`20261227000000_verhalen.sql`](supabase/migrations/20261227000000_verhalen.sql),
   [`20261228000000_claude.sql`](supabase/migrations/20261228000000_claude.sql),
   [`20261229000000_ruigrok.sql`](supabase/migrations/20261229000000_ruigrok.sql),
   [`20261230000000_flightsim.sql`](supabase/migrations/20261230000000_flightsim.sql),
   [`20261231000000_beheer.sql`](supabase/migrations/20261231000000_beheer.sql),
   [`20270101000000_albumthema.sql`](supabase/migrations/20270101000000_albumthema.sql) en
   [`20270102000000_wereldkaart.sql`](supabase/migrations/20270102000000_wereldkaart.sql).
   Dit maakt de tabellen, de rechten en de opslagbuckets `photos` (GTA 6, op slot) en `portfolio`
   (portfolio en Flightsim, openbaar).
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

### Het beheer een eigen adres geven

Zolang `BEHEER_HOST` leeg is, zit het beheer op `/admin` van de site. Zo haal je het daar weg:

1. Maak bij je domein een A-record `beheer` naar het IP-adres van je server.
2. Zet in Coolify bij **Domains** beide adressen, met een komma ertussen:
   `https://jouwsite.nl,https://beheer.jouwsite.nl`. Klik op **Redeploy** en kijk of je op het nieuwe adres kunt inloggen.
3. Voeg de omgevingsvariabele `BEHEER_HOST` toe met de waarde `beheer.jouwsite.nl` en klik nog eens op **Redeploy**.

Vanaf dan geeft `/admin` op de site "Deze pagina bestaat niet", en ben je daar een gewone bezoeker, ook als je in het
beheer bent ingelogd. Zet jezelf op de gastenlijst om GTA 6 op de site te bekijken. Het adres moet het adres van de site
zijn met één woord ervoor. Kom je er niet meer in? Maak `BEHEER_HOST` leeg en bouw opnieuw.

**Vercel**: importeer de repository en vul dezelfde twee omgevingsvariabelen in.

## Goed om te weten

- **Beveiliging** zit in de database: iedereen mag het portfolio en Flightsim lezen, GTA 6 (ook de fotobestanden) alleen de
  beheerder en gasten met een geldige code, en alleen accounts in `admins` mogen schrijven. Openbare
  registratie heb je niet nodig; zet die uit bij de Auth-instellingen van Supabase.
- **Claude** komt alleen binnen met jouw sleutel, en die geeft in de database alleen toegang tot het lezen van
  albums en foto's, ook die van GTA 6, en het bewerken van verhalen. Gelekt of
  kwijt? Maak in het beheer een nieuwe; de oude werkt dan meteen niet meer.
- **Weggooien** gaat via de prullenbak. De foto is meteen van de site, maar de bestanden blijven bewaard (en tellen mee
  voor je opslag) tot je ze daar voorgoed verwijdert.
- **Concepten** ziet alleen de beheerder, en Claude met jouw sleutel. Een foto in een album dat concept is, is zelf ook
  niet te zien. Ingeplande foto's komen vanzelf online.
- **Formaten**: de browser maakt bij het uploaden een kleine (960 px) en een grote (2560 px) versie. Het originele
  bestand bewaar je alleen bij GTA 6, en als je dat aanvinkt.
- **Foto van de dag**: plan hem in door een foto in het beheer te openen en een datum te kiezen. Zonder planning
  loopt de site elke dag een foto verder. De dag wisselt om middernacht Nederlandse tijd.
- **Naam** van de site staat in `lib/site.ts`, de kleuren bovenaan `app/globals.css`, het ontwerp van het portfolio in
  `app/(portfolio)/portfolio.css` en dat van Flightsim in `app/(vlucht)/flightsim/flight.css`,
  dat van GTA 6 in `app/(gta)/gta/vice.css` en dat van het beheer in `app/admin/cms.css`. De standaardteksten staan in
  `lib/texts.ts`.
- **Albumthema's** kies je in het beheer bij een album van het portfolio. De tekeningen staan als korte regels tekst in
  `lib/looks/cities.ts` en `lib/looks/themes.ts` (de tekentaal staat uitgelegd in `lib/looks/kit.ts`), de indeling, het
  scrollen en de muis per thema in `lib/looks/moves.ts`. Een thema erbij is dus twee regels. Scrolleffecten werken in
  browsers die `animation-timeline` kennen; in andere staan de foto's gewoon stil.
- **De kaart** staat in `components/atlas/` en `lib/atlas/`. De landen en de zoeklijst met plaatsen komen uit
  [Natural Earth](https://www.naturalearthdata.com) (publiek domein) en zijn gemaakt met `scripts/atlas.mjs`.
- **Beweging**: de foto van de dag ontwikkelt zich met WebGL (`lib/develop-gl.ts`). Wie in het systeem "minder beweging"
  aan heeft staan, krijgt een rustige versie zonder animaties.
