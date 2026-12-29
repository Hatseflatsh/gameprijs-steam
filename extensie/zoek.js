'use strict';
const SITE = 'https://gameprijs.nl';
const NL = /^nl/i.test(navigator.language);
const T = NL
  ? { wait: 'Even zoeken...', none: 'Geen game gevonden. Probeer een kortere naam.', off: 'Gameprijs.nl geeft nu geen antwoord. Probeer het zo nog eens.', unknown: 'geen prijs bekend', shops: (n) => (n === 1 ? '1 winkel' : `${n} winkels`), until: 'tot', normal: 'normaal' }
  : { wait: 'Searching...', none: 'No game found. Try a shorter name.', off: 'Gameprijs.nl does not answer right now. Try again in a moment.', unknown: 'no price known', shops: (n) => (n === 1 ? '1 shop' : `${n} shops`), until: 'until', normal: 'normally' };
const $ = (id) => document.getElementById(id);
if (!NL) {
  document.documentElement.lang = 'en';
  document.querySelector('h1').textContent = 'What does your game really cost?';
  document.querySelector('label').textContent = 'Name of a game';
  document.querySelector('button').textContent = 'Search';
  document.querySelector('#gratis h2').textContent = 'Free today';
}
const euro = (n) => '€ ' + Number(n).toFixed(2).replace('.', NL ? ',' : '.');
const ask = (path) => fetch(SITE + path, { credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal: AbortSignal.timeout(12000) }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });

/** One line that opens a page in a new tab: name and price above, details below. */
function line(href, name, price, left, right) {
  const li = document.createElement('li'), a = document.createElement('a');
  a.href = /^https:\/\/gameprijs\.nl\//.test(href) ? href : SITE + '/gratis-games'; a.target = '_blank'; a.rel = 'noopener';
  for (const [tag, cls, text] of [['b', '', name], ['span', 'prijs', price], ['span', '', left], ['span', 'winkel', right]]) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.textContent = text;
    a.append(n);
  }
  li.append(a);
  return li;
}

let last = 0;
async function search(name) {
  const turn = ++last;
  $('melding').textContent = T.wait;
  try {
    const { games = [] } = await ask('/api/v1/search.json?limit=6&q=' + encodeURIComponent(name));
    if (turn !== last) return;
    $('melding').textContent = games.length ? '' : T.none;
    $('gratis').hidden = true;
    $('lijst').replaceChildren(...games.map((g) => line(g.url, g.title, g.total_eur ? (g.estimated ? '± ' : '') + euro(g.total_eur) : T.unknown, [g.platform, g.shops ? T.shops(g.shops) : ''].filter(Boolean).join(', '), g.total_eur ? g.store || '' : '')));
  } catch { if (turn === last) $('melding').textContent = T.off; }
}
document.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const name = $('naam').value.trim(); if (name.length > 1) search(name); });

ask('/api/v1/gratis-games.json').then(({ free_now = [] }) => {
  const list = free_now.filter((g) => g.title && g.claim_url);
  if (!list.length || last) return;
  const day = (iso) => (iso ? `${T.until} ${new Date(iso).toLocaleString(NL ? 'nl-NL' : 'en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}` : '');
  document.querySelector('#gratis ul').replaceChildren(...list.map((g) => line(g.page || SITE + '/gratis-games', g.title, euro(0), g.store, day(g.free_until))));
  $('gratis').hidden = false;
}).catch(() => {});
$('naam').focus();
