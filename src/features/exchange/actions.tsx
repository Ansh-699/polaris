"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ChevronRight, Copy, ExternalLink, FileArchive, Link2, Share2, Triangle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFiles } from "@/features/projects/hooks/use-files";
import { useProject } from "@/features/projects/hooks/use-projects";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import {
  deployUrl, maxBytes, readZip, reviewSaved, selectionBytes, writeZip, type Review, type Source,
} from "./archive";

const dialogClass = "max-h-[90dvh] grid-cols-1 overflow-y-auto p-4 text-sm sm:p-6";
const hint = "text-sm text-muted-foreground";

function FileSelection({ review, action, onSubmit, disabled }: {
  review: Review;
  action: "Import project" | "Publish link" | "Download ZIP";
  onSubmit: (files: Source[]) => void | Promise<unknown>;
  disabled?: boolean;
}) {
  const { files, skipped } = review;
  const [selection, setSelection] = useState(() => new Set(action === "Publish link" ? [] : files));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selected = files.filter(file => selection.has(file));
  const bytes = selectionBytes(selected);
  const over = selected.length > 200 || bytes > maxBytes;
  const all = files.length > 0 && selected.length === files.length;

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await onSubmit(selected);
    } catch (cause) {
      setError(cause instanceof ConvexError ? String(cause.data) : "Could not finish. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <div className="overflow-hidden rounded-md border bg-sidebar">
        <div className="flex items-center justify-between gap-1 border-b px-3 py-1 text-xs">
          <span aria-live="polite" className="tabular-nums">
            {selected.length} of {files.length} selected · {selected.length ? Math.ceil(bytes / 1000) : 0} KB
          </span>
          <Button variant="ghost" size="sm" className="px-1 text-xs" disabled={!files.length || busy}
            onClick={() => setSelection(new Set(all ? [] : files))}>
            {all ? "Clear all" : "Select all"}
          </Button>
        </div>
        <div className="max-h-[24dvh] overflow-auto sm:max-h-[33dvh]">
          {!files.length && <p className="p-3 text-muted-foreground">No saved text files to include.</p>}
          {files.map(file => (
            <div key={file.path} className="flex items-start gap-2 pl-3 hover:bg-accent/40">
              <Checkbox aria-label={`Include ${file.path}`} checked={selection.has(file)} disabled={busy}
                className="mt-2.5" onCheckedChange={checked => {
                  const next = new Set(selection);
                  if (checked) next.add(file);
                  else next.delete(file);
                  setSelection(next);
                }} />
              <details className="group min-w-0 flex-1">
                <summary className="flex cursor-pointer items-center gap-1 py-2 pr-3 font-mono text-xs leading-5 break-all focus-visible:ring-2">
                  <ChevronRight className="size-3.5 shrink-0 text-muted-foreground group-open:rotate-90" />
                  {file.path}
                </summary>
                <pre className="mb-2 mr-2 max-h-48 overflow-auto rounded bg-background p-2 text-xs whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {file.content || "(empty file)"}
                </pre>
              </details>
            </div>
          ))}
        </div>
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        {skipped > 0 && <strong className="text-amber-300">{skipped} excluded. </strong>}
        Polaris skips binaries, unsupported paths, .env files and common keys. Check for other secrets.
      </p>
      {over && <p role="alert" className="text-amber-300">Select up to 200 files and 750 KB including paths and formatting.</p>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button disabled={!selected.length || over || busy || disabled} onClick={submit}>
        {busy ? "Working…" : action}
      </Button>
    </div>
  );
}

function ImportForm({ close }: { close: () => void }) {
  const router = useRouter();
  const importFiles = useMutation(api.exchange.importFiles);
  const [name, setName] = useState("");
  const [review, setReview] = useState<Review>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function inspect(file: File) {
    setLoading(true);
    setError("");
    setReview(undefined);
    try {
      setReview(await readZip(file));
      setName(file.name.replace(/\.zip$/i, "").slice(0, 100));
    } catch (cause) {
      setError(cause instanceof Error && !("code" in cause) ? cause.message : "Cannot open this ZIP. Check that the archive is complete.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <label className="grid gap-2">
        <span className="sr-only">ZIP archive</span>
        <Input type="file" accept=".zip,application/zip" disabled={loading}
          className="h-auto cursor-pointer bg-sidebar py-2 text-sm file:mr-3 file:cursor-pointer file:rounded file:bg-accent file:px-2"
          onChange={event => {
            const file = event.target.files?.[0];
            if (file) void inspect(file);
          }} />
      </label>
      {loading && <p role="status">Reading files…</p>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {review && (
        <>
          <label className="grid gap-2">
            Project name
            <Input required maxLength={100} value={name} onChange={event => setName(event.target.value)} />
          </label>
          <FileSelection review={review} action="Import project" disabled={!name.trim()} onSubmit={async files => {
            const id = await importFiles({ name: name.trim(), files });
            close();
            toast.success("Project imported", {
              action: { label: "Open project", onClick: () => router.push(`/projects/${id}`) },
            });
          }} />
        </>
      )}
    </>
  );
}

export function ZipImport() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline"><FileArchive /> Import ZIP</Button></DialogTrigger>
      <DialogContent className={dialogClass}>
        <DialogHeader className="text-left">
          <DialogTitle>Import ZIP</DialogTitle>
          <DialogDescription>
            Import up to 200 text files without running code. Choose a ZIP up to 1 MB and 750 KB unpacked.
          </DialogDescription>
        </DialogHeader>
        <ImportForm close={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SnapshotLink({ id, createdAt }: { id: Id<"snapshots">; createdAt: number }) {
  const revoke = useMutation(api.exchange.revoke);
  const url = `${window.location.origin}/share/${id}`;
  const [busy, setBusy] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Copy the link from the text field.");
    }
  }

  async function remove() {
    if (!window.confirm("Revoke this link? This stops future access. Anyone who saved a copy can keep it.")) return;
    setBusy(true);
    try {
      await revoke({ id });
      toast.success("Link revoked");
    } catch {
      toast.error("Could not revoke the link. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p className={hint}>
        Anyone with this link can read the files published on {new Date(createdAt).toLocaleString()}.
        Later edits stay private. Revoke this link to publish a new snapshot.
      </p>
      <Input aria-label="Public link" readOnly value={url} onFocus={event => event.target.select()} className="font-mono text-xs" />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" className="mr-auto text-destructive" disabled={busy} onClick={remove}>
          Revoke link
        </Button>
        <Button size="sm" variant="outline" asChild>
          <a href={url} target="_blank" rel="noreferrer"><ExternalLink /> Open</a>
        </Button>
        <Button size="sm" onClick={copy}><Copy /> Copy link</Button>
      </div>
    </>
  );
}

function download(name: string, files: Source[]) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([writeZip(files)], { type: "application/zip" }));
  link.download = (name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 100) || "project") + ".zip";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function SavedFiles({ projectId, name, saved, publishLink }: {
  projectId: Id<"projects">;
  name: string;
  saved: Parameters<typeof reviewSaved>[0];
  publishLink: boolean;
}) {
  const publish = useMutation(api.exchange.publish);
  // Keep the reviewed contents fixed. The server rejects stale selections on publish.
  const [review] = useState(() => reviewSaved(saved));
  return (
    <>
      <p className={hint}>
        {publishLink
          ? "Anyone with the link can read the project name and selected source files. Later edits stay private."
          : "Download a local copy of the selected saved files. This creates no public link."}
      </p>
      <FileSelection review={review} action={publishLink ? "Publish link" : "Download ZIP"}
        onSubmit={files => publishLink ? publish({ projectId, files }) : download(name, files)} />
    </>
  );
}

function Deploy({ repo }: { repo?: string }) {
  const [input, setInput] = useState(repo ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const url = deployUrl(input);
  return (
    <>
      <p className={hint}>
        Vercel clones a public GitHub repository. Only its URL goes to Vercel.
        Review the settings and confirm deployment there.
      </p>
      <label className="grid gap-2">
        Public GitHub repository
        <Input type="url" placeholder="https://github.com/owner/project"
          autoComplete="off" spellCheck={false} value={input} aria-invalid={!!input && !url} className="text-sm"
          onChange={event => { setInput(event.target.value); setConfirmed(false); }} />
      </label>
      {input && !url && <p role="alert" className="text-destructive">Use https://github.com/owner/repository with no extra path or query.</p>}
      <label className="flex cursor-pointer items-center gap-2">
        <Checkbox checked={confirmed} disabled={!url} onCheckedChange={value => setConfirmed(value === true)} />
        This repository is public and I can deploy it.
      </label>
      <Button disabled={!url || !confirmed} onClick={() => url && window.open(url, "_blank", "noopener,noreferrer")}>
        Deploy to Vercel <ExternalLink />
      </Button>
    </>
  );
}

type ProjectProps = { projectId: Id<"projects"> };

function ShareOptions({ projectId }: ProjectProps) {
  const project = useProject(projectId);
  const saved = useFiles(projectId);
  const link = useQuery(api.exchange.link, { projectId });
  if (!project || !saved || link === undefined) return <p role="status">Loading project…</p>;
  return (
    <Tabs defaultValue="link" className="min-w-0 gap-4">
      <TabsList aria-label="Share options" className="w-full">
        <TabsTrigger value="link"><Link2 /> Link</TabsTrigger>
        <TabsTrigger value="zip"><FileArchive /> ZIP</TabsTrigger>
        <TabsTrigger value="deploy"><Triangle className="fill-current" /> Deploy</TabsTrigger>
      </TabsList>
      <TabsContent value="link" className="grid grid-cols-1 gap-3">
        {link ? <SnapshotLink {...link} /> : <SavedFiles projectId={projectId} saved={saved} name={project.name} publishLink />}
      </TabsContent>
      <TabsContent value="zip" className="grid grid-cols-1 gap-3">
        <SavedFiles projectId={projectId} saved={saved} name={project.name} publishLink={false} />
      </TabsContent>
      <TabsContent value="deploy" className="grid grid-cols-1 gap-4">
        <Deploy repo={project.exportRepoUrl} />
      </TabsContent>
    </Tabs>
  );
}

export function ShareProject({ projectId }: ProjectProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" aria-label="Share project" data-feature="share" title="Share project">
          <Share2 /> <span className="hidden sm:inline">Share</span>
        </Button>
      </DialogTrigger>
      <DialogContent className={dialogClass}>
        <DialogHeader className="text-left">
          <DialogTitle>Share project</DialogTitle>
          <DialogDescription className="sr-only sm:not-sr-only">Publish a read-only snapshot, download a ZIP or deploy from GitHub.</DialogDescription>
        </DialogHeader>
        <ShareOptions projectId={projectId} />
      </DialogContent>
    </Dialog>
  );
}
