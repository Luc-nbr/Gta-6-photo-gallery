/*
 * Hoe een thema zich gedraagt: opening, indeling van de foto's, scrolleffect, het figuurtje
 * dat met je meereist als je scrolt, en wat de muis doet. Geen twee thema's zijn gelijk.
 */
export const openings = {
  boven: "decor bovenaan",
  hoog: "decor over het hele scherm",
  midden: "titelbord op de rand",
  achter: "decor blijft achter de foto’s staan",
  naast: "decor staat ernaast",
} as const;

export const layouts = {
  rijen: "foto’s in rijen",
  tafel: "foto’s los op tafel",
  lijn: "foto’s aan een waslijn",
  zaal: "foto’s groot, zoals in een museum",
  route: "foto’s langs een route",
  film: "foto’s rijden opzij als een film",
  stapel: "foto’s vallen op een stapel",
  kolommen: "foto’s in kolommen",
  boek: "foto’s in een open boek",
  dicht: "foto’s van rand tot rand",
  trap: "foto’s op een trap",
  wiel: "foto’s in een draaiend wiel",
} as const;

export const scrolls = {
  opklap: "klappen overeind",
  schuif: "schuiven van opzij binnen",
  val: "vallen op hun plek",
  ontwikkel: "ontwikkelen zich",
  zwaai: "zwaaien binnen",
  zoom: "komen op je af",
  rol: "rollen binnen",
  wis: "worden opengeschoven",
  drijf: "drijven op en neer",
  kantel: "draaien open als een deur",
  mist: "komen uit de mist",
  golf: "golven mee",
} as const;

export const mice = {
  volg: "een figuurtje volgt je muis",
  spoor: "je muis laat een spoor achter",
  lamp: "je muis is een lamp",
  zoek: "je muis is een zoeker die scherpstelt",
  radar: "je muis zendt een signaal uit",
  wind: "je muis maakt wind",
  kantel: "foto’s kantelen naar je muis",
  magneet: "foto’s komen naar je muis toe",
  rimpel: "je muis maakt kringen in het water",
  krijt: "je muis tekent een lijn",
  knal: "klikken geeft een knal",
  diepte: "het decor beweegt met je muis mee",
} as const;

export type Moves = {
  opening: keyof typeof openings;
  layout: keyof typeof layouts;
  scroll: keyof typeof scrolls;
  rider: string;
  mouse: keyof typeof mice;
  /** Welk figuurtje of welk deeltje bij de muis hoort. */
  with: string;
};

