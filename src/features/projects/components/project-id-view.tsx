"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Allotment, type AllotmentHandle } from "allotment";
import { useAuth } from "@clerk/nextjs";
import { CodeXml, Columns2, Monitor, PanelLeft, Maximize, Minimize } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Palette } from "@/features/editor/components/palette";
import { EditorView } from "@/features/editor/components/editor-view";
import { useEditorStore } from "@/features/editor/store/use-editor-store";

import type { Id } from "../../../../convex/_generated/dataModel";
import { useProject } from "../hooks/use-projects";
import { FileExplorer, useOpenEntryFile } from "./file-explorer";
import { Presence } from "./presence";
import { PreviewView } from "./preview-view";
import { ExportPopover } from "./export-popover";

const views = [
  { name: "Code", icon: CodeXml, key: "1" },
  { name: "Split", icon: Columns2, key: "2" },
  { name: "Preview", icon: Monitor, key: "3" },
];

const storageKey = "polaris.layout";
const defaults = { desktop: "Split", mobile: "Code", files: true, sizes: [56, 44] };

function readLayout() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (
      views.some(({ name }) => name === saved?.desktop) &&
      ["Code", "Preview"].includes(saved.mobile) &&
      typeof saved.files === "boolean" &&
      Array.isArray(saved.sizes) && saved.sizes.length === 2 &&
      saved.sizes.every((size: number) => Number.isFinite(size) && size > 0)
    ) return saved as typeof defaults;
  } catch { /* Storage can be disabled. */ }
  return defaults;
}

