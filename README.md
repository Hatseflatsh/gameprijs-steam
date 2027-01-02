# Gameprijs.nl voor dertien winkels

Open een productpagina bij Steam, bol, Coolblue, MediaMarkt, Amazon, Nedgame, PlayStation, Nintendo, Eneba, Kinguin, G2A, Instant Gaming of Loaded. De balk toont een Nederlandse kassaprijs, ook op Belgische of andere toegestane winkelsites. De zoekknop werkt op alle tabbladen. Als de prijs is geschat staat er ±. Controleer altijd de regio, activering en uiteindelijke winkelprijs.

## In de winkels

[Firefox](https://addons.mozilla.org/nl/firefox/addon/gameprijs/) sinds 1 januari 2027 en [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/epncmjklliebgbnnfdclklnbfndnjbkm) sinds 29 december 2026, allebei versie 1.0.0. Die werkt op Steam en heeft het zoekvenster. De nieuwere versie in deze map staat nog niet in een winkel.

## Wanneer verschijnt de balk?

Op Steam gebruiken we het appnummer. Bij de overige winkels zoeken we alleen met een herkenbare game en platform op een productpagina. Alleen één exacte titel- en platformmatch komt in aanmerking. We slaan bundels, onduidelijke edities en gratis games over. We kiezen het laagste kassabedrag onder aanbiedingen met bevestigde voorraad en standaardeditie. Bij een gelijke prijs gaat een exact bedrag voor een schatting en vervolgens krijgt iDEAL of Wero de voorkeur. De balk noemt de betaalmethode als die bekend is. Bij Xbox controleren we de gevraagde generatie op de game én de activering. Een aanbod zonder bevestigde generatie vervalt bij een specifieke vraag naar Xbox One of Xbox Series. Een prijsverschil vereist dezelfde editie en activering in de API.

De 30-Dagen Kortings- & Prijshistorie Checker is een neutrale link. Een gemeten eerder minimum verschijnt pas als voor de betreffende aanbieding 30 volledige dagen beschikbaar zijn. Een juridisch oordeel is aan de toezichthouder of rechter.

## Privacy en toestemming

Het pakket leest lokaal productinformatie op de vermelde winkelhosts. Het stuurt het Steam-appnummer, of de titel en daarna de gamecode, naar de [open API](https://gameprijs.nl/developers). Zo verwerkt Gameprijs.nl welke games je bekijkt. De zoekfunctie verstuurt de ingevoerde term. De server ziet bij een verzoek je IP-adres. Geen verzending van winkel-URL, bestelgegevens, accountgegevens of cookies. Geen analysecode, advertenties of affiliate-links. Prijzen worden tot vijf minuten in werkgeheugen bewaard. Je kunt toegang in je browser beperken of de extensie verwijderen. Zie het [privacybeleid](https://gameprijs.nl/privacy-policy).

## Lokale controle en packaging

Gebruik Node.js 22+, zip en unzip. Bouw met `node maak-extensie.mjs`. Pak het juiste bestand uit `uit/` uit in een lege map en laad die bij de extensies van je browser. Voor Firefox kan dat als tijdelijke add-on via `about:debugging#/runtime/this-firefox`. Voor Safari is de ZIP invoer voor Apples converter en ondertekening. De bestanden zijn ongetekend en deze nieuwe versie is nog niet bij een winkel ingediend.

```sh
npm install --no-save playwright web-ext
npx playwright install chromium
node proef-extensie.mjs
node --test proef-xbox.mjs
tmp=$(mktemp -d)
unzip -q uit/gameprijs-firefox-2.0.1.zip -d "$tmp"
npx web-ext lint --source-dir "$tmp" --warnings-as-errors
```

De Chromium-proef gebruikt lokaal onderschepte winkelpagina's en fictieve prijzen. Een live Firefox-proef is optioneel met selenium-webdriver en geckodriver. Het aparte [Steam-userscript](gameprijs-op-steam.user.js) blijft als oudere versie beschikbaar. De vijf ZIP-bestanden gebruiken de nieuwe extensiecode.

MIT · Linktool B.V. · Bron [Gameprijs.nl](https://gameprijs.nl), prijsgegevens CC BY 4.0.
