// Opens real Steam pages, runs the script the way a script manager does and checks what appears.   node proef.mjs [map voor beelden]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
const { chromium } = require('playwright');
const code = readFileSync(new URL('./gameprijs-op-steam.user.js', import.meta.url), 'utf8');
const out = process.argv[2] || '';
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
let wrong = 0;
for (const [locale, app, expected] of [['nl-NL', '1086940', /Goedkoopst in Nederland/], ['en-US', '1245620', /Cheapest in the Netherlands/], ['nl-NL', '730', null]]) {
  const context = await browser.newContext({ locale, viewport: { width: 1200, height: 1500 } });
  await context.addCookies([{ name: 'birthtime', value: '631148401', domain: 'store.steampowered.com', path: '/' }, { name: 'wants_mature_content', value: '1', domain: 'store.steampowered.com', path: '/' }]);
  const page = await context.newPage();
  const asked = [];
  await page.exposeFunction('vraagProef', async (url) => { asked.push(url); const r = await fetch(url); return { status: r.status, responseText: await r.text() }; });
  await page.goto(`https://store.steampowered.com/app/${app}/?cc=nl&l=${locale === 'nl-NL' ? 'dutch' : 'english'}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(2500);
  await page.evaluate(`window.GM_xmlhttpRequest = (o) => window.vraagProef(o.url).then(o.onload, o.onerror);\n${code}`);
  await page.waitForTimeout(2500);
  const box = page.locator('#gameprijs-op-steam');
  const text = (await box.count()) ? await box.innerText() : null;
  const good = expected ? expected.test(text || '') : text === null;
  if (!good) wrong++;
  console.log(good ? 'goed' : 'FOUT', app, locale, JSON.stringify(text), asked.join(' '));
  if (text && out) await page.locator('#game_area_purchase').screenshot({ path: `${out}/steam-${app}.png` });
  await context.close();
}
await browser.close();
process.exit(wrong ? 1 : 0);
