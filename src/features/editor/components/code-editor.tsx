import { useEffect, useRef, useState } from "react";
import { EditorView, keymap } from "@codemirror/view";
import { Transaction } from "@codemirror/state";
import { indentWithTab, redo, undo } from "@codemirror/commands";
import { gotoLine, openSearchPanel } from "@codemirror/search";
import { nextDiagnostic, openLintPanel } from "@codemirror/lint";
import { foldAll, unfoldAll } from "@codemirror/language";
import type { EditorCommand } from "./palette";
import { indentationMarkers } from "@replit/codemirror-indentation-markers";
import { useAuth } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { useConvexConnectionState } from "convex/react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { createDraft, type SaveState } from "../draft";
import { peerCarets, watchPeers } from "../extensions/peers";
import { position, reportCursor, type Location } from "../extensions/location";
import { appearance, EditorSettings, type Preferences, readPreferences, style } from "./editor-settings";
import { customTheme } from "../extensions/theme";
import { getLanguageExtension } from "../extensions/language-extension";
import { customSetup } from "../extensions/custom-setup";
import { diagnostics } from "../extensions/diagnostics";
import { suggestion } from "../extensions/suggestion";
import { quickEdit } from "../extensions/quick-edit";
import { selectionTooltip } from "../extensions/selection-tooltip";

