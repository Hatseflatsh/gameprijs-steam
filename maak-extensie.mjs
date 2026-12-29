import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const {
  browser_specific_settings,
  background: { service_worker, scripts },
  ...both
} = JSON.parse(readFileSync(here("./extensie/manifest.json")));
mkdirSync(here("./uit"), { recursive: true });
for (const name of ["chrome", "edge", "opera", "firefox", "safari"]) {
  const stage = mkdtempSync(join(tmpdir(), "gp-"));
  const manifest =
    name === "firefox"
      ? { ...both, background: { scripts }, browser_specific_settings }
      : {
          ...both,
          background:
            name === "safari"
              ? { scripts, persistent: false }
              : { service_worker },
        };
  const zip = here("./uit/gameprijs-" + name + "-" + both.version + ".zip");
  try {
    cpSync(here("./extensie"), stage, { recursive: true });
    writeFileSync(
      join(stage, "manifest.json"),
      JSON.stringify(manifest, null, 2) + "\n",
    );
    rmSync(zip, { force: true });
    execFileSync("zip", ["-qr", "-X", zip, ".", "-x", "*.DS_Store"], {
      cwd: stage,
    });
    execFileSync("unzip", ["-t", zip]);
    console.log(zip);
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
