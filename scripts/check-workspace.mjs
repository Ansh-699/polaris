import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { convexTest } from "convex-test";
import { api } from "../convex/_generated/api.js";
import schema from "../convex/schema.ts";

// Resolve Convex's extensionless local imports when running directly in Node 24.
const root = new URL("../convex/", import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.startsWith(root) && specifier.startsWith(".") && !/\.[jt]s$/.test(specifier)) {
      specifier += specifier.startsWith("./_generated/") ? ".js" : ".ts";
    }
    return next(specifier, context);
  },
});
const modules = Object.fromEntries(["_generated/api.js", "exchange.ts", "team.ts", "projects.ts", "files.ts", "conversations.ts"].map(
  (path) => [path, () => import(root + path)],
));
const db = convexTest({ schema, modules, transactionLimits: true });
const owner = db.withIdentity({ subject: "user_owner" });
const userId = "user_editor";
const editor = db.withIdentity({ subject: userId });
const { projects, files, conversations } = api;
const projectId = await owner.mutation(projects.create, { name: "Example" });
const project = { id: projectId };
const folder = await owner.mutation(files.createFolder, { projectId, name: "src" });
const entry = { projectId, parentId: folder, name: "app.js", content: "" };
const id = await owner.mutation(files.createFile, entry);
const foreignProject = await editor.mutation(projects.create, { name: "Other" });

await assert.rejects(db.query(projects.get, {}), /Unauthorized/);
await assert.rejects(editor.mutation(files.createFile, { ...entry, projectId: foreignProject }), /Parent/);
assert.equal(await editor.query(projects.getById, project), null);
assert.equal(await editor.query(files.getFile, { id }), null);
await owner.mutation(projects.invite, { ...project, userId });
await owner.mutation(projects.invite, { ...project, userId });
assert.deepEqual(await owner.query(projects.getCollaborators, project), [userId]);
assert.equal((await editor.query(projects.get, {})).length, 2);
await assert.rejects(editor.mutation(projects.trash, project), /Project not found/);
await assert.rejects(editor.mutation(projects.invite, { ...project, userId: "user_other" }));
await assert.rejects(editor.query(conversations.getByProject, { projectId }));
await assert.rejects(editor.mutation(files.createFolder, { projectId, parentId: folder, name: "app.js" }), /already exists/);
await assert.rejects(editor.mutation(files.createFolder, { projectId, name: "../src" }), /valid file/);

