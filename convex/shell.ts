import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireProject, verifyAuth } from "./auth";
import { activeFiles, checkName, saveContent } from "./files";
import { shellPath } from "../src/features/preview/utils/file-tree";

// Commit additions and edits in the same transaction, including any new parent directories.
export const apply = mutation({
  args: {
    projectId: v.id("projects"),
    changes: v.array(v.object({
      path: v.string(), content: v.string(),
      id: v.optional(v.id("files")), expectedRevision: v.optional(v.number()),
    })),
  },
  handler: async (ctx, { projectId, changes }) => {
    await requireProject(ctx, projectId);
    const { subject: authorId } = await verifyAuth(ctx);
    if (!changes.length || changes.length > 100 || new TextEncoder().encode(JSON.stringify(changes)).length > 750_000)
      throw new ConvexError("Select up to 100 files totaling at most 750 KB.");
    const selected = new Set(changes.map(item => item.path));
    if (selected.size !== changes.length)
      throw new ConvexError("Select each file only once.");

    const key = (parent: Id<"files"> | undefined, name: string) => (parent ?? "") + "/" + name;
    const entries = new Map((await activeFiles(ctx, projectId)).map(file => [key(file.parentId, file.name), file]));
    const folders = new Map<string, Id<"files">>();
    const updatedAt = Date.now();
    let added = 0;
    for (const { path, content, id, expectedRevision } of changes) {
      if (!shellPath(path) || content.includes("\0")) throw new ConvexError("Choose a supported text file.");
      const parts = path.split("/");
      let parentId: Id<"files"> | undefined;
      for (const [index, name] of parts.entries()) {
        checkName(name);
        if (index && selected.has(parts.slice(0, index).join("/")))
          throw new ConvexError("A selected path conflicts with another file.");
        const location = key(parentId, name);
        const current = entries.get(location);
        const folder = index < parts.length - 1;
        if (folder && (current?.type === "folder" || folders.has(location))) {
          parentId = current?._id ?? folders.get(location);
        } else if (!folder && current?.type === "file" && !current.storageId && current._id === id && expectedRevision !== undefined) {
          await saveContent(ctx, current, content, expectedRevision, authorId);
        } else if (!current && !folders.has(location) && id === undefined && expectedRevision === undefined) {
          if (++added > 400) throw new ConvexError("Too many new folders. Save fewer files at once.");
          const entry = {
            projectId, parentId, name, updatedAt, authorId,
            ...(folder ? { type: "folder" as const } : { type: "file" as const, content }),
          };
          const newId: Id<"files"> = await ctx.db.insert("files", entry);
          if (folder) folders.set(location, newId);
          parentId = newId;
        } else {
          throw new ConvexError("A file or folder changed. Review shell changes again.");
        }
      }
    }
    if (added) await ctx.db.patch("projects", projectId, { updatedAt });
  },
});
