import assert from "node:assert/strict";
import { previewFiles, buildFileTree } from "./utils/file-tree.ts";

const files = [
  { _id: "src", type: "folder", name: "src" },
  { _id: "empty", type: "file", name: "index.ts", parentId: "src", content: "" },
  { _id: "config", type: "file", name: "package.json", content: "{}" },
  ...[".env", ".env.local", ".npmrc", ".ssh", "user.key", "../foo", "__proto__"]
    .map(name => ({ _id: name, name, type: "file", content: "excluded", parentId: "src" })),
  { _id: "loop", parentId: "loop", type: "folder", name: "loop" },
];
const paths = previewFiles(files);
assert.deepEqual([...paths.keys()], ["src", "src/index.ts", "package.json"]);
const tree = buildFileTree(paths);
assert.equal(tree.src.directory["index.ts"].file.contents, "");
assert.equal(tree["package.json"].file.contents, "{}");

import { packageChange, parseManifest, searchResults } from "./utils/packages.ts";

const manifest = parseManifest('{"scripts":{"dev":"vite"},"devDependencies":{"vite":"^6.0.0"}}');
const pkg = { name: "@example/ui", version: "2.0.1-beta.2" };
const added = packageChange(manifest, pkg, false);
assert.deepEqual(JSON.parse(added.content), { ...manifest, dependencies: { "@example/ui": pkg.version } });
assert.equal(added.args.at(-1), "@example/ui@2.0.1-beta.2");
const removed = packageChange(manifest, { name: "vite", version: "^6.0.0" }, true);
assert.deepEqual(JSON.parse(removed.content), { ...manifest, devDependencies: {} });
assert.equal(removed.args.at(-1), "vite");
assert.equal(manifest.devDependencies.vite, "^6.0.0");
assert.equal(parseManifest('{"dependencies": []}'), null);
assert.throws(() => packageChange(manifest, { ...pkg, name: "--global" }, true));
assert.throws(() => packageChange(manifest, { ...pkg, version: "file:../pkg" }, false));
assert.deepEqual(searchResults({ objects: [{ package: pkg }, { package: { ...pkg, name: "../pkg" } }] }), [pkg]);

import { scanShell } from "./utils/file-tree.ts";
const shellFiles = {
  ".": ["src", "node_modules", "dist", ".env", "package.json", "new.ts"],
  src: ["index.ts", ".hidden", "raw", "binary", "symlink"],
};
const contents = {
  "package.json": "{}",
  "new.ts": "hello",
  "src/index.ts": "edited",
  "src/raw": new Uint8Array([255]),
  "src/binary": new Uint8Array([0]),
};
const fs = {
  readdir: dir => shellFiles[dir].map(name => ({
    name, isDirectory: () => name in shellFiles, isFile: () => !(name in shellFiles) && name !== "symlink",
  })),
  readFile: path => {
    assert.ok(Object.hasOwn(contents, path));
    return typeof contents[path] === "string" ? new TextEncoder().encode(contents[path]) : contents[path];
  },
};
assert.deepEqual(await scanShell(fs, files), {
  changes: [{ path: "new.ts", content: "hello" }, { path: "src/index.ts", content: "edited" }],
  skipped: 2,
});

import { diagnosticLinks } from "./utils/diagnostics.ts";
const diagnostics = diagnosticLinks([
  "\x1b[31m./src/index.ts:42:3\x1b[0m error",
  "    at file:///home/project/src/index.ts:6:2",
  "src/index.ts(7,9): error TS2322",
  "  package.json:8",
  "https://evil.example/src/index.ts:2:1",
  "../src/index.ts:1:3",
  "src/other.ts:4:5",
].join("\n"), new Set(paths.keys()), "/home/project");
assert.deepEqual(diagnostics.links.map(item => [item.path, item.line, item.column]), [
  ["src/index.ts", 42, 3], ["src/index.ts", 6, 2], ["src/index.ts", 7, 9], ["package.json", 8, 1],
]);
for (const { index, label } of diagnostics.links) assert.equal(diagnostics.text.slice(index, index + label.length), label);

import { hasShellEdit } from "./utils/file-tree.ts";
assert.ok(await hasShellEdit(fs, "src/index.ts", "base", "incoming"));
assert.ok(await hasShellEdit(fs, "src/index.ts", "base", undefined));
assert.ok(!await hasShellEdit(fs, "src/index.ts", "edited", "incoming"));
assert.ok(!await hasShellEdit(fs, "src/index.ts", "base", "edited"));
assert.ok(!await hasShellEdit({ readFile() { throw new Error("ENOENT"); } }, "new.ts", undefined, "new"));
