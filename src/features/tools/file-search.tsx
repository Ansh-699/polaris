import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { File } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { useFiles } from "@/features/projects/hooks/use-files";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { readDraft, replacements, searchFiles } from "./search";

type Props = {
  projectId: Id<"projects">;
  input: React.Ref<HTMLInputElement>;
  close: () => void;
  initialQuery?: string;
};

export function FileSearch({ projectId, input, close, initialQuery = "" }: Props) {
  const files = useFiles(projectId);
  const { userId } = useAuth();
  const save = useMutation(api.files.replaceFiles);
  const [query, setQuery] = useState(initialQuery);
  const [matchCase, setMatchCase] = useState(false);
  const [limit, setLimit] = useState(100);
  const [replace, setReplace] = useState(false);
  const [replacement, setReplacement] = useState("");
  const [preview, setPreview] = useState<ReturnType<typeof replacements>>();
  const [selected, setSelected] = useState<Id<"files">[]>([]);
  const [busy, setBusy] = useState(false);
  const results = searchFiles(files ?? [], query, userId, matchCase, limit);
  const hits = results.reduce((sum, file) => sum + file.count, 0);

  function jump(path: string, line?: number, column?: number, length?: number) {
    close();
    window.dispatchEvent(new CustomEvent("polaris:location", { detail: { projectId, path, line, column, length } }));
  }

  function review() {
    try {
      const changes = replacements(results, query, replacement, matchCase);
      if (!changes.length) return toast.info("No saved files would change. Resolve drafts before replacing.");
      setPreview(changes);
      setSelected(changes.map(file => file.id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t preview these changes.");
    }
  }

  async function apply() {
    if (!preview || !userId) return;
    const changes = preview.filter(file => selected.includes(file.id));
    if (changes.some(file => {
      const draft = readDraft(userId, file.id);
      return draft !== undefined && draft !== file.content;
    })) return toast.error("A local draft changed. Review the files again.");
    setBusy(true);
    try {
      await save({ projectId, changes: changes.map(({ id, next, expectedRevision }) => ({ id, content: next, expectedRevision })) });
      toast.success("Changes saved. Previous versions are in History.");
      setPreview(undefined);
    } catch (error) {
      toast.error(error instanceof ConvexError ? String(error.data) : "No changes applied. Check your connection and review again.");
    } finally {
      setBusy(false);
    }
  }

  if (preview) return (
    <div className="grid min-w-0 gap-3 p-4">
      <h3 className="font-medium">Review replacements</h3>
      <p className="break-words text-xs text-muted-foreground">
        Replace <code className="text-amber-200">{query}</code> with <code className="text-emerald-200">{replacement || "(empty)"}</code>.
        Files with local drafts are excluded.
      </p>
      <div className="max-h-[50dvh] divide-y overflow-auto rounded-md border">
        {preview.map(file => (
          <div key={file.id} className="p-3">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={selected.includes(file.id)} disabled={busy}
                onChange={event => setSelected(event.target.checked ? [...selected, file.id] : selected.filter(id => file.id !== id))} />
              <span className="truncate">{file.path}</span>
              <span className="ml-auto text-xs text-muted-foreground">×{file.count}</span>
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {[file.content, file.next].map((text, i) => (
                <div key={i} className="min-w-0 rounded bg-background p-2 text-xs">
                  <span className={i ? "text-emerald-200" : "text-amber-200"}>{i ? "After" : "Before"}</span>
                  <pre tabIndex={0} className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere]">{text || "Empty file"}</pre>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => setPreview(undefined)}>Back to search</Button>
        <Button size="sm" disabled={busy || !selected.length} onClick={apply}>
          {busy ? "Saving…" : "Apply to " + selected.length + (selected.length === 1 ? " file" : " files")}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-w-0">
      <Command shouldFilter={false} label="Search project files" className="bg-background **:data-[slot=command-input-wrapper]:h-12">
        <CommandInput ref={input} value={query} onValueChange={value => { setLimit(100); setQuery(value); }}
          placeholder="Search file paths and code…" />
        <CommandList className="max-h-[45dvh] p-1">
          <CommandEmpty>{!files ? "Loading files…" : query ? "No matching files." : "Add a file to start searching."}</CommandEmpty>
          {results.map(({ id, path, hits, count, unsaved }) => {
            const label = <span className="flex min-w-0 items-center gap-2">
              <File className="size-4 shrink-0 text-primary" /><span className="truncate" title={path}>{path}</span>
              {unsaved && <span className="text-xs text-amber-300">Draft</span>}
            </span>;
            return hits.length ? (
              <CommandGroup key={id} heading={label}>
                {hits.map(({ line, column, match, before, after }) => (
                  <CommandItem key={line + ":" + column} value={[id, line, column].join(":")}
                    className="cursor-pointer py-2 font-mono text-xs" onSelect={() => jump(path, line, column, match.length)}>
                    <span className="min-w-12 text-right text-muted-foreground">{line}:{column}</span>
                    <span className="truncate whitespace-pre">{before}<mark className="bg-primary/20 text-primary">{match}</mark>{after}</span>
                  </CommandItem>
                ))}
                {count > hits.length && <CommandItem value={id + "-more"} className="cursor-pointer text-primary"
                  onSelect={() => setLimit(limit + 100)}>Show more ({count - hits.length} remaining)</CommandItem>}
              </CommandGroup>
            ) : <CommandItem key={id} value={id} className="cursor-pointer px-3 py-2.5" onSelect={() => jump(path)}>{label}</CommandItem>;
          })}
        </CommandList>
      </Command>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t bg-sidebar px-3 py-2 text-xs">
        <span role="status" className="mr-auto">{hits} {hits === 1 ? "match" : "matches"} · {results.length} {results.length === 1 ? "file" : "files"}</span>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={matchCase}
          onChange={event => setMatchCase(event.target.checked)} />Match case</label>
        <Button variant="outline" size="sm" aria-expanded={replace} onClick={() => setReplace(!replace)}>Replace</Button>
      </div>
      {replace && <form className="flex flex-wrap gap-2 border-t p-3" onSubmit={event => { event.preventDefault(); review(); }}>
        <Input aria-label="Replace with" placeholder="Replace with… (blank deletes matches)" className="min-w-44 flex-1"
          value={replacement} onChange={event => setReplacement(event.target.value)} />
        <Button type="submit" disabled={!hits || !userId}>Preview changes</Button>
      </form>}
    </div>
  );
}
