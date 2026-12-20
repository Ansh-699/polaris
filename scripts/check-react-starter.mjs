import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { reactStarter } from "../convex/reactStarter.ts";

const cwd = mkdtempSync(join(tmpdir(), "polaris-react-"));
try {
  for (const [name, contents] of Object.entries(reactStarter)) {
    writeFileSync(join(cwd, name), contents);
  }
  assert.match(JSON.parse(reactStarter["package.json"]).scripts.dev, /^vite\b/);
  execFileSync("npm", ["install", "--no-audit", "--no-fund"], { cwd, stdio: "inherit" });
  execFileSync("npm", ["run", "build"], { cwd, stdio: "inherit" });
  assert(existsSync(join(cwd, "dist/index.html")));
} finally {
  rmSync(cwd, { recursive: true });
}
