import assert from "node:assert/strict";
import { restoreTabs, useEditorStore } from "./store/use-editor-store.ts";

const files = [
  { _id: "entry", name: "App.jsx", type: "file" },
  { _id: "style", name: "index.css", type: "file" },
  { _id: "gone", name: "gone.ts", type: "file", trashRootId: "gone" },
  { _id: "folder", name: "src", type: "folder" },
];
const restored = restoreTabs({
  openTabs: ["foreign", "style", "gone", "entry", "style", "folder"],
  activeTabId: "entry", previewTabId: "gone",
}, files);
assert.deepEqual(restored, { openTabs: ["style", "entry"], activeTabId: "entry", previewTabId: null });
assert.deepEqual(restoreTabs({ openTabs: ["foreign"] }, files).openTabs, ["entry"]);
const editor = useEditorStore.getState();
editor.setTabs("project", restored);
editor.moveTab("project", "entry", "style");
assert.deepEqual(editor.getTabState("project"), { ...restored, openTabs: ["entry", "style"] });
editor.moveTab("project", "foreign", "style");
assert.deepEqual(editor.getTabState("project").openTabs, ["entry", "style"]);

import { Text } from "@codemirror/state";
import { position } from "./extensions/location.ts";
const doc = Text.of(["one", "two", "three"]);
assert.equal(position(doc, { line: 2, column: 2 }), 5);
assert.equal(position(doc, { line: 200, column: 20 }), doc.length);
assert.equal(position(doc, { line: -1, column: 0 }), 0);