export function CodeEditor({ file, target, onJump }: {
  file: Doc<"files">; target?: Location; onJump: (target: undefined) => void;
}) {
  const editor = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const draft = useRef<ReturnType<typeof createDraft> | null>(null);
  const { userId } = useAuth();
  const settingsKey = "polaris.editor." + userId;
  const [prefs, setPrefs] = useState(() => readPreferences(settingsKey));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { isWebSocketConnected } = useConvexConnectionState();
  const update = useMutation(api.files.updateFile);
  const [status, setStatus] = useState<SaveState>("Saved");
  const blocked = ["Conflict", "Recovered draft", "Save failed"].includes(status);

  useEffect(() => {
    if (!editor.current || !userId) return;
    const name = file.name;
    const view = new EditorView({
      doc: file.content ?? "",
      parent: editor.current,
      extensions: [
        style.of(appearance(prefs)), customTheme, customSetup, getLanguageExtension(name), diagnostics(name),
        EditorView.contentAttributes.of({ "aria-label": "Edit " + name }),
        process.env.NEXT_PUBLIC_AI_ENABLED === "true"
          ? [suggestion(name), quickEdit(name), selectionTooltip()] : [],
        keymap.of([indentWithTab, { key: "Mod-s", run: () => { void draft.current?.flush(); return true; } }]),
        peerCarets, indentationMarkers(),
        EditorView.updateListener.of((change) => {
          if (change.selectionSet) reportCursor(change.state, file.projectId, file._id);
          if (change.docChanged && !change.transactions.some(t => t.annotation(Transaction.remote))) {
            draft.current?.edit(change.state.doc.toString());
          }
        }),
      ],
    });
    viewRef.current = view;
    const session = createDraft(
      { content: file.content ?? "", revision: file.revision ?? 0 },
      "polaris.draft." + userId + "." + file._id,
      (content, expectedRevision) => update({ id: file._id, content, expectedRevision }),
      (text) => {
        if (viewRef.current !== view || view.state.doc.toString() === text) return;
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: text },
          annotations: [Transaction.remote.of(true), Transaction.addToHistory.of(false)],
        });
      },
      (state) => {
        if (viewRef.current === view) setStatus(state);
        else if (state === "Save failed") toast.error("Reopen " + name + " to recover unsaved edits.");
      }
    );
    draft.current = session;
    const key = "polaris.cursor." + userId + "." + file.projectId + "." + file._id;
    try {
      const anchor = Number(localStorage.getItem(key));
      if (Number.isSafeInteger(anchor) && anchor > 0) {
        view.dispatch({ selection: { anchor: Math.min(view.state.doc.length, anchor) }, scrollIntoView: true });
      }
    } catch { /* Storage can be disabled. */ }
    function rememberCursor() {
      try { localStorage.setItem(key, String(view.state.selection.main.head)); } catch { /* Optional. */ }
    }
    const stopWatching = watchPeers(view, file);
    const flush = () => { rememberCursor(); void session.flush(); };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      stopWatching();
      rememberCursor();
      viewRef.current = null;
      draft.current = null;
      session.close();
      view.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a separate effect synchronizes revisions without resetting undo or selection
  }, [file._id, file.name, userId, update]);

  useEffect(() => {
    draft.current?.update({ content: file.content ?? "", revision: file.revision ?? 0 });
  }, [file.content, file.revision]);

  useEffect(() => {
    const view = viewRef.current;
    if (!target || !view) return;
    const anchor = position(view.state.doc, target);
    const length = Number.isSafeInteger(target.length) ? Math.max(0, target.length ?? 0) : 0;
    view.dispatch({
      selection: { anchor, head: Math.min(anchor + length, view.state.doc.length) },
      effects: EditorView.scrollIntoView(anchor, { y: "center" }),
    });
    const frame = requestAnimationFrame(() => {
      view.focus();
      onJump(undefined);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, onJump, userId]);

  useEffect(() => {
    function execute(event: Event) {
      const { projectId, command } = (event as CustomEvent<{ projectId: string; command: EditorCommand }>).detail;
      const view = viewRef.current;
      if (!view || file.projectId !== projectId) return;
      event.preventDefault();
      if (command === "Editor settings") return setSettingsOpen(true);
      if (command === "Save file") return void draft.current?.flush();
      if (command === "Download file") return download();
      const run = {
        "Go to line": gotoLine, "Find in file": openSearchPanel,
        "Next problem": nextDiagnostic, "Open problems": openLintPanel,
        "Undo": undo, "Redo": redo, "Fold all": foldAll, "Unfold all": unfoldAll,
      }[command];
      view.focus();
      if (!run(view)) toast.info("Nothing to do for this file.");
    }
    window.addEventListener("polaris:editor", execute);
    return () => window.removeEventListener("polaris:editor", execute);
  });

  function configure(next: Preferences) {
    setPrefs(next);
    viewRef.current?.dispatch({ effects: style.reconfigure(appearance(next)) });
    try { localStorage.setItem(settingsKey, JSON.stringify(next)); }
    catch { toast.error("Preferences apply to this tab only. Storage is unavailable."); }
  }

  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([viewRef.current?.state.doc.toString() ?? ""]));
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <div className="flex size-full min-w-0 flex-col">
      <div ref={editor} className="min-h-0 flex-1 overflow-hidden" />
      <div className="flex flex-wrap items-center gap-x-2 border-t bg-sidebar px-2 py-0.5 text-xs text-muted-foreground">
        <span role="status" className={blocked ? "text-amber-300" : undefined}>
          {!isWebSocketConnected && "Offline · "}{status}
        </span>
        {blocked && <>
          <button className="underline" onClick={() => {
            if (status !== "Conflict" || confirm("Replace the latest shared version with this draft?")) draft.current?.useLocal();
          }}>{status === "Conflict" ? "Replace shared version" : "Save draft"}</button>
          <button className="underline" onClick={() => {
            if (confirm("Discard this local draft and load the latest saved version?")) draft.current?.useRemote();
          }}>Discard draft</button>
          <button className="underline" onClick={() => navigator.clipboard.writeText(viewRef.current?.state.doc.toString() ?? "").catch(() => toast.error("Download the file to keep your edits."))}>Copy text</button>
        </>}
        <div className="ml-auto flex items-center gap-2">
          <EditorSettings prefs={prefs} change={configure} open={settingsOpen} setOpen={setSettingsOpen} />
          <button onClick={download} className="inline-flex h-8 items-center gap-1.5 hover:text-foreground"><Download size={14}/>Download file</button>
        </div>
      </div>
    </div>
  );
}
