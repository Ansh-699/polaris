import type { EditorState, Text } from "@codemirror/state";
import type { Id } from "../../../../convex/_generated/dataModel";

export type Location = { line: number; column?: number; length?: number };

export function position(doc: Text, { line, column = 1 }: Location) {
  const row = doc.line(Math.min(doc.lines, Math.max(1, Number.isSafeInteger(line) ? line : 1)));
  return Math.min(row.to, row.from + Math.max(0, Number.isSafeInteger(column) ? column - 1 : 0));
}

export function reportCursor(state: EditorState, projectId: Id<"projects">, fileId: Id<"files">) {
  const head = state.selection.main.head;
  const row = state.doc.lineAt(head);
  window.dispatchEvent(new CustomEvent("polaris:cursor", {
    detail: { projectId, fileId, line: row.number, column: head - row.from + 1 },
  }));
}
