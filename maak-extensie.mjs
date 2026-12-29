// Makes extensie/steam.js from the user script, so both always show the same, and packs the extension for each store.   node maak-extensie.mjs
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const here = (p) => new URL(p, import.meta.url).pathname;
const source = readFileSync(here('./gameprijs-op-steam.user.js'), 'utf8');
const manifest = JSON.parse(readFileSync(here('./extensie/manifest.json'), 'utf8')), { version } = manifest;
if (!source.includes(`@version      ${version}\n`)) throw new Error('The user script and the extension have different versions');
const code = source.slice(source.indexOf('// ==/UserScript==') + '// ==/UserScript=='.length).trimStart();
writeFileSync(here('./extensie/steam.js'), `// Made from gameprijs-op-steam.user.js by maak-extensie.mjs. Change that file, not this one.
const GM_xmlhttpRequest = ({ url, onload, onerror }) => {
  chrome.runtime.sendMessage({ app: url.match(/steam-(\\d+)\\.json$/)[1] }).then((answer) => (answer?.status ? onload(answer) : onerror()), onerror);
};

${code}`);

/** The folder holds one manifest that both kinds of browser can load. Each store gets only the part for its own browser. */
const { browser_specific_settings, background: { service_worker, scripts }, ...both } = manifest;
mkdirSync(here('./uit'), { recursive: true });
for (const [name, own] of [['edge-chrome', { background: { service_worker } }], ['firefox', { background: { scripts }, browser_specific_settings }]]) {
  const folder = join(mkdtempSync(join(tmpdir(), 'gp-')), 'extensie'), zip = here(`./uit/gameprijs-${name}-${version}.zip`);
  cpSync(here('./extensie'), folder, { recursive: true });
  writeFileSync(join(folder, 'manifest.json'), JSON.stringify({ ...both, ...own }, null, 2) + '\n');
  rmSync(zip, { force: true });
  execFileSync('zip', ['-qr', '-X', zip, '.'], { cwd: folder });
  console.log(zip);
}
