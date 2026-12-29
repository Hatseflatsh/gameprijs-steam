(() => {
  "use strict";
  const base = "https://gameprijs.nl";
  const host = location.hostname.replace(/^www\./, "");
  const store = {
    "store.steampowered.com": "Steam",
    "bol.com": "Bol",
    "coolblue.nl": "Coolblue",
    "mediamarkt.nl": "MediaMarkt",
    "amazon.nl": "Amazon.nl",
    "nedgame.nl": "Nedgame",
    "store.playstation.com": "PlayStation Store",
    "nintendo.nl": "Nintendo eShop",
    "eneba.com": "Eneba",
    "g2a.com": "G2A",
    "kinguin.net": "Kinguin",
    "instant-gaming.com": "Instant Gaming",
    "loaded.com": "Loaded",
  }[host];
  const reseller = [
    "Eneba",
    "G2A",
    "Kinguin",
    "Instant Gaming",
    "Loaded",
  ].includes(store);
  const euro = (n) =>
    new Intl.NumberFormat("nl-NL", {
      style: "currency",
      currency: "EUR",
    }).format(n);
  const norm = (s) =>
    String(s)
      .normalize("NFD")
      .replace(/\p{M}|[™®©]/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const ask = (data) => chrome.runtime.sendMessage(data);
  const platformPatterns = [
    ["PS5", /\b(?:playstation\s*5|ps5)\b/i],
    ["PS4", /\b(?:playstation\s*4|ps4)\b/i],
    ["Switch 2", /\b(?:nintendo\s+)?switch\s*2\b/i],
    ["Switch", /\b(?:nintendo\s+)?switch\b/i],
    ["Xbox", /\bxbox(?:\s+(?:one|series\s*[xs]?(?:\s*\/\s*s)?))?\b/i],
    ["PC", /\b(?:pc|steam|windows)\b/i],
  ];

  function product() {
    if (host === "store.steampowered.com") {
      const match = location.pathname.match(/^\/app\/(\d{1,12})(?:\/|$)/);
      return match && { slug: "steam-" + match[1] };
    }
    const heading = document.querySelector(
      '#productTitle,h1,[data-qa="mfe-game-title#name"]',
    );
    if (
      !heading ||
      /\/(?:account|cart|orders?|login|checkout|winkelwagen|search|zoeken)(?:\/|$)/i.test(
        location.pathname,
      )
    )
      return;
    let json;
    for (const tag of document.querySelectorAll(
      'script[type="application/ld+json"]',
    )) {
      if (tag.textContent.length > 200000) continue;
      try {
        const parsed = JSON.parse(tag.textContent);
        json = [parsed]
          .flat()
          .flatMap((v) => v?.["@graph"] || v)
          .find((v) => ["Product", "VideoGame"].includes(v?.["@type"]));
        if (json) break;
      } catch {
        /* malformed shop metadata */
      }
    }
    if (
      !json &&
      !/\/(?:product|products|p|dp|gp\/product|game|games|nl\/game|concept|category\/games)\/|(?:-key-|-i100|-pc-|\.html$)/i.test(
        location.pathname,
      )
    )
      return;
    const raw = String(json?.name || heading.textContent).trim();
    if (
      raw.length < 2 ||
      raw.length > 145 ||
      /[@<>\r\n]|https?:|account|gift card|tegoed|dlc|upgrade|deluxe|bundle|controller|headset|console|accessoire|expansion|season pass|game pass|ultimate edition|artbook|soundtrack|guide|strategy book|collectible|steelbook|amiibo|vpn|\b(?:us|usa|asia|turkey|latam)\b/i.test(
        raw,
      )
    )
      return;
    const context =
      raw +
      " " +
      String(json?.gamePlatform || "") +
      " " +
      (document.querySelector('[data-qa="mfe-game-title#platform-tags"]')
        ?.textContent || "");
    const found = platformPatterns.filter(([, re]) => re.test(context));
    if (found[0]?.[0] === "Switch 2" && found[1]?.[0] === "Switch")
      found.splice(1, 1);
    if (found.length !== 1) return;
    const [platform, pattern] = found[0];
    const query = raw
      .replace(pattern, " ")
      .replace(
        /\b(steam|global|europe|eu|cd key|key|downloadcode|digitaal|standard edition|digital code|digital download)\b/gi,
        " ",
      )
      .replace(/[\s()[\]{}|–—-]+$/, "")
      .replace(/^[\s()[\]{}|–—-]+/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (query.length < 2 || query.length > 90) return;
    return { query, platform };
  }

  function draw(game) {
    if (
      game?.is_free ||
      !/^[a-z0-9-]{1,140}$/.test(game?.slug || "") ||
      game.checkout_country !== "NL"
    )
      return;
    const offers = (game.offers || []).filter(
      (o) =>
        o.stock_confirmed !== false &&
        Number.isFinite(o.checkout_eur) &&
        (store !== "Steam" || o.activation === "Steam") &&
        o.checkout_eur > 0 &&
        !/gocdkeys?|gcdk|allkeyshop|keyradar/i.test(o.checkout_code || "") &&
        (!o.edition || /^(standaard|standard)$/i.test(o.edition)),
    );
    const best =
      offers
        .filter((o) => /ideal|wero/i.test(o.checkout_method || ""))
        .sort((a, b) => a.checkout_eur - b.checkout_eur)[0] ||
      offers.sort((a, b) => a.checkout_eur - b.checkout_eur)[0];
    if (!best) return;
    const own =
      store &&
      offers.find(
        (o) => norm(o.store) === norm(store) && o.edition === best.edition,
      );
    const gap =
      own &&
      own.activation === best.activation &&
      Math.round(100 * (own.checkout_eur - best.checkout_eur));
    const hostNode = document.createElement("aside");
    hostNode.id = "gameprijs-balk";
    const root = hostNode.attachShadow({ mode: "open" });
    function node(tag, value) {
      const n = document.createElement(tag);
      n.textContent = value;
      return n;
    }
    function link(title, path) {
      const a = node("a", title);
      a.href = base + path;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      return a;
    }
    root.append(
      node(
        "style",
        ":host{all:initial;display:block;margin:10px 0;max-width:100%;color-scheme:dark}section{font:14px/1.45 system-ui;color:#fafaff;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:12px 14px;background:#11122c;border-radius:10px;box-shadow:inset 4px 0 #53efd0;overflow-wrap:anywhere}a{color:#58efd4;font-weight:650;text-underline-offset:3px}small{color:#dad9f7;font-size:12px}button{cursor:pointer;background:none;color:#fff;border:0;margin-inline-start:auto;font-size:20px;line-height:1;min-width:28px;min-height:28px}strong{color:#ffcf77}",
      ),
    );
    const box = node("section", "");
    box.setAttribute("aria-label", "Prijsvergelijking voor Nederland");
    const when = Date.parse(best.checked_at);
    const method = best.checkout_method ? " incl. " + best.checkout_method : "";
    const code = best.checkout_code ? " met code " + best.checkout_code : "";
    const amount =
      (best.checkout_estimated ? "± " : "") + euro(best.checkout_eur);
    box.append(
      link(
        "Gameprijs.nl · NL aan de kassa " + amount + method,
        "/game/" + game.slug,
      ),
    );
    box.append(
      node(
        "span",
        game.title + " (" + game.platform + ") bij " + best.store + code,
      ),
    );
    if (gap > 0)
      box.append(
        node(
          "b",
          (own.checkout_estimated || best.checkout_estimated ? "± " : "") +
            euro(gap / 100) +
            " goedkoper dan " +
            own.store,
        ),
      );
    if (reseller) {
      const fee =
        own && Number.isFinite(own.price_eur)
          ? own.checkout_eur - own.price_eur
          : null;
      box.append(
        node(
          "strong",
          fee > 0.004
            ? (own.checkout_estimated ? "± " : "") +
                euro(fee) +
                " extra bij afrekenen"
            : "Controleer toeslagen en optionele extra’s.",
        ),
      );
    }
    let badge = "30-Dagen Kortings- & Prijshistorie Checker";
    if (
      own?.prior_30d_days === 30 &&
      Number.isFinite(own.prior_30d_low_eur) &&
      own.prior_30d_low_eur > 0
    ) {
      badge +=
        " · vorig minimum " +
        euro(own.prior_30d_low_eur) +
        " · juridisch oordeel aan toezichthouder of rechter";
    }
    box.append(link(badge, "/30-dagen-kortingschecker"));
    box.append(
      node(
        "small",
        "0% affiliate" +
          (Number.isFinite(when)
            ? " · " +
              new Date(when).toISOString().slice(0, 16).replace("T", " ") +
              " UTC"
            : ""),
      ),
    );
    const close = node("button", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Prijsvergelijking sluiten");
    close.onclick = () => hostNode.remove();
    box.append(close);
    root.append(box);
    const anchor = document.querySelector(
      '#game_area_purchase,#productTitle,h1,[data-qa="mfe-game-title#name"]',
    );
    if (anchor?.id === "game_area_purchase") anchor.before(hostNode);
    else anchor?.after(hostNode);
  }

  let current = "",
    token = 0,
    tries = 0;
  async function check() {
    if (location.pathname !== current) {
      current = location.pathname;
      tries = 0;
      token++;
      document.getElementById("gameprijs-balk")?.remove();
    }
    if (tries++ > 8) return;
    const input = product();
    if (!input) return;
    tries = 99;
    const id = token;
    let slug = input.slug;
    if (!slug) {
      const results = await ask({ query: input.query });
      const matches = results?.games?.filter(
        (g) =>
          norm(g.title) === norm(input.query) &&
          norm(g.platform) === norm(input.platform),
      );
      if (matches?.length !== 1) return;
      slug = matches[0].slug;
    }
    const game = await ask({ slug });
    if (
      game &&
      id === token &&
      current === location.pathname &&
      (!input.query ||
        (norm(game.title) === norm(input.query) &&
          norm(game.platform) === norm(input.platform)))
    )
      draw(game);
  }
  const run = () => {
    if (!document.hidden) check().catch(() => {});
  };
  run();
  setInterval(run, 1400);
})();
