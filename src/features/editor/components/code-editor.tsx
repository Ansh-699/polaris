import { useEffect, useMemo, useRef } from "react"
import { EditorView, keymap } from "@codemirror/view";
import { oneDark } from "@codemirror/theme-one-dark";
import { indentWithTab } from "@codemirror/commands";
import { indentationMarkers } from "@replit/codemirror-indentation-markers";

import { createAutosave } from "../autosave";
import { minimap } from "../extensions/minimap";
import { customTheme } from "../extensions/theme";
import { getLanguageExtension } from "../extensions/language-extension";
import { customSetup } from "../extensions/custom-setup";
import { suggestion } from "../extensions/suggestion";
import { quickEdit } from "../extensions/quick-edit";
import { selectionTooltip } from "../extensions/selection-tooltip";

interface Props {
  fileName: string;
  initialValue?: string;
  onSave: (value: string) => void;
}

export const CodeEditor = ({ 
  fileName, 
  initialValue = "",
  onSave
}: Props) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  const languageExtension = useMemo(() => {
    return getLanguageExtension(fileName)
  }, [fileName])

  useEffect(() => {
    if (!editorRef.current) return;

    const autosave = createAutosave(onSave);
    const view = new EditorView({
      doc: initialValue,
      parent: editorRef.current,
      extensions: [
        oneDark,
        customTheme,
        customSetup,
        languageExtension,
        process.env.NEXT_PUBLIC_AI_ENABLED === "true"
          ? [suggestion(fileName), quickEdit(fileName), selectionTooltip()]
          : [],
        keymap.of([indentWithTab]),
        minimap(),
        indentationMarkers(),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            autosave.edit(update.state.doc.toString());
          }
        })
      ],
    });

    viewRef.current = view;

    return () => {
      autosave.flush();
      view.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the editor and its save callback are keyed by file ID
  }, [languageExtension]);

  return (
    <div ref={editorRef} className="size-full pl-4 bg-background" />
  );
};
