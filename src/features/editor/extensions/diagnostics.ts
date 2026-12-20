import { syntaxTree } from "@codemirror/language";
import { jsonParseLinter } from "@codemirror/lang-json";
import { linter, lintGutter, type Diagnostic } from "@codemirror/lint";

export function diagnostics(fileName: string) {
  if (fileName.endsWith(".json")) return [lintGutter(), linter(jsonParseLinter())];
  if (!/\.(?:[jt]sx?|html|css|py)$/i.test(fileName)) return [];
  return [lintGutter(), linter((view) => {
    const issues: Diagnostic[] = [];
    syntaxTree(view.state).iterate({
      enter({ type, from, to }) {
        if (type.isError && issues.length < 50) issues.push({
          from, to, severity: "error", message: from === to ? "Incomplete syntax here" : "Unexpected syntax",
        });
      },
    });
    return issues;
  })];
}
