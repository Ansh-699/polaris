import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

export async function verifyAuth(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Unauthorized");
  return identity;
}

export async function requireOwner(ctx: QueryCtx, id: Id<"projects">, trashed = false) {
  const { subject } = await verifyAuth(ctx);
  const project = await ctx.db.get("projects", id);
  if (!project || project.ownerId !== subject || (project.deletedAt !== undefined) !== trashed) {
    throw new Error("Project not found");
  }
  return project;
}

export function membership(ctx: QueryCtx, projectId: Id<"projects">, userId: string) {
  return ctx.db.query("collaborators")
    .withIndex("by_project_user", (q) => q.eq("projectId", projectId).eq("userId", userId))
    .unique();
}

export function sharedProject(project: Doc<"projects">): Doc<"projects"> {
  const { _id, _creationTime, ownerId, name, settings, updatedAt } = project;
  return { _id, _creationTime, ownerId, name, settings, updatedAt };
}

// Missing access returns null so an open workspace can close on revocation.
export async function findProject(ctx: QueryCtx, id: Id<"projects">) {
  const { subject } = await verifyAuth(ctx);
  const project = await ctx.db.get("projects", id);
  if (!project || project.deletedAt !== undefined) return null;
  if (project.ownerId === subject) {
    // Also protect projects shared before the review flag was introduced.
    if (!project.requiresReview && await ctx.db.query("collaborators")
      .withIndex("by_project_user", q => q.eq("projectId", id)).first()) {
      return { ...project, requiresReview: true };
    }
    return project;
  }
  return await membership(ctx, id, subject) ? sharedProject(project) : null;
}

export async function requireProject(ctx: QueryCtx, id: Id<"projects">) {
  const project = await findProject(ctx, id);
  if (!project) throw new Error("Project not found");
  return project;
}
