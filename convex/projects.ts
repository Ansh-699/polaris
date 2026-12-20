import { ConvexError, v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { findProject, membership, requireOwner, sharedProject, verifyAuth } from "./auth";
import { activeFiles } from "./files";
import { templates } from "./templates";

export { requireOwner };

const projectArgs = { id: v.id("projects") };
const collaboratorArgs = { ...projectArgs, userId: v.string() };

function projectName(input: string) {
  const name = input.trim();
  if (!name || name.length > 100) throw new Error("Enter a project name of 1 to 100 characters");
  return name;
}

export const updateSettings = mutation({
  args: {
    ...projectArgs,
    settings: v.object({
      installCommand: v.optional(v.string()),
      devCommand: v.optional(v.string()),
    }),
  },
  handler: async (ctx, { id, settings }) => {
    await requireOwner(ctx, id);
    await ctx.db.patch("projects", id, { settings, updatedAt: Date.now() });
  },
});

async function createProject(
  ctx: MutationCtx, ownerId: string, name: string, files: Record<string, string>, starter = false,
) {
  const updatedAt = Date.now();
  const projectId = await ctx.db.insert("projects", { name, ownerId, updatedAt, starter });
  for (const [name, content] of Object.entries(files)) {
    await ctx.db.insert("files", { projectId, name, type: "file", content, updatedAt });
  }
  return projectId;
}

export const ensureStarter = mutation({
  args: {},
  handler: async (ctx) => {
    const { subject } = await verifyAuth(ctx);
    // Count a trashed starter so opening the dashboard doesn't recreate it.
    const existing = await ctx.db.query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", subject))
      .filter((q) => q.eq(q.field("starter"), true))
      .first();
    if (existing) return existing._id;
    return createProject(ctx, subject, "React starter", templates.react, true);
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    template: v.optional(v.union(
      v.literal("react"), v.literal("blank"), v.literal("typescript"),
      v.literal("tailwind"), v.literal("html"), v.literal("node"),
    )),
  },
  handler: async (ctx, { name, template = "blank" }) => {
    const { subject } = await verifyAuth(ctx);
    return createProject(ctx, subject, projectName(name), template === "blank" ? {} : templates[template]);
  },
});

async function visibleProjects(ctx: QueryCtx) {
  const { subject } = await verifyAuth(ctx);
  const projects = await ctx.db.query("projects")
    .withIndex("by_owner", (q) => q.eq("ownerId", subject))
    .filter((q) => q.eq(q.field("deletedAt"), undefined))
    .collect();
  const shares = await ctx.db.query("collaborators")
    .withIndex("by_user", (q) => q.eq("userId", subject))
    .collect();
  for (const { projectId } of shares) {
    const project = await ctx.db.get("projects", projectId);
    if (project && project.deletedAt === undefined) projects.push(sharedProject(project));
  }
  return projects.sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.updatedAt - a.updatedAt);
}

export const getPartial = query({
  args: { limit: v.number() },
  handler: async (ctx, { limit }) => (await visibleProjects(ctx)).slice(0, Math.max(0, limit)),
});

export const get = query({ args: {}, handler: visibleProjects });

export const getById = query({
  args: projectArgs,
  handler: (ctx, { id }) => findProject(ctx, id),
});

export const rename = mutation({
  args: { ...projectArgs, name: v.string() },
  handler: async (ctx, { id, name }) => {
    await requireOwner(ctx, id);
    await ctx.db.patch("projects", id, { name: projectName(name), updatedAt: Date.now() });
  },
});

export const setPinned = mutation({
  args: { ...projectArgs, pinned: v.boolean() },
  handler: async (ctx, { id, pinned }) => {
    await requireOwner(ctx, id);
    await ctx.db.patch("projects", id, { pinned });
  },
});

export const duplicate = mutation({
  args: projectArgs,
  handler: async (ctx, { id }) => {
    const source = await requireOwner(ctx, id);
    const updatedAt = Date.now();
    const projectId = await ctx.db.insert("projects", {
      requiresReview: (await findProject(ctx, id))?.requiresReview,
      importStatus: source.importStatus, ownerId: source.ownerId, name: source.name.slice(0, 93) + " (copy)", settings: source.settings, updatedAt,
    });
    await copyTree(ctx, projectId, await activeFiles(ctx, id));
    return projectId;
  },
});

async function copyTree(ctx: MutationCtx, projectId: Id<"projects">, files: Doc<"checkpoints">["files"]) {
    const updatedAt = Date.now();
    const ids = new Map<Id<"files">, Id<"files">>();
    // The project index returns files in creation order, parents before children.
    for (const file of files) {
      const parentId = file.parentId && ids.get(file.parentId);
      if (file.parentId && !parentId) throw new Error("Cannot copy a file with a missing parent");
      const { name, type, content, storageId } = file;
      const copy = await ctx.db.insert("files", {
        projectId, parentId, name, type, content, storageId, updatedAt,
      });
      ids.set(file._id, copy);
    }
}

export const trash = mutation({
  args: projectArgs,
  handler: async (ctx, { id }) => {
    await requireOwner(ctx, id);
    const snapshot = await ctx.db.query("snapshots").withIndex("by_project", q => q.eq("projectId", id)).first();
    if (snapshot) await ctx.db.delete("snapshots", snapshot._id);
    const invite = await ctx.db.query("invitations").withIndex("by_project", q => q.eq("projectId", id)).first();
    if (invite) await ctx.db.delete("invitations", invite._id);
    await ctx.db.patch("projects", id, { deletedAt: Date.now() });
  },
});

