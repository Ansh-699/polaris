import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { convexTest } from "convex-test";
import { api } from "../../../convex/_generated/api.js";
import schema from "../../../convex/schema.ts";

// Resolve Convex's extensionless local imports when running directly in Node 24.
const root = new URL("../../../convex/", import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.startsWith(root) && specifier.startsWith(".") && !/\.[jt]s$/.test(specifier)) {
      specifier += specifier.startsWith("./_generated/") ? ".js" : ".ts";
    }
    return next(specifier, context);
  },
});
const files = ["_generated/api.js", "projects.ts", "files.ts", "shell.ts"];
const db = convexTest({ schema, modules: Object.fromEntries(files.map(path => [
  path, () => import(new URL("../../../convex/" + path, import.meta.url).href),
])), transactionLimits: true });
const owner = db.withIdentity({ subject: "user_owner" });
const projectId = await owner.mutation(api.projects.create, { name: "Terminal" });
const apply = (...changes) => owner.mutation(api.shell.apply, { projectId, changes });
const list = () => owner.query(api.files.getFiles, { projectId });
const first = { path: "src/a.ts", content: "hello" };
await assert.rejects(db.withIdentity({ subject: "user_other" }).mutation(api.shell.apply, { projectId, changes: [first] }));
for (const path of ["../a", "src/.env.local", "build/x", "server.key", ".git/config", "credentials.json", "node_modules/foo", "src//a"]) {
  await assert.rejects(apply({ ...first, path }));
}
await assert.rejects(apply(first, { ...first, path: "src" }));
await assert.rejects(apply({ ...first, content: "abc\0def" }));
await apply(first, { path: "src/b.ts", content: "" });
const entries = await list();
assert.equal(entries.length, 3);
const id = entries.find(file => file.name === "a.ts")._id;
const change = { ...first, id, expectedRevision: 0, content: "updated" };
await apply(change);
await assert.rejects(apply(first));
await assert.rejects(apply({ ...change, path: "src/b.ts" }));
await assert.rejects(apply({ ...first, path: "new/c.ts" }, change), /changed/);
assert.equal((await list()).length, 3);
assert.equal((await owner.query(api.files.getFile, { id })).content, "updated");
assert.equal((await owner.query(api.files.history, { id }))[0].content, "hello");
