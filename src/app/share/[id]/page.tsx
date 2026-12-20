"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { FileCode2, FolderOpen, Loader2, Play, ShieldCheck, Square } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SourceEditor, Workspace } from "@/features/playground/workspace";
import { useWebContainer } from "@/features/preview/hooks/use-webcontainer";
import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";

type Snapshot = Pick<Doc<"snapshots">, "name" | "files" | "createdAt">;

function Remix({ name, files }: Pick<Snapshot, "name" | "files">) {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const copy = useMutation(api.exchange.importFiles);

  async function remix() {
    if (busy) return;
    setBusy(true);
    try {
      const projectId = await copy({ name: name.slice(0, 92) + " (remix)", files });
      router.push("/projects/" + projectId);
    } catch {
      setBusy(false);
      toast.error("Couldn't copy this snapshot. Check your connection and try again.");
    }
  }

  return isLoading || isAuthenticated ? (
    <Button size="sm" disabled={isLoading || busy} onClick={remix}>{busy ? "Copying…" : "Remix privately"}</Button>
  ) : (
    <Button size="sm" asChild><Link prefetch={false} href={`/share/${id}/remix`}>Sign in to remix</Link></Button>
  );
}

function SharedFiles({ name, files, createdAt }: Snapshot) {
  const manifest = files.find(file => file.path === "package.json");
  const [selected, setSelected] = useState(manifest ?? files[0]);
  const [running, setRunning] = useState(false);
  const { status, previewUrl, error, terminalOutput } = useWebContainer({
    projectId: null, snapshotFiles: files, enabled: running,
  });
  // WebContainer needs its own origin for its service worker.
  const isolated = previewUrl?.startsWith("https://") && new URL(previewUrl).origin !== window.location.origin;
  const date = new Date(createdAt).toLocaleDateString(undefined, { dateStyle: "medium" });
  return (
    <Workspace title={name} note={`Read-only snapshot · ${date}`} action={<Remix name={name} files={files} />}>
      <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1.2fr)_minmax(0,1fr)]">
        <nav aria-label="Shared files" className="hidden overflow-y-auto border-r border-white/10 lg:block">
          <h2 className="flex h-12 items-center gap-2 border-b border-white/10 px-4 text-sm text-[#b8c9e3]">
            <FolderOpen size={17} /> Files ({files.length})
          </h2>
          {files.map(file => (
            <button key={file.path} title={file.path} aria-pressed={file.path === selected.path}
              onClick={() => setSelected(file)}
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-[#bfd2ed] hover:bg-white/5 aria-pressed:bg-sky-300/10 aria-pressed:text-sky-200">
              <FileCode2 size={15} className="shrink-0" />
              <span className="truncate">{file.path}</span>
            </button>
          ))}
        </nav>
        <section className="flex h-[52dvh] min-h-72 min-w-0 flex-col border-white/10 md:h-full md:min-h-0 md:border-r">
          <div className="flex h-12 shrink-0 items-center border-b border-white/10 px-4 text-sm">
            <h2 className="hidden truncate font-mono lg:block">{selected.path}</h2>
            <select aria-label="Shared file" className="w-full bg-[#080f1d] py-1 lg:hidden" value={selected.path}
              onChange={event => setSelected(files[event.target.selectedIndex])}>
              {files.map(file => <option key={file.path} value={file.path}>{file.path}</option>)}
            </select>
          </div>
          <SourceEditor name={selected.path} initial={selected.content} />
        </section>
        <section className="flex min-h-80 min-w-0 flex-col">
          <div className="flex h-12 shrink-0 items-center justify-between border-y border-white/10 px-4 md:border-t-0">
            <h2 className="text-sm font-medium">Preview</h2>
            {running && <Button size="sm" variant="ghost" onClick={() => setRunning(false)}><Square />Stop</Button>}
          </div>
          {!running ? (
            <div className="m-auto max-w-sm space-y-4 p-6">
              <ShieldCheck className="size-8 text-sky-200" />
              <h3 className="text-xl font-semibold tracking-tight">Review the shared code</h3>
              {manifest?.content.trim() ? <>
                <p className="text-sm leading-relaxed text-[#b8c9e3]">
                  Run starts <code>npm install</code> and <code>npm run dev</code> in your browser.
                  Check the files and package scripts first. Only run code you trust.
                </p>
                <Button onClick={() => setRunning(true)}><Play />Run</Button>
              </> : <p className="text-sm text-[#b8c9e3]">
                Preview needs a package.json with a dev script at the project root.
              </p>}
            </div>
          ) : previewUrl && !isolated ? (
            <p role="alert" className="p-5 text-sm text-amber-200">This preview needs a separate, secure origin.</p>
          ) : previewUrl ? (
            <iframe src={previewUrl} sandbox="allow-scripts allow-same-origin" title="Shared project preview"
              referrerPolicy="no-referrer" className="min-h-0 w-full flex-1 bg-white" />
          ) : (
            <div className="min-h-0 space-y-4 overflow-auto p-5">
              {error ? <p role="alert" className="text-sm break-words text-amber-200">{error}</p> :
                <p role="status" className="flex items-center gap-2 text-sm">
                  <Loader2 className="size-4 motion-safe:animate-spin" />
                  {status === "installing" ? "Installing packages…" : status === "starting" ? "Launching server…" : "Starting workspace…"}
                </p>}
              <pre className="text-xs break-words whitespace-pre-wrap text-[#b8c9e3]">{terminalOutput.slice(-2500)}</pre>
            </div>
          )}
        </section>
      </div>
    </Workspace>
  );
}

export default function SharePage() {
  const { id } = useParams<{ id: string }>();
  const snapshot = useQuery(api.exchange.read, { id });
  if (!snapshot) return (
    <Workspace title="Shared project" note="Read-only snapshot">
      <p role="status" className="m-auto px-5 text-center text-[#b8c9e3]">
        {snapshot === undefined ? "Opening snapshot…" : "This link is invalid or the owner has stopped sharing it."}
      </p>
    </Workspace>
  );
  return <SharedFiles key={id} {...snapshot} />;
}
