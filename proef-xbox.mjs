import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Run the actual content script with a local product page and deterministic API replies.
// The browser packaging smoke test lives in proef-extensie.mjs.
const script = readFileSync(
  new URL("./extensie/vergelijk.js", import.meta.url),
  "utf8",
);
const slug = "elden-ring-xbox";
const both = "Xbox One en Xbox Series X|S";
const official = {
  store: "Microsoft Store",
  checkout_eur: 38.99,
  lowest: true,
  stock_confirmed: true,
  checkout_estimated: false,
  edition: "Standaard",
  activation: both,
};
const reseller = {
  ...official,
  store: "Driffle",
  checkout_eur: 59.61,
  lowest: false,
  activation: "Xbox Live",
  checkout_estimated: true,
  checkout_method: "kaart of Wero",
};
const title = "ELDEN RING";
const search = { title, platform: "Xbox", slug };
async function simulate({
  heading = "Elden Ring (Xbox)",
  hits = [search],
  game = {},
  offers = [reseller, official],
} = {}) {
  let panel = null;
  const calls = [];
  function node(tag) {
    return {
      tag,
      children: [],
      append(...children) {
        this.children.push(...children);
      },
      setAttribute() {},
      attachShadow() {
        return this;
      },
      after(el) {
        panel = el;
      },
    };
  }
  const page = {
    location: {
      hostname: "www.bol.com",
      pathname: "/nl/nl/p/elden-ring/1234/",
    },
    document: {
      getElementById: () => null,
      querySelectorAll: () => [],
      createElement: node,
      querySelector: (selector) =>
        selector.includes("h1")
          ? { ...node("h1"), textContent: heading }
          : null,
    },
    chrome: {
      runtime: {
        sendMessage: async (request) => {
          calls.push(request.query || request.slug);
          return request.query
            ? { games: hits }
            : {
                slug,
                title,
                platform: both,
                checkout_country: "NL",
                offers,
                ...game,
              };
        },
      },
    },
    setInterval() {},
  };
  runInNewContext(script, page, { timeout: 1000 });
  await new Promise((resolve) => setImmediate(resolve));
  const items =
    panel?.children.find((n) => n.tag === "section")?.children || [];
  return {
    text: items.map((x) => x.textContent).join(" "),
    link: items[0]?.href,
    calls,
  };
}
for (const label of [
  "Xbox",
  "Xbox One",
  "Xbox Series X|S",
  "Xbox Series X/S",
  "Xbox One en Xbox Series X|S",
]) {
  test(
    label + " selects the cheapest compatible total across payment methods",
    async () => {
      const { text, link, calls } = await simulate({
        heading: "Elden Ring (" + label + ")",
      });
      assert.deepEqual(calls, ["Elden Ring", slug]);
      assert.match(text, /38,99 .*Microsoft Store/);
      assert.doesNotMatch(text, /Driffle|Wero|iDEAL/);
      assert.equal(link, "https://gameprijs.nl/game/" + slug);
    },
  );
}
for (const [label, opts] of [
  [
    "activation contradicts the detail generation",
    {
      game: { platform: "Xbox One" },
      offers: [{ ...official, activation: "Xbox Series X|S" }],
    },
  ],
  [
    "Xbox One cannot use a Series-only activation",
    {
      heading: "Elden Ring Xbox One",
      offers: [{ ...official, activation: "Xbox Series X|S" }],
    },
  ],
  [
    "Series cannot use an Xbox One-only game",
    { heading: "Elden Ring Xbox Series X", game: { platform: "Xbox One" } },
  ],
  [
    "generation missing for a specific request",
    { heading: "Elden Ring Xbox One", offers: [reseller] },
  ],
  ["wrong product platform", { game: { platform: "PC" } }],
  ["different edition in the title", { game: { title: "Elden Ring Deluxe" } }],
  ["wrong slug", { game: { slug: "another-game" } }],
  [
    "other storefront activation",
    { offers: [{ ...official, activation: "Steam" }] },
  ],
  ["ambiguous results", { hits: [search, { ...search, slug: "other" }] }],
  ["nonstandard offer", { offers: [{ ...official, edition: "Deluxe" }] }],
  ["unconfirmed offer", { offers: [{ ...official, stock_confirmed: false }] }],
  ["unknown stock", { offers: [{ ...official, stock_confirmed: undefined }] }],
  ["missing edition", { offers: [{ ...official, edition: null }] }],
  ["multiple platforms", { heading: "Elden Ring PC + Xbox" }],
  ["Xbox 360", { heading: "Elden Ring Xbox 360" }],
  ["DLC", { heading: "Elden Ring Xbox DLC" }],
])
  test(label + " is not compared", async () =>
    assert.equal((await simulate(opts)).link, undefined),
  );
test("filter incompatible cheaper offers before sorting", async () => {
  const { text } = await simulate({
    offers: [
      { ...reseller, edition: "Ultimate", checkout_eur: 1 },
      { ...reseller, stock_confirmed: false, checkout_eur: 3 },
      { ...reseller, checkout_eur: 0 },
      official,
    ],
  });
  assert.match(text, /38,99 .*Microsoft Store/);
});
test("equal amounts prefer exact, then iDEAL or Wero", async () => {
  const lower = { ...reseller, checkout_eur: official.checkout_eur };
  assert.match(
    (await simulate({ offers: [lower, official] })).text,
    /Microsoft Store/,
  );
  assert.match(
    (
      await simulate({
        offers: [official, { ...lower, checkout_estimated: false }],
      })
    ).text,
    /Driffle/,
  );
});
