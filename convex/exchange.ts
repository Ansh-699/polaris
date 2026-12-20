import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireOwner, verifyAuth } from "./auth";
import { activeFiles, checkName } from "./files";
import { previewFiles } from "../src/features/preview/utils/file-tree";

const entries = v.array(v.object({ path: v.string(), content: v.string() }));
const projectArgs = { projectId: v.id("projects") };

function validate(files: { path: string; content: string }[]) {
  if (!files.length || files.length > 200 || new TextEncoder().encode(JSON.stringify(files)).length > 750_000)
    throw new ConvexError("Select 1–200 text files smaller than 750 KB combined.");
  const names = new Set<string>();
  for (const { path, content } of files) {
    const parts = path.split("/");
    if (names.has(path) || parts.length > 16 || content.includes("\0"))
      throw new ConvexError("Unsupported file, duplicate path or folder too deep.");
    for (const part of parts) {
      checkName(part);
      if (part.includes(":") || /^(?:\.git|node_modules|__proto__|constructor)$/i.test(part))
        throw new ConvexError("Remove reserved files and folders from the archive.");
    }
    names.add(path);
  }
}

export const importFiles = mutation({
  args: { name: v.string(), files: entries },
  handler: async (ctx, { name, files }) => {
    const { subject: ownerId } = await verifyAuth(ctx);
    validate(files);
    if (!name.trim() || name.length > 100) throw new ConvexError("Enter a name of 1–100 characters.");
    const updatedAt = Date.now();
    const projectId = await ctx.db.insert("projects", { name: name.trim(), ownerId, updatedAt, importStatus: "completed" });
    const dirs = new Map<string, Id<"files">>();
    const names = new Set(files.map(f => f.path));
    for (const file of files) {
      const parts = file.path.split("/");
      const filename = parts.pop()!;
      let parentId: Id<"files"> | undefined;
      let path = "";
      for (const part of parts) {
        path = path ? path + "/" + part : part;
        if (names.has(path) || dirs.size > 300) throw new ConvexError("Conflicting paths or too many folders.");
        parentId = dirs.get(path) ?? await ctx.db.insert("files", {
          projectId, parentId, name: part, type: "folder", updatedAt,
        });
        dirs.set(path, parentId);
      }
      await ctx.db.insert("files", { projectId, parentId, name: filename, type: "file", content: file.content, updatedAt });
    }
    return projectId;
  },
});

export const publish = mutation({
  args: { ...projectArgs, files: entries },
  handler: async (ctx, { projectId, files }) => {
    const { ownerId, name } = await requireOwner(ctx, projectId);
    validate(files);
    const current = previewFiles(await activeFiles(ctx, projectId));
    if (files.some(f => current.get(f.path) !== f.content))
      throw new ConvexError("Files changed or are excluded. Check the saved version and try again.");
    const prior = await ctx.db.query("snapshots").withIndex("by_project", q => q.eq("projectId", projectId)).first();
    if (prior) throw new ConvexError("Revoke the previous link first.");
    return ctx.db.insert("snapshots", { ownerId, projectId, name, files, createdAt: Date.now() });
  },
});

export const link = query({
  args: projectArgs,
  handler: async (ctx, { projectId }) => {
    await requireOwner(ctx, projectId);
    const snapshot = await ctx.db.query("snapshots").withIndex("by_project", q => q.eq("projectId", projectId)).first();
    return snapshot ? { id: snapshot._id, createdAt: snapshot.createdAt } : null;
  },
});

export const revoke = mutation({
  args: { id: v.id("snapshots") },
  handler: async (ctx, { id }) => {
    const snapshot = await ctx.db.get("snapshots", id);
    if (!snapshot) return;
    await requireOwner(ctx, snapshot.projectId);
    await ctx.db.delete("snapshots", id);
  },
});

export const read = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const key = ctx.db.normalizeId("snapshots", id);
    const snapshot = key && await ctx.db.get("snapshots", key);
    if (!snapshot) return null;
    const project = await ctx.db.get("projects", snapshot.projectId);
    if (!project || project.deletedAt !== undefined) return null;
    const { name, files, createdAt } = snapshot;
    return { name, files, createdAt };
  },
});
