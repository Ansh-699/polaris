import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { templates } from "../convex/templates.ts";

for (const [name, files] of Object.entries(templates)) {
  const cwd = mkdtempSync(join(tmpdir(), "polaris-template-"));
  try {
    for (const [file, source] of Object.entries(files)) writeFileSync(join(cwd, file), source);
    const run = (cmd, ...args) => execFileSync(cmd, args, { cwd, stdio: "inherit", timeout: 120000 });
    if (name === "node") {
      run("node", "--check", "server.js");
      continue;
    }
    assert.match(JSON.parse(files["package.json"]).scripts.dev, /^vite\b/);
    run("npm", "install", "--no-audit", "--no-fund");
    if (name === "typescript") run("npx", "--no-install", "tsc");
    run("npm", "run", "build");
    assert(existsSync(join(cwd, "dist/index.html")));
    console.log(name, "passed");
  } finally {
    rmSync(cwd, { recursive: true });
  }
}
