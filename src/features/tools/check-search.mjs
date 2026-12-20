import assert from "node:assert/strict";
import { replacements, searchFiles } from "./search.ts";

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
const search = q => searchFiles(files, q, "user_me");
assert.deepEqual(search("").map(f => f.path), ["img.png", "src/App.tsx", "test.js"]);
assert.equal(search("SRC/app")[0].unsaved, true);
assert.equal(search("stored").length, 0);
assert.equal(searchFiles(files, "stored", "user_other").length, 1);
assert.deepEqual(search("RUN(").map(f => f.hits[0]), [
  { line: 2, column: 1, before: "", match: "run(", after: "'Local')" },
  { line: 2, column: 1, before: "", match: "run(", after: "'Test')" },
]);
draft = JSON.stringify({ content: "" });
assert.equal(search("stored").length, 0);
draft = "invalid";
assert.equal(search("stored").length, 1);
files[2].content = "π.π.\r\nπ.\nΠ.";
files[2].revision = 3;
const all = search("π.");
assert.deepEqual(all[0].hits.map(({ line, column }) => [line, column]), [[1, 1], [1, 3], [2, 1], [3, 1]]);
assert.equal(searchFiles(files, "π.", "user_me", true)[0].count, 3);
const [limited] = searchFiles(files, "π.", "user_me", false, 1);
assert.equal(limited.hits.length, 1);
assert.equal(limited.count, 4);
const [change] = replacements([limited], "π.", "$&", false);
assert.equal(change.next, "$&$&\r\n$&\n$&");
assert.equal(change.expectedRevision, 3);
draft = JSON.stringify({ content: "π." });
assert.equal(replacements(search("π."), "π.", "", false).length, 1);
assert.equal(replacements(search("test.js"), "test.js", "other", false).length, 0);
assert.equal(replacements(search(""), "", "other", false).length, 0);
