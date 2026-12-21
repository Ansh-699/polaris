import assert from "node:assert/strict";
import { zipSync } from "fflate";
import { playgroundFiles, reactStarter } from "../../../convex/reactStarter.ts";
import { lessons } from "../playground/lessons.ts";
import { deployUrl, readZip, reviewSaved, selectionBytes, writeZip } from "./archive.ts";

for (const [lesson, { app, css }] of Object.entries(lessons)) {
  const entry = lesson === "TypeScript" ? "App.tsx" : "App.jsx";
  const source = playgroundFiles(app + "// edited", css + "h1 { color: coral; }", lesson === "TypeScript");
  const zip = writeZip(Object.entries(source).map(([path, content]) => ({ path, content })));
  const { files } = await readZip(new Blob([zip]));
  assert.deepEqual(Object.fromEntries(files.map(file => [file.path, file.content])), {
    "index.html": reactStarter["index.html"],
    "package.json": reactStarter["package.json"],
    "main.jsx": reactStarter["main.jsx"].replace("./App.jsx", "./" + entry),
    [entry]: app + "// edited",
    "styles.css": css + "h1 { color: coral; }",
  });
}

const files = [
  { path: "empty", content: "" },
  { path: "src/hello.js", content: "\ufeffconsole.log('🌟')\n".repeat(2000) },
];
const packed = writeZip(files);
assert.deepEqual(await readZip(new Blob([packed])), { files, skipped: 0 });
assert.equal(selectionBytes(files), Buffer.byteLength(JSON.stringify(files)));
assert.deepEqual(reviewSaved([
  { _id: "src", type: "folder", name: "src" },
  { _id: "js", parentId: "src", type: "file", name: "hello.js", content: files[1].content },
  { _id: "key", type: "file", name: ".env.local", content: "private" },
  { _id: "bad", type: "file", name: "C:drive", content: "" },
  { _id: "img", type: "file", name: "image", storageId: "img" },
]), { files: files.slice(1), skipped: 3 });

const read = entries => readZip(new Blob([zipSync(entries)]));
const text = new Uint8Array([65]);
assert.deepEqual(await read({
  "src/": new Uint8Array(), "src/app": text, ".ssh/id": text, "src/.env": text,
  "lib/.npmrc": text, "server.pem": text, "node_modules/x": text, image: new Uint8Array([0]),
  nonutf8: new Uint8Array([255]),
}), { files: [{ path: "src/app", content: "A" }], skipped: 7 });
for (const path of ["../escape", "/root", "a//b", "C:/temp", "src\\name", "./app"]) {
  await assert.rejects(read({ [path]: text }), /Invalid ZIP/);
}
await assert.rejects(read({ link: [text, { attrs: 0xa1ff << 16 }] }), /Invalid ZIP/);
await assert.rejects(read({ large: new Uint8Array(750_001) }), /750 KB/);
await assert.rejects(readZip(new Blob([packed.slice(0, -10)])));
const understated = zipSync({ large: new Uint8Array(2_000_000) });
const directory = Buffer.from(understated).lastIndexOf("PK\x01\x02");
new DataView(understated.buffer).setUint32(directory + 24, 1, true);
await assert.rejects(readZip(new Blob([understated])), /Invalid ZIP/);

assert.equal(deployUrl("https://github.com/my-user/example.git/"),
  "https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmy-user%2Fexample");
for (const url of ["http://github.com/me/app", "https://user@github.com/me/app",
  "https://github.com.evil.test/me/app", "https://github.com/me/..", "https://github.com/me/app?secret=1"]) {
  assert.equal(deployUrl(url), null);
}
