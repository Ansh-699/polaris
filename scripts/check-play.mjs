import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { tsImport } from "tsx/esm/api";
import { readPlayDraft, rememberPlayDraft, clearPlayDraft } from "../src/features/playground/draft.ts";
import { sandboxDocument } from "../src/features/playground/sandbox.ts";

const runtime = readFileSync("public/play-runtime.js");
const { lessons } = await tsImport("../src/features/playground/lessons.ts", import.meta.url);
const { React, JavaScript, TypeScript, Tailwind } = lessons;
const solved = {
  React: React.app.replace("Hello, React!", "Polaris").replace("stars + 1", "stars + 2")
    .replace("</main>", "<button onClick={() => setStars(0)}>Reset</button></main>"),
  JavaScript: JavaScript.app.replace("visible = stars;", "visible = stars.filter(s => s.length >= 4).map(s => s.toUpperCase()).sort();"),
  TypeScript: TypeScript.app.replace("speed: number", "speed: number; delay: number").replace("speed: 300", "speed: 300, delay: 2")
    .replace("flight: Flight)", "flight: Flight): number").replace("return 0;", "return flight.distance / flight.speed + flight.delay;"),
  Tailwind: Tailwind.app.replace('className=""', 'className="grid gap-4 rounded-lg p-4 bg-sky-200 text-slate-950"'),
};
const documents = Object.entries(lessons).flatMap(([path, { app, css }]) =>
  [app, solved[path]].map(source => sandboxDocument(source, css, path, true)));
documents.push(sandboxDocument("<", "body {}"));
documents.push(sandboxDocument(React.app, '</style><script>throw Error("escaped")</script>'));

const store = new Map();
Object.defineProperty(globalThis, "sessionStorage", { value: {
  getItem: key => store.get(key), setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key),
}});
const snapshot = { key: crypto.randomUUID(), app: solved.React, css: React.css, typescript: false };
assert(rememberPlayDraft("guest", snapshot));
assert.deepEqual(readPlayDraft("guest"), snapshot);
assert.equal(readPlayDraft("another-user"), undefined);
clearPlayDraft("guest", crypto.randomUUID());
assert.deepEqual(readPlayDraft("guest"), snapshot);
clearPlayDraft("guest", snapshot.key);
assert.equal(readPlayDraft("guest"), undefined);
store.set("guest", "{");
assert.equal(readPlayDraft("guest"), undefined);

// Delay the page load event until every isolated frame has posted its result.
const finished = Promise.withResolvers();
const server = createServer((req, res) => {
  if (req.url === "/wait.js") {
    res.setHeader("Content-Type", "text/javascript");
    return finished.promise.then(() => res.end());
  }
  if (req.url === "/done") {
    finished.resolve();
    return res.end();
  }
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
    onmessage = ({ source, origin, data }) => {
      if (origin !== "null" || data.logs) return;
      const index = framesToTest.findIndex(frame => source === frame.contentWindow);
      results[index] = data.error ? "error" : data.checks;
      document.querySelector("output").textContent = JSON.stringify(results);
      if (results.filter(Boolean).length === framesToTest.length) fetch("/done");
    };
  </script><script async src="/wait.js"></script>`);
});
const profile = mkdtempSync(join(tmpdir(), "polaris-play-"));
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const { stdout } = await promisify(execFile)(process.env.CHROME_BIN || "google-chrome", [
    "--headless", "--disable-background-networking", "--user-data-dir=" + profile,
    "--dump-dom", "http://127.0.0.1:" + server.address().port,
  ], { timeout: 15000 });
  const pending = [false, false, false];
  const expected = [...Object.keys(lessons).flatMap(() => [pending, [true, true, true]]), "error", pending];
  assert.deepEqual(JSON.parse(stdout.match(/<output>(.*?)<\/output>/)?.[1] || "[]"), expected);
} finally {
  server.close();
  rmSync(profile, { recursive: true, force: true });
}