export const ProjectIdView = ({ projectId }: { projectId: Id<"projects"> }) => {
  const { has, userId } = useAuth();
  const project = useProject(projectId);
  useOpenEntryFile(projectId);
  const workspace = useRef<HTMLDivElement>(null);
  const split = useRef<AllotmentHandle>(null);
  const [layout, setLayout] = useState(readLayout);
  const [compact, setCompact] = useState<boolean>();
  const [drawer, setDrawer] = useState(false);
  const [focused, setFocused] = useState(false);
  const toggleFocus = () => setFocused(value => !value);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setCompact(entry.contentRect.width < 860);
    });
    observer.observe(workspace.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(layout));
    } catch { /* Keep the current layout in memory. */ }
  }, [layout]);

  useEffect(() => {
    if (!drawer) return;
    return useEditorStore.subscribe((state, previous) => {
      if (state.tabs.get(projectId) !== previous.tabs.get(projectId)) {
        setDrawer(false);
      }
    });
  }, [drawer, projectId]);

  const mode = compact ? "mobile" : "desktop";
  const view = focused ? "Code" : layout[mode];
  const showFiles = !focused && !compact && layout.files;

  // Allotment caches the last full-width pane when switching between single views.
  useLayoutEffect(() => {
    if (view !== "Split" || !workspace.current || !split.current) return;
    const width = workspace.current.clientWidth;
    const [left, right] = layout.sizes;
    const code = Math.round(width * left / (left + right));
    split.current.resize([code, width - code]);
  }, [view, layout.sizes, compact]);

  function select(name: string) {
    setFocused(false);
    setLayout((layout) => ({ ...layout, [mode]: name }));
  }

  function toggleFiles() {
    setFocused(false);
    if (compact) {
      select("Code");
      setDrawer((open) => !open);
    } else {
      setLayout((layout) => ({
        ...layout,
        files: focused || view === "Preview" || !layout.files,
        desktop: view === "Preview" ? "Split" : view,
      }));
    }
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.shiftKey || event.isComposing) return;
      if (focused && event.key === "Escape" && !document.querySelector('[role="dialog"]')) {
        setFocused(false);
      } else if (event.altKey && !event.ctrlKey && !event.metaKey) {
        const target = views.find(({ key }) => event.code === `Digit${key}`);
        if (!target || (compact && target.name === "Split")) return;
        setDrawer(false);
        select(target.name);
      } else if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key === "b") {
        toggleFiles();
      } else return;
      event.preventDefault();
    }
    function revealFile() {
      if (view === "Preview") select("Code");
    }
    window.addEventListener("polaris:open-file", revealFile);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("polaris:open-file", revealFile);
      window.removeEventListener("keydown", shortcut);
    };
  });

  const filesButton = (
    <Button
      variant="ghost"
      size="icon"
      title="Toggle files (Ctrl/⌘ B)"
      aria-label="Toggle files"
      aria-expanded={compact ? drawer : showFiles && view !== "Preview"}
      className="text-muted-foreground aria-expanded:text-primary"
      onClick={compact ? () => select("Code") : toggleFiles}
    >
      <PanelLeft />
    </Button>
  );

  return (
    <div ref={workspace} className="h-full min-w-0 bg-background [--focus-border:var(--primary)]">
      {compact !== undefined && (
        <Tabs value={view} onValueChange={select} className="h-full gap-0">
          <div className="flex h-11 shrink-0 items-center gap-1 border-b bg-sidebar px-1 sm:gap-2">
            {compact ? (
              <Sheet open={drawer} onOpenChange={setDrawer}>
                <SheetTrigger asChild>{filesButton}</SheetTrigger>
                <SheetContent side="left" aria-describedby={undefined}
                  className="gap-0 bg-sidebar [&_button.group]:h-9">
                  <SheetTitle className="px-4 py-3 text-sm">Files</SheetTitle>
                  <div className="min-h-0 flex-1"><FileExplorer projectId={projectId} /></div>
                </SheetContent>
              </Sheet>
            ) : filesButton}
            <TabsList aria-label="Workspace layout" className="h-8 gap-0.5 bg-background p-0.5">
              {views.map(({ name, icon: Icon, key }) => (compact && name === "Split" ? null : (
                <TabsTrigger
                  key={name}
                  value={name}
                  title={`${name} (Alt+${key})`}
                  aria-keyshortcuts={`Alt+${key}`}
                  className="px-1.5 text-xs sm:px-2.5 dark:data-[state=active]:bg-primary/10 dark:data-[state=active]:text-primary"
                >
                  <Icon className="hidden size-3.5 min-[400px]:block" />{name}
                </TabsTrigger>
              )))}
            </TabsList>
            <div className="ml-auto flex h-full min-w-0 items-center gap-1">
              <Presence projectId={projectId} />
              <Palette projectId={projectId} compact={compact} focused={focused}
                toggleFiles={toggleFiles} toggleFocus={toggleFocus} select={select} />
              <Button size="icon-sm" variant="ghost" className={focused ? "text-primary" : "hidden sm:inline-flex"}
                aria-pressed={focused} title={focused ? "Exit focus mode (Esc)" : "Enter focus mode"}
                aria-label={focused ? "Exit focus mode" : "Enter focus mode"} onClick={toggleFocus}>
                {focused ? <Minimize /> : <Maximize />}
              </Button>
              {userId && project?.ownerId === userId && has?.({ plan: "pro" }) && <ExportPopover projectId={projectId} />}
            </div>
          </div>
          <TabsContent value={view} className="min-h-0">
            <Allotment ref={split} defaultSizes={layout.sizes}
              onDragEnd={(sizes) => setLayout((layout) => ({ ...layout, sizes }))}>
              <Allotment.Pane visible={view !== "Preview"} className="max-w-full" minSize={view === "Split" ? 480 : 0}>
                <div inert={view === "Preview"} className="h-full">
                  <Allotment defaultSizes={[205, 540]}>
                    <Allotment.Pane visible={showFiles} minSize={160} maxSize={370} preferredSize={205}>
                      {!compact && <div inert={!showFiles} className="h-full"><FileExplorer projectId={projectId} /></div>}
                    </Allotment.Pane>
                    <Allotment.Pane minSize={compact ? 0 : 300}>
                      <EditorView projectId={projectId} focused={focused} />
                    </Allotment.Pane>
                  </Allotment>
                </div>
              </Allotment.Pane>
              <Allotment.Pane visible={view !== "Code"} className="max-w-full" minSize={view === "Split" ? 320 : 0}>
                <div inert={view === "Code"} className="h-full"><PreviewView projectId={projectId} /></div>
              </Allotment.Pane>
            </Allotment>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};
