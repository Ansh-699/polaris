import { v } from "convex/values";

import { mutation, query, type QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import {
  activeChildren, activeFiles, checkName, checkParent, insertEntry, renameEntry, saveContent, trashEntry,
} from "./files";

const validateInternalKey = (key: string) => {
  const internalKey = process.env.POLARIS_CONVEX_INTERNAL_KEY;

  if (!internalKey) {
    throw new Error("POLARIS_CONVEX_INTERNAL_KEY is not configured");
  }

  if (key !== internalKey) {
    throw new Error("Invalid internal key");
  }
};

export const getConversationById = query({
  args: {
    conversationId: v.id("conversations"),
    internalKey: v.string(),
  },
  handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);

    return await ctx.db.get(args.conversationId);
  },
});

export const createMessage = mutation({
  args: {
    internalKey: v.string(),
    conversationId: v.id("conversations"),
    projectId: v.id("projects"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    status: v.optional(
      v.union(
        v.literal("processing"),
        v.literal("completed"),
        v.literal("cancelled")
      )
    ),
  },
  handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);

    const messageId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      projectId: args.projectId,
      role: args.role,
      content: args.content,
      status: args.status,
    });

    // Update conversation's updatedAt
    await ctx.db.patch(args.conversationId, {
      updatedAt: Date.now(),
    });

    return messageId;
  },
});

export const updateMessageContent = mutation({
  args: {
    internalKey: v.string(),
    messageId: v.id("messages"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);

    await ctx.db.patch(args.messageId, {
      content: args.content,
      status: "completed" as const,
    });
  },
});

export const updateMessageStatus = mutation({
  args: {
    internalKey: v.string(),
    messageId: v.id("messages"),
    status: v.union(
      v.literal("processing"),
      v.literal("completed"),
      v.literal("cancelled")
    ),
  },
  handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);

    await ctx.db.patch(args.messageId, {
      status: args.status,
    });
  },
});

export const getProcessingMessages = query({
  args: {
    internalKey: v.string(),
    projectId: v.id("projects"),
  },
  handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);

    return await ctx.db
      .query("messages")
      .withIndex("by_project_status", (q) =>
        q
          .eq("projectId", args.projectId)
          .eq("status", "processing")
      )
      .collect();
  },
});

// Used for Agent conversation context
export const getRecentMessages = query({
  args: {
    internalKey: v.string(),
    conversationId: v.id("conversations"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .order("asc")
      .collect();

    const limit = args.limit ?? 10;
    return messages.slice(-limit);
  },
});

// Used for Agent to update conversation title
export const updateConversationTitle = mutation({
  args: {
    internalKey: v.string(),
    conversationId: v.id("conversations"),
    title: v.string(),
  },
   handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);

    await ctx.db.patch(args.conversationId, {
      title: args.title,
      updatedAt: Date.now(),
    });
   },
});

const projectArgs = { internalKey: v.string(), projectId: v.id("projects") };
const fileArgs = { ...projectArgs, fileId: v.id("files") };
const folderArgs = { ...projectArgs, parentId: v.optional(v.id("files")) };

type ProjectArgs = { internalKey: string; projectId: Id<"projects"> };

async function activeProject(ctx: QueryCtx, { internalKey, projectId }: ProjectArgs) {
  validateInternalKey(internalKey);
  const project = await ctx.db.get("projects", projectId);
  if (!project || project.deletedAt !== undefined) throw new Error("Project not found");
  return project;
}

async function projectFile(ctx: QueryCtx, args: ProjectArgs & { fileId: Id<"files"> }) {
  await activeProject(ctx, args);
  const file = await ctx.db.get("files", args.fileId);
  if (!file || file.projectId !== args.projectId || file.trashRootId) return null;
  return file;
}

export const getProjectFiles = query({
  args: projectArgs,
  handler: async (ctx, args) => {
    await activeProject(ctx, args);
    return activeFiles(ctx, args.projectId);
  },
});

export const getFileById = query({ args: fileArgs, handler: projectFile });

export const updateFile = mutation({
  args: { ...fileArgs, content: v.string(), expectedRevision: v.number() },
  handler: async (ctx, args) => {
    const file = await projectFile(ctx, args);
    if (!file) throw new Error("File not found");
    await saveContent(ctx, file, args.content, args.expectedRevision, "Polaris agent");
    return file._id;
  },
});

export const createFile = mutation({
  args: { ...folderArgs, name: v.string(), content: v.string() },
  handler: async (ctx, args) => {
    await activeProject(ctx, args);
    const { projectId, parentId, name, content } = args;
    return insertEntry(ctx, { projectId, parentId, name, content, type: "file" });
  },
});

