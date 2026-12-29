// Makes extensie/steam.js from the user script, so both always show the same, and packs the extension.   node maak-extensie.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const here = (p) => new URL(p, import.meta.url).pathname;
const source = readFileSync(here('./gameprijs-op-steam.user.js'), 'utf8');
const { version } = JSON.parse(readFileSync(here('./extensie/manifest.json'), 'utf8'));
if (!source.includes(`@version      ${version}\n`)) throw new Error('The user script and the extension have different versions');
const code = source.slice(source.indexOf('// ==/UserScript==') + '// ==/UserScript=='.length).trimStart();
writeFileSync(here('./extensie/steam.js'), `// Made from gameprijs-op-steam.user.js by maak-extensie.mjs. Change that file, not this one.
const GM_xmlhttpRequest = ({ url, timeout, onload, onerror, ontimeout }) => {
  fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(timeout) })
    .then(async (answer) => onload({ status: answer.status, responseText: await answer.text() }))
    .catch((error) => (error.name === 'TimeoutError' ? ontimeout() : onerror(error)));
};

${code}`);
if (!existsSync(here('./uit'))) mkdirSync(here('./uit'));
const zip = here(`./uit/gameprijs-extensie-${version}.zip`);
rmSync(zip, { force: true });
execFileSync('zip', ['-qr', '-X', zip, '.'], { cwd: here('./extensie') });
console.log(zip);
