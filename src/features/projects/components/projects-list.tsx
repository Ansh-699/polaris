import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { formatDistanceToNow } from "date-fns";
import { ArchiveRestore, Braces, Copy, Ellipsis, Pin, PinOff, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { api } from "../../../../convex/_generated/api";
import { useProjects } from "../hooks/use-projects";

export function ProjectsList() {
  const { userId } = useAuth();
  const [trash, setTrash] = useState(false);
  const active = useProjects();
  const deleted = useQuery(api.projects.getTrash, {});
  const pin = useMutation(api.projects.setPinned);
  const duplicate = useMutation(api.projects.duplicate);
  const remove = useMutation(api.projects.trash);
  const restore = useMutation(api.projects.restore);
  const router = useRouter();
  const list = trash ? deleted : active;
  function report() { toast.error("Could not update this project. Check your connection and access."); }
  return (
    <section aria-label="Workspace">
      <div className="flex gap-5 border-b">
        {[false, true].map(show => (
          <button key={String(show)} aria-pressed={show} onClick={() => setTrash(show)}
            className="flex h-12 items-center gap-2 border-b-2 border-transparent text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:border-primary aria-pressed:text-foreground">
            {show ? "Trash" : "Projects"} <span className="text-xs tabular-nums text-muted-foreground">{(show ? deleted : active)?.length}</span>
          </button>
        ))}
      </div>
      {list === undefined && <p role="status" className="py-10 text-muted-foreground">Loading projects…</p>}
      {list?.length === 0 && <p className="py-10 text-muted-foreground">{trash ? "Trash is empty." : "Create a project or restore one from the trash."}</p>}
      <ul className="divide-y">
        {list?.map(project => {
          const id = project._id;
          const mine = project.ownerId === userId;
          const Icon = !mine ? Users : project.pinned ? Pin : Braces;
          const row = <>
            <Icon aria-hidden className="size-5 shrink-0 text-primary" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{project.name}</span>
              <span className="text-xs text-muted-foreground">
                {!mine ? "Shared with you" : trash ? "Moved to trash" : project.pinned ? "Pinned" : "Edited"}{" "}
                {formatDistanceToNow(project.deletedAt ?? project.updatedAt, { addSuffix: true })}
              </span>
            </span>
          </>;
          return <li key={id} className="flex items-center gap-3 rounded-md px-2 hover:bg-accent/50">
            {trash ? <>
              <div className="flex min-w-0 flex-1 items-center gap-4 py-4">{row}</div>
              <Button variant="outline" onClick={() => restore({ id }).then(() => {
                setTrash(false);
                toast.success("Project restored");
              }).catch(report)}><ArchiveRestore />Restore</Button>
            </> : <>
              <Link className="flex min-w-0 flex-1 items-center gap-4 py-4" href={`/projects/${id}`}>{row}</Link>
              {mine && <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label={`Actions for ${project.name}`}><Ellipsis /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => void pin({ id, pinned: !project.pinned }).catch(report)}>
                    {project.pinned ? <><PinOff />Unpin</> : <><Pin />Pin to top</>}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void duplicate({ id }).then(copy => router.push(`/projects/${copy}`)).catch(report)}>
                    <Copy />Duplicate
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => {
                    if (confirm("Move this project to the trash? Any public link will be revoked.")) {
                      void remove({ id }).then(() => toast.success("Moved to trash", {
                        action: { label: "Undo", onClick: () => void restore({ id }).catch(report) }
                      })).catch(report);
                    }
                  }}><Trash2 />Move to trash</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>}
            </>}
          </li>;
        })}
      </ul>
    </section>
  );
}
