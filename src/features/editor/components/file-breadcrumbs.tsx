import { Fragment, useEffect, useRef } from "react";
import { ChevronDown, Files } from "lucide-react";
import { FileIcon } from "@react-symbols/icons/utils";

import { Breadcrumb, BreadcrumbItem, BreadcrumbPage, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useFilePath, useFiles } from "@/features/projects/hooks/use-files";
import { filePaths } from "@/features/tools/search";
import { useEditor } from "../hooks/use-editor";
import type { Id } from "../../../../convex/_generated/dataModel";

export function FileBreadcrumbs({ projectId }: { projectId: Id<"projects"> }) {
  const { activeTabId, openFile } = useEditor(projectId);
  const path = useFilePath(activeTabId);
  const files = useFiles(projectId);
  const paths = filePaths(files ?? []);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    if (bar.current) bar.current.scrollLeft = bar.current.scrollWidth;
  }, [path]);

  if (!path?.length) return <div className="h-9 shrink-0 border-b" />;

  return (
    <Breadcrumb ref={bar} className="shrink-0 overflow-x-auto border-b px-2 [scrollbar-width:thin]">
      <BreadcrumbList className="h-9 w-max flex-nowrap gap-0.5 sm:gap-0.5">
        {[{ _id: null, name: "Files" }, ...path.slice(0, -1)].map(item => {
          const prefix = item._id ? paths.get(item._id) + "/" : "";
          return (
            <Fragment key={item._id ?? "root"}>
              <BreadcrumbItem>
                <DropdownMenu>
                  <DropdownMenuTrigger aria-label={"Browse " + item.name}
                    className="flex h-8 items-center gap-1 rounded px-1.5 text-xs hover:bg-accent hover:text-foreground">
                    {item._id ? <span className="max-w-40 truncate">{item.name}</span> : <Files size={15} />}
                    <ChevronDown size={12} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-[55dvh] max-w-[min(90vw,28rem)]">
                    {files?.filter(file => file.type === "file" && paths.get(file._id)?.startsWith(prefix))
                      .sort((a, b) => paths.get(a._id)!.localeCompare(paths.get(b._id)!))
                      .map(file => (
                        <DropdownMenuItem key={file._id} aria-current={file._id === activeTabId ? "page" : undefined}
                          className="aria-[current=page]:text-primary [@media(pointer:coarse)]:min-h-10"
                          onSelect={() => openFile(file._id, { pinned: true })}>
                          <FileIcon fileName={file.name} autoAssign className="size-4" />
                          <span className="truncate">{paths.get(file._id)?.slice(prefix.length)}</span>
                        </DropdownMenuItem>
                      ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </Fragment>
          );
        })}
        <BreadcrumbItem>
          <BreadcrumbPage className="flex items-center gap-1 px-1.5 text-xs">
            <FileIcon fileName={path.at(-1)!.name} autoAssign className="size-4" />
            {path.at(-1)!.name}
          </BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