const table = `
amsterdam naast route opklap bike volg:bird
andorra hoog trap val sheep wind
antwerpen boven kolommen kantel tram diepte
athene midden zaal zoom boat kantel
barcelona boven tafel golf parrot spoor:confetti
belgrado achter dicht schuif tram magneet
bergen-stad midden lijn mist sail spoor:regen
berlijn boven dicht wis train krijt
bern naast boek opklap bear volg:bear
bilbao hoog film golf boat kantel
boedapest achter zaal ontwikkel tram lamp
boekarest boven trap kantel car magneet
bratislava midden rijen val boat diepte
brugge naast lijn drijf swan rimpel
brussel hoog wiel zoom tram knal:confetti
chisinau boven boek mist horse spoor:blad
delft midden kolommen opklap boat krijt
den-haag naast zaal schuif tram volg:bird
dresden achter boek kantel steamship lamp
dublin boven tafel zwaai sheep spoor:noot
dubrovnik hoog trap golf sail rimpel
edinburgh achter stapel mist sheep wind
eindhoven boven film zoom bus lamp
florence midden zaal ontwikkel motor diepte
frankfurt hoog dicht opklap plane magneet
gdansk naast kolommen drijf ship volg:bird
geneve midden film golf swan rimpel
gent achter route mist bike lamp
granada boven trap wis horse spoor:bloesem
groningen naast rijen schuif bike wind
hamburg hoog kolommen schuif ship spoor:regen
helsinki midden stapel mist ship spoor:sneeuw
innsbruck hoog route val train spoor:sneeuw
istanbul achter film drijf boat volg:bird
karlsruhe boven boek zoom tram kantel
keulen achter zaal opklap train radar
kiev midden wiel kantel tram lamp
kopenhagen naast tafel golf bike volg:swan
krakau boven stapel ontwikkel horse lamp
lissabon hoog trap schuif tram kantel
liverpool boven film zwaai ship spoor:noot
ljubljana naast boek golf boat volg:parrot
londen achter kolommen val bus spoor:regen
luxemburg midden route kantel tram diepte
lyon boven zaal wis car magneet
maastricht naast tafel ontwikkel boat knal:confetti
madrid midden dicht zoom car diepte
marseille hoog rijen drijf sail volg:fish
milaan boven film kantel tram zoek
minsk achter stapel schuif bus magneet
monaco hoog film schuif car zoek
moskou midden wiel val train spoor:sneeuw
munchen boven tafel val train knal:bel
napels naast lijn zwaai motor spoor:vonk
nice midden rijen golf sail spoor:stof
nicosia boven route drijf cat kantel
oslo achter dicht mist ship diepte
parijs naast zaal kantel bike spoor:blad
pisa boven stapel zwaai bike kantel
podgorica hoog route schuif bus wind
porto midden lijn golf tram volg:bird
praag achter boek ontwikkel tram lamp
pristina boven kolommen zoom bus krijt
reykjavik hoog stapel mist horse lamp
riga naast wiel opklap cat volg:cat
rome achter trap ontwikkel motor diepte
rotterdam hoog dicht val boat krijt
salzburg midden lijn drijf horse spoor:noot
san-marino naast trap opklap car wind
santorini hoog zaal drijf sail rimpel
sarajevo achter tafel mist tram spoor:stof
sevilla boven wiel golf horse knal:bloesem
sint-petersburg achter kolommen ontwikkel boat rimpel
skopje midden boek schuif bus magneet
sofia hoog tafel kantel tram spoor:sneeuw
stockholm naast film mist boat volg:sail
straatsburg midden kolommen drijf bike volg:swan
tallinn naast stapel val sheep lamp
tirana boven dicht golf bus krijt
turijn hoog boek zoom car zoek
utrecht achter route zwaai bike rimpel
vaduz midden trap mist deer diepte
valencia boven film wis bike volg:bird
valletta naast rijen wis boat rimpel
vaticaanstad midden zaal mist bird lamp
venetie achter wiel drijf gondola rimpel
verona naast boek ontwikkel horse spoor:hartje
vilnius boven tafel drijf balloon volg:balloon
warschau hoog kolommen kantel tram magneet
wenen boven wiel zwaai horse spoor:noot
zagreb naast route val tram kantel
zurich midden film opklap tram spoor:sneeuw
spot-hek boven film ontwikkel plane zoek
spot-gouden-uur achter zaal zoom plane lamp
spot-nacht hoog dicht mist bus lamp
spot-schrift midden boek val plane krijt
spot-toren naast rijen schuif heli radar
spot-propeller boven tafel rol prop volg:prop
spot-airshow hoog trap zwaai jet volg:jet
spot-strand achter lijn schuif plane volg:plane
spot-helikopter naast route drijf heli volg:heli
spot-radar midden wiel wis plane radar
spot-regen boven stapel wis plane spoor:regen
spot-kist hoog film zoom plane kantel
bos naast kolommen mist deer spoor:blad
berken midden lijn mist rabbit wind
bergen hoog stapel opklap balloon diepte
alpenweide boven route zwaai sheep volg:bee
strand midden tafel golf sail rimpel
duinen boven trap wis bike wind
wad achter rijen drijf boat rimpel
woestijn hoog zaal wis horse spoor:stof
jungle naast tafel zwaai parrot volg:parrot
waterval achter kolommen val boat spoor:bel
meer midden stapel drijf swan rimpel
heide boven rijen mist sheep volg:sheep
bollenveld achter dicht opklap bike spoor:bloesem
lavendel midden kolommen golf bike volg:bee
zonnebloemen naast wiel opklap bike volg:bee
klaprozen hoog tafel drijf horse spoor:bloesem
moeras naast film mist swan volg:bird
vulkaan achter stapel schuif heli spoor:vonk
gletsjer hoog dicht wis penguin spoor:sneeuw
grot achter lijn ontwikkel person lamp
koraalrif boven wiel drijf fish volg:fish
diepzee achter route drijf whale lamp
rivier naast route golf boat rimpel
dierentuin boven trap zoom elephant volg:parrot
vogels hoog lijn drijf bird volg:bird
papegaaien naast stapel zwaai parrot volg:parrot
flamingos midden trap drijf flamingo rimpel
katten boven kolommen rol cat volg:butterfly
honden naast tafel rol dog volg:ball
paarden hoog film schuif horse wind
vlinders midden wiel golf butterfly volg:butterfly
safari achter route zoom giraffe zoek
pinguins hoog trap schuif penguin spoor:sneeuw
uilen achter lijn kantel owl lamp
aquarium midden dicht drijf fish volg:fish
boerderij boven kolommen opklap sheep spoor:veer
bijen naast dicht zoom bee volg:bee
herten achter kolommen mist deer wind
lente midden lijn opklap rabbit spoor:bloesem
zomer hoog tafel zoom sail knal:bel
herfst boven stapel rol deer spoor:blad
winter naast zaal mist rabbit spoor:sneeuw
regen boven kolommen wis bus rimpel
onweer achter film zwaai car knal:vonk
mist achter zaal mist person magneet
noorderlicht hoog rijen golf rabbit krijt
zonsopkomst midden zaal golf sail lamp
zonsondergang achter trap drijf car diepte
sterren hoog wiel ontwikkel rocket spoor:ster
maan naast kolommen ontwikkel owl lamp
sneeuwstorm boven stapel schuif penguin spoor:sneeuw
kerst midden lijn zwaai deer spoor:lampje
oud-en-nieuw hoog dicht val car knal:ster
verjaardag boven wiel val balloonp knal:confetti
bruiloft midden boek drijf swan spoor:hartje
halloween achter tafel kantel cat volg:owl
pasen naast rijen rol egg volg:rabbit
koningsdag boven lijn golf boat knal:confetti
carnaval naast tafel schuif elephant knal:confetti
kermis hoog wiel rol horse spoor:lampje
festival achter dicht zwaai camper knal:confetti
valentijn midden stapel zoom balloonp spoor:hartje
sinterklaas boven route schuif steamship spoor:confetti
trein naast film schuif train diepte
stoomtrein boven route rol steam spoor:stof
camper naast route opklap camper volg:bird
roadtrip hoog film rol car diepte
wandelen midden route drijf person volg:dog
fietsen boven route golf bike wind
zeilen achter film golf sail wind
haven naast kolommen zwaai ship volg:bird
ski hoog trap rol person spoor:sneeuw
tropisch midden rijen zwaai boat volg:parrot
kamperen achter stapel mist camper spoor:vuurvlieg
ballonvaart hoog lijn zoom balloon volg:balloon
metro boven film wis train lamp
surfen naast rijen golf sail rimpel
kastelen achter boek opklap horse krijt
industrieel boven stapel opklap steam spoor:vonk
molens naast wiel golf bike wind
vuurtoren hoog zaal golf ship lamp
bruggen midden film drijf ship diepte
wolkenkrabbers achter dicht zoom heli kantel
kerken naast boek mist bird lamp
ruines achter trap val horse spoor:stof
modern midden dicht kantel car magneet
straat boven trap ontwikkel bus zoek
art-deco hoog zaal kantel car lamp
bauhaus naast dicht rol ball magneet
art-nouveau midden boek golf butterfly spoor:bloesem
jaren-zestig boven wiel rol flower knal:bloesem
jaren-zeventig hoog kolommen golf camper kantel
jaren-tachtig achter rijen zoom car spoor:ster
jaren-negentig midden tafel rol ball knal:confetti
delfts-blauw naast boek wis boat krijt
popart boven dicht zoom heart knal:ster
japan naast lijn mist bird spoor:bloesem
western boven film kantel horse spoor:stof
film-noir achter zaal wis car lamp
donkere-kamer naast lijn ontwikkel cat krijt
filmrol midden film ontwikkel car lamp
blauwdruk hoog kolommen wis plane krijt
krijtbord boven tafel wis bird krijt
origami midden trap opklap bird kantel
mozaiek hoog dicht kantel fish knal:confetti
stripboek boven rijen val heli knal:ster
circus hoog wiel zwaai elephant knal:confetti
ruimte achter route zoom rocket volg:ufo
ufo hoog tafel mist ufo volg:ufo
sprookje naast boek zoom horse spoor:ster
piraten achter route golf sail volg:parrot
koffie midden kolommen zwaai cup spoor:stof
bakkerij boven tafel mist cup spoor:sneeuw
keuken naast rijen val cup volg:bee
tuin hoog kolommen opklap rabbit volg:butterfly
boeken midden boek kantel cat volg:owl
muziek boven wiel ontwikkel note spoor:noot
concert achter dicht zoom camper lamp
voetbal midden rijen rol ball volg:ball
autos boven route schuif car zoek
motoren achter trap rol motor spoor:vonk
portret midden zaal wis person zoek
zwart-wit naast zaal ontwikkel car zoek
camera hoog stapel ontwikkel prop zoek
mode midden film wis swan spoor:confetti
familie naast lijn val dog volg:dog
speelgoed boven tafel zwaai train volg:rocket
`;

const byId = new Map(
  table
    .trim()
    .split("\n")
    .map((line) => {
      const [id, opening, layout, scroll, rider, mouse] = line.split(" ");
      const [kind, param = ""] = mouse.split(":");
      return [id, { opening, layout, scroll, rider, mouse: kind, with: param } as Moves];
    }),
);

export const getMoves = (id: string) => byId.get(id)!;

/** In gewone woorden, voor bij het kiezen in het beheer. */
export function tellMoves({ opening, layout, scroll, mouse }: Moves) {
  const text = `${openings[opening]}, ${layouts[layout]}, ze ${scrolls[scroll]}, ${mice[mouse]}`;
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}
