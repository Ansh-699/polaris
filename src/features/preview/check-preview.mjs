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
