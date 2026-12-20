import { ConvexError, v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { findProject, requireProject, verifyAuth } from "./auth";

const idArgs = { id: v.id("files") };
const projectArgs = { projectId: v.id("projects") };
const folderArgs = { ...projectArgs, parentId: v.optional(v.id("files")) };
const entryArgs = { ...folderArgs, name: v.string() };

export function activeFiles(ctx: QueryCtx, projectId: Id<"projects">) {
  return ctx.db.query("files")
    .withIndex("by_project_trash", (q) => q.eq("projectId", projectId).eq("trashRootId", undefined))
    .collect();
}

export function activeChildren(ctx: QueryCtx, projectId: Id<"projects">, parentId?: Id<"files">) {
  return ctx.db.query("files")
    .withIndex("by_project_parent", (q) => q.eq("projectId", projectId).eq("parentId", parentId))
    .filter((q) => q.eq(q.field("trashRootId"), undefined))
    .collect();
}

async function visibleFile(ctx: QueryCtx, id: Id<"files">) {
  const file = await ctx.db.get("files", id);
  if (!file || file.trashRootId || !await findProject(ctx, file.projectId)) return null;
  return file;
}

async function requireFile(ctx: QueryCtx, id: Id<"files">) {
  const file = await visibleFile(ctx, id);
  if (!file) throw new Error("File not found");
  return file;
}

export const getFiles = query({
  args: projectArgs,
  handler: async (ctx, { projectId }) =>
    await findProject(ctx, projectId) ? activeFiles(ctx, projectId) : [],
});

export const getFile = query({
  args: idArgs,
  handler: (ctx, { id }) => visibleFile(ctx, id),
});

export const getFilePath = query({
  args: idArgs,
  handler: async (ctx, { id }) => {
    let file = await visibleFile(ctx, id);
    if (!file) return [];
    const { projectId } = file;
    const path = [];
    while (file && file.projectId === projectId && !file.trashRootId) {
      path.unshift({ _id: file._id, name: file.name });
      file = file.parentId ? await ctx.db.get("files", file.parentId) : null;
    }
    return path;
  },
});

export const getFolderContents = query({
  args: folderArgs,
  handler: async (ctx, { projectId, parentId }) => {
    if (!await findProject(ctx, projectId)) return [];
    const files = await activeChildren(ctx, projectId, parentId);
    return files.sort((a, b) =>
      a.type === b.type ? a.name.localeCompare(b.name) : a.type === "folder" ? -1 : 1
    );
  },
});

type Entry = Pick<Doc<"files">, "projectId" | "parentId" | "name" | "type" | "content" | "storageId" | "authorId">;

export function checkName(name: string) {
  if (!name.trim() || name.length > 255 || name === "." || name === ".." || /[/\\]/.test(name) || name.includes("\0")) {
    throw new ConvexError("Enter a valid file or folder name without path separators.");
  }
}

export async function checkParent(ctx: QueryCtx, projectId: Id<"projects">, parentId?: Id<"files">) {
  if (!parentId) return;
  const parent = await ctx.db.get("files", parentId);
  if (!parent || parent.type !== "folder" || parent.projectId !== projectId) {
    throw new ConvexError("Parent folder not found.");
  }
  if (parent.trashRootId) throw new ConvexError("Restore the parent folder first.");
}

async function checkLocation(ctx: QueryCtx, { projectId, parentId, name }: Entry, except?: Id<"files">) {
  checkName(name);
  await checkParent(ctx, projectId, parentId);
  const siblings = await activeChildren(ctx, projectId, parentId);
  if (siblings.some((file) => file.name === name && file._id !== except)) {
    throw new ConvexError("A file or folder with this name already exists. Rename it first.");
  }
}

export async function insertEntry(ctx: MutationCtx, entry: Entry) {
  await checkLocation(ctx, entry);
  const updatedAt = Date.now();
  const id = await ctx.db.insert("files", { ...entry, updatedAt });
  await ctx.db.patch("projects", entry.projectId, { updatedAt });
  return id;
}

export const createFile = mutation({
  args: { ...entryArgs, content: v.string() },
  handler: async (ctx, args) => {
    await requireProject(ctx, args.projectId);
    return insertEntry(ctx, { ...args, type: "file", authorId: (await verifyAuth(ctx)).subject });
  },
});

export const createFolder = mutation({
  args: entryArgs,
  handler: async (ctx, args) => {
    await requireProject(ctx, args.projectId);
    return insertEntry(ctx, { ...args, type: "folder" });
  },
});

export async function renameEntry(ctx: MutationCtx, file: Doc<"files">, name: string) {
  await checkLocation(ctx, { ...file, name }, file._id);
  const updatedAt = Date.now();
  await ctx.db.patch("files", file._id, { name, updatedAt });
  await ctx.db.patch("projects", file.projectId, { updatedAt });
  return file._id;
}

export const renameFile = mutation({
  args: { ...idArgs, newName: v.string() },
  handler: async (ctx, { id, newName }) => renameEntry(ctx, await requireFile(ctx, id), newName),
});

export async function trashEntry(ctx: MutationCtx, file: Doc<"files">) {
  const deletedAt = Date.now();
  // Only active descendants join this batch. Earlier deletions remain independently restorable.
  const pending = [file];
  for (const entry of pending) {
    if (entry.type === "folder") {
      pending.push(...await activeChildren(ctx, file.projectId, entry._id));
    }
    await ctx.db.patch("files", entry._id, { deletedAt, trashRootId: file._id });
  }
  await ctx.db.patch("projects", file.projectId, { updatedAt: deletedAt });
  return file._id;
}

export const deleteFile = mutation({
  args: idArgs,
  handler: async (ctx, { id }) => trashEntry(ctx, await requireFile(ctx, id)),
});

export const getTrash = query({
  args: projectArgs,
  handler: async (ctx, { projectId }) => {
    if (!await findProject(ctx, projectId)) return [];
    const files = await ctx.db.query("files")
      .withIndex("by_project_trash", (q) => q.eq("projectId", projectId).gt("trashRootId", undefined))
      .filter((q) => q.eq(q.field("_id"), q.field("trashRootId")))
      .collect();
    return files.sort((a, b) => b.deletedAt! - a.deletedAt!);
  },
});

export const restore = mutation({
  args: idArgs,
  handler: async (ctx, { id }) => {
    const root = await ctx.db.get("files", id);
    if (root?.trashRootId !== id) throw new Error("File not found in trash");
    await requireProject(ctx, root.projectId);
    await checkLocation(ctx, root);
    const batch = await ctx.db.query("files")
      .withIndex("by_project_trash", (q) => q.eq("projectId", root.projectId).eq("trashRootId", id))
      .collect();
    for (const entry of batch) {
      await ctx.db.patch("files", entry._id, { deletedAt: undefined, trashRootId: undefined });
    }
    await ctx.db.patch("projects", root.projectId, { updatedAt: Date.now() });
  },
});

const historyLimit = 10;

export async function saveContent(
  ctx: MutationCtx, file: Doc<"files">, content: string, expectedRevision: number, authorId: string,
) {
  if (file.type !== "file" || file.storageId) throw new Error("Only text files can be edited");
  const revision = file.revision ?? 0;
  if (expectedRevision !== revision) {
    throw new ConvexError("The file changed since you opened it. Review the latest version before saving.");
  }
  if (file.content === content) return revision;

  await ctx.db.insert("fileRevisions", {
    fileId: file._id, revision, content: file.content ?? "", updatedAt: file.updatedAt, authorId: file.authorId,
  });
  if (revision >= historyLimit) {
    const oldest = await ctx.db.query("fileRevisions")
      .withIndex("by_file_revision", (q) => q.eq("fileId", file._id).eq("revision", revision - historyLimit))
      .unique();
    if (oldest) await ctx.db.delete("fileRevisions", oldest._id);
  }
  const updatedAt = Date.now();
  await ctx.db.patch("files", file._id, { content, updatedAt, revision: revision + 1, authorId });
  await ctx.db.patch("projects", file.projectId, { updatedAt });
  return revision + 1;
}

const changeArgs = { ...idArgs, content: v.string(), expectedRevision: v.number() };

export const updateFile = mutation({
  args: changeArgs,
  handler: async (ctx, { id, content, expectedRevision }) => {
    const file = await requireFile(ctx, id);
    return saveContent(ctx, file, content, expectedRevision, (await verifyAuth(ctx)).subject);
  },
});

// One transaction keeps a stale file from applying only part of a reviewed change.
export const replaceFiles = mutation({
  args: { ...projectArgs, changes: v.array(v.object(changeArgs)) },
  handler: async (ctx, { projectId, changes }) => {
    await requireProject(ctx, projectId);
    const { subject } = await verifyAuth(ctx);
    const encoder = new TextEncoder();
    if (!changes.length || changes.length > 100 ||
        changes.reduce((size, change) => size + encoder.encode(change.content).length, 0) > 750_000) {
      throw new ConvexError("Select 1–100 text files totaling at most 750 KB.");
    }
    if (new Set(changes.map(change => change.id)).size !== changes.length) {
      throw new ConvexError("Select each file only once.");
    }
    for (const { id, content, expectedRevision } of changes) {
      const file = await ctx.db.get("files", id);
      if (!file || file.projectId !== projectId || file.trashRootId || file.storageId || file.type !== "file") {
        throw new ConvexError("A selected file is unavailable. Refresh the preview and try again.");
      }
      await saveContent(ctx, file, content, expectedRevision, subject);
    }
  },
});

export const history = query({
  args: idArgs,
  handler: async (ctx, { id }) => {
    if (!await visibleFile(ctx, id)) return [];
    return ctx.db.query("fileRevisions")
      .withIndex("by_file_revision", (q) => q.eq("fileId", id))
      .order("desc")
      .take(historyLimit);
  },
});

export const restoreRevision = mutation({
  args: { ...idArgs, revisionId: v.id("fileRevisions"), expectedRevision: v.number() },
  handler: async (ctx, { id, revisionId, expectedRevision }) => {
    const file = await requireFile(ctx, id);
    const version = await ctx.db.get("fileRevisions", revisionId);
    if (version?.fileId !== id) throw new Error("Revision not found");
    return saveContent(ctx, file, version.content, expectedRevision, (await verifyAuth(ctx)).subject);
  },
});
