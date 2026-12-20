import { useEffect, useRef, useState } from "react"
import { ChevronRightIcon, CopyMinusIcon, FilePlusCornerIcon, FolderPlusIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"

import { useEditor } from "@/features/editor/hooks/use-editor"
import { useProject } from "../../hooks/use-projects"
import { Id } from "../../../../../convex/_generated/dataModel"
import { 
  useCreateFile,
  useCreateFolder,
  useFolderContents
} from "../../hooks/use-files"
import { CreateInput } from "./create-input"
import { LoadingRow } from "./loading-row"
import { Tree } from "./tree"

export function useOpenEntryFile(projectId: Id<"projects">) {
  const rootFiles = useFolderContents({ projectId });
  const { openFile, activeTabId } = useEditor(projectId);
  const initialized = useRef<string | null>(null);
  useEffect(() => {
    if (!rootFiles?.length || initialized.current === projectId) return;
    initialized.current = projectId;
    const entry = ["App.jsx", "App.tsx", "server.js", "index.html"]
      .map(name => rootFiles.find(file => file.type === "file" && file.name === name))
      .find(Boolean);
    if (entry && !activeTabId) openFile(entry._id, { pinned: true });
  }, [rootFiles, projectId, activeTabId, openFile]);
}

export const FileExplorer = ({ 
  projectId
}: { 
  projectId: Id<"projects">
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [collapseKey, setCollapseKey] = useState(0);
  const [creating, setCreating] = useState<"file" | "folder" | null>(
    null
  );

  const project = useProject(projectId);
  const rootFiles = useFolderContents({
    projectId,
    enabled: isOpen,
  });

  const createFile = useCreateFile();
  const createFolder = useCreateFolder();
  const handleCreate = (name: string) => {
    setCreating(null);

    if (creating === "file") {
      createFile({
        projectId,
        name,
        content: "",
        parentId: undefined,
      });
    } else {
      createFolder({
        projectId,
        name,
        parentId: undefined,
      });
    }
  };

  return (
    <div className="h-full bg-sidebar">
      <ScrollArea className="h-full">
        <div className="flex h-9 items-center gap-0.5 border-b px-1 text-muted-foreground">
          <button
            type="button"
            onClick={() => setIsOpen((value) => !value)}
            aria-expanded={isOpen}
            className="flex h-full min-w-0 flex-1 items-center gap-1 text-left text-xs font-semibold text-foreground"
          >
            <ChevronRightIcon className={cn("size-4 shrink-0", isOpen && "rotate-90")} />
            <span className="truncate">{project?.name ?? "Loading…"}</span>
          </button>
          <div className="flex items-center gap-0.5 [@media(pointer:coarse)]:[&_button]:size-8">
            <Button
              onClick={() => {
                setIsOpen(true);
                setCreating("file");
              }}
              aria-label="New file"
              title="New file"
              variant="highlight"
              size="icon-xs"
            >
              <FilePlusCornerIcon className="size-3.5" />
            </Button>
            <Button
              onClick={() => {
                setIsOpen(true);
                setCreating("folder");
              }}
              aria-label="New folder"
              title="New folder"
              variant="highlight"
              size="icon-xs"
            >
              <FolderPlusIcon className="size-3.5" />
            </Button>
            <Button
              onClick={() => setCollapseKey((prev) => prev + 1)}
              aria-label="Collapse all"
              title="Collapse all"
              variant="highlight"
              size="icon-xs"
            >
              <CopyMinusIcon className="size-3.5" />
            </Button>
          </div>
        </div>
        {isOpen && (
          <>
            {rootFiles === undefined && <LoadingRow level={0} />}
            {creating && (
              <CreateInput
                type={creating}
                level={0}
                onSubmit={handleCreate}
                onCancel={() => setCreating(null)}
              />
            )}
            {rootFiles?.map((item) => (
              <Tree
                key={`${item._id}-${collapseKey}`}
                item={item}
                level={0}
                projectId={projectId}
              />
            ))}
          </>
        )}
      </ScrollArea>
    </div>
  )
}