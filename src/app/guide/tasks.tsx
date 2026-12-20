"use client";

import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const tasks = [
  [
    "Collect your first star",
    "Open the playground and find “Hello, React!” in App.jsx. Replace just the greeting with your name.",
    "Watch the heading change in Live preview, then choose Check code. Your first star should light up.",
    "Make each click add two stars, then add a Reset button. Use Hint if you get stuck. Copy your edits before leaving or refreshing the playground.",
  ],
  [
    "Start a saved project",
    "Sign in and open React starter. For a fresh project, choose New project, enter a name, pick React + Vite and choose Create project.",
    "Edit App.jsx and wait for Saved. To keep your playground changes, copy App.jsx and styles.css into the project.",
    "Choose Split to see code and preview together. In narrow windows, switch between Code and Preview.",
  ],
  [
    "Recover an unsaved draft",
    "Reopen the file in the same browser. If you see Recovered draft or Save failed, use Download file to keep a copy before trying Save draft.",
    "If you see Conflict, someone saved a newer version. Choose Discard draft to load it, or Replace shared version to save your draft over it.",
  ],
  [
    "Run a preview and install packages",
    "Open Polaris in its own tab in desktop Chrome or Edge. For imported or shared projects, review the code and package scripts before choosing Run preview.",
    "By default Polaris runs npm install and npm run dev. Check Logs if startup fails. Owners can change commands in Preview settings.",
    "Try the Mobile viewport to check a narrow layout. Shell edits last until restart. Owners can use Packages to save dependencies in package.json.",
  ],
  [
    "Find a file or restore an earlier version",
    "Open Tools and search for a path or a line of code. Choose a result to open the file.",
    "In Tools, open History and compare a saved version with the current file. Resolve any unsaved draft before choosing Restore version.",
    "For a deleted file, open Trash in Tools. To restore a whole project, use Trash on the workspace page.",
  ],
  [
    "Import or download a ZIP",
    "In the workspace, choose Import ZIP. Use an unencrypted archive up to 1 MB, with at most 500 entries and 750 KB unpacked.",
    "Review the files and choose Import project. ZIP transfers and snapshots each allow up to 200 text files and 750 KB including paths and formatting.",
    "To save a local copy, open a project you own, choose Share, then ZIP. Review the selection and choose Download ZIP. Binaries and some private paths are skipped.",
  ],
  [
    "Publish a read-only snapshot",
    "Wait for Saved. As the owner, open Share and select Link. Check the name and selected files for secrets. To let visitors run a preview, include a root package.json with a dev script and the files it needs.",
    "Choose Publish link, then Copy link. Anyone with the link can read the project name and selected saved files. Later edits stay private.",
    "Use Revoke link to stop future access. You can then publish a new snapshot. People can keep copies they already saved.",
  ],
  [
    "Invite another editor",
    "Ask your collaborator to open Tools, then Access in a project and use Copy ID to share their Clerk ID with you.",
    "As the project owner, open Access, paste their ID and choose Invite. They can immediately read, edit, delete and restore files.",
    "Choose Revoke next to their ID to remove access.",
  ],
  [
    "Deploy a public GitHub repository",
    "Push your changes to a public GitHub repository. Open Share in a project you own, choose Deploy and paste the repository URL.",
    "Confirm you have permission to deploy it. Choose Deploy to Vercel and review the settings there. Vercel builds from the repository.",
  ],
];

export function Tasks() {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const words = term.split(/\s+/);
  const matches = tasks.filter(task => {
    const text = task.join(" ").toLowerCase();
    return words.every(word => text.includes(word));
  });

  return (
    <>
      <div className="relative mb-3">
        <Search size={18} aria-hidden className="absolute top-3 left-3 text-[#a5bad6]" />
        <Input type="search" aria-label="Search tasks" placeholder="Search tasks, files, ZIP…" value={query}
          onChange={event => setQuery(event.target.value)}
          className="h-11 border-white/20 pl-10 placeholder:text-[#a5bad6]" />
      </div>
      <p role="status" className={matches.length ? "sr-only" : "py-4 text-[#b8c9e3]"}>
        {matches.length ? `${matches.length} matching tasks` : "No matching tasks. Try “preview” or “share”."}
      </p>
      <div className="divide-y divide-white/10">
        {tasks.map((task, index) => (
          <details key={task[0]} hidden={!matches.includes(task)} open={!!term || index === 0} className="group">
            <summary className="flex cursor-pointer items-center justify-between gap-3 py-4 font-medium hover:text-[#b8dcff] group-open:text-[#b8dcff]">
              {task[0]}<ChevronDown size={18} aria-hidden className="shrink-0 group-open:rotate-180" />
            </summary>
            <ol className="space-y-2 pb-5 text-sm leading-6 text-[#b8c9e3]">
              {task.slice(1).map(step => (
                <li key={step}>
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" className="peer mt-1 size-4 shrink-0 accent-[#b8dcff]" />
                    <span className="peer-checked:line-through">{step}</span>
                  </label>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </div>
    </>
  );
}
