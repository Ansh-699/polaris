"use client";

import { useEffect, useRef, useState } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import type { WebContainer, WebContainerProcess } from "@webcontainer/api";

import { Button } from "@/components/ui/button";
import "@xterm/xterm/css/xterm.css";

interface PreviewTerminalProps {
  output?: string;
  shell?: WebContainer;
  active?: boolean;
}

export const PreviewTerminal = ({ output = "", shell, active }: PreviewTerminalProps) => {
  const host = useRef<HTMLDivElement>(null);
  const terminal = useRef<Terminal | null>(null);
  const lastOutput = useRef("");
  const [exited, setExited] = useState(false);
  const [session, setSession] = useState(0);

  useEffect(() => {
    const element = host.current!;
    const term = new Terminal({
      convertEol: true,
      disableStdin: !shell,
      cursorBlink: !!shell,
      fontSize: 12,
      fontFamily: getComputedStyle(element).getPropertyValue("--font-plex-mono") || "monospace",
      theme: { background: "#101826", foreground: "#d5e0ed", cursor: "#a9d9ff" },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(element);
    terminal.current = term;
    lastOutput.current = "";
    const resize = () => {
      if (element.clientWidth && element.clientHeight) fit.fit();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);

    let process: WebContainerProcess | undefined;
    let disposed = false;
    async function connect(container: WebContainer) {
      process = await container.spawn("jsh", { terminal: { cols: term.cols, rows: term.rows } });
      if (disposed) return process.kill();

      const writer = process.input.getWriter();
      const input = term.onData(data => { writer.write(data).catch(() => setExited(true)); });
      const size = term.onResize(dimensions => process?.resize(dimensions));
      try {
        await process.output.pipeTo(new WritableStream({
          write: chunk => { if (!disposed) term.write(chunk); },
        }));
        if (!disposed) setExited(true);
      } finally {
        size.dispose();
        input.dispose();
        writer.releaseLock();
      }
    }
    if (shell) connect(shell).catch(() => {
      if (disposed) return;
      term.writeln("Shell disconnected.");
      setExited(true);
    });

    return () => {
      disposed = true;
      observer.disconnect();
      process?.kill();
      term.dispose();
      terminal.current = null;
    };
  }, [shell, session]);

  useEffect(() => {
    if (!shell || !active) return;
    const frame = requestAnimationFrame(() => terminal.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [shell, active, session]);

  useEffect(() => {
    if (shell || !terminal.current) return;
    if (!output.startsWith(lastOutput.current)) {
      terminal.current.reset();
      lastOutput.current = "";
    }
    terminal.current.write(output.slice(lastOutput.current.length));
    lastOutput.current = output;
  }, [output, shell]);

  return (
    <div className="relative h-full bg-[#101826]">
      <div ref={host} className="h-full p-2 font-mono [&_.xterm]:h-full!" />
      {exited && (
        <Button
          size="sm"
          className="absolute right-3 bottom-3"
          onClick={() => { setExited(false); setSession(session + 1); }}
        >
          New shell
        </Button>
      )}
    </div>
  );
};
