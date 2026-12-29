// Asks Gameprijs.nl for the prices of one game on behalf of steam.js. In Firefox a page of Steam does not let steam.js ask that itself.
'use strict';
chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  const app = String(message?.app ?? '');
  if (!/^\d+$/.test(app)) return false;
  fetch(`https://gameprijs.nl/api/v1/games/steam-${app}.json`, { credentials: 'omit', signal: AbortSignal.timeout(15000) })
    .then(async (answer) => reply({ status: answer.status, responseText: await answer.text() }))
    .catch(() => reply({ status: 0 }));
  return true; // the answer comes later
});
