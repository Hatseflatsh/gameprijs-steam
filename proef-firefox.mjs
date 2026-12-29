// Loads the package for Firefox in a real Firefox and checks both parts on real pages.   node proef-firefox.mjs [map voor beelden]
// Needs selenium-webdriver, and the paths of both programs in FIREFOX and GECKODRIVER.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(process.env.SELENIUM_FROM || import.meta.url);
const { Builder, By, Key } = require('selenium-webdriver');
const firefox = require('selenium-webdriver/firefox');
const here = (p) => new URL(p, import.meta.url).pathname, out = process.argv[2] || '';
const { version, browser_specific_settings: { gecko: { id } } } = JSON.parse(readFileSync(here('./extensie/manifest.json'), 'utf8'));
const HOST = '0c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e';
process.env.MOZ_REMOTE_ALLOW_SYSTEM_ACCESS = '1'; // without it Firefox does not open the pages of an extension for a test
const options = new firefox.Options().addArguments('-headless');
if (process.env.FIREFOX) options.setBinary(process.env.FIREFOX);
const settings = { 'intl.accept_languages': 'nl-NL, nl, en', 'extensions.webextensions.uuids': JSON.stringify({ [id]: HOST }) };
if (process.env.HTTPS_PROXY) {
  const { hostname, port } = new URL(process.env.HTTPS_PROXY);
  Object.assign(settings, { 'network.proxy.type': 1, 'network.proxy.ssl': hostname, 'network.proxy.ssl_port': Number(port) });
}
for (const [name, value] of Object.entries(settings)) options.setPreference(name, value);
const service = new firefox.ServiceBuilder(process.env.GECKODRIVER || undefined);
const driver = await new Builder().forBrowser('firefox').setFirefoxOptions(options).setFirefoxService(service).build();
let wrong = 0;
const check = (good, what) => { if (!good) wrong++; console.log(good ? 'goed' : 'FOUT', what); };
const text = async (css) => { if(css==='#gameprijs-balk') return driver.executeScript("return document.querySelector('#gameprijs-balk')?.shadowRoot?.querySelector('section')?.textContent || ''"); const found = await driver.findElements(By.css(css)); return found.length ? found[0].getText() : ''; };
const photo = async (name) => out && writeFileSync(`${out}/${name}.png`, await driver.takeScreenshot(), 'base64');
/** Waits until a part of the page holds what we look for, twenty seconds at most. */
async function wait(css, want) {
  for (let i = 0; i < 40; i++) { const now = await text(css); if (want.test(now)) return now; await driver.sleep(500); }
  return text(css);
}
try {
  await driver.manage().window().setRect({ width: 1280, height: 900 });
  await driver.installAddon(here('./uit/gameprijs-firefox-'+version+'.zip'), true);
  await driver.get(`moz-extension://${HOST}/zoek.html`);
  check(/€/.test(await wait('#gratis', /€/)), 'gratis games: ' + JSON.stringify(await text('#gratis')));
  await photo('firefox-zoek-1');
  await driver.findElement(By.id('naam')).sendKeys('gta 6', Key.RETURN);
  check(/€/.test(await wait('#lijst', /€/)), 'zoeken: ' + JSON.stringify((await text('#lijst')).slice(0, 120)));
  await photo('firefox-zoek-2');
  await driver.get('https://store.steampowered.com/');
  for (const cookie of [{ name: 'birthtime', value: '631148401' }, { name: 'wants_mature_content', value: '1' }]) await driver.manage().addCookie(cookie);
  for (const app of ['1086940', '1245620', '1174180']) {
    await driver.get(`https://store.steampowered.com/app/${app}/?cc=nl&l=dutch`);
    const seen = await wait('#gameprijs-balk', /€/);
    check(/NL/.test(seen) && /Gameprijs\.nl/.test(seen), `Steam ${app}: ` + JSON.stringify(seen.slice(0, 160)));
    if (app === '1086940' && seen) { await driver.executeScript(`document.getElementById('gameprijs-balk').scrollIntoView({ block: 'center' })`); await driver.sleep(800); await photo('firefox-steam'); }
  }
  await driver.get('https://store.steampowered.com/app/730/?cc=nl&l=dutch'); await driver.sleep(4000);
  check(!(await text('#gameprijs-balk')), 'niets extra bij een gratis game');
} finally { await driver.quit(); }
process.exit(wrong ? 1 : 0);
