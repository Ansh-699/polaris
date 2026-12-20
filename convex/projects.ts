import { v } from "convex/values";

import type { Id } from "./_generated/dataModel";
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
      importStatus: source.importStatus, ownerId: source.ownerId, name: source.name.slice(0, 93) + " (copy)", settings: source.settings, updatedAt,
    });
    const ids = new Map<Id<"files">, Id<"files">>();
    // The project index returns files in creation order, parents before children.
    for (const file of await activeFiles(ctx, id)) {
      const parentId = file.parentId && ids.get(file.parentId);
      if (file.parentId && !parentId) throw new Error("Cannot copy a file with a missing parent");
      const { name, type, content, storageId } = file;
      const copy = await ctx.db.insert("files", {
        projectId, parentId, name, type, content, storageId, updatedAt,
      });
      ids.set(file._id, copy);
    }
    return projectId;
  },
});

export const trash = mutation({
  args: projectArgs,
  handler: async (ctx, { id }) => {
    await requireOwner(ctx, id);
    const snapshot = await ctx.db.query("snapshots").withIndex("by_project", q => q.eq("projectId", id)).first();
    if (snapshot) await ctx.db.delete("snapshots", snapshot._id);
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
    }
  },
});

export const revoke = mutation({
  args: collaboratorArgs,
  handler: async (ctx, { id, userId }) => {
    await requireOwner(ctx, id);
    const member = await membership(ctx, id, userId);
    if (member) await ctx.db.delete("collaborators", member._id);
  },
});
