import Image from "next/image";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { toast } from "sonner";
import { filePaths } from "@/features/tools/search";
import type { Location } from "../extensions/location";
import { useFile, useFiles } from "@/features/projects/hooks/use-files";

import dynamic from "next/dynamic";
import { useEditor } from "../hooks/use-editor";
import { TopNavigation } from "./top-navigation";
import { FileBreadcrumbs } from "./file-breadcrumbs";
import { Id } from "../../../../convex/_generated/dataModel";
import { AlertTriangleIcon } from "lucide-react";

const CodeEditor = dynamic(() => import("./code-editor").then(module => module.CodeEditor), {
  ssr: false,
  loading: () => <p role="status" className="p-4 text-sm text-muted-foreground">Loading editor…</p>,
});

export const EditorView = ({ projectId, focused }: { projectId: Id<"projects">; focused: boolean }) => {
  const { userId } = useAuth();
  const { activeTabId, openFile } = useEditor(projectId);
  const files = useFiles(projectId);
  const [target, setTarget] = useState<Location & { fileId: Id<"files"> }>();
  const activeFile = useFile(activeTabId);


  useEffect(() => {
    function jump(event: Event) {
      const detail = (event as CustomEvent<Location & { projectId: string; path: string }>).detail;
      if (detail.projectId !== projectId) return;
      const paths = filePaths(files ?? []);
      const file = files?.find(file => file.type === "file" && paths.get(file._id) === detail.path);
      if (!file) return toast.error("File unavailable. Refresh the project and try again.");
      openFile(file._id, { pinned: true });
      setTarget(detail.line && !file.storageId ? { ...detail, fileId: file._id } : undefined);
      window.dispatchEvent(new Event("polaris:open-file"));
    }
    window.addEventListener("polaris:location", jump);
    return () => window.removeEventListener("polaris:location", jump);
  }, [projectId, files, openFile]);

  const isActiveFileBinary = activeFile && activeFile.storageId;
  const isActiveFileText = activeFile && !activeFile.storageId;

  return (
    <div className="h-full flex flex-col">
      <div className={focused && activeTabId ? "hidden" : "flex items-center"}>
        <TopNavigation projectId={projectId} />
      </div>
      {!focused && activeTabId && <FileBreadcrumbs projectId={projectId} />}
      <div className="flex-1 min-h-0 bg-background">
        {!activeFile && (
          <div className="size-full flex items-center justify-center">
            <Image
              src="/logo-alt.svg"
              alt="Polaris"
              width={50}
              height={50}
              className="opacity-25"
            />
          </div>
        )}
        {isActiveFileText && (
          <CodeEditor key={userId + "." + activeFile._id} file={activeFile}
            target={target?.fileId === activeFile._id ? target : undefined} onJump={setTarget} />
        )}
        {isActiveFileBinary && (
          <div className="size-full flex items-center justify-center">
            <div className="flex flex-col items-center gap-2.5 max-w-md text-center">
              <AlertTriangleIcon className="size-10 text-yellow-500" />
              <p className="text-sm">
                The file is not displayed in the text editor because it is either binary or uses an unsupported text encoding.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
