"use client";

import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const tasks = [
  [
    "Collect your first star",
    "Open the playground and find “Hello, React!” in App.jsx. Replace just the greeting with your name.",
    "Watch the heading change in Live preview, then choose Check code. Your first star should light up.",
    "Make each click add two stars, then add a Reset button. Use Hint if you get stuck. Choose Sign in to save before closing this tab.",
  ],
  [
    "Switch learning paths and keep your edits",
    "Use Learning path beside Live preview to try React, JavaScript, TypeScript or Tailwind. Each path keeps its own draft through refreshes in this tab when storage is available.",
    "Use Check code to test each exercise. Reset restores both files for this path.",
    "To keep a local copy, choose Download ZIP. Extract the folder, then run npm install and npm run dev in it.",
    "For a private workspace project choose Sign in to save. Stay in this tab, review both files and choose Save as project. Already signed in? Choose Save as project directly.",
  ],
  [
    "Debug a lesson and test a phone layout",
    "In the React playground, insert console.log({ stars }) just below the useState line. Open Console beside Live preview and collect a star to see the new count.",
    "Choose Clear console to remove the messages. Editing either file also clears the previous run.",
    "In the playground or project preview, open Viewport. Choose Mobile or enter a width and height in pixels, then choose Apply.",
    "Choose Rotate to swap width and height without resetting the app. Choose Responsive to fill the pane again.",
  ],
  [
    "Start a saved project",
    "Sign in to explore the workspace tour and switch between list and grid views. Open React starter or choose New project, name it, pick React + Vite and choose Create project.",
    "Edit App.jsx and wait for Saved.",
    "Choose Split to see code and preview together. In narrow windows, switch between Code and Preview.",
  ],
  [
    "Resume a session and customize the editor",
    "Reopen the same project in this browser to return to your tabs and cursor positions. Drag a tab to reorder it or use the breadcrumbs to browse folders.",
    "Press F1 or Ctrl/⌘ + Shift + P for the command palette. With a text file open, choose Editor settings to adjust theme, font, indentation, line wrapping and the minimap.",
    "Choose Enter focus mode to concentrate on code. Press Esc to leave it.",
  ],
  [
    "Recover an unsaved draft",
    "Open Tools → Storage to see local usage and drafts for the current project. Choose a draft’s path to open it.",
    "Reopen the file in the same browser. If you see Recovered draft or Save failed, use Download file to keep a copy before trying Save draft.",
    "If you see Conflict, someone saved a newer version. Choose Discard draft to load it, or Replace shared version to save your draft over it.",
  ],
  [
    "Run a preview and install packages",
    "Open Polaris in its own tab in desktop Chrome or Edge. For imported or shared projects, review the code and package scripts before choosing Run preview.",
    "By default Polaris runs npm install and npm run dev. Check Logs if startup fails. Owners can change commands in Preview settings.",
    "Try the Mobile viewport to check a narrow layout. Owners can use Packages to save dependencies in package.json.",
  ],
  [
    "Save changes from the shell",
    "Before restarting, open Shell → Review changes. Compare new or edited text files with the saved project. Check for secrets.",
    "Select the files to keep, then choose Save selected. Resolve any unsaved editor drafts first. If the files change, refresh the review.",
    "Shell deletions, hidden paths and common build outputs stay out of the project. Restarting drops unsaved shell changes.",
  ],
  [
    "Find a line and replace across files",
    "Select a file location in Logs to jump to an error. In Tools → Search, enter a path or text. Select any match to jump to it.",
    "Choose Replace, enter the replacement and select Preview changes. A blank replacement removes the matched text.",
    "Review all files and uncheck any to skip. Apply to update all matches in the selected files. Resolve local drafts before replacing text in those files.",
  ],
  [
    "Restore an earlier file or project",
    "In Tools, open History and compare a saved version with the current file. Resolve any unsaved draft before choosing Restore version.",
    "To save an entire project you own, wait for Saved. Open History → Project checkpoints, name it and choose Save checkpoint. Restore as copy opens a private project without changing the original.",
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
    "Visitors can choose Sign in to remix, then Remix privately to copy the published files. Review scripts before choosing Run preview.",
    "Use Revoke link to stop future access. You can then publish a new snapshot. People can keep copies they already saved.",
  ],
  [
    "Invite another editor",
    "As the owner, open Tools → Access → Create invitation. Choose Copy invitation and send it privately. The first new person to accept can read, edit, delete and restore files.",
    "The link expires after 24 hours. Choose Revoke invitation to cancel an unused link. You can also invite a collaborator directly by Clerk ID.",
    "Open the same file to see each other’s cursors. To remove access, choose Revoke next to the editor’s ID.",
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