export const createFiles = mutation({
  args: {
    ...folderArgs,
    files: v.array(v.object({ name: v.string(), content: v.string() })),
  },
  handler: async (ctx, args) => {
    await activeProject(ctx, args);
    const { projectId, parentId, files } = args;
    await checkParent(ctx, projectId, parentId);
    const siblings = await activeChildren(ctx, projectId, parentId);
    const existing = new Map(siblings.map((file) => [file.name, file._id]));
    const results: { name: string; fileId: string; error?: string }[] = [];
    const updatedAt = Date.now();
    for (const { name, content } of files) {
      checkName(name);
      const siblingId = existing.get(name);
      if (siblingId) {
        results.push({ name, fileId: siblingId, error: "File already exists" });
        continue;
      }
      const fileId = await ctx.db.insert("files", {
        projectId, parentId, name, content, type: "file", authorId: "Polaris agent", updatedAt,
      });
      existing.set(name, fileId);
      results.push({ name, fileId });
    }
    await ctx.db.patch("projects", projectId, { updatedAt });
    return results;
  },
});

export const createFolder = mutation({
  args: { ...folderArgs, name: v.string() },
  handler: async (ctx, args) => {
    await activeProject(ctx, args);
    const { projectId, parentId, name } = args;
    return insertEntry(ctx, { projectId, parentId, name, type: "folder" });
  },
});

export const renameFile = mutation({
  args: { ...fileArgs, newName: v.string() },
  handler: async (ctx, args) => {
    const file = await projectFile(ctx, args);
    if (!file) throw new Error("File not found");
    return renameEntry(ctx, file, args.newName);
  },
});

export const deleteFile = mutation({
  args: fileArgs,
  handler: async (ctx, args) => {
    const file = await projectFile(ctx, args);
    if (!file) throw new Error("File not found");
    return trashEntry(ctx, file);
  },
});

export const cleanup = mutation({
  args: projectArgs,
  handler: async (ctx, args) => {
    const project = await activeProject(ctx, args);
    if (project.importStatus !== "importing") throw new Error("No active import");
    // Binary blobs can be referenced by independent project copies.
    const roots = await activeChildren(ctx, args.projectId);
    for (const root of roots) await trashEntry(ctx, root);
    return { deleted: roots.length };
  },
});

export const generateUploadUrl = mutation({
  args: {
    internalKey: v.string(),
  },
  handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);
    return await ctx.storage.generateUploadUrl();
  },
});

export const createBinaryFile = mutation({
  args: { ...folderArgs, name: v.string(), storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await activeProject(ctx, args);
    const { projectId, parentId, name, storageId } = args;
    return insertEntry(ctx, { projectId, parentId, name, storageId, type: "file" });
  },
});

export const updateImportStatus = mutation({
  args: {
    internalKey: v.string(),
    projectId: v.id("projects"),
    status: v.optional(
      v.union(
        v.literal("importing"),
        v.literal("completed"),
        v.literal("failed")
      )
    ),
  },
  handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);

    await ctx.db.patch("projects", args.projectId, {
      importStatus: args.status,
      updatedAt: Date.now(),
    });
  },
});

export const updateExportStatus = mutation({
  args: {
    internalKey: v.string(),
    projectId: v.id("projects"),
    status: v.optional(
      v.union(
        v.literal("exporting"),
        v.literal("completed"),
        v.literal("failed"),
        v.literal("cancelled")
      )
    ),
    repoUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);

    await ctx.db.patch("projects", args.projectId, {
      exportStatus: args.status,
      exportRepoUrl: args.repoUrl,
      updatedAt: Date.now(),
    });
  },
});

export const getProjectFilesWithUrls = query({
  args: projectArgs,
  handler: async (ctx, args) => {
    await activeProject(ctx, args);
    const files = await activeFiles(ctx, args.projectId);
    return await Promise.all(
      files.map(async (file) => {
        if (file.storageId) {
          const url = await ctx.storage.getUrl(file.storageId);
          return { ...file, storageUrl: url };
        }
        return { ...file, storageUrl: null };
      })
    );
  },
});

export const createProject = mutation({
  args: {
    internalKey: v.string(),
    name: v.string(),
    ownerId: v.string(),
  },
  handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);

    const projectId = await ctx.db.insert("projects", {
      name: args.name,
      ownerId: args.ownerId,
      updatedAt: Date.now(),
      importStatus: "importing",
    });

    return projectId;
  },
});

export const createProjectWithConversation = mutation({
  args: {
    internalKey: v.string(),
    projectName: v.string(),
    conversationTitle: v.string(),
    ownerId: v.string(),
  },
  handler: async (ctx, args) => {
    validateInternalKey(args.internalKey);

    const now = Date.now();

    const projectId = await ctx.db.insert("projects", {
      name: args.projectName,
      ownerId: args.ownerId,
      updatedAt: now,
    });

    const conversationId = await ctx.db.insert("conversations", {
      projectId,
      title: args.conversationTitle,
      updatedAt: now,
    });

    return { projectId, conversationId };
  },
});
