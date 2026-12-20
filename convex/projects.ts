import { v } from "convex/values";

import { reactStarter } from "./reactStarter";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { verifyAuth } from "./auth";

export const updateSettings = mutation({
  args: {
    id: v.id("projects"),
    settings: v.object({
      installCommand: v.optional(v.string()),
      devCommand: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const identity = await verifyAuth(ctx);

    const project = await ctx.db.get("projects", args.id);

    if (!project) {
      throw new Error("Project not found");
    }

    if (project.ownerId !== identity.subject) {
      throw new Error("Unauthorized to update this project");
    }

    await ctx.db.patch("projects", args.id, {
      settings: args.settings,
      updatedAt: Date.now(),
    });
  },
});

async function createReactProject(ctx: MutationCtx, ownerId: string, name: string, starter = false) {
  const updatedAt = Date.now();
  const projectId = await ctx.db.insert("projects", { name, ownerId, updatedAt, starter });
  for (const [filename, content] of Object.entries(reactStarter)) {
    await ctx.db.insert("files", { projectId, name: filename, type: "file", content, updatedAt });
  }
  return projectId;
}

export const ensureStarter = mutation({
  args: {},
  handler: async (ctx) => {
    const { subject } = await verifyAuth(ctx);
    const existing = await ctx.db.query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", subject))
      .filter((q) => q.eq(q.field("starter"), true))
      .first();
    if (existing) return existing._id;
    return createReactProject(ctx, subject, "React starter", true);
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    template: v.optional(v.union(v.literal("react"), v.literal("blank"))),
  },
  handler: async (ctx, args) => {
    const { subject } = await verifyAuth(ctx);
    const name = args.name.trim();
    if (!name || name.length > 100) throw new Error("Enter a project name of 1 to 100 characters");
    if (args.template === "react") return createReactProject(ctx, subject, name);
    return ctx.db.insert("projects", { name, ownerId: subject, updatedAt: Date.now() });
  },
});

export const getPartial = query({
  args: {
    limit: v.number(),
  },
  handler: async (ctx, args) => {
    const identity = await verifyAuth(ctx);

    return await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", identity.subject))
      .order("desc")
      .take(args.limit);
  },
});

export const get = query({
  args: {},
  handler: async (ctx) => {
    const identity = await verifyAuth(ctx);

    return await ctx.db
      .query("projects")
      .withIndex("by_owner", (q) => q.eq("ownerId", identity.subject))
      .order("desc")
      .collect();
  },
});

export const getById = query({
  args: {
    id: v.id("projects")
  },
  handler: async (ctx, args) => {
    const identity = await verifyAuth(ctx);

    const project = await ctx.db.get("projects", args.id);

    if (!project) {
      throw new Error("Project not found");
    }

    if (project.ownerId !== identity.subject) {
      throw new Error("Unauthorized access to this project");
    }

    return project;
  },
});

export const rename = mutation({
  args: {
    id: v.id("projects"),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await verifyAuth(ctx);

    const project = await ctx.db.get("projects", args.id);

    if (!project) {
      throw new Error("Project not found");
    }

    if (project.ownerId !== identity.subject) {
      throw new Error("Unauthorized access to this project");
    }

    await ctx.db.patch("projects", args.id, {
      name: args.name,
      updatedAt: Date.now(),
    });
  },
});