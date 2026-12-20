import { Compartment, EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { indentUnit } from "@codemirror/language";
import { oneDark } from "@codemirror/theme-one-dark";
import { Settings2 } from "lucide-react";
import { z } from "zod";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { minimap } from "../extensions/minimap";

const schema = z.object({
  theme: z.enum(["One Dark", "Midnight", "Daylight"]),
  font: z.enum(["IBM Plex Mono", "System mono"]),
  size: z.enum(["12", "14", "16", "18", "20", "24"]),
  indent: z.enum(["2 spaces", "4 spaces", "Tab"]),
  wrap: z.boolean(),
  minimap: z.boolean(),
});
export type Preferences = z.infer<typeof schema>;
const defaults: Preferences = {
  theme: "One Dark", font: "IBM Plex Mono", size: "14", indent: "2 spaces", wrap: false, minimap: true,
};

export function readPreferences(key: string) {
  try {
    return schema.parse(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    const compact = window.matchMedia("(max-width: 640px)").matches;
    return { ...defaults, wrap: compact, minimap: !compact };
  }
}

export const style = new Compartment();
const midnight = EditorView.theme({
  "&, .cm-gutters": { backgroundColor: "#080f1d", color: "#dfedff" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#1b304d" },
}, { dark: true });
const daylight = EditorView.theme({
  "&, .cm-gutters": { backgroundColor: "#f8fafc", color: "#172641" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#e6effa" },
  ".cm-content": { caretColor: "#004890" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "#bad6ff" },
});

export function appearance(prefs: Preferences) {
  const width = prefs.indent === "2 spaces" ? 2 : 4;
  return [
    prefs.theme === "Daylight" ? daylight : [prefs.theme === "Midnight" ? midnight : [], oneDark],
    EditorView.theme({
      ".cm-content, .cm-gutters": {
        fontSize: prefs.size + "px",
        fontFamily: prefs.font === "System mono" ? "ui-monospace, monospace" : "var(--font-plex-mono), monospace",
      },
    }),
    EditorState.tabSize.of(width),
    indentUnit.of(prefs.indent === "Tab" ? "\t" : " ".repeat(width)),
    prefs.wrap ? EditorView.lineWrapping : [],
    prefs.minimap ? minimap() : [],
  ];
}

export function EditorSettings({ prefs, change, open, setOpen }: {
  prefs: Preferences; change: (next: Preferences) => void;
  open: boolean; setOpen: (open: boolean) => void;
}) {
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="inline-flex h-8 items-center gap-1.5 rounded px-1.5 hover:bg-accent hover:text-foreground"
        title="Editor settings" aria-label="Editor settings">
        <Settings2 size={15} /><span className="hidden sm:block">{prefs.indent}</span>
      </PopoverTrigger>
      <PopoverContent align="end" className="grid max-h-[80dvh] gap-3 overflow-auto text-sm">
        <h3 className="font-semibold">Editor settings</h3>
        {(["theme", "font", "size", "indent"] as const).map(field => (
          <label key={field} className="flex items-center justify-between gap-2">
            {{ theme: "Theme", font: "Font", size: "Font size", indent: "Indentation" }[field]}
            <select className="h-9 w-36 rounded-md border bg-sidebar px-2 text-sm" value={prefs[field]}
              onChange={event => change({ ...prefs, [field]: event.target.value })}>
              {schema.shape[field].options.map(option => (
                <option key={option} value={option}>{option}{field === "size" && " px"}</option>
              ))}
            </select>
          </label>
        ))}
        {(["wrap", "minimap"] as const).map(field => (
          <label key={field} className="flex h-7 items-center justify-between">
            {field === "wrap" ? "Wrap long lines" : "Show minimap"}
            <input type="checkbox" checked={prefs[field]} className="size-4"
              onChange={event => change({ ...prefs, [field]: event.target.checked })} />
          </label>
        ))}
        <button className="justify-self-start text-primary underline" onClick={() => change(defaults)}>Restore defaults</button>
      </PopoverContent>
    </Popover>
  );
}
