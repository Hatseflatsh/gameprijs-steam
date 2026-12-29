// ==UserScript==
// @name         Gameprijs op Steam: goedkoopste prijs in Nederland
// @name:en      Gameprijs on Steam: cheapest price in the Netherlands
// @namespace    https://gameprijs.nl/
// @version      1.0.0
// @description  Laat op een winkelpagina van Steam zien waar die game in Nederland nu het goedkoopst is, met de kosten aan de kassa erbij.
// @description:en  Shows on a Steam store page where that game is cheapest in the Netherlands right now, with the fees at the checkout included.
// @author       Gameprijs.nl
// @license      MIT
// @homepageURL  https://gameprijs.nl/
// @supportURL   https://github.com/Hatseflatsh/gameprijs-steam/issues
// @icon         https://gameprijs.nl/gameprijs-icon-01-192.png
// @match        https://store.steampowered.com/app/*
// @connect      gameprijs.nl
// @grant        GM_xmlhttpRequest
// @run-at       document-idle
// @noframes
// ==/UserScript==

/*
 * What it does: takes the number of the game from the address of the page, asks Gameprijs.nl for the prices of that game and shows them
 * above the buy button. Nothing else is sent: no name, no Steam account and no other page that you visit.
 * The links go to Gameprijs.nl, which has no ads and no affiliate links.
 */
(function () {
  'use strict';

  const API = 'https://gameprijs.nl/api/v1/games/steam-';
  const KEEP = 10 * 60 * 1000;
  const DUTCH = /^nl/i.test(navigator.language);
  const T = DUTCH
    ? { title: 'Goedkoopst in Nederland', official: 'Officiële winkel', keyshop: 'Keyshop', web: 'Webwinkel', at: 'bij', code: 'met code', fees: 'kosten aan de kassa meegerekend', about: 'kosten geschat uit eigen kassatests',
        ever: 'Laagste officiële prijs ooit', all: (n) => `Vergelijk alle ${n} winkels op Gameprijs.nl`, one: 'Bekijk de prijs op Gameprijs.nl', here: 'Steam is nu de goedkoopste.' }
    : { title: 'Cheapest in the Netherlands', official: 'Official store', keyshop: 'Key reseller', web: 'Web shop', at: 'at', code: 'with code', fees: 'checkout fees included', about: 'fees worked out from checkout tests',
        ever: 'Lowest official price ever', all: (n) => `Compare all ${n} shops on Gameprijs.nl`, one: 'See the price on Gameprijs.nl', here: 'Steam is the cheapest right now.' };

  const euro = (n) => '€ ' + Number(n).toFixed(2).replace('.', DUTCH ? ',' : '.');
  const day = (iso) => new Date(iso).toLocaleDateString(DUTCH ? 'nl-NL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  /** The prices, at most once per ten minutes for each game. Resolves to null when Gameprijs.nl does not know the game. */
  function prices(id) {
    const key = 'gameprijs-' + id;
    try {
      const kept = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (kept && Date.now() - kept.at < KEEP) return Promise.resolve(kept.game);
    } catch { /* storage can be off */ }
    return new Promise((resolve) => {
      GM_xmlhttpRequest({
        method: 'GET', url: API + id + '.json', timeout: 15000, anonymous: true,
        onload: (answer) => {
          let game = null;
          try { if (answer.status === 200) game = JSON.parse(answer.responseText); } catch { /* not an answer we can use */ }
          if (answer.status === 200 || answer.status === 404) {
            try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), game })); } catch { /* storage can be off */ }
          }
          resolve(game);
        },
        onerror: () => resolve(null), ontimeout: () => resolve(null),
      });
    });
  }

  function node(tag, style, text) {
    const n = document.createElement(tag);
    n.style.cssText = style;
    if (text) n.textContent = text;
    return n;
  }

  /** One row: what kind of shop, the total and the name of the shop. */
  function row(label, offer, strong) {
    const line = node('div', 'display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin-top:6px');
    line.append(node('span', 'min-width:118px;color:#8f98a0', label));
    line.append(node('b', `font-size:${strong ? 20 : 15}px;color:${strong ? '#4df0c8' : '#dfe3e6'};font-weight:600`, (offer.estimated ? '± ' : '') + euro(offer.total)));
    line.append(node('span', 'color:#c6d4df', `${T.at} ${offer.store}${offer.code ? ` ${T.code} ${offer.code}` : ''}`));
    return line;
  }

  function show(game) {
    const place = document.getElementById('game_area_purchase');
    if (!place || document.getElementById('gameprijs-op-steam')) return;
    const usable = (game.offers || []).filter((o) => o.checkout_eur > 0 && o.stock_confirmed !== false).sort((a, b) => a.checkout_eur - b.checkout_eur);
    if (!usable.length) return;
    const as = (o) => ({ total: o.checkout_eur, estimated: o.checkout_estimated === true, store: o.store, code: o.checkout_code, type: o.type });
    const best = as(usable[0]);
    const official = usable.find((o) => o.type === 'officieel');
    const kind = { officieel: T.official, webwinkel: T.web, keyshop: T.keyshop };

    const box = node('section', 'margin:0 0 16px;padding:14px 16px;border-radius:4px;background:#14142b;border-left:3px solid #4df0c8;font-size:14px;line-height:1.45;color:#c6d4df');
    box.id = 'gameprijs-op-steam';
    box.setAttribute('aria-label', T.title);
    box.append(node('div', 'font-size:16px;color:#fff', T.title));
    box.append(row(kind[best.type] || '', best, true));
    if (best.type === 'keyshop') box.append(node('div', 'color:#8f98a0;font-size:12px', best.estimated ? T.about : T.fees));
    if (official && best.type !== 'officieel') box.append(row(T.official, as(official), false));
    if (best.store === 'Steam') box.append(node('div', 'margin-top:4px', T.here));
    if (game.lowest_ever && game.lowest_ever.price_eur > 0 && game.lowest_ever.date) {
      box.append(node('div', 'margin-top:8px;color:#8f98a0;font-size:12px', `${T.ever}: ${euro(game.lowest_ever.price_eur)} ${T.at} ${game.lowest_ever.store} (${day(game.lowest_ever.date)})`));
    }
    const link = node('a', 'display:inline-block;margin-top:10px;color:#4df0c8;text-decoration:underline', usable.length > 1 ? T.all(usable.length) : T.one);
    link.href = game.url;
    link.target = '_blank';
    link.rel = 'noopener';
    box.append(link);
    place.prepend(box);
  }

  const id = (location.pathname.match(/^\/app\/(\d+)/) || [])[1];
  if (id && document.getElementById('game_area_purchase')) prices(id).then((game) => { if (game && !game.is_free) show(game); });
})();
