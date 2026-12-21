"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "@clerk/nextjs";
import { Allotment } from "allotment";
import {
  AlertTriangle, Check, ExternalLink, List, Loader2, Package, RefreshCw, SquareTerminal,
} from "lucide-react";

import { useWebContainer } from "@/features/preview/hooks/use-webcontainer";
import { ShellChanges } from "@/features/preview/components/shell-changes";
import { PackageManager } from "@/features/preview/components/package-manager";
import { DevicePicker, PreviewFrame, responsive } from "@/features/preview/components/preview-frame";
import { PreviewSettingsPopover } from "@/features/preview/components/preview-settings-popover";
import { starterDocument, StarterPreview } from "@/features/preview/components/starter-preview";
import { PreviewLogs } from "@/features/preview/components/preview-logs";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { useProject } from "../hooks/use-projects";
import type { Id } from "../../../../convex/_generated/dataModel";

const PreviewTerminal = dynamic(() => import("@/features/preview/components/preview-terminal").then(module => module.PreviewTerminal), {
  ssr: false,
  loading: () => <p role="status" className="p-3 text-xs text-muted-foreground">Opening shell…</p>,
});

const steps = [
  { id: "booting", label: "Start workspace" },
  { id: "installing", label: "Install dependencies" },
  { id: "starting", label: "Launch server" },
];

function SlowStartup({ booting, retry, logs }: { booting: boolean; retry: () => void; logs: () => void }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 30_000);
    return () => window.clearTimeout(timer);
  }, []);
  if (!slow) return null;
  return <div className="max-w-72 space-y-2 text-sm text-muted-foreground">
    <p role="status">{booting
      ? "Still starting the workspace. Try a separate tab in desktop Chrome or Edge."
      : "This step is taking longer than usual. Check the latest log output before restarting."}</p>
    <div className="flex flex-wrap gap-2">
      {!booting && <Button size="sm" variant="outline" onClick={logs}>View logs</Button>}
      <Button size="sm" variant="outline" onClick={retry}><RefreshCw />Restart</Button>
    </div>
  </div>;
}

