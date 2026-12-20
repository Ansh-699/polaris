"use client";

import { Poppins } from "next/font/google";
import { PlusIcon } from "lucide-react";
import { useAuth, UserButton } from "@clerk/nextjs";
import { FaGithub } from "react-icons/fa";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";

import { ProjectsList } from "./projects-list";
import { ProjectsCommandDialog } from "./projects-command-dialog";
import { ImportGithubDialog } from "./import-github-dialog";
import { NewProjectDialog } from "./new-project-dialog";

const font = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
})

export const ProjectsView = () => {
  const { has } = useAuth();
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
      <div className="min-h-screen bg-sidebar flex flex-col items-center justify-center p-6 md:p-16">
        <div className="w-full max-w-sm mx-auto flex flex-col gap-4 items-center">

          <div className="flex justify-between gap-4 w-full items-center">

            <div className="flex items-center gap-2 w-full group/logo">
              <img src="/logo.svg" alt="Polaris" className="size-[32px] md:size-[46px]" />
              <h1 className={cn(
                "text-4xl md:text-5xl font-semibold",
                font.className,
              )}>
                Polaris
              </h1>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <a href="https://github.com/Ansh-699/polaris-public/tree/main/docs" target="_blank" rel="noreferrer">Docs</a>
            </Button>
            <UserButton />
          </div>

          <div className="flex flex-col gap-4 w-full">
            <div className={cn("grid gap-2", hasPro && "grid-cols-2")}>
              <Button
                variant="outline"
                onClick={() => setNewProjectDialogOpen(true)}
                className="h-full items-start justify-start p-4 bg-background border flex flex-col gap-6 rounded-none"
              >
                <div className="flex items-center justify-between w-full">
                  <PlusIcon className="size-4" />
                  <Kbd className="bg-accent border">
                    ⌘J
                  </Kbd>
                </div>
                <div>
                  <span className="text-sm">
                    New
                  </span>
                </div>
              </Button>
              {hasPro && (
                <Button
                  variant="outline"
                  onClick={() => setImportDialogOpen(true)}
                  className="h-full items-start justify-start p-4 bg-background border flex flex-col gap-6 rounded-none"
                >
                  <div className="flex items-center justify-between w-full">
                    <FaGithub className="size-4" />
                    <Kbd className="bg-accent border">
                      ⌘I
                    </Kbd>
                  </div>
                  <div>
                    <span className="text-sm">
                      Import
                    </span>
                  </div>
                </Button>
              )}
            </div>

            <ProjectsList onViewAll={() => setCommandDialogOpen(true)} />

          </div>

        </div>
      </div>
    </>
  );
};
