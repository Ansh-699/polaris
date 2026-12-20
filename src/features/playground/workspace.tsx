"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { oneDark } from "@codemirror/theme-one-dark";
import { Button } from "@/components/ui/button";
import { customSetup } from "@/features/editor/extensions/custom-setup";
import { customTheme } from "@/features/editor/extensions/theme";
import { getLanguageExtension } from "@/features/editor/extensions/language-extension";

export function Workspace({ title, note, children }: {
  title: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-col bg-[#080f1d] text-[#f6f9ff] [color-scheme:dark] md:h-dvh md:min-h-[620px]">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/10 px-4 py-3 sm:px-6">
        <Link href="/" prefetch={false} className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Image src="/logo.svg" width={27} height={27} alt="" />Polaris
        </Link>
        <span aria-hidden className="text-slate-500">/</span>
        <h1 className="min-w-0 flex-1 truncate text-sm font-medium" title={title}>{title}</h1>
        <p className="order-last w-full text-xs text-[#a5bad6] sm:order-none sm:w-auto">{note}</p>
        <Button size="sm" asChild className="bg-[#b7ddff] text-[#0a2148] hover:bg-white">
          <a href="/" target="_blank" rel="noreferrer">Sign in</a>
        </Button>
      </header>
      {children}
    </main>
  );
}

export function SourceEditor({ name, initial, onEdit }: {
  name: string;
  initial: string;
  onEdit?: (value: string) => void;
}) {
  const parent = useRef<HTMLDivElement>(null);
  const edit = useEffectEvent((text: string) => onEdit?.(text));
  const readOnly = !onEdit;
  useEffect(() => {
    const view = new EditorView({
      parent: parent.current!,
      doc: initial,
      extensions: [
        EditorView.theme({
          "&, .cm-gutters": { backgroundColor: "#0d1626" },
          ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#192a43" },
          ".cm-content": { paddingBlock: "14px", lineHeight: "1.7" },
          ".cm-gutters": { color: "#7385a2", paddingRight: "5px" },
        }),
        oneDark, customTheme, customSetup, getLanguageExtension(name),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ "aria-label": (readOnly ? "Read " : "Edit ") + name, tabindex: "0" }),
        readOnly ? [EditorState.readOnly.of(true), EditorView.editable.of(false)] :
          EditorView.updateListener.of(update => {
            if (update.docChanged) edit(update.state.doc.toString());
          }),
      ],
    });
    return () => view.destroy();
  }, [name, initial, readOnly]);
  return <div ref={parent} className="size-full min-h-0 overflow-hidden" />;
}
