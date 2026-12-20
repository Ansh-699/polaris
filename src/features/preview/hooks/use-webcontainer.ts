import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { WebContainer } from "@webcontainer/api";

import { buildFileTree, hasShellEdit, previewFiles } from "@/features/preview/utils/file-tree";
import { useFiles } from "@/features/projects/hooks/use-files";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";

// The SDK permits a single boot at a time, including cancelled sessions.
let pendingBoot = Promise.resolve();

type UseWebContainerProps = {
  enabled: boolean;
  settings?: Doc<"projects">["settings"];
} & (
  | { projectId: Id<"projects">; snapshotFiles?: never }
  | { projectId: null; snapshotFiles: Doc<"snapshots">["files"] }
);

interface PreviewState {
  status: "idle" | "booting" | "installing" | "starting" | "running" | "error";
  previewUrl: string | null;
  error: string | null;
  terminalOutput: string;
  container: WebContainer | null;
}

const idle: PreviewState = {
  status: "idle",
  previewUrl: null,
  error: null,
  terminalOutput: "",
  container: null,
};

export const useWebContainer = ({ projectId, snapshotFiles, enabled, settings }: UseWebContainerProps) => {
  const files = useFiles(projectId);
  const manifest = files?.find(file => !file.parentId && file.type === "file" && file.name === "package.json");
  const [restartKey, setRestartKey] = useState(0);
  const restart = useCallback(() => setRestartKey(key => key + 1), []);
  const installCommand = settings?.installCommand?.trim() || "npm install";
  const devCommand = settings?.devCommand?.trim() || "npm run dev";
  const ready = enabled && !!(files || snapshotFiles);
  const runnable = snapshotFiles
    ? snapshotFiles.some(file => file.path === "package.json" && file.content.trim())
    : !!manifest?.content?.trim() || installCommand !== "npm install" || devCommand !== "npm run dev";
  const session = useMemo(
    () => ready ? { projectId, restartKey, installCommand, devCommand, runnable } : null,
    [ready, projectId, restartKey, installCommand, devCommand, runnable]
  );
  const [preview, setPreview] = useState<PreviewState & { session: typeof session }>(
    { ...idle, session: null }
  );
  const snapshot = useEffectEvent(() => files);
  const sync = useRef<((next: Doc<"files">[]) => void) | null>(null);

  const log = useCallback((data: string) => {
    setPreview(prev => prev.session === session
      ? { ...prev, terminalOutput: (prev.terminalOutput + data).slice(-150_000) }
      : prev);
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const filesAtBoot = snapshot();
    if (!filesAtBoot && !snapshotFiles) return;

    let closed = false;
    let container: WebContainer | undefined;
    let unsubscribe: (() => void) | undefined;
    const fail = (cause: unknown) => {
      if (closed) return;
      const error = cause instanceof Error ? cause.message : "Preview failed";
      log(`\r\n${error}\r\n`);
      // Keep the workspace mounted so the shell can diagnose failed installs.
      setPreview(prev => ({ ...prev, status: "error", previewUrl: null, error }));
    };

    const start = async (instance: WebContainer) => {
      let previous = snapshotFiles
        ? new Map(snapshotFiles.map(({ path, content }) => [path, content]))
        : previewFiles(filesAtBoot!);
      await instance.mount(buildFileTree(previous));
      if (closed) return;

      async function preserve(path: string, next?: string) {
        if (!await hasShellEdit(instance.fs, path, previous.get(path), next)) return false;
        log("\n" + path + " also changed in the shell. Kept the shell version in preview. Review changes before restarting.\n");
        return true;
      }
      let writes = Promise.resolve();
      sync.current = (nextFiles) => {
        const next = previewFiles(nextFiles);
        writes = writes.then(async () => {
          if (closed) return;
          for (const [path, content] of previous) {
            if (content !== null && !next.has(path) && !await preserve(path)) await instance.fs.rm(path, { force: true });
          }
          for (const [path, content] of next) {
            if (previous.get(path) === content) continue;
            if (content === null) await instance.fs.mkdir(path, { recursive: true });
            else {
              if (await preserve(path, content)) continue;
              if (path.includes("/")) await instance.fs.mkdir(path.slice(0, path.lastIndexOf("/")), { recursive: true });
              await instance.fs.writeFile(path, content);
            }
          }
          previous = next;
        }).catch(fail);
      };

      setPreview(prev => ({ ...prev, container: instance, status: session.runnable ? "installing" : "idle" }));
      if (!session.runnable) return;

      const run = async (command: string) => {
        log(`$ ${command}\n`);
        const [bin, ...args] = command.split(/\s+/);
        const process = await instance.spawn(bin, args);
        if (closed) return;
        process.output.pipeTo(new WritableStream({ write: log })).catch(fail);
        return process.exit;
      };

      const install = session.installCommand === "npm install"
        ? "npm install --no-fund --no-progress --no-audit" : session.installCommand;
      const code = await run(install);
      if (closed) return;
      if (code !== 0) throw new Error(`${session.installCommand} failed with code ${code}`);

      setPreview(prev => ({ ...prev, status: "starting" }));
      unsubscribe = instance.on("server-ready", (_port, previewUrl) => {
        if (closed) return;
        setPreview(prev => ({ ...prev, status: "running", previewUrl, error: null }));
      });

      const exitCode = await run(session.devCommand);
      if (!closed) throw new Error(`${session.devCommand} exited with code ${exitCode}`);
    };

    pendingBoot = pendingBoot.then(async () => {
      if (closed) return;
      setPreview({ ...idle, session, status: "booting" });
      if (!window.crossOriginIsolated) {
        throw new Error("Preview needs cross-origin isolation. Open Polaris in its own tab in a supported browser.");
      }
      container = await WebContainer.boot({ coep: "credentialless" });
      if (closed) return container.teardown();
      // Installation and the dev server must never block the next boot.
      start(container).catch(fail);
    }).catch(fail);

    return () => {
      closed = true;
      sync.current = null;
      unsubscribe?.();
      container?.teardown();
    };
  }, [session, log, snapshotFiles]);

  const active = preview.session === session ? preview : idle;
  useEffect(() => {
    if (active.container && files) sync.current?.(files);
  }, [active.container, files]);

  return { ...active, restart, manifest, files, log };
};
