import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { WebContainer } from "@webcontainer/api";

import { buildFileTree, getFilePath } from "@/features/preview/utils/file-tree";
import { useFiles } from "@/features/projects/hooks/use-files";

import type { Id } from "../../../../convex/_generated/dataModel";

// Only one boot can be in flight. A cancelled boot must finish and tear down
// its instance before the SDK can start another one in the same tab.
let pendingBoot = Promise.resolve();

interface UseWebContainerProps {
  projectId: Id<"projects">;
  enabled: boolean;
  settings?: {
    installCommand?: string;
    devCommand?: string;
  };
}

interface PreviewState {
  status: "idle" | "booting" | "installing" | "running" | "error";
  previewUrl: string | null;
  error: string | null;
  terminalOutput: string;
}

const idle: PreviewState = {
  status: "idle",
  previewUrl: null,
  error: null,
  terminalOutput: "",
};

export const useWebContainer = ({
  projectId,
  enabled,
  settings,
}: UseWebContainerProps) => {
  const files = useFiles(projectId);
  const [restartKey, setRestartKey] = useState(0);
  const restart = useCallback(() => setRestartKey((key) => key + 1), []);
  const installCommand = settings?.installCommand?.trim() || "npm install";
  const devCommand = settings?.devCommand?.trim() || "npm run dev";
  const ready = enabled && !!files?.length && (
    installCommand !== "npm install" || devCommand !== "npm run dev" ||
    files.some((f) => !f.parentId && f.name === "package.json" && f.content?.trim())
  );

  // A new session hides the previous iframe and output even before effects run.
  const session = useMemo(
    () => ready ? { projectId, restartKey, installCommand, devCommand } : null,
    [ready, projectId, restartKey, installCommand, devCommand]
  );
  const [preview, setPreview] = useState<PreviewState & { session: typeof session }>(
    { ...idle, session: null }
  );
  const snapshot = useEffectEvent(() => files);
  const sync = useRef<((next: NonNullable<typeof files>) => void) | null>(null);

  useEffect(() => {
    if (!session) return;
    const initialFiles = snapshot();
    if (!initialFiles) return;

    let closed = false;
    let container: WebContainer | undefined;
    let unsubscribe: (() => void) | undefined;
    const close = () => {
      if (closed) return;
      closed = true;
      sync.current = null;
      unsubscribe?.();
      container?.teardown();
    };
    const fail = (cause: unknown) => {
      if (closed) return;
      close();
      const error = cause instanceof Error ? cause.message : "Preview failed";
      setPreview((prev) => ({ ...prev, status: "error", previewUrl: null, error }));
    };
    const append = (data: string) => {
      if (closed) return;
      setPreview((prev) => ({ ...prev, terminalOutput: prev.terminalOutput + data }));
    };

    const start = async (instance: WebContainer) => {
      await instance.mount(buildFileTree(initialFiles));
      if (closed) return;

      const run = async (command: string) => {
        append(`$ ${command}\n`);
        const [bin, ...args] = command.split(/\s+/);
        const process = await instance.spawn(bin, args);
        if (closed) return;
        process.output.pipeTo(new WritableStream({ write: append })).catch(fail);
        return process.exit;
      };

      setPreview((prev) => ({ ...prev, status: "installing" }));
      const code = await run(session.installCommand);
      if (closed) return;
      if (code !== 0) throw new Error(`${session.installCommand} failed with code ${code}`);

      unsubscribe = instance.on("server-ready", (_port, previewUrl) => {
        if (closed) return;
        setPreview((prev) => ({ ...prev, status: "running", previewUrl }));
      });

      let previousFiles = initialFiles;
      sync.current = (nextFiles) => {
        if (nextFiles === previousFiles) return;
        const previous = new Map(previousFiles.map((file) => [file._id, file]));
        const current = new Map(nextFiles.map((file) => [file._id, file]));
        previousFiles = nextFiles;
        for (const file of nextFiles) {
          if (file.type !== "file" || file.storageId || file.content === undefined) continue;
          const path = getFilePath(file, current);
          const old = previous.get(file._id);
          if (old && old.content === file.content && getFilePath(old, previous) === path) continue;
          instance.fs.writeFile(path, file.content).catch(fail);
        }
      };

      const exitCode = await run(session.devCommand);
      if (!closed) throw new Error(`${session.devCommand} exited with code ${exitCode}`);
    };

    pendingBoot = pendingBoot.then(async () => {
      if (closed) return;
      setPreview({ ...idle, session, status: "booting" });
      container = await WebContainer.boot({ coep: "credentialless" });
      if (closed) return container.teardown();
      // Installation and the dev server must never block the next boot.
      start(container).catch(fail);
    }).catch(fail);

    return close;
  }, [session]);

  const { status, previewUrl, error, terminalOutput } =
    preview.session === session ? preview : idle;

  useEffect(() => {
    if (status === "running" && files) sync.current?.(files);
  }, [status, files]);

  return { status, previewUrl, error, terminalOutput, restart };
};
