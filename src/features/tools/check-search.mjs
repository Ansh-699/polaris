import assert from "node:assert/strict";
import { searchFiles } from "./search.ts";

const files = [
  { _id: "src", type: "folder", name: "src" },
  { _id: "main", type: "file", name: "App.tsx", parentId: "src", content: "stored" },
  { _id: "test", type: "file", name: "test.js", content: "setup\r\nrun('Test')" },
  { _id: "trash", type: "file", name: "gone.js", trashRootId: "trash", content: "stored" },
  { _id: "binary", type: "file", name: "img.png", storageId: "asset" },
];
let draft = JSON.stringify({ content: "draft\nrun('Local')" });
Object.defineProperty(globalThis, "localStorage", { value: {
  getItem: key => key === "polaris.draft.user_me.main" ? draft : null,
} });
const search = q => searchFiles(files, q, "main", "user_me");
assert.deepEqual(search("").map(f => f.path), ["img.png", "src/App.tsx", "test.js"]);
assert.equal(search("SRC/app")[0].unsaved, true);
assert.equal(search("stored").length, 0);
assert.equal(searchFiles(files, "stored", "main", "user_other").length, 1);
assert.deepEqual(search("RUN(").map(f => f.snippet), [
  { line: 2, before: "", match: "run(", after: "'Local')" },
  { line: 2, before: "", match: "run(", after: "'Test')" },
]);
draft = JSON.stringify({ content: "" });
assert.equal(search("stored").length, 0);
draft = "invalid";
assert.equal(search("stored").length, 1);
