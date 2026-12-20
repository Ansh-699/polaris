import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useEditor } from "@/features/editor/hooks/use-editor";
import { useFiles } from "@/features/projects/hooks/use-files";
import type { Doc, Id } from "../../../convex/_generated/dataModel";
import { filePaths } from "./search";

export function DeviceStorage({ projectId, close }: { projectId: Id<"projects">; close: () => void }) {
  const { userId } = useAuth();
  const files = useFiles(projectId);
  const { activeTabId } = useEditor(projectId);
  const [, refresh] = useState(0);
  if (!userId || !files) return <p role="status">Reading storage…</p>;
  const stored = inventory(userId, projectId, files);
  if (!stored) return <p role="alert">Storage is unavailable. Download your edits before leaving.</p>;
  const { drafts, history, settings } = stored;

  function clear(keys: string[], message: string) {
    if (!window.confirm(message)) return;
    try {
      for (const key of keys) localStorage.removeItem(key);
      toast.success("Removed from this browser.");
    } catch {
      toast.error("Couldn’t clear all items. Check your browser settings.");
    } finally {
      refresh(revision => revision + 1);
    }
  }

  return (
    <section className="grid gap-4">
      <h3 className="font-semibold">On this device · {(stored.bytes / 1024).toFixed(1)} KB</h3>
      <p className="text-xs text-muted-foreground">Estimated local data for this project and your editor preferences. Saved files in Polaris stay intact.</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={!history.length} onClick={() =>
          clear(history, "Clear remembered tabs and positions? Open tabs and new cursor movements can save again.")}>
          Clear tabs and positions
        </Button>
        <Button size="sm" variant="outline" disabled={!settings.length} onClick={() =>
          clear(settings, "Reset your editor preferences across projects from the next file you open?")}>
          Reset preferences
        </Button>
      </div>
      <h4 className="font-medium">Local drafts for active project files</h4>
      {!drafts.length && <p className="text-muted-foreground">No local drafts.</p>}
      {drafts.map(({ id, path, key }) => (
        <div key={id} className="flex flex-wrap items-center gap-2 border-t pt-2">
          <button className="mr-auto min-w-0 truncate text-primary underline" onClick={() => {
            close();
            window.dispatchEvent(new CustomEvent("polaris:location", { detail: { projectId, path } }));
          }}>{path}</button>
          {id === activeTabId ? <span className="text-xs text-muted-foreground">Resolve in the editor</span> :
            <Button variant="outline" size="sm" onClick={() => clear([key], "Permanently discard the local draft of " + path + "?")}>
              Discard draft
            </Button>}
        </div>
      ))}
    </section>
  );
}

function inventory(userId: string, projectId: string, files: Doc<"files">[]) {
  try {
    const scope = userId + "." + projectId;
    const history = Object.keys(localStorage).filter(key =>
      key === "polaris.tabs." + scope || key.startsWith("polaris.cursor." + scope + "."));
    const settings = ["polaris.editor." + userId].filter(key => localStorage.getItem(key) !== null);
    const drafts = [...filePaths(files)].map(([id, path]) => ({
      id, path, key: "polaris.draft." + userId + "." + id,
    })).filter(item => localStorage.getItem(item.key) !== null);
    const keys = [...history, ...settings, ...drafts.map(item => item.key)];
    const bytes = keys.reduce((size, key) => size + 2 * (key.length + (localStorage.getItem(key)?.length ?? 0)), 0);
    return { drafts, settings, history, bytes };
  } catch { return null; }
}
