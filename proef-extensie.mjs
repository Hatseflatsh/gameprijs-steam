import { chromium } from "playwright";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const manifest = JSON.parse(
  readFileSync(new URL("./extensie/manifest.json", import.meta.url)),
);
assert.equal(manifest.content_scripts[0].matches.length, 36);
assert.ok(
  manifest.content_scripts[0].matches.every((rule) =>
    /^https:\/\/[a-z0-9.-]+\//.test(rule),
  ),
);
assert.deepEqual(manifest.permissions, []);
assert.equal(manifest.host_permissions, undefined);
const temp = mkdtempSync(join(tmpdir(), "gp-e2e-"));
const dir = join(temp, "extensie");
execFileSync("unzip", [
  "-q",
  "uit/gameprijs-chrome-" + manifest.version + ".zip",
  "-d",
  dir,
]);
const context = await chromium.launchPersistentContext(join(temp, "profile"), {
  executablePath: process.env.CHROME || undefined,
  channel: "chromium",
  headless: true,
  locale: "nl-NL",
  viewport: { width: 390, height: 844 },
  args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
});
const calls = [];
const errors = [];
let heading = "Elden Ring (PC)";
const offer = {
  price_eur: 24,
  stock_confirmed: true,
  checkout_eur: 26,
  edition: "Standaard",
  activation: "Steam",
  checked_at: "2026-12-29T15:00:00Z",
  checkout_method: "iDEAL",
};
const game = {
  title: "Elden Ring",
  platform: "PC",
  slug: "elden-ring",
  checkout_country: "NL",
  offers: [
    { ...offer, store: "Eneba", prior_30d_low_eur: 23, prior_30d_days: 30 },
    { ...offer, store: "Steam", checkout_eur: 30 },
    { ...offer, store: "Andere Winkel", checkout_eur: 20.55 },
    { ...offer, store: "Negeer", checkout_eur: 1, stock_confirmed: false },
  ],
};
const xbox = {
  ...game,
  slug: "elden-ring-xbox",
  platform: "Xbox One en Xbox Series X|S",
  offers: [
    {
      ...offer,
      store: "Driffle",
      activation: "Xbox Live",
      checkout_method: "kaart of Wero",
      checkout_eur: 59.61,
      checkout_estimated: true,
    },
    {
      ...offer,
      store: "Microsoft Store",
      activation: "Xbox One en Xbox Series X|S",
      checkout_method: null,
      checkout_eur: 38.99,
    },
  ],
};
try {
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.protocol !== "https:") return route.continue();
    if (url.hostname === "gameprijs.nl") {
      calls.push(url.href);
      assert.equal(route.request().headers().cookie, undefined);
      assert.equal(route.request().headers().referer, undefined);
      const data = url.pathname.includes("search.json")
        ? { games: [game, { ...xbox, platform: "Xbox" }] }
        : url.pathname.endsWith("/elden-ring-xbox.json")
          ? xbox
          : url.pathname.includes("gratis-games")
            ? { free_now: [] }
            : game;
      return route.fulfill({
        json: data,
        headers: { "access-control-allow-origin": "*" },
      });
    }
    return route.fulfill({
      contentType: "text/html",
      body:
        '<!doctype html><meta charset="utf-8"><h1>' +
        heading +
        '</h1><div id="game_area_purchase">Winkel</div>',
    });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on("pageerror", (err) => errors.push(err.message));
  for (const url of [
    "https://store.steampowered.com/app/1234/",
    "https://www.eneba.com/nl/game/pc-test",
    "https://www.bol.com/nl/nl/p/elden-ring/5678",
    "https://www.amazon.com.be/dp/123456",
  ]) {
    await page.goto(url);
    const bar = page.locator("#gameprijs-balk section");
    const text = await bar.innerText();
    assert.match(text, /20,55 incl. iDEAL/);
    assert.match(text, /0% affiliate/);
    if (url.includes("eneba")) {
      assert.match(text, /2,00 extra/);
      assert.match(text, /5,45 goedkoper/);
      assert.match(text, /23,00/);
      if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
    }
    assert.equal(await bar.count(), 1);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    await bar.getByRole("button").click();
    assert.equal(await bar.count(), 0);
  }
  heading = "Elden Ring (Xbox Series X|S)";
  await page.goto("https://www.bol.com/nl/nl/p/elden-ring-xbox/7890");
  const xboxBar = page.locator("#gameprijs-balk section");
  assert.match(await xboxBar.innerText(), /38,99[\s\S]*Microsoft Store/);
  assert.doesNotMatch(await xboxBar.innerText(), /59,61|Wero|iDEAL/);
  assert.equal(
    await xboxBar.locator("a").first().getAttribute("href"),
    "https://gameprijs.nl/game/elden-ring-xbox",
  );
  const before = calls.length;
  heading = "Persoonlijke gegevens";
  await page.goto("https://www.amazon.nl/account/overview");
  await page.waitForTimeout(100);
  assert.equal(calls.length, before);
  assert.equal(await page.locator("#gameprijs-balk").count(), 0);
  const background = context.serviceWorkers()[0];
  assert.ok(background);
  await page.goto(
    "chrome-extension://" + new URL(background.url()).hostname + "/zoek.html",
  );
  await page.fill("#naam", "elden ring");
  await page.keyboard.press("Enter");
  await page.locator("#lijst li").first().waitFor();
  assert.equal(errors.length, 0);
  assert.ok(calls.some((url) => url.includes("steam-1234.json")));
  console.log(
    "Chromium OK: Steam, Eneba, bol (PC + Xbox), Amazon.be, account, popup, 390 px, " +
      calls.length +
      " lokale API-verzoeken",
  );
} finally {
  await context.close();
  rmSync(temp, { recursive: true, force: true });
}