const save = { id, content: "hello", expectedRevision: 0 };
assert.equal(await editor.mutation(files.updateFile, save), 1);
await assert.rejects(owner.mutation(files.updateFile, { ...save, content: "stale" }), /changed/);
const [previous] = await owner.query(files.history, { id });
assert.equal(previous.content, "");
const restore = { id, revisionId: previous._id, expectedRevision: 1 };
await assert.rejects(editor.mutation(files.restoreRevision, { ...restore, id: folder }));
assert.equal(await owner.mutation(files.restoreRevision, restore), 2);
assert.equal((await owner.query(files.getFile, { id })).content, "");
for (let revision = 2; revision < 13; revision++) {
  await editor.mutation(files.updateFile, { id, expectedRevision: revision, content: String(revision) });
}
assert.deepEqual((await owner.query(files.history, { id })).map((v) => v.revision), [12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);

const removed = await editor.mutation(files.createFile, { ...entry, name: "removed" });
await owner.mutation(files.deleteFile, { id: removed });
await editor.mutation(files.deleteFile, { id: folder });
assert.deepEqual(await owner.query(files.getFiles, { projectId }), []);
assert.equal(await owner.query(files.getFile, { id }), null);
assert.equal((await editor.query(files.getTrash, { projectId })).length, 2);
await assert.rejects(owner.mutation(files.restore, { id: removed }), /parent folder/);
const conflict = await owner.mutation(files.createFolder, { projectId, name: "src" });
await assert.rejects(owner.mutation(files.restore, { id: folder }), /already exists/);
await owner.mutation(files.deleteFile, { id: conflict });
await editor.mutation(files.restore, { id: folder });
assert.equal((await owner.query(files.getFile, { id })).content, "12");
assert.equal(await owner.query(files.getFile, { id: removed }), null);

const copy = await owner.mutation(projects.duplicate, project);
assert.equal((await owner.query(projects.getById, { id: copy })).requiresReview, true);
const copied = await owner.query(files.getFiles, { projectId: copy });
assert.equal(copied.length, 2);
assert.equal(copied[1].parentId, copied[0]._id);
assert.equal(copied[1].content, "12");
assert.equal(await editor.query(projects.getById, { id: copy }), null);
await owner.mutation(projects.setPinned, { ...project, pinned: true });
assert.equal((await owner.query(projects.getPartial, { limit: 1 }))[0]._id, projectId);
await owner.mutation(projects.trash, project);
assert.equal((await owner.query(projects.getTrash, {}))[0]._id, projectId);
assert.equal(await editor.query(files.getFile, { id }), null);
await owner.mutation(projects.restore, project);
assert.equal((await owner.query(files.getFile, { id })).content, "12");
await owner.mutation(projects.revoke, { ...project, userId });
assert.deepEqual(await editor.query(files.history, { id }), []);
await assert.rejects(editor.mutation(files.updateFile, { ...save, expectedRevision: 13 }));

const starter = await owner.mutation(projects.ensureStarter, {});
await owner.mutation(projects.trash, { id: starter });
assert.equal(await owner.mutation(projects.ensureStarter, {}), starter);
assert.equal((await owner.query(projects.get, {})).some((project) => project.starter), false);
for (const template of ["react", "typescript", "tailwind", "node", "html"]) {
  const projectId = await owner.mutation(projects.create, { name: template, template });
  const manifest = (await owner.query(files.getFiles, { projectId })).find((file) => file.name === "package.json");
  assert.ok(JSON.parse(manifest.content).scripts.dev);
}

const sources = [{ path: "src/main.js", content: "document.title = 'hello'" }];
const archived = await owner.mutation(api.exchange.importFiles, { name: "Demo", files: sources });
const snapshot = { projectId: archived, files: sources };
await assert.rejects(owner.mutation(api.exchange.importFiles, { name: "Invalid", files: [{ path: "../escape", content: "" }] }));
await assert.rejects(editor.mutation(api.exchange.publish, snapshot));
await assert.rejects(owner.mutation(api.exchange.publish, { ...snapshot, files: [{ path: ".env", content: "" }] }));
const link = { id: await owner.mutation(api.exchange.publish, snapshot) };
const demo = await db.query(api.exchange.read, link);
assert.deepEqual(demo.files, sources);
assert.equal(demo.ownerId, undefined);
assert.equal(demo.projectId, undefined);
await assert.rejects(editor.mutation(api.exchange.revoke, link));
await owner.mutation(api.exchange.revoke, link);
assert.equal(await db.query(api.exchange.read, link), null);

const batch = await owner.mutation(projects.create, { name: "Atomic edits" });
const changes = await Promise.all(["a.js", "b.js"].map(async name => ({
  id: await owner.mutation(files.createFile, { name, projectId: batch, content: "original" }),
  content: "reviewed", expectedRevision: 0,
})));
const replace = { projectId: batch, changes };
await assert.rejects(editor.mutation(files.replaceFiles, replace));
await assert.rejects(owner.mutation(files.replaceFiles, { ...replace, projectId }), /unavailable/);
await assert.rejects(owner.mutation(files.replaceFiles, { ...replace, changes: [changes[0], changes[0]] }), /once/);
await assert.rejects(owner.mutation(files.replaceFiles, {
  ...replace, changes: [changes[0], { ...changes[1], expectedRevision: 1 }],
}), /changed/);
assert.equal((await owner.query(files.getFile, { id: changes[0].id })).content, "original");
await owner.mutation(files.replaceFiles, replace);
for (const { id } of changes) {
  assert.equal((await owner.query(files.getFile, { id })).content, "reviewed");
  assert.equal((await owner.query(files.history, { id }))[0].content, "original");
}

const draft = { key: "33fbc735-1b54-41f8-b4ba-98f277297586", app: "const a = 1", css: "body{}" };
const kept = await owner.mutation(projects.keepPlayground, draft);
assert.equal(await owner.mutation(projects.keepPlayground, draft), kept);
assert.notEqual(await editor.mutation(projects.keepPlayground, draft), kept);
const keptFiles = await owner.query(files.getFiles, { projectId: kept });
assert.equal(keptFiles.find(f => f.name === "App.jsx").content, draft.app);
assert.equal(keptFiles.find(f => f.name === "styles.css").content, draft.css);
const ts = await owner.mutation(projects.keepPlayground, { ...draft, key: draft.key + "T", typescript: true });
assert.ok((await owner.query(files.getFiles, { projectId: ts })).find(f => f.name === "main.jsx").content.includes("App.tsx"));

const team = { projectId: kept };
const checkpoint = { id: kept, name: "Before the review" };
await owner.mutation(projects.checkpoint, checkpoint);
const [saved] = await owner.query(projects.checkpoints, { id: kept });
const invite = async () => {
  await owner.mutation(api.team.updateLink, { ...team, create: true });
  return (await owner.query(api.team.link, team))._id;
};
await assert.rejects(editor.mutation(api.team.updateLink, { ...team, create: true }));
const expired = await invite();
await db.run(async ctx => ctx.db.patch("invitations", expired, { expires: 0 }));
await assert.rejects(editor.mutation(api.team.join, { token: expired }));
const revoked = await invite();
const token = await invite();
await assert.rejects(editor.mutation(api.team.join, { token: revoked }));
assert.equal(await editor.mutation(api.team.join, { token }), kept);
await assert.rejects(db.withIdentity({ subject: "user_other" }).mutation(api.team.join, { token }));
await assert.rejects(editor.mutation(projects.restoreCheckpoint, { id: saved._id }));
await assert.rejects(editor.mutation(projects.deleteCheckpoint, { id: saved._id }));
const point = { ...team, line: 1, column: 2, fileId: keptFiles[0]._id };
await editor.mutation(api.team.heartbeat, point);
assert.equal((await owner.query(api.team.peers, team))[0].column, 2);
await editor.mutation(files.createFile, { ...team, name: "Extra.js", content: "" });
const recovered = await owner.mutation(projects.restoreCheckpoint, { id: saved._id });
assert.equal((await owner.query(files.getFiles, { projectId: recovered })).length, keptFiles.length);
assert.equal((await owner.query(files.getFiles, team)).length, keptFiles.length + 1);
assert.equal(await editor.query(projects.getById, { id: recovered }), null);
await owner.mutation(projects.revoke, { id: kept, userId });
assert.equal((await owner.query(projects.getById, { id: kept })).requiresReview, true);
await assert.rejects(editor.mutation(api.team.heartbeat, point));
assert.deepEqual(await owner.query(api.team.peers, team), []);
await owner.mutation(projects.deleteCheckpoint, { id: saved._id });
assert.deepEqual(await owner.query(projects.checkpoints, { id: kept }), []);
