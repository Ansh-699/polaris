import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  projects: defineTable({
    name: v.string(),
    ownerId: v.string(),
    starter: v.optional(v.boolean()),
    pinned: v.optional(v.boolean()),
    requiresReview: v.optional(v.boolean()),
    playgroundKey: v.optional(v.string()),
    deletedAt: v.optional(v.number()),
    updatedAt: v.number(),
    importStatus: v.optional(
      v.union(
        v.literal("importing"),
        v.literal("completed"),
        v.literal("failed"),
      ),
    ),
    exportStatus: v.optional(
      v.union(
        v.literal("exporting"),
        v.literal("completed"),
        v.literal("failed"),
        v.literal("cancelled"),
      ),
    ),
    exportRepoUrl: v.optional(v.string()),
    settings: v.optional(
      v.object({
        installCommand: v.optional(v.string()),
        devCommand: v.optional(v.string()),
      })
    ),
  }).index("by_owner", ["ownerId"]),

  checkpoints: defineTable({
    projectId: v.id("projects"),
    name: v.string(),
    settings: v.optional(v.object({ installCommand: v.optional(v.string()), devCommand: v.optional(v.string()) })),
    files: v.array(v.object({
      _id: v.id("files"), parentId: v.optional(v.id("files")), name: v.string(),
      type: v.union(v.literal("file"), v.literal("folder")),
      content: v.optional(v.string()), storageId: v.optional(v.id("_storage")),
    })),
  }).index("by_project", ["projectId"]),

  invitations: defineTable({
    projectId: v.id("projects"), expires: v.number(),
  }).index("by_project", ["projectId"]),

  presence: defineTable({
    projectId: v.id("projects"), userId: v.string(), name: v.string(),
    fileId: v.optional(v.id("files")), line: v.number(), column: v.number(), seen: v.number(),
  }).index("by_project_user", ["projectId", "userId"]),

  collaborators: defineTable({
    projectId: v.id("projects"),
    userId: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_project_user", ["projectId", "userId"]),

  snapshots: defineTable({
    ownerId: v.string(),
    projectId: v.id("projects"),
    name: v.string(),
    files: v.array(v.object({ path: v.string(), content: v.string() })),
    createdAt: v.number(),
  }).index("by_project", ["projectId"]),

  files: defineTable({
    projectId: v.id("projects"),
    parentId: v.optional(v.id("files")),
    name: v.string(),
    type: v.union(v.literal("file"), v.literal("folder")),
    content: v.optional(v.string()), // Text files only
    storageId: v.optional(v.id("_storage")), // Binary files only
    revision: v.optional(v.number()),
    authorId: v.optional(v.string()),
    deletedAt: v.optional(v.number()),
    trashRootId: v.optional(v.id("files")),
    updatedAt: v.number(),
  })
    .index("by_project", ["projectId"])
    .index("by_project_trash", ["projectId", "trashRootId"])
    .index("by_parent", ["parentId"])
    .index("by_project_parent", ["projectId", "parentId"]),

  fileRevisions: defineTable({
    fileId: v.id("files"),
    revision: v.number(),
    authorId: v.optional(v.string()),
    content: v.string(),
    updatedAt: v.number(),
  }).index("by_file_revision", ["fileId", "revision"]),

  conversations: defineTable({
    projectId: v.id("projects"),
    title: v.string(),
    updatedAt: v.number(),
  }).index("by_project", ["projectId"]),

  messages: defineTable({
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
  })
    .index("by_conversation", ["conversationId"])
    .index("by_project_status", ["projectId", "status"]),
});
