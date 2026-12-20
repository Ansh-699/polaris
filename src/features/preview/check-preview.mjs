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
