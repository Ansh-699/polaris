import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { createAutosave } from "../src/features/editor/autosave.ts";

const writes = [];
const a = createAutosave(text => writes.push(["a", text]));
a.edit("first");
a.edit("last");
a.flush(); // switch to another file before the timer fires
a.flush();
assert.deepEqual(writes, [["a", "last"]]);

const b = createAutosave(text => writes.push(["b", text]));
b.edit("");
await wait(1550);
b.flush(); // leaving after the timer fires must not trigger a second write
assert.deepEqual(writes, [["a", "last"], ["b", ""]]);
