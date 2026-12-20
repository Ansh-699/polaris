"use client";

import { Fragment, useEffect, useMemo, useRef } from "react";
import { useFiles } from "@/features/projects/hooks/use-files";
import type { Id } from "../../../../convex/_generated/dataModel";
import { previewFiles } from "../utils/file-tree";
import { diagnosticLinks } from "../utils/diagnostics";

export function PreviewLogs({ output, projectId, workdir }: {
  output: string; projectId: Id<"projects">; workdir: string;
}) {
  const files = useFiles(projectId);
  const paths = useMemo(() => new Set(Array.from(previewFiles(files ?? []))
    .filter(([, content]) => content !== null).map(([path]) => path)), [files]);
  const { text, links } = useMemo(() => diagnosticLinks(output, paths, workdir), [output, paths, workdir]);
  const viewport = useRef<HTMLPreElement>(null);
  const follow = useRef(true);
  useEffect(() => {
    const element = viewport.current;
    if (follow.current && element) element.scrollTop = element.scrollHeight;
  }, [output]);

  function after(index: number) {
    const link = links[index];
    return link ? link.index + link.label.length : 0;
  }

  return <pre tabIndex={0} ref={viewport} aria-label="Preview logs"
    onScroll={event => {
      const el = event.currentTarget;
      follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 30;
    }}
    className="h-full overflow-auto bg-[#101826] p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#d5e0ed] [overflow-wrap:anywhere]">
    {links.map(({ path, line, column, index, label }, i) => <Fragment key={index}>
      {text.slice(after(i - 1), index)}
      <button className="break-all text-left text-sky-300 underline underline-offset-2 hover:text-white"
        title={`Open ${path} at line ${line}, column ${column}`}
        onClick={() => window.dispatchEvent(new CustomEvent("polaris:location", {
          detail: { projectId, path, line, column },
        }))}>{label}</button>
    </Fragment>)}
    {text.slice(after(links.length - 1))}
  </pre>;
}