export const PreviewView = ({ projectId }: { projectId: Id<"projects"> }) => {
  const project = useProject(projectId);
  const { userId } = useAuth();
  const owner = !!userId && userId === project?.ownerId;
  // Grant applies only to this open workspace. Adding an editor must not discard a running shell.
  const [trusted, setTrusted] = useState(owner && !project?.requiresReview && !project?.importStatus ? projectId : "");
  const review = !!project && (!owner || project.requiresReview || !!project.importStatus) && trusted !== projectId;
  const [showTerminal, setShowTerminal] = useState(true);
  const [tab, setTab] = useState("logs");
  const [shellStarted, setShellStarted] = useState(false);
  const [device, setDevice] = useState(responsive);
  const { status, previewUrl, error, restart, terminalOutput, container, manifest, files, log } = useWebContainer({
    projectId,
    enabled: !!project && !review && project.importStatus !== "importing",
    settings: project?.settings,
  });

  if (review && project.importStatus !== "importing") {
    return <div className="grid h-full place-content-center gap-4 p-6">
      <h2 className="text-lg font-semibold">Review before running</h2>
      <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
        This project contains imported or shared code. Check the files and package scripts before running them in your browser.
      </p>
      <Button className="w-fit" onClick={() => setTrusted(projectId)}>Run preview</Button>
    </div>;
  }

  function showLogs() {
    setShowTerminal(true);
    setTab("logs");
  }

  const step = steps.findIndex(item => item.id === status);
  const pending = !project || project.importStatus === "importing";
  const starter = !previewUrl && !pending && !project.settings?.devCommand && !project.settings?.installCommand
    ? starterDocument(files) : undefined;
  const label = pending ? "Loading files…" : step >= 0 ? steps[step].label : error ? "Preview stopped" : "Preview";

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex h-9 shrink-0 items-center border-b bg-sidebar text-muted-foreground">
        <Button
          size="icon"
          variant="ghost"
          disabled={pending || status === "booting"}
          onClick={restart}
          title="Restart workspace"
          aria-label="Restart workspace" data-feature="preview"
        >
          <RefreshCw className="size-3.5" />
        </Button>
        <div className="flex h-full min-w-0 flex-1 items-center gap-2 border-x bg-background px-2 text-xs">
          {previewUrl ? (
            <a href={previewUrl} target="_blank" rel="noreferrer" title={previewUrl}
              className="flex min-w-0 items-center gap-2 font-mono hover:text-primary">
              <span className="size-1.5 shrink-0 rounded-full bg-emerald-400" />
              <span className="truncate">{new URL(previewUrl).host}</span>
              <ExternalLink className="size-3 shrink-0" />
            </a>
          ) : <span role="status" className="truncate">{label}</span>}
        </div>
        <DevicePicker value={device} onChange={setDevice} />
        <Button
          size="icon"
          variant="ghost"
          title="Toggle terminal"
          aria-label="Toggle terminal"
          aria-expanded={showTerminal}
          className="aria-expanded:text-primary"
          onClick={() => setShowTerminal(value => !value)}
        >
          <SquareTerminal />
        </Button>
        {owner && <PreviewSettingsPopover projectId={projectId} initialValues={project?.settings} />}
      </div>

      <div className="min-h-0 flex-1">
        <Allotment vertical defaultSizes={[74, 26]}>
          <Allotment.Pane minSize={80}>
            {pending && <div aria-hidden className="space-y-3 p-6 motion-safe:animate-pulse">
              <div className="h-4 w-2/3 rounded bg-muted" />
              <div className="h-4 w-1/2 rounded bg-muted" />
            </div>}
            {status === "idle" && !pending && (
              <p className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">
                Add a root package.json with a dev script or set custom commands in Preview settings.
              </p>
            )}
            {starter && <div className="flex h-full flex-col">
              <StarterPreview source={starter} key={starter} device={device} />
              <div className="flex flex-wrap items-center justify-between gap-2 bg-sidebar px-3 py-2 text-xs">
                <span>Quick preview · {error ? "Dev server unavailable" : "Waiting for dev server"}</span>
                <button className="underline underline-offset-2" onClick={showLogs}>View logs</button>
              </div>
            </div>}
            {!starter && error && (
              <div className="flex size-full flex-col items-center justify-center gap-3 overflow-auto p-4 text-center">
                <AlertTriangle className="size-5 shrink-0 text-amber-400" />
                <p role="alert" className="max-w-md text-sm break-words text-muted-foreground">{error}</p>
                <div className="flex flex-wrap gap-2">
                  {terminalOutput && <Button size="sm" variant="outline" onClick={showLogs}>View logs</Button>}
                  <Button size="sm" variant="outline" onClick={restart}><RefreshCw />Restart</Button>
                </div>
              </div>
            )}
            {!starter && step >= 0 && (
              <div className="grid size-full place-content-center gap-2 overflow-auto p-3">
                <ol aria-label="Preview startup" className="space-y-3 p-4 text-sm">
                  {steps.map(({ id, label }, index) => (
                    <li key={id} aria-current={index === step ? "step" : undefined}
                      className="flex items-center gap-3 text-muted-foreground aria-[current=step]:text-primary">
                      {index < step ? <Check className="size-4" /> : index === step
                        ? <Loader2 className="size-4 motion-safe:animate-spin" />
                        : <span className="mx-1 size-2 rounded-full bg-border" />}
                      {label}
                    </li>
                  ))}
                </ol>
                <SlowStartup key={status} booting={status === "booting"} retry={restart} logs={showLogs} />
              </div>
            )}
            {previewUrl && <PreviewFrame device={device}>
              <iframe src={previewUrl} title="Preview" referrerPolicy="no-referrer" className="size-full border-0 bg-white" />
            </PreviewFrame>}
          </Allotment.Pane>

          <Allotment.Pane visible={showTerminal} minSize={120}>
            <Tabs activationMode="manual" value={tab} onValueChange={value => {
              setTab(value);
              if (value === "shell") setShellStarted(true);
            }} inert={!showTerminal} className="h-full gap-0 bg-sidebar">
              <TabsList aria-label="Preview tools" className="h-9 w-full shrink-0 justify-start overflow-x-auto rounded-none border-b bg-sidebar">
                <TabsTrigger value="logs" className="flex-none text-xs"><List className="size-3.5" />Logs</TabsTrigger>
                <TabsTrigger value="shell" data-feature="shell" className="flex-none text-xs"><SquareTerminal className="size-3.5" />Shell</TabsTrigger>
                {owner && <TabsTrigger value="packages" data-feature="packages" className="flex-none text-xs"><Package className="size-3.5" />Packages</TabsTrigger>}
              </TabsList>
              <TabsContent value="logs" forceMount className="min-h-0 data-[state=inactive]:hidden">
                <PreviewLogs output={terminalOutput} projectId={projectId} workdir={container?.workdir ?? ""} />
              </TabsContent>
              <TabsContent value="shell" forceMount className="flex min-h-0 flex-col data-[state=inactive]:hidden">
                {container && shellStarted ? (
                  <>
                    <div className="flex shrink-0 items-center justify-between gap-2 px-2 py-1">
                      <p className="text-xs text-muted-foreground">Shell changes last until restart.</p>
                      <ShellChanges container={container} projectId={projectId} />
                    </div>
                    <div className="min-h-0 flex-1"><PreviewTerminal shell={container} active={tab === "shell" && showTerminal} /></div>
                  </>
                ) : <p className="p-3 text-xs text-muted-foreground">{error || "Waiting for workspace…"}</p>}
              </TabsContent>
              {owner && (
                <TabsContent value="packages" forceMount className="min-h-0 data-[state=inactive]:hidden">
                  {container && manifest ? (
                    <PackageManager container={container} manifest={manifest} installing={status === "installing"} log={log} />
                  ) : (
                    <p className="p-3 text-xs text-muted-foreground">
                      {!manifest ? "Add a root package.json to manage dependencies." : error || "Waiting for workspace…"}
                    </p>
                  )}
                </TabsContent>
              )}
            </Tabs>
          </Allotment.Pane>
        </Allotment>
      </div>
    </div>
  );
};
