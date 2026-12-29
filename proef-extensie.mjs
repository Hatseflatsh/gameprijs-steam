// Loads the extension in Chromium and checks both parts on real pages.   node proef-extensie.mjs [map voor beelden] [map van de extensie]
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const require = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
const { chromium } = require('playwright');
const dir = process.argv[3] || new URL('./extensie', import.meta.url).pathname, out = process.argv[2] || '';
const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'gp-')), {
  executablePath: process.env.CHROME || undefined, headless: false, locale: 'nl-NL', viewport: { width: 1280, height: 800 },
  args: ['--headless=new', '--no-sandbox', '--lang=nl', `--disable-extensions-except=${dir}`, `--load-extension=${dir}`],
});
let wrong = 0;
const check = (good, what) => { if (!good) wrong++; console.log(good ? 'goed' : 'FOUT', what); };
await context.addCookies([{ name: 'birthtime', value: '631148401', domain: 'store.steampowered.com', path: '/' }, { name: 'wants_mature_content', value: '1', domain: 'store.steampowered.com', path: '/' }, { name: 'cookieSettings', value: encodeURIComponent('{"version":1,"preference_state":2}'), domain: 'store.steampowered.com', path: '/', secure: true }]);
const steam = await context.newPage();
await steam.goto('https://store.steampowered.com/app/1086940/?cc=nl&l=dutch', { waitUntil: 'domcontentloaded', timeout: 60000 });
const box = steam.locator('#gameprijs-op-steam');
await box.waitFor({ timeout: 20000 }).catch(() => {});
const text = (await box.count()) ? await box.innerText() : '';
check(/Nederland|Netherlands/.test(text) && /Gameprijs\.nl/.test(text), 'prijzen op Steam: ' + JSON.stringify(text.slice(0, 160)));
if (out) { await box.scrollIntoViewIfNeeded(); await steam.evaluate(() => window.scrollBy(0, 260)); await steam.waitForTimeout(800); await steam.screenshot({ path: `${out}/winkel-1.png` }); }
const manage = await context.newPage();
await manage.goto('chrome://extensions/');
const id = await manage.evaluate(() => new Promise((done) => chrome.developerPrivate.getExtensionsInfo({}, (all) => done(all.find((x) => /Gameprijs/.test(x.name))?.id))));
check(!!id, 'extensie geladen: ' + id);
const popup = await context.newPage();
await popup.setViewportSize({ width: 360, height: 620 });
const faults = []; popup.on('pageerror', (e) => faults.push(e.message)); popup.on('console', (m) => m.type() === 'error' && faults.push(m.text()));
await popup.goto(`chrome-extension://${id}/zoek.html`); await popup.waitForTimeout(2500);
if (out) await popup.screenshot({ path: `${out}/zoek-1.png` });
await popup.fill('#naam', 'gta 6'); await popup.keyboard.press('Enter'); await popup.waitForTimeout(3000);
const rows = await popup.locator('#lijst li').allInnerTexts();
check(rows.length > 0 && rows.some((r) => /€/.test(r)), 'zoeken: ' + JSON.stringify(rows.slice(0, 3)));
if (out) await popup.screenshot({ path: `${out}/zoek-2.png` });
await popup.fill('#naam', 'zzqqxx'); await popup.keyboard.press('Enter'); await popup.waitForTimeout(2000);
check((await popup.locator('#melding').innerText()).length > 5, 'niets gevonden: ' + await popup.locator('#melding').innerText());
check(!faults.length, 'geen fouten ' + faults.join(' | '));
await context.close();
process.exit(wrong ? 1 : 0);
