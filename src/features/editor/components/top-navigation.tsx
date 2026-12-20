import { useEffect, useRef } from "react"
import { useEditorStore } from "../store/use-editor-store"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"

import { useFile } from "@/features/projects/hooks/use-files";

import { useEditor } from "../hooks/use-editor";
import { Id } from "../../../../convex/_generated/dataModel";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";
import { FileIcon } from "@react-symbols/icons/utils";
import { XIcon } from "lucide-react";

const Tab = ({
  fileId,
  isFirst,
  projectId,
}: {
  fileId: Id<"files">;
  isFirst: boolean;
  projectId: Id<"projects">;
}) => {
  const file = useFile(fileId);
  const {
    activeTabId,
    previewTabId,
    setActiveTab,
    openFile,
    closeTab,
    openTabs,
  } = useEditor(projectId);

  const button = useRef<HTMLButtonElement>(null);
  const moveTab = useEditorStore(state => state.moveTab);
  const isActive = activeTabId === fileId;
  const isPreview = previewTabId === fileId;
  const fileName = file?.name ?? "Loading...";

  useEffect(() => {
    if (isActive) button.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [isActive, openTabs]);

  return (
    <div
      draggable
      onDragStart={event => {
        event.dataTransfer.setData("application/x-polaris-tab", fileId);
        event.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={event => {
        if (event.dataTransfer.types.includes("application/x-polaris-tab")) event.preventDefault();
      }}
      onDrop={event => {
        const source = event.dataTransfer.getData("application/x-polaris-tab");
        if (!source) return;
        event.preventDefault();
        moveTab(projectId, source as Id<"files">, fileId);
      }}
      className={cn(
        "flex items-center gap-2 h-8.75 pl-2 pr-1.5 cursor-pointer text-muted-foreground group border-y border-x border-transparent hover:bg-accent/30",
        isActive &&
          "bg-background text-foreground border-x-border border-b-background -mb-px drop-shadow",
        isFirst && "border-l-transparent!"
      )}
    >
      <button ref={button} type="button" className="flex h-full items-center gap-2"
        title={fileName + " · Drag or use Alt + Left/Right to reorder"}
        aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
        onKeyDown={event => {
          if (!event.altKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
          event.preventDefault();
          const target = openTabs[openTabs.indexOf(fileId) + (event.key === "ArrowLeft" ? -1 : 1)];
          if (target) moveTab(projectId, fileId, target);
          button.current?.focus();
        }}
        aria-current={isActive ? "page" : undefined}
        onClick={() => setActiveTab(fileId)}
        onDoubleClick={() => openFile(fileId, { pinned: true })}
      >
      {file === undefined ? (
        <Spinner className="text-ring" />
      ) : (
        <FileIcon fileName={fileName} autoAssign className="size-4" />
      )}
      <span className={cn(
        "max-w-48 truncate text-sm whitespace-nowrap",
        isPreview && "italic"
      )}>
        {fileName}
      </span>
      </button>
      <button
        type="button"
        aria-label={"Close " + fileName}
        onClick={() => closeTab(fileId)}
        className={cn(
          "p-0.5 rounded-sm [@media(pointer:coarse)]:p-1.5 [@media(pointer:coarse)]:opacity-100 hover:bg-white/10 opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
          isActive && "opacity-100"
        )}
      >
        <XIcon className="size-3.5" />
      </button>
    </div>
  );
};

export const TopNavigation = ({ 
  projectId
}: { 
  projectId: Id<"projects">
}) => {
  const { openTabs } = useEditor(projectId);

  return (
    <ScrollArea className="min-w-0 flex-1">
      <nav className="bg-sidebar flex items-center h-8.75 border-b">
        {openTabs.map((fileId, index) => (
          <Tab
            key={fileId}
            fileId={fileId}
            isFirst={index === 0}
            projectId={projectId}
          />
        ))}
      </nav>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
};
