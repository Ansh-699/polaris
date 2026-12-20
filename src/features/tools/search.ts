import type { Doc, Id } from "../../../convex/_generated/dataModel";

export function readDraft(userId: string | null | undefined, fileId: Id<"files">) {
  if (!userId) return;
  try {
    const value = JSON.parse(localStorage.getItem("polaris.draft." + userId + "." + fileId) ?? "null");
    if (typeof value?.content === "string") return value.content as string;
  } catch { /* Use the saved file if local storage is unavailable or invalid. */ }
}

export function searchFiles(files: Doc<"files">[], query: string, activeId: Id<"files"> | null, userId?: string | null) {
  const byId = new Map(files.map(file => [file._id, file]));
  const needle = query.toLowerCase();
  const results = [];
  for (const file of files) {
    if (file.type === "folder" || file.trashRootId) continue;
    let path = file.name;
    let parent = file.parentId && byId.get(file.parentId);
    while (parent) {
      path = parent.name + "/" + path;
      parent = parent.parentId && byId.get(parent.parentId);
    }
    const draft = !file.storageId && file._id === activeId ? readDraft(userId, file._id) : undefined;
    const text = draft ?? file.content ?? "";
    const offset = needle && !file.storageId ? text.toLowerCase().indexOf(needle) : -1;
    if (offset < 0 && !path.toLowerCase().includes(needle)) continue;

    // One row per file, with the first matching line in context.
    const snippet = offset < 0 ? null : {
      line: text.slice(0, offset).split(/\r\n?|\n/).length,
      before: text.slice(Math.max(0, offset - 30), offset).split(/[\r\n]/).pop(),
      match: text.slice(offset, offset + query.length),
      after: text.slice(offset + query.length, offset + query.length + 80).split(/[\r\n]/)[0],
    };
    results.push({ id: file._id, path, snippet, unsaved: draft !== undefined && draft !== file.content });
  }
  return results.sort((a, b) => a.path.localeCompare(b.path));
}
