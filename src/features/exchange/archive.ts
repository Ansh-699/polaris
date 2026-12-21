import { Unzip, UnzipInflate, unzipSync, zipSync } from "fflate";
import { excluded, previewFiles } from "../preview/utils/file-tree";

export type Source = { path: string; content: string };
export type Review = { files: Source[]; skipped: number };
export const maxBytes = 750_000;
const encoder = new TextEncoder();

function safePath(path: string) {
  const parts = path.split("/");
  return parts.length <= 16 && parts.every(part =>
    part && part.length <= 255 && part.trim() === part && !part.endsWith(".") &&
    !/[\\:\p{Cc}\p{Cf}\uFFFD]/u.test(part) && !excluded.test(part) &&
    !/^(?:__MACOSX|\.DS_Store|\.vercel|\.yarnrc(?:\.yml)?|id_rsa|id_ed25519)$/i.test(part)
  );
}

export function reviewSaved(saved: Parameters<typeof previewFiles>[0]): Review {
  const files: Source[] = [];
  for (const [path, content] of previewFiles(saved)) {
    if (content !== null && safePath(path) && !content.includes("\0")) files.push({ path, content });
  }
  files.sort((a, b) => a.path.localeCompare(b.path));
  return { files, skipped: saved.filter(file => file.type === "file").length - files.length };
}

export function selectionBytes(files: Source[]) {
  return encoder.encode(JSON.stringify(files)).length;
}

export function writeZip(files: Source[]) {
  return zipSync(Object.fromEntries(files.map(({ path, content }) => [path, encoder.encode(content)])));
}

export function downloadZip(name: string, files: Source[]) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([writeZip(files)], { type: "application/zip" }));
  link.download = (name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 100) || "project") + ".zip";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export async function readZip(archive: Blob): Promise<Review> {
  if (archive.size > 1_000_000) throw new Error("Choose a ZIP up to 1 MB.");
  const bytes = new Uint8Array(await archive.arrayBuffer());
  const sizes = new Map<string, number>();
  let total = 0;
  const invalid = new Error("Invalid ZIP. Choose an unencrypted archive with unique, safe paths.");
  // Inspect the directory without inflating or allocating the declared output.
  unzipSync(bytes, { filter({ name, attrs, originalSize, size, compression }) {
    const path = name.endsWith("/") ? name.slice(0, -1) : name;
    if (sizes.has(name) || path.split("/").some(part => !part || part === "." || part === "..") ||
        /[\\:\p{Cc}]/u.test(path) || (attrs >>> 28) === 10 || (!compression && size !== originalSize)) throw invalid;
    sizes.set(name, originalSize);
    total += originalSize;
    if (sizes.size > 500 || total > maxBytes) throw new Error("Use a ZIP with at most 500 entries and 750 KB uncompressed.");
    return false;
  } });

  const files: Source[] = [];
  let skipped = 0;
  const decode = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  const unzip = new Unzip(entry => {
    const path = entry.name;
    const size = sizes.get(path);
    if (size === undefined) throw invalid;
    sizes.delete(path);
    if (path.endsWith("/")) return;
    if (!safePath(path)) {
      skipped++;
      return;
    }
    const data = new Uint8Array(size);
    let offset = 0;
    entry.ondata = (error, chunk, final) => {
      if (error || offset + chunk.length > size) throw invalid;
      data.set(chunk, offset);
      offset += chunk.length;
      if (!final) return;
      if (offset !== size) throw invalid;
      try {
        if (data.includes(0)) skipped++;
        else files.push({ path, content: decode.decode(data) });
      } catch { skipped++; } // Invalid UTF-8 is binary for this editor.
    };
    entry.start();
  });
  unzip.register(UnzipInflate);
  // Bound inflation between size checks even if the directory understates the output.
  for (let i = 0; i < bytes.length; i += 1024) {
    unzip.push(bytes.subarray(i, i + 1024), i + 1024 >= bytes.length);
  }
  if (sizes.size) throw invalid;
  if (!files.length) throw new Error("No supported text files. Check for private paths, binaries or empty folders.");
  return { files, skipped };
}

export function deployUrl(input: string) {
  const match = /^https:\/\/github\.com\/([a-z\d](?:[a-z\d-]{0,37}[a-z\d])?)\/([a-z\d._-]{1,100})\/?$/i.exec(input.trim());
  if (!match) return null;
  const repo = match[2].replace(/\.git$/i, "");
  if (!repo || /^\.+$/.test(repo)) return null;
  return "https://vercel.com/new/clone?repository-url=" + encodeURIComponent(`https://github.com/${match[1]}/${repo}`);
}
