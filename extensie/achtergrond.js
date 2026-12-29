"use strict";
// CORS requests originate here so that the shop's URL never becomes a Referer.
const recent = new Map();
async function request(path) {
  const prior = recent.get(path);
  if (prior?.until > Date.now()) return prior.value;
  const response = await fetch("https://gameprijs.nl/api/v1/" + path, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const body = await response.json();
  if (recent.size > 49) recent.delete(recent.keys().next().value);
  recent.set(path, { value: body, until: Date.now() + 300000 });
  return body;
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || sender.frameId !== 0) return false;
  const { slug, query } = message || {};
  let endpoint;
  if (typeof slug === "string" && /^[a-z0-9-]{1,140}$/.test(slug)) {
    endpoint = "games/" + slug + ".json";
  } else if (
    typeof query === "string" &&
    query.length >= 2 &&
    query.length <= 90 &&
    !/[@<>\r\n]/.test(query)
  ) {
    endpoint = "search.json?limit=12&q=" + encodeURIComponent(query);
  } else return false;
  request(endpoint).then(reply, () => reply(null));
  return true;
});
