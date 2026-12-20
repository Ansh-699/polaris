import type { FileSystemTree } from "@webcontainer/api";
import type { Doc } from "../../../../convex/_generated/dataModel";

// Apply the same exclusions on first mount and on every live edit.
export const excluded = /^(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.git|\.ssh|\.aws|node_modules|.*\.(?:pem|key|p12|pfx)|__proto__|constructor|\.{1,2})$/i;

export function previewFiles(files: Doc<"files">[]) {
  const byId = new Map(files.map(file => [file._id, file]));
  const paths = new Map<string, string | null>();
  for (const file of files) {
    if (file.storageId || (file.type === "file" && file.content === undefined)) continue;
    const parts = [file.name];
    let parentId = file.parentId;
    while (parentId && parts.length <= files.length) {
      const parent = byId.get(parentId);
      if (parent?.type !== "folder") break;
      parts.unshift(parent.name);
      parentId = parent.parentId;
    }
    if (parentId || parts.some(part => !part || /[\\/\0]/.test(part) || excluded.test(part))) continue;
    paths.set(parts.join("/"), file.type === "folder" ? null : file.content!);
  }
  return paths;
}

export function buildFileTree(paths: ReturnType<typeof previewFiles>) {
  const tree: FileSystemTree = Object.create(null);
  for (const [path, contents] of paths) {
    const parts = path.split("/");
    const name = parts.pop()!;
    let current = tree;
    for (const part of parts) {
      const node = current[part] ??= { directory: Object.create(null) };
      if (!("directory" in node)) throw new Error(`Conflicting file and folder: ${part}`);
      current = node.directory;
    }
    if (contents === null) current[name] ??= { directory: Object.create(null) };
    else current[name] = { file: { contents } };
  }
  return tree;
}

// Shell output is untrusted. Keep hidden files, build products and local credentials out of both scan and save.
export function shellPath(path: string) {
  const parts = path.split("/");
  return parts.length <= 16 && parts.every(name => name.trim() === name && name.length > 0 &&
    name.length <= 255 && !/[\\:\0\r\n]/.test(name) && !name.startsWith(".") && !excluded.test(name) &&
    !/^(?:dist|build|out|coverage|target|vendor|tmp|cache|__pycache__|package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|id_(?:rsa|dsa|ecdsa|ed25519)|(?:secrets?|credentials?)(?:\..*)?|.*\.(?:map|log|tsbuildinfo|crt|cer|der|jks|keystore))$/i.test(name));
}

export async function scanShell(fs: import("@webcontainer/api").FileSystemAPI, files: Doc<"files">[]) {
  const saved = previewFiles(files);
  const changes: { path: string; content: string }[] = [];
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  const queue = [""];
  let visited = 0, total = 0, skipped = 0;
  for (const dir of queue) {
    for (const entry of await fs.readdir(dir || ".", { withFileTypes: true })) {
      const path = dir ? dir + "/" + entry.name : entry.name;
      if (!shellPath(path)) continue;
      if (++visited > 1000) throw new Error("Too many files to review. Remove generated files and try again.");
      if (entry.isDirectory()) queue.push(path);
      if (!entry.isFile()) continue;
      const bytes = await fs.readFile(path);
      if (bytes.length > 750_000 || bytes.includes(0)) { skipped++; continue; }
      let content: string;
      try { content = decoder.decode(bytes); } catch { skipped++; continue; }
      if (saved.get(path) === content) continue;
      total += bytes.length;
      if (total > 4_000_000) throw new Error("Shell changes exceed 4 MB. Remove generated files and try again.");
      changes.push({ path, content });
    }
  }
  return { changes, skipped };
}

// A shell command can modify a mounted file between two editor saves.
export async function hasShellEdit(
  fs: Pick<import("@webcontainer/api").FileSystemAPI, "readFile">,
  path: string, previous: string | null | undefined, next: string | undefined,
) {
  if (!shellPath(path)) return false;
  let current: Uint8Array;
  try { current = await fs.readFile(path); }
  catch (error) {
    if ((error as { code?: string }).code === "ENOENT" || String(error).includes("ENOENT")) return false;
    throw error;
  }
  const value = new TextDecoder("utf-8", { ignoreBOM: true }).decode(current);
  return value !== previous && value !== next;
}
