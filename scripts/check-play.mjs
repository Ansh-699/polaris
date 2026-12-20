import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { reactStarter } from "../convex/reactStarter.ts";
import { sandboxDocument } from "../src/features/playground/sandbox.ts";

const runtime = readFileSync("public/play-runtime.js");
const starter = reactStarter["App.jsx"];
const solved = starter.replace("Hello, React!", "Polaris").replace("stars + 1", "stars + 2")
  .replace("</main>", "<button onClick={() => setStars(0)}>Reset</button></main>");
const documents = [starter, solved, "<"].map(app =>
  sandboxDocument(app, '</style><script>throw Error("escaped")</script>'));
const server = createServer((req, res) => {
  if (req.url === "/play-runtime.js") {
    res.writeHead(200, { "Content-Type": "text/javascript" });
    return res.end(runtime);
  }
  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cross-Origin-Embedder-Policy": "credentialless",
    "Cross-Origin-Opener-Policy": "same-origin",
  });
  res.end(`<output></output><script>
    const framesToTest = ${JSON.stringify(documents).replaceAll("<", "\\u003c")}.map(src => {
      const frame = document.createElement("iframe");
      frame.sandbox = "allow-scripts";
      frame.onload = () => frame.contentWindow.postMessage("check", "*");
      frame.srcdoc = src;
      return document.body.appendChild(frame);
    });
    const results = [];
    const wait = setInterval(() => { if (results.filter(Boolean).length === 3) clearInterval(wait); }, 10);
    onmessage = ({ source, origin, data }) => {
      if (origin !== "null") return;
      const index = framesToTest.findIndex(frame => source === frame.contentWindow);
      results[index] = data.error ? "error" : data.checks;
      document.querySelector("output").textContent = JSON.stringify(results);
    };
  </script>`);
});
const profile = mkdtempSync(join(tmpdir(), "polaris-play-"));
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const { stdout } = await promisify(execFile)(process.env.CHROME_BIN || "google-chrome", [
    "--headless", "--disable-background-networking", "--user-data-dir=" + profile,
    "--dump-dom", "--virtual-time-budget=5000", "http://127.0.0.1:" + server.address().port,
  ], { timeout: 15000 });
  assert(stdout.includes('[[false,false,false],[true,true,true],"error"]'), stdout);
} finally {
  server.close();
  rmSync(profile, { recursive: true, force: true });
}
