import type { Doc, Id } from "../../../convex/_generated/dataModel";

export function readDraft(userId: string | null | undefined, fileId: Id<"files">) {
  if (!userId) return;
  try {
    const value = JSON.parse(localStorage.getItem("polaris.draft." + userId + "." + fileId) ?? "null");
    if (typeof value?.content === "string") return value.content as string;
  } catch { /* Use the saved file if local storage is unavailable or invalid. */ }
}

export function filePaths(files: Doc<"files">[]) {
  const byId = new Map(files.map(file => [file._id, file]));
  const paths = new Map<Id<"files">, string>();
  for (const file of files) {
    if (file.trashRootId) continue;
    let path = file.name;
    let parent = file.parentId && byId.get(file.parentId);
    while (parent) {
      path = parent.name + "/" + path;
      parent = parent.parentId && byId.get(parent.parentId);
    }
    paths.set(file._id, path);
  }
  return paths;
}

function literal(query: string, matchCase: boolean) {
  return new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), matchCase ? "gu" : "giu");
}

export function searchFiles(files: Doc<"files">[], query: string, userId?: string | null, matchCase = false, limit = 100) {
  const paths = filePaths(files);
  const pattern = literal(query, matchCase);
  const results = [];
  for (const file of files) {
    const path = paths.get(file._id);
    if (file.type === "folder" || !path) continue;
    const draft = !file.storageId ? readDraft(userId, file._id) : undefined;
    const text = draft ?? file.content ?? "";
    const hits = [];
    let count = 0;
    if (query && !file.storageId) {
      let line = 1;
      let start = 0;
      const newline = /\r\n?|\n/g;
      let next = newline.exec(text);
      for (const match of text.matchAll(pattern)) {
        if (++count > limit) continue;
        const offset = match.index;
        while (next && next.index < offset) {
          start = newline.lastIndex;
          line++;
          next = newline.exec(text);
        }
        const end = offset + match[0].length;
        hits.push({
          line, column: offset - start + 1, match: match[0],
          before: text.slice(Math.max(start, offset - 35), offset),
          after: text.slice(end, Math.min(next?.index ?? text.length, end + 80)),
        });
      }
    }
    if (!count && path.search(pattern) < 0) continue;
    results.push({
      id: file._id, path, hits, count, unsaved: draft !== undefined && draft !== file.content,
      content: text, expectedRevision: file.revision ?? 0,
    });
  }
  return results.sort((a, b) => a.path.localeCompare(b.path));
}

export function replacements(results: ReturnType<typeof searchFiles>, query: string, replacement: string, matchCase: boolean) {
  if (!query) return [];
  const pattern = literal(query, matchCase);
  let total = 0;
  return results.filter(item => !item.unsaved && item.count).map(item => {
    total += item.content.length + (replacement.length - query.length) * item.count;
    if (total > 750_000) {
      throw new Error("Changes would exceed 750 KB. Narrow your search.");
    }
    // A replacement is plain text, including $& and other regex substitutions.
    return { ...item, next: item.content.replace(pattern, () => replacement) };
  }).filter(item => item.next !== item.content);
}
