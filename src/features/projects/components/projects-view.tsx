"use client";

import Image from "next/image";
import Link from "next/link";
import { ZipImport } from "@/features/exchange/actions";
import { PlusIcon, Search } from "lucide-react";
import { useAuth, UserButton } from "@clerk/nextjs";
import { toast } from "sonner";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useProjects } from "../hooks/use-projects";
import { FaGithub } from "react-icons/fa";
import { useEffect, useState } from "react";


import { Button } from "@/components/ui/button";


import { WorkspaceTour } from "./workspace-tour";
import { ProjectsList } from "./projects-list";
import { ProjectsCommandDialog } from "./projects-command-dialog";
import { ImportGithubDialog } from "./import-github-dialog";
import { NewProjectDialog } from "./new-project-dialog";

export const ProjectsView = () => {
  const { has } = useAuth();
  const hasStarter = useProjects()?.some((project) => project.starter === true);
  const ensureStarter = useMutation(api.projects.ensureStarter);

  useEffect(() => {
    if (hasStarter === false) {
      ensureStarter({}).catch(() => toast.error("Unable to load the React starter. Reload to retry."));
    }
  }, [ensureStarter, hasStarter]);

  const hasPro = has?.({ plan: "pro" });
  const [commandDialogOpen, setCommandDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [newProjectDialogOpen, setNewProjectDialogOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.key === "k") {
          e.preventDefault();
          setCommandDialogOpen(true);
        }
        if (hasPro && e.key === "i") {
          e.preventDefault();
          setImportDialogOpen(true);
        }
        if (e.key === "j") {
          e.preventDefault();
          setNewProjectDialogOpen(true);
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [hasPro]);


  return (
    <>
      <ProjectsCommandDialog
        open={commandDialogOpen}
        onOpenChange={setCommandDialogOpen}
      />
      {hasPro && (
        <ImportGithubDialog
          open={importDialogOpen}
          onOpenChange={setImportDialogOpen}
        />
      )}
      <NewProjectDialog
        open={newProjectDialogOpen}
        onOpenChange={setNewProjectDialogOpen}
      />
      <main className="min-h-dvh bg-sidebar">
        <div className="mx-auto max-w-5xl px-5 sm:px-10">
          <header className="flex items-center gap-4 border-b py-5">
            <div className="mr-auto flex items-center gap-2 text-xl font-semibold tracking-tight">
              <Image src="/logo.svg" alt="" width={30} height={30} /> Polaris
            </div>
            <Link href="/play" className="hidden text-sm text-muted-foreground hover:text-primary sm:inline">Coding challenges</Link>
            <Link href="/guide" className="text-sm text-muted-foreground hover:text-primary">Guide</Link>
            <UserButton />
          </header>
          <div className="flex flex-wrap items-center justify-between gap-5 pb-6 pt-10 sm:pt-16">
            <h1 className="text-3xl font-semibold tracking-tight">Workspace</h1>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" size="icon" title="Find project (Ctrl/⌘ K)" aria-label="Find project" onClick={() => setCommandDialogOpen(true)}><Search /></Button>
              {hasPro && <Button variant="outline" onClick={() => setImportDialogOpen(true)}><FaGithub />Import</Button>}
              <ZipImport />
              <Button onClick={() => setNewProjectDialogOpen(true)} data-feature="new-project" title="Ctrl/⌘ J"><PlusIcon />New project</Button>
            </div>
          </div>
          <WorkspaceTour />
          <ProjectsList />
          <footer className="flex flex-wrap gap-5 border-t py-6 text-sm text-muted-foreground">
            <Link className="hover:text-primary" href="/play">Practice coding</Link>
            <Link className="hover:text-primary" href="/guide#shortcuts">Keyboard shortcuts</Link>
            <a className="hover:text-primary" href="https://github.com/Ansh-699/polaris/issues/new" target="_blank" rel="noreferrer">Feedback</a>
          </footer>
        </div>
      </main>
    </>
  );
};
