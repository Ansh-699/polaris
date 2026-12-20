import assert from "node:assert/strict";
import { createDraft } from "../src/features/editor/draft";

const storage = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { value: {
  getItem: (key: string) => storage.get(key), setItem: (key: string, text: string) => storage.set(key, text),
  removeItem: (key: string) => storage.delete(key),
} });
async function check() {
  const initial = { content: "original", revision: 0 };
  let display = "";
  const writes: string[] = [];
  const start = () => createDraft(initial, "file", async (text, rev) => {
    writes.push(text + rev);
    return rev + 1;
  }, (text) => { display = text; }, () => {});
  const draft = start();
  draft.edit("one");
  const saved = draft.flush();
  draft.edit("two");
  await saved;
  draft.close();
  assert.deepEqual(writes, ["one0", "two1"]);
  assert.equal(storage.size, 0);
  draft.update({ revision: 3, content: "remote" });
  assert.equal(display, "remote");
  draft.edit("mine");
  draft.update({ revision: 4, content: "newer" });
  draft.close();
  assert.equal(writes.length, 2);
  const reopened = start();
  assert.equal(display, "mine");
  reopened.useRemote();
  assert.equal(display, "original");
  assert.equal(storage.size, 0);
}
void check();
