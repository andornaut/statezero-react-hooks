import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";

const archive = resolve(process.argv[2]);
const consumer = mkdtempSync(join(tmpdir(), "statezero-react-hooks-package-"));
try {
  execFileSync(
    process.execPath,
    [
      process.env.npm_execpath,
      "install",
      "--prefer-offline",
      "--legacy-peer-deps",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      archive,
    ],
    { cwd: consumer, stdio: "inherit" },
  );
  for (const peer of ["react", "statezero"]) {
    symlinkSync(
      resolve("node_modules", peer),
      join(consumer, "node_modules", peer),
      "junction",
    );
  }
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      `
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { createContext, runInContext } from "node:vm";
import * as hooks from "statezero-react-hooks";
import * as sources from "statezero-react-hooks/src";
const require = createRequire(import.meta.url);
const commonjs = require("statezero-react-hooks");
const browser = createContext({ React: require("react"), setTimeout });
browser.window = browser;
for (const peer of ["statezero", "statezero-react-hooks"]) {
  const browserBundle = join(dirname(require.resolve(peer)), peer + ".js");
  runInContext(readFileSync(browserBundle, "utf8"), browser, { filename: browserBundle });
}
assert.match(require.resolve("statezero-react-hooks"), /statezero-react-hooks[.]cjs$/);
for (const name of ["useStatezero", "useStatezeroPath", "useStatezeroPathSync", "useStatezeroSync"]) {
  assert.equal(typeof hooks[name], "function", name);
  assert.equal(typeof sources[name], "function", name);
  assert.equal(commonjs[name], hooks[name], name);
  assert.equal(typeof browser.statezeroReactHooks[name], "function", name);
}
`,
    ],
    { cwd: consumer, stdio: "inherit" },
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
