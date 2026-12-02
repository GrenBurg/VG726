# VG726

Klein platform met een startpagina en negen onderdelen:

| Map | Wat |
|---|---|
| `/` | Startpagina: kies wat je wilt doen |
| `uitrusting/` | Uitrustingsgids voor nieuwe leden (klikbare soldaat, voor- en achterkant) |
| `carpoolkaart/` | Carpoolkaart: woonplaatsen van deelnemers om samen te rijden |
| `quiz/` | Quiz voor nieuwe leden; vragen staan in `quiz/vragen.js` |
| `melden/` | Melden oefenen: vijandmeldingen in het Duits schrijven (Wann, Wer, Wie, Wo); situaties staan in `melden/scenarios.js` |
| `setboek/` | Setboek, de sport-app (12-weken trainingsschema, werkt offline) |
| `reibert/` | Reibert Online: de inhoud van het boekje *Der Dienstunterricht im Heere* (2026), doorzoekbaar en met correcties |
| `funkgeraet/` | Bediensimulator Tornisterfunkgerät d2 (Torn.Fu.d2): opbouwen, afstemmen, morse-oefenen en online morsen via Ably |
| `downloads/` | Downloads: keuzemenu voor infobladen en kaarten |
| `downloads/infobladen/` | Infobladen: Merkblätter om af te drukken (Buchstabiertafel A6, Führungszeichen A5 gevouwen) |
| `downloads/drukwerken/` | Drukwerken: Das neue Soldaten-Liederbuch: losse bladzijden en een printbestand (2 A6-boekjes per A4) |
| `downloads/kaarten/` | Kaarten: kaartbladen in Meßtischblatt-stijl als PDF (Wilp, Haaksbergen) |
| `tarntafel/` | Tarntafel-generator: codetabel voor het Funksprechverkehr naar het systeem van de Tarntafel J.R. 726 (1942), af te drukken als PDF, met Excel-sleutel |
| `maps/` | Oud adres van de kaarten; stuurt door naar `downloads/kaarten/` |
| `tools/` | Gereedschap, geen onderdeel van de site: `messtischblatt/` maakt de kaartbladen, `controle/` test de hele site |

Alles is statische HTML en draait op GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / root**.
De site staat daarna op `https://grenburg.github.io/VG726/`.

Een nieuw onderdeel toevoegen: maak een eigen map met een `index.html` en zet er een tegel voor in de startpagina.

## Huisstijl

Alle pagina's behalve de Setboek en de Funkgerät delen de huisstijl *Feldgrau* uit `huisstijl.css`: donker veldgrijs, crèmekleurige tekst en goud als accent. Formulieren, kaarten en tekeningen (het Meldeblock, de tarntafel, de soldaat, de afbeeldingen in Reibert) blijven licht, als papier op een donkere ondergrond. Afgedrukt wordt alles gewoon zwart op wit.

Elke pagina houdt haar eigen `<style>` voor de opmaak van dat onderdeel; `huisstijl.css` wordt daarna geladen en zet de kleuren eroverheen. Kleuren aanpassen doe je op één plek: in `:root` bovenin `huisstijl.css`. Een nieuwe pagina in deze stijl laadt `huisstijl.css` en krijgt op `<body>` de klassen `hs hs-blad` (zie de uitleg bovenin `huisstijl.css`).

## Funkgerät d2: online morsen

GitHub Pages serveert alleen statische bestanden en kan dus geen tijdelijke Ably-toegangscode ophalen.
Wie op deze site online wil morsen, vult zelf een Ably-sleutel in het venster *Online* in; die wordt nergens opgeslagen.
Zet hiervoor bij voorkeur een aparte, beperkte sleutel aan (alleen `tornfud2-*` kanalen, rechten publish/subscribe/presence), nooit de root-sleutel.
Alles behalve online morsen werkt zonder sleutel.

## Tarntafel

De generator draait volledig in de browser. Dezelfde **sleutel** met dezelfde invoer geeft altijd dezelfde tafel, dus de leiding kan de tafel delen met een link (knop *Link kopiëren*, de invoer zit in de link na `#`). Afdrukken op A4 zonder marges; de Excel-sleutel bevat de Nederlandse vertaling van alle begrippen.

## Melden oefenen

De regels komen uit „Karten und Geländekunde“ (Meldungen) en „Der Marschkompaß“. Een nieuwe situatie voeg je toe in `melden/scenarios.js`: de situatietekst in nl/de/en, de verplichte punten als reguliere expressies (umlauts, ae en a tellen gelijk) en een voorbeeldmelding.

## Talen

De site is er in het Nederlands, Duits en Engels (Reibert blijft Nederlands). `i18n.js` zet de vlaggetjes rechtsboven en onthoudt de gekozen taal. Elke pagina laadt daarnaast een `vertalingen.js` met de Duitse en Engelse teksten; de sleutel is steeds de Nederlandse tekst. Nieuwe tekst toevoegen: geef het element `data-i18n` en zet de vertaling in `vertalingen.js`.

## Quiz-highscores

De quiz heeft oefenmodules per onderdeel en een examen van 35 vragen (5 per onderdeel; geslaagd bij minstens 60 % goed in elk onderdeel). De examenscore (in %) gaat naar een gedeelde highscorelijst in een Google Sheet. Eenmalig instellen:

1. Maak een nieuwe Google Sheet (bijvoorbeeld "VG726 Quiz Highscores").
2. **Extensies → Apps Script**, wis wat er staat en plak de inhoud van `quiz/highscore-google-sheet.gs`. Opslaan.
3. **Implementeren → Nieuwe implementatie → Web-app**. Uitvoeren als: *Ik*. Toegang: *Iedereen*. Toestemming geven.
4. Zet de Web-app-URL (eindigt op `/exec`) in `quiz/highscore-adres.js`.

Beheren: de scores staan in het tabblad "Highscores"; een regel wissen haalt iemand van de lijst. De lijst toont per naam de beste score.

## Controle

Bij elke push test GitHub automatisch de hele site (tabblad **Actions** → *Controle*). Elke pagina wordt geopend in het Nederlands, Duits en Engels, op een groot scherm en op een telefoon, en de quiz en Melden oefenen worden doorgeklikt. Een rood kruisje betekent dat er iets mis is; de uitleg staat in het verslag:

- JavaScript-fouten
- bestanden of links binnen de site die niet bestaan
- tekst zonder Duitse of Engelse vertaling
- pagina's die op een telefoon breder zijn dan het scherm

Teksten die bewust Duits of onvertaald blijven (zoals de Setboek en de Funkgerät, of winkelnamen) staan in `tools/controle/bewust-onvertaald.json`. Komt er een nieuw onderdeel bij, zet het dan ook in de lijst `PAGINAS` bovenin `tools/controle/controle.js`.

Zelf draaien (Node 18 of nieuwer):

```
cd tools/controle
npm install
npx playwright install chromium
node controle.js
```
