"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { BookOpen, ChevronRight } from "lucide-react";
import { UserButton, useAuth } from "@clerk/nextjs";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ShareProject } from "@/features/exchange/actions";
import { WorkspaceTools } from "./workspace-tools";
import type { Id } from "../../../../convex/_generated/dataModel";
import { useProject, useRenameProject } from "../hooks/use-projects";

export function Navbar({ projectId }: { projectId: Id<"projects"> }) {
  const project = useProject(projectId);
  const { userId } = useAuth();
  const owner = !!userId && project?.ownerId === userId;
  const rename = useRenameProject();
  const [name, setName] = useState<string | null>(null);

  function submit() {
    const value = name?.trim();
    setName(null);
    if (owner && value && value !== project?.name) {
      rename({ id: projectId, name: value }).catch(() => toast.error("Couldn’t rename this project."));
    }
  }

  return (
    <nav className="flex h-13 items-center gap-1 border-b bg-sidebar px-2 sm:gap-2 sm:px-3" aria-label="Workspace">
      <Link href="/" aria-label="Back to projects" className="inline-flex shrink-0 items-center gap-2 rounded p-1 text-sm font-semibold">
        <Image src="/logo.svg" alt="" width={25} height={25} />
        <span className="hidden sm:inline">Polaris</span>
      </Link>
      <ChevronRight aria-hidden className="hidden size-4 text-muted-foreground sm:block" />
      <div className="mr-auto min-w-0 text-sm">
        {name === null ? (
          <button disabled={!owner} title={owner ? "Rename project" : "Shared project"}
            onClick={() => setName(project?.name ?? "")}
            className="block max-w-full truncate rounded p-1.5 font-medium enabled:hover:bg-accent">
            {project?.name}
          </button>
        ) : (
          <input autoFocus maxLength={100} aria-label="Project name" value={name} onFocus={e => e.currentTarget.select()}
            onChange={e => setName(e.target.value)} onBlur={submit}
            onKeyDown={e => {
              if (e.key === "Escape") setName(null);
              if (e.key === "Enter") e.currentTarget.blur();
            }} className="w-52 max-w-full rounded border bg-background px-2 py-1" />
        )}
      </div>
      <WorkspaceTools projectId={projectId} />
      {owner && <ShareProject projectId={projectId} />}
      <Button size="icon" variant="ghost" className="hidden sm:inline-flex" asChild>
        <Link href="/guide" target="_blank" aria-label="Guide and keyboard shortcuts" title="Guide and keyboard shortcuts"><BookOpen /></Link>
      </Button>
      <UserButton />
    </nav>
  );
}
