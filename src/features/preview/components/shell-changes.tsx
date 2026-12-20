"use client";

import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import type { WebContainer } from "@webcontainer/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useFiles } from "@/features/projects/hooks/use-files";
import { filePaths, readDraft } from "@/features/tools/search";
import { api } from "../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { scanShell } from "../utils/file-tree";

type Change = { path: string; content: string; previous?: Doc<"files"> };

export function ShellChanges({ container, projectId }: { container: WebContainer; projectId: Id<"projects"> }) {
  const files = useFiles(projectId);
  const { userId } = useAuth();
  const save = useMutation(api.shell.apply);
  const [open, setOpen] = useState(false);
  const [changes, setChanges] = useState<Change[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  async function review() {
    if (!files || busy) return;
    setBusy("Reading shell files…");
    setChanges([]);
    setSelected([]);
    setMessage("");
    try {
      const paths = filePaths(files);
      const byPath = new Map(files.map(file => [paths.get(file._id), file]));
      const { changes, skipped } = await scanShell(container.fs, files);
      setChanges(changes.map(change => ({ ...change, previous: byPath.get(change.path) })));
      const summary = changes.length ? "" : "No new or modified text files.";
      setMessage(summary + (skipped ? " Skipped " + skipped + " binary or oversized files." : ""));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not read the shell files. Refresh and try again.");
    } finally {
      setBusy("");
    }
  }

  function blocked(file?: Doc<"files">) {
    if (!file) return "";
    if (file.type !== "file" || file.storageId) return "Path already in use";
    const draft = readDraft(userId, file._id);
    return draft !== undefined && draft !== file.content ? "Save your editor draft first" : "";
  }

  async function apply() {
    const chosen = changes.filter(change => selected.includes(change.path));
    if (busy || !chosen.length) return;
    if (chosen.some(change => blocked(change.previous))) {
      setMessage("An editor draft changed. Save it and review again.");
      return;
    }
    setBusy("Saving…");
    try {
      const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
      for (const change of chosen) {
        if (decoder.decode(await container.fs.readFile(change.path)) !== change.content) {
          setMessage("A shell file changed. Refresh and review again.");
          return;
        }
      }
      await save({ projectId, changes: chosen.map(({ path, content, previous }) => previous
        ? { path, content, id: previous._id, expectedRevision: previous.revision ?? 0 }
        : { path, content }) });
      toast.success("Saved selected shell changes");
      setOpen(false);
    } catch (error) {
      setMessage(error instanceof ConvexError ? String(error.data) : "Could not save. Check your connection and project access.");
    } finally {
      setBusy("");
    }
  }

  return <Dialog open={open} onOpenChange={value => { setOpen(value); if (value) void review(); }}>
    <DialogTrigger asChild>
      <Button variant="outline" size="sm" disabled={!files || !userId || !!busy}>Review changes</Button>
    </DialogTrigger>
    <DialogContent className="max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-auto sm:max-w-3xl">
      <DialogTitle>Save shell changes</DialogTitle>
      <DialogDescription>
        Select new or edited text files to keep. Check for secrets before saving. Deletions, hidden paths and common build outputs are excluded.
      </DialogDescription>
      <div className="max-h-[50dvh] divide-y overflow-auto">
        {changes.map(({ path, content, previous }) => {
          const reason = blocked(previous);
          return <div key={path} className="py-3 text-sm">
            <label className="flex min-h-9 items-center gap-2">
              <input type="checkbox" disabled={!!reason || !!busy} checked={selected.includes(path)}
                onChange={event => setSelected(event.target.checked ? [...selected, path] : selected.filter(item => item !== path))} />
              <span className="min-w-0 font-mono break-all">{path}</span>
              <span className="ml-auto text-xs text-muted-foreground">{reason || (previous ? "Modified" : "New")}</span>
            </label>
            <div className={previous ? "grid gap-2 sm:grid-cols-2" : ""}>
              {[previous?.content, content].map((text, i) => text !== undefined && (
                <div key={i} className="min-w-0 rounded-md bg-muted p-2 text-xs">
                  <span className="font-medium text-muted-foreground">{i ? "Shell" : "Saved project"}</span>
                  <pre tabIndex={0} className="mt-1 max-h-44 overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere]">{text || "Empty file"}</pre>
                </div>
              ))}
            </div>
          </div>;
        })}
      </div>
      <p role="status" className="text-sm text-muted-foreground">{busy || message}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button size="sm" variant="outline" disabled={!!busy} onClick={review}>Refresh</Button>
        <Button size="sm" disabled={!selected.length || !!busy} onClick={apply}>Save selected ({selected.length})</Button>
      </div>
    </DialogContent>
  </Dialog>;
}
