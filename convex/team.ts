import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { findProject, membership, requireOwner, requireProject, verifyAuth } from "./auth";

const args = { projectId: v.id("projects") };

export const link = query({
  args,
  handler: async (ctx, { projectId }) => {
    await requireOwner(ctx, projectId);
    return ctx.db.query("invitations").withIndex("by_project", q => q.eq("projectId", projectId)).first();
  },
});

export const updateLink = mutation({
  args: { ...args, create: v.boolean() },
  handler: async (ctx, { projectId, create }) => {
    await requireOwner(ctx, projectId);
    const link = await ctx.db.query("invitations").withIndex("by_project", q => q.eq("projectId", projectId)).first();
    if (link) await ctx.db.delete("invitations", link._id);
    if (create) await ctx.db.insert("invitations", { projectId, expires: Date.now() + 86_400_000 });
  },
});

export const join = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const { subject } = await verifyAuth(ctx);
    const id = ctx.db.normalizeId("invitations", token);
    const invite = id && await ctx.db.get("invitations", id);
    const project = invite && await ctx.db.get("projects", invite.projectId);
    if (!invite || invite.expires <= Date.now() || !project || project.deletedAt !== undefined)
      throw new ConvexError("This invitation expired or was used. Ask the owner for a new link.");
    const projectId = project._id;
    if (subject !== project.ownerId && !await membership(ctx, projectId, subject)) {
      await ctx.db.insert("collaborators", { projectId, userId: subject });
      await ctx.db.patch("projects", projectId, { requiresReview: true });
      await ctx.db.delete("invitations", invite._id);
    }
    return projectId;
  },
});

export const heartbeat = mutation({
  args: { ...args, fileId: v.optional(v.id("files")), line: v.number(), column: v.number() },
  handler: async (ctx, { projectId, fileId, line, column }) => {
    const { subject: userId, givenName } = await verifyAuth(ctx);
    await requireProject(ctx, projectId);
    if (![line, column].every(n => Number.isSafeInteger(n) && n > 0 && n <= 10000000)) return;
    if (fileId) {
      const file = await ctx.db.get("files", fileId);
      if (!file || file.projectId !== projectId || file.trashRootId) return;
    }
    const prior = await ctx.db.query("presence").withIndex("by_project_user", q =>
      q.eq("projectId", projectId).eq("userId", userId)).unique();
    const name = givenName?.split("@")[0].slice(0, 22) || "Editor " + userId.slice(-4);
    const data = { userId, projectId, name, seen: Date.now(), fileId, line, column };
    if (prior) await ctx.db.replace("presence", prior._id, data);
    else await ctx.db.insert("presence", data);
  },
});

export const peers = query({
  args,
  handler: async (ctx, { projectId }) => {
    const { subject } = await verifyAuth(ctx);
    if (!await findProject(ctx, projectId)) return [];
    const online = await ctx.db.query("presence").withIndex("by_project_user", q =>
      q.eq("projectId", projectId)).collect();
    return online.filter(p => p.userId !== subject && p.seen > Date.now() - 30000)
      .map(({ _id, name, fileId, line, column, seen }) => ({ _id, name, fileId, line, column, seen }));
  },
});