export const getTrash = query({
  args: {},
  handler: async (ctx) => {
    const { subject } = await verifyAuth(ctx);
    const projects = await ctx.db.query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", subject))
      .filter((q) => q.neq(q.field("deletedAt"), undefined))
      .collect();
    return projects.sort((a, b) => b.deletedAt! - a.deletedAt!);
  },
});

export const restore = mutation({
  args: projectArgs,
  handler: async (ctx, { id }) => {
    await requireOwner(ctx, id, true);
    await ctx.db.patch("projects", id, { deletedAt: undefined, updatedAt: Date.now() });
  },
});

export const getCollaborators = query({
  args: projectArgs,
  handler: async (ctx, { id }) => {
    await requireOwner(ctx, id);
    const members = await ctx.db.query("collaborators")
      .withIndex("by_project_user", (q) => q.eq("projectId", id))
      .collect();
    return members.map((member) => member.userId);
  },
});

export const invite = mutation({
  args: collaboratorArgs,
  handler: async (ctx, { id, userId }) => {
    const { ownerId } = await requireOwner(ctx, id);
    userId = userId.trim();
    if (!/^user_[A-Za-z0-9]{1,128}$/.test(userId) || userId === ownerId) {
      throw new Error("Enter another user's Clerk ID");
    }
    if (!await membership(ctx, id, userId)) {
      await ctx.db.insert("collaborators", { projectId: id, userId });
      await ctx.db.patch("projects", id, { requiresReview: true });
    }
  },
});

export const revoke = mutation({
  args: collaboratorArgs,
  handler: async (ctx, { id, userId }) => {
    await requireOwner(ctx, id);
    const member = await membership(ctx, id, userId);
    if (member) {
      await ctx.db.delete("collaborators", member._id);
      await ctx.db.patch("projects", id, { requiresReview: true });
    }
    const cursor = await ctx.db.query("presence").withIndex("by_project_user", q =>
      q.eq("projectId", id).eq("userId", userId)).unique();
    if (cursor) await ctx.db.delete("presence", cursor._id);
  },
});

export const keepPlayground = mutation({
  args: { key: v.string(), app: v.string(), css: v.string(), typescript: v.optional(v.boolean()) },
  handler: async (ctx, { key, app, css, typescript }) => {
    const { subject } = await verifyAuth(ctx);
    if (!/^[a-zA-Z0-9-]{16,80}$/.test(key) || new TextEncoder().encode(app + css).length > 750000)
      throw new ConvexError("Check the playground draft. Both files must fit within 750 KB.");
    const prior = await ctx.db.query("projects").withIndex("by_owner", q => q.eq("ownerId", subject))
      .filter(q => q.eq(q.field("playgroundKey"), key)).first();
    if (prior) {
      if (prior.deletedAt !== undefined) throw new ConvexError("This project is in Trash. Restore it first.");
      return prior._id;
    }
    const source: Record<string, string> = { ...templates.react, "App.jsx": app, "styles.css": css };
    if (typescript) {
      source["App.tsx"] = app;
      delete source["App.jsx"];
      source["main.jsx"] = source["main.jsx"].replace("./App.jsx", "./App.tsx");
    }
    const id = await createProject(ctx, subject, "My playground", source);
    await ctx.db.patch("projects", id, { playgroundKey: key, importStatus: "completed" });
    return id;
  },
});

export const checkpoints = query({
  args: projectArgs,
  handler: async (ctx, { id }) => {
    await requireOwner(ctx, id);
    const rows = await ctx.db.query("checkpoints").withIndex("by_project", q => q.eq("projectId", id)).order("desc").collect();
    return rows.map(({ _id, name, _creationTime, files }) => ({ _id, name, _creationTime, count: files.length }));
  },
});

export const checkpoint = mutation({
  args: { ...projectArgs, name: v.string() },
  handler: async (ctx, { id, name }) => {
    const { settings } = await requireOwner(ctx, id);
    const rows = await ctx.db.query("checkpoints").withIndex("by_project", q => q.eq("projectId", id)).take(10);
    if (rows.length >= 10) throw new ConvexError("Delete an older checkpoint to keep another.");
    const files = (await activeFiles(ctx, id)).map(({ _id, name, parentId, type, content, storageId }) =>
      ({ _id, name, parentId, type, content, storageId }));
    if (files.length > 500 || new TextEncoder().encode(JSON.stringify(files)).length > 750000)
      throw new ConvexError("A checkpoint fits 500 entries and 750 KB. Download a ZIP for larger projects.");
    await ctx.db.insert("checkpoints", { projectId: id, name: projectName(name), settings, files });
  },
});

export const restoreCheckpoint = mutation({
  args: { id: v.id("checkpoints") },
  handler: async (ctx, { id }) => {
    const row = await ctx.db.get("checkpoints", id);
    if (!row) throw new ConvexError("Checkpoint no longer available.");
    const { ownerId, name } = await requireOwner(ctx, row.projectId);
    const copy = await ctx.db.insert("projects", {
      ownerId, name: (name + " · " + row.name).slice(0, 100),
      importStatus: "completed", settings: row.settings, updatedAt: Date.now(),
    });
    await copyTree(ctx, copy, row.files);
    return copy;
  },
});

export const deleteCheckpoint = mutation({
  args: { id: v.id("checkpoints") },
  handler: async (ctx, { id }) => {
    const row = await ctx.db.get("checkpoints", id);
    if (!row) return;
    await requireOwner(ctx, row.projectId);
    await ctx.db.delete("checkpoints", id);
  },
});
