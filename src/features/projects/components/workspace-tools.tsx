"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArchiveRestore, Copy, File, Folder, HardDrive, History, Search, Trash2, Users } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DeviceStorage } from "@/features/tools/device-storage";
import { FileSearch } from "@/features/tools/file-search";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEditor } from "@/features/editor/hooks/use-editor";
import { readDraft } from "@/features/tools/search";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Checkpoints } from "./checkpoints";
import { InviteLinks } from "./invite-links";
import { useFile } from "../hooks/use-files";
import { useProject } from "../hooks/use-projects";

type Props = { projectId: Id<"projects"> };
const tabs = { Search, History, Trash: Trash2, Access: Users, Storage: HardDrive };

export function WorkspaceTools({ projectId }: Props) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("Search");
  const jumping = useRef(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || !event.shiftKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "f") return;
      event.preventDefault();
      setOpen(true);
      setTab("Search");
      requestAnimationFrame(() => input.current?.select());
    }
    function activate(event: Event) {
      const detail = (event as CustomEvent<{ projectId: string; tab: string }>).detail;
      if (detail.projectId !== projectId || !Object.hasOwn(tabs, detail.tab)) return;
      setTab(detail.tab);
      setOpen(true);
    }
    window.addEventListener("polaris:tool", activate);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("polaris:tool", activate);
      window.removeEventListener("keydown", shortcut);
    };
  }, [projectId]);

  return (
    <Dialog open={open} onOpenChange={value => {
      setOpen(value);
      if (value) setTab("Search");
    }}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" aria-label="Workspace tools" aria-keyshortcuts="Control+Shift+F Meta+Shift+F"
          title="Search (Ctrl/⌘ Shift F), history, trash and access" className="max-sm:size-8">
          <Search /><span className="hidden sm:inline">Tools</span>
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[90dvh] w-[calc(100%-2rem)] grid-cols-1 gap-0 overflow-y-auto p-0 text-sm sm:max-w-3xl"
        onCloseAutoFocus={event => { if (jumping.current) event.preventDefault(); jumping.current = false; }}
        onOpenAutoFocus={event => { if (input.current) { event.preventDefault(); input.current.focus(); } }}>
        <DialogTitle className="sr-only">Workspace tools</DialogTitle>
        <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-0">
          <TabsList aria-label="Workspace tools" className="h-12 w-[calc(100%-2.25rem)] justify-start overflow-x-auto rounded-none border-b bg-sidebar pl-1 [scrollbar-width:thin]">
            {Object.entries(tabs).map(([name, Icon]) => (
              <TabsTrigger key={name} value={name}
                className="h-8 px-1 text-xs dark:data-[state=active]:bg-primary/10 dark:data-[state=active]:text-primary sm:flex-none sm:px-3 sm:text-sm">
                <Icon className="hidden sm:block" />{name}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="Search">
            <FileSearch projectId={projectId} input={input} close={() => { jumping.current = true; setOpen(false); }} />
          </TabsContent>
          <TabsContent value="History" className="grid grid-cols-1 gap-4 p-4">
            <Checkpoints projectId={projectId} />
            <FileHistory projectId={projectId} />
          </TabsContent>
          <TabsContent value="Trash" className="px-4"><Trash projectId={projectId} /></TabsContent>
          <TabsContent value="Storage" className="min-w-0 p-4">
            <DeviceStorage projectId={projectId} close={() => setOpen(false)} />
          </TabsContent>
          <TabsContent value="Access" className="grid grid-cols-1 gap-4 p-4"><Access projectId={projectId} /></TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof ConvexError ? String(cause.data) : "Could not save the change. Check your connection and access, then retry.");
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error: error && <p role="alert" className="text-amber-300">{error}</p> };
}

function FileHistory({ projectId }: Props) {
  const { userId } = useAuth();
  const { activeTabId } = useEditor(projectId);
  const file = useFile(activeTabId);
  const history = useQuery(api.files.history, file && !file.storageId ? { id: file._id } : "skip");
  const restore = useMutation(api.files.restoreRevision);
  const [selected, setSelected] = useState("");
  const { run, busy, error } = useAction();

  if (activeTabId && file === undefined) return <p role="status">Loading file…</p>;
  if (!file || file.storageId) return <p>Open a text file to compare saved versions.</p>;
  if (!history) return <p role="status">Loading versions…</p>;
  if (!history.length) return <p className="[overflow-wrap:anywhere]">No previous versions of {file.name}. Edit and save the file to start its history.</p>;

  const previous = history.find(item => item._id === selected) ?? history[0];
  const draft = readDraft(userId, file._id);
  const unsaved = draft !== undefined && draft !== file.content;
  const same = previous.content === file.content;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="min-w-0 truncate" title={file.name}>{file.name}</strong>
        <select aria-label="Previous version" disabled={busy} value={previous._id}
          onChange={event => setSelected(event.target.value)} className="h-9 max-w-full rounded-md border bg-sidebar px-2 text-xs">
          {history.map(version => (
            <option value={version._id} key={version._id}>
              v{version.revision} · {new Date(version.updatedAt).toLocaleString()}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {[previous, file].map((version, index) => (
          <section key={version._id} className="min-w-0 overflow-hidden rounded-md border bg-sidebar">
            <h3 className="border-b bg-muted/60 px-3 py-2 text-xs text-primary">
              {index ? "Current" : "Previous"} · v{version.revision ?? 0}
            </h3>
            <pre tabIndex={0} className="h-[22dvh] overflow-auto p-3 text-xs leading-5 whitespace-pre-wrap [overflow-wrap:anywhere] sm:h-[40dvh]">
              {version.content || <em className="text-muted-foreground">Empty file</em>}
            </pre>
          </section>
        ))}
      </div>
      {error}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{unsaved ? "Save or resolve your draft before restoring." : same ?
          "These versions are identical." : "Restoring keeps the current version in history."}</p>
        <Button size="sm" disabled={busy || same || unsaved} onClick={() => run(async () => {
          await restore({ id: file._id, revisionId: previous._id, expectedRevision: file.revision ?? 0 });
          toast.success("Version restored");
        })}><ArchiveRestore />Restore version</Button>
      </div>
    </>
  );
}

function Trash({ projectId }: Props) {
  const deleted = useQuery(api.files.getTrash, { projectId });
  const restore = useMutation(api.files.restore);
  const { run, busy, error } = useAction();
  if (!deleted) return <p className="py-4" role="status">Loading trash…</p>;
  if (!deleted.length) return <p className="py-4 text-muted-foreground">No deleted files or folders.</p>;
  return (
    <ul className="divide-y">
      {deleted.map(item => {
        const Icon = item.type === "folder" ? Folder : File;
        return (
          <li key={item._id} className="flex items-center gap-3 py-3">
            <Icon className="size-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <div className="truncate" title={item.name}>{item.name}</div>
              <div className="text-xs text-muted-foreground">{new Date(item.deletedAt!).toLocaleString()}</div>
            </div>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => run(async () => {
              await restore({ id: item._id });
              toast.success(item.name + " restored");
            })}><ArchiveRestore />Restore</Button>
          </li>
        );
      })}
      {error && <li className="py-3">{error}</li>}
    </ul>
  );
}

function Access({ projectId }: Props) {
  const { userId } = useAuth();
  const project = useProject(projectId);
  const owner = userId && project?.ownerId === userId;
  const members = useQuery(api.projects.getCollaborators, owner ? { id: projectId } : "skip");
  const invite = useMutation(api.projects.invite);
  const revoke = useMutation(api.projects.revoke);
  const [value, setValue] = useState("");
  const { run, busy, error } = useAction();
  if (!userId || !project) return <p role="status">Loading access…</p>;

  const id = value.trim();
  let issue = "";
  if (id === userId) issue = "You already own this project.";
  else if (members?.includes(id)) issue = "This person already has access.";
  else if (id && !/^user_[A-Za-z0-9]{1,128}$/.test(id)) {
    issue = "Enter a Clerk ID beginning with user_ followed by letters and numbers.";
  }
  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b pb-4">
        <div className="min-w-0">
          <h3>Your Clerk ID</h3>
          <code className="select-all text-xs break-all text-muted-foreground">{userId}</code>
        </div>
        <Button variant="outline" size="sm" onClick={async () => {
          try {
            await navigator.clipboard.writeText(userId);
            toast.success("Clerk ID copied");
          } catch { toast.error("Select and copy the ID manually. Clipboard access is unavailable."); }
        }}><Copy />Copy ID</Button>
      </div>
      {!owner ? <p>Only the project owner can invite or remove collaborators.</p> : <>
        <InviteLinks projectId={projectId} />
        <form className="grid gap-2" onSubmit={event => {
          event.preventDefault();
          void run(async () => {
            await invite({ id: projectId, userId: id });
            setValue("");
            toast.success("Collaborator added");
          });
        }}>
          <label htmlFor="collaborator">Invite a collaborator by Clerk ID</label>
          <div className="flex gap-2">
            <Input id="collaborator" placeholder="user_…" value={value} disabled={busy} required
              autoComplete="off" onChange={event => setValue(event.target.value)} />
            <Button disabled={busy || !members || !id || !!issue}>Invite</Button>
          </div>
          <p role="status" className="text-xs text-muted-foreground">
            {issue || "Access starts immediately. Collaborators can read, edit, delete and restore project files."}
          </p>
        </form>
        {error}
        {!members ? <p role="status">Loading collaborators…</p> : !members.length ?
          <p className="text-muted-foreground">Only you have access.</p> : (
            <ul className="divide-y border-t">
              {members.map(member => (
                <li key={member} className="flex items-center justify-between gap-3 pt-2">
                  <code className="text-xs break-all">{member}</code>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => {
                    if (confirm("Revoke project access for " + member + "?")) void run(async () => {
                      await revoke({ id: projectId, userId: member });
                      toast.success("Access revoked");
                    });
                  }}>Revoke</Button>
                </li>
              ))}
            </ul>
          )}
      </>}
    </>
  );
}
