"use client";

import { useEffect, useRef, useState } from "react";
import type { WebContainer } from "@webcontainer/api";
import { Loader2, Search, X } from "lucide-react";
import { useMutation } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { packageChange, parseManifest, searchResults, type Dependency } from "../utils/packages";

interface Props {
  container: WebContainer;
  manifest: Doc<"files">;
  installing: boolean;
  log: (chunk: string) => void;
}

export function PackageManager({ container, manifest, installing, log }: Props) {
  const save = useMutation(api.files.updateFile);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Dependency[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [changing, setChanging] = useState("");
  const [message, setMessage] = useState("");
  const request = useRef<AbortController | null>(null);
  const disposed = useRef(false);
  useEffect(() => {
    disposed.current = false;
    return () => {
      disposed.current = true;
      request.current?.abort();
    };
  }, []);

  const data = parseManifest(manifest.content ?? "");
  if (!data) return <p className="p-3 text-xs text-muted-foreground">Fix the JSON in package.json to manage packages.</p>;
  const installed = { ...data.dependencies, ...data.devDependencies };
  const rows = results ?? Object.entries(installed).map(([name, version]) => ({ name, version }));

  async function search() {
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    setSearching(true);
    setMessage("");
    try {
      const params = new URLSearchParams({ text: query.trim(), size: "12" });
      const response = await fetch(`https://registry.npmjs.org/-/v1/search?${params}`, {
        credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const matches = searchResults(await response.json());
      if (!controller.signal.aborted) setResults(matches);
    } catch {
      if (!controller.signal.aborted) setMessage("Could not search npm. Check your connection and try again.");
    } finally {
      if (!controller.signal.aborted) setSearching(false);
    }
  }

  async function change(pkg: Dependency, remove: boolean) {
    if (!data || changing || installing) return;
    setChanging(pkg.name);
    const action = remove ? "Removing" : "Installing";
    setMessage(`${action} ${pkg.name}…`);
    try {
      const { args, content } = packageChange(data, pkg, remove);
      log(`\r\n$ npm ${args.join(" ")}\r\n`);
      const process = await container.spawn("npm", args);
      await process.output.pipeTo(new WritableStream({ write: log }));
      if (await process.exit !== 0) throw new Error();
      if (disposed.current) return;
      try {
        await save({ id: manifest._id, content, expectedRevision: manifest.revision ?? 0 });
        setMessage(`${remove ? "Removed" : "Installed"} ${pkg.name}. Saved package.json.`);
      } catch {
        setMessage("Could not save package.json. Restart the preview to reload the latest files before retrying.");
      }
    } catch {
      setMessage(`${action} ${pkg.name} failed. Check Logs for details.`);
    } finally {
      setChanging("");
    }
  }

  return (
    <div className="flex h-full flex-col gap-1.5 p-2 text-xs">
      <form
        className="flex gap-1"
        onSubmit={event => {
          event.preventDefault();
          if (query.trim() && !searching) void search();
        }}
      >
        <Input
          type="search" aria-label="Search npm" placeholder="Search npm" value={query} maxLength={214}
          className="h-8 min-w-0 flex-1 font-mono md:text-xs"
          onChange={event => {
            request.current?.abort();
            setSearching(false);
            setQuery(event.target.value);
            setResults(null);
            if (!changing) setMessage("");
          }}
        />
        <Button type="submit" size="icon-sm" variant="outline" aria-label="Search packages"
          disabled={!query.trim() || searching || !!changing}>
          {searching ? <Loader2 className="motion-safe:animate-spin" /> : <Search />}
        </Button>
        {results && (
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Show installed packages"
            title="Show installed packages" onClick={() => { setQuery(""); setResults(null); setMessage(""); }}>
            <X />
          </Button>
        )}
      </form>
      <p role="status" className="text-muted-foreground">
        {message || (results ? `${rows.length} results from npm` : `${rows.length} packages in package.json`)}
      </p>
      <ul className="min-h-0 flex-1 divide-y overflow-auto">
        {rows.map(pkg => {
          const exists = Object.hasOwn(installed, pkg.name);
          return (
            <li key={pkg.name} className="flex items-center gap-2 py-1">
              <span className="min-w-0 flex-1 truncate font-mono" title={pkg.name}>{pkg.name}</span>
              <span className="max-w-[28%] truncate font-mono text-muted-foreground">{exists ? installed[pkg.name] : pkg.version}</span>
              <Button
                size="sm" variant={exists ? "ghost" : "outline"}
                disabled={installing || !!changing || (exists && !!results)}
                className="h-7 text-xs" onClick={() => change(pkg, exists)}
              >
                {changing === pkg.name && <Loader2 className="size-3 motion-safe:animate-spin" />}
                {exists ? (results ? "Installed" : "Remove") : "Install"}
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
