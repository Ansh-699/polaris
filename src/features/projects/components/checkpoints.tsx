"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { useProject } from "../hooks/use-projects";

export function Checkpoints({ projectId }: { projectId: Id<"projects"> }) {
  const { userId } = useAuth();
  const owner = useProject(projectId)?.ownerId === userId && !!userId;
  const rows = useQuery(api.projects.checkpoints, owner ? { id: projectId } : "skip");
  const create = useMutation(api.projects.checkpoint);
  const restore = useMutation(api.projects.restoreCheckpoint);
  const remove = useMutation(api.projects.deleteCheckpoint);
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  if (!owner) return null;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try { await action(); }
    catch (error) { toast.error(error instanceof ConvexError ? String(error.data) : "Check your connection and try again."); }
    finally { setBusy(false); }
  }
  return <details className="mb-3 border-b pb-3">
    <summary className="cursor-pointer py-2 font-medium">Project checkpoints ({rows?.length ?? 0}/10)</summary>
    <p className="text-xs leading-relaxed text-muted-foreground">Capture all saved files and preview settings. Wait for changes to save first. Restoring opens a new private project.</p>
    <form className="my-3 flex flex-wrap gap-2" onSubmit={e => {
      e.preventDefault();
      void run(async () => {
        await create({ id: projectId, name });
        setName("");
        toast.success("Checkpoint saved");
      });
    }}>
      <Input aria-label="Checkpoint name" placeholder="Checkpoint name" className="min-w-28 flex-1" value={name}
        onChange={e => setName(e.target.value)} maxLength={100} required />
      <Button disabled={!name.trim() || busy || !rows || rows.length >= 10}>Save checkpoint</Button>
    </form>
    {rows?.map(row => <div key={row._id} className="flex flex-wrap items-center gap-2 py-2">
      <div className="min-w-24 flex-1 truncate">{row.name}
        <p className="text-xs text-muted-foreground">{new Date(row._creationTime).toLocaleString()}</p>
      </div>
      <Button variant="outline" size="sm" disabled={busy} onClick={() => void run(async () => {
        router.push("/projects/" + await restore({ id: row._id }));
      })}>Restore as copy</Button>
      <Button variant="ghost" size="sm" disabled={busy} onClick={() => {
        if (confirm('Delete checkpoint “' + row.name + '”?')) void run(() => remove({ id: row._id }));
      }}>Delete</Button>
    </div>)}
  </details>;
}
