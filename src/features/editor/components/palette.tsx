import { useEffect, useState } from "react";
import { SquareTerminal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Id } from "../../../../convex/_generated/dataModel";
import { useEditor } from "../hooks/use-editor";

const tools = {
  Search: "Search and replace across files", History: "History and checkpoints",
  Access: "Invite and manage access", Trash: "Restore from trash", Storage: "Device storage and drafts",
};
const commands = [
  "Editor settings", "Save file", "Download file", "Find in file", "Go to line", "Next problem",
  "Open problems", "Undo", "Redo", "Fold all", "Unfold all",
] as const;
export type EditorCommand = typeof commands[number];

export function Palette({ projectId, compact, focused, select, toggleFiles, toggleFocus }: {
  projectId: Id<"projects">; compact: boolean; focused: boolean; select: (name: string) => void;
  toggleFiles: () => void; toggleFocus: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { activeTabId, closeTab, closeAllTabs } = useEditor(projectId);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey) return;
      if (event.key !== "F1" && !(event.shiftKey && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "p")) return;
      event.preventDefault();
      setOpen(true);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  function action(label: string, run: () => void, shortcut?: string) {
    return <CommandItem key={label} className="cursor-pointer py-2" onSelect={() => {
      setOpen(false);
      requestAnimationFrame(run);
    }}>{label}{shortcut && <CommandShortcut>{shortcut}</CommandShortcut>}</CommandItem>;
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" className="max-sm:size-8" aria-label="Command palette"
          title="Command palette (F1)" aria-keyshortcuts="F1 Control+Shift+P Meta+Shift+P">
          <SquareTerminal /><span className="hidden sm:inline">Commands</span>
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="overflow-hidden p-0">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command label="Commands" className="**:data-[slot=command-input-wrapper]:h-12">
          <CommandInput placeholder="Find a command…" className="pr-8" />
          <CommandList className="max-h-[60dvh]">
            <CommandEmpty>No commands match.</CommandEmpty>
            <CommandGroup heading="Workspace">
              {action(focused ? "Exit focus mode" : "Enter focus mode", toggleFocus)}
              {action("Toggle files", toggleFiles, "Ctrl/⌘ B")}
              {Object.entries(tools).map(([tab, label]) => action(label, () =>
                window.dispatchEvent(new CustomEvent("polaris:tool", { detail: { projectId, tab } }))))}
              {action("Code view", () => select("Code"), "Alt 1")}
              {!compact && action("Split view", () => select("Split"), "Alt 2")}
              {action("Preview view", () => select("Preview"), "Alt 3")}
            </CommandGroup>
            {activeTabId && <CommandGroup heading="Editor">
              {commands.map(command => action(command, () => {
                window.dispatchEvent(new Event("polaris:open-file"));
                const event = new CustomEvent("polaris:editor", { detail: { projectId, command }, cancelable: true });
                if (window.dispatchEvent(event)) toast.info("Open a text file to use this command.");
              }))}
              {action("Close active tab", () => closeTab(activeTabId))}
              {action("Close all tabs", closeAllTabs)}
            </CommandGroup>}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
