# Gameprijs op Steam

Zie op de winkelpagina van een game op Steam meteen waar die game in Nederland het goedkoopst is, met de kosten aan de kassa erbij.

![De prijzen van Gameprijs.nl boven de koopknop van Steam](voorbeeld.png)

Bij keyshops staat vaak een lage prijs en komen er bij het afrekenen kosten bij. [Gameprijs.nl](https://gameprijs.nl) meet die kosten en vergelijkt wat je echt betaalt, naast de prijs van Steam en andere officiële winkels. Dit script zet die vergelijking op Steam zelf.

## Installeren

1. Zet een scriptbeheerder in je browser, bijvoorbeeld [Violentmonkey](https://violentmonkey.github.io/) of [Tampermonkey](https://www.tampermonkey.net/).
2. Open [gameprijs-op-steam.user.js](https://github.com/Hatseflatsh/gameprijs-steam/raw/main/gameprijs-op-steam.user.js) en kies *Installeren*.
3. Open een game op [store.steampowered.com](https://store.steampowered.com/). De prijzen staan boven de koopknop.

## Als extensie

In de map `extensie` staat hetzelfde als browserextensie voor Edge, Chrome en Firefox, met een zoekvenster voor alle games erbij. Zelf proberen:

- Edge en Chrome: open `chrome://extensions`, zet de ontwikkelaarsmodus aan, kies *Uitgepakte extensie laden* en wijs de map `extensie` aan.
- Firefox: open `about:debugging#/runtime/this-firefox`, kies *Tijdelijke add-on laden* en wijs `extensie/manifest.json` aan.

## Wat het script doet en niet doet

- Het haalt het nummer van de game uit het adres van de pagina en vraagt bij Gameprijs.nl de prijzen van die game op. In het zoekvenster van de extensie gaat ook mee wat je intypt. Meer wordt er niet verstuurd: geen naam, geen Steam-account en geen andere pagina's.
- De links gaan naar Gameprijs.nl. Daar staan geen advertenties en geen affiliatelinks.
- Een prijs met ± is geschat uit onze eigen [kassatests](https://gameprijs.nl/kassatest). Controleer de eindprijs bij de winkel.
- Kent Gameprijs.nl een game niet, of is hij gratis, dan zie je niets extra's.

## In English

A user script that shows, on the Steam store page of a game, where that game is cheapest in the Netherlands right now, with the fees at the checkout included. Install a script manager such as Violentmonkey, then open [gameprijs-op-steam.user.js](https://github.com/Hatseflatsh/gameprijs-steam/raw/main/gameprijs-op-steam.user.js). It sends only the app id of the game to Gameprijs.nl. The text is in English when your browser is not set to Dutch.

The prices come from the open data of Gameprijs.nl. You can use them too: [free game price API for the Netherlands](https://gameprijs.nl/developers).

## Testen

```bash
npm install playwright
node proef.mjs
```

De proef opent echte pagina's op Steam en kijkt of de prijzen verschijnen.

`node maak-extensie.mjs` maakt `extensie/steam.js` opnieuw uit het script en maakt in `uit/` twee pakketten: één voor Edge en Chrome en één voor Firefox. `node proef-extensie.mjs` laadt de extensie in Chromium en probeert beide onderdelen, `node proef-firefox.mjs` doet dat met het pakket voor Firefox.

MIT-licentie. Gameprijs.nl is een site van Linktool B.V. en hoort niet bij Valve of Steam.
