import { ContrastControl } from "@/components/contrast";
import Image from "next/image";
import Link from "next/link";
import { Keyboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Tasks } from "./tasks";

export const metadata = {
  title: "Workspace guide | Polaris",
  description: "Try a coding challenge, keep your edits and share a project.",
};

const shortcuts = {
  "Project list": [
    ["Find a project", "Ctrl + K"],
    ["New project", "Ctrl + J"],
    ["Import from GitHub (Pro)", "Ctrl + I"],
  ],
  "Inside a project": [
    ["Command palette", "F1"],
    ["Search and replace", "Ctrl + Shift + F"],
    ["Move a focused tab", "Alt + ← / →"],
    ["Rename a file in the explorer", "F2"],
    ["Exit focus mode", "Esc"],
    ["Find in open file", "Ctrl + F"],
    ["Save open file", "Ctrl + S"],
    ["Toggle files", "Ctrl + B"],
    ["Code", "Alt + 1"],
    ["Split on wide screens", "Alt + 2"],
    ["Preview", "Alt + 3"],
  ],
};

export default function GuidePage() {
  return (
    <main className="min-h-dvh bg-[#080f1d] font-sans text-[#f6f9ff] [color-scheme:dark]">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 py-5">
          <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Image src="/logo.svg" alt="" width={28} height={28} /> Polaris
          </Link>
          <nav aria-label="Guide" className="flex gap-4 text-sm text-[#b8dcff]">
            <a className="hover:underline" href="#shortcuts">Shortcuts</a>
            <a className="hover:underline" href="#changelog">Changelog</a>
          </nav>
        </header>

        <div className="grid items-start gap-9 py-9 sm:py-12 lg:grid-cols-[1fr_21rem] lg:gap-14">
          <section aria-labelledby="title">
            <h1 id="title" className="text-3xl font-semibold tracking-tight sm:text-4xl">Workspace guide</h1>
            <p className="mt-3 max-w-md leading-relaxed text-[#b8c9e3]">
              Start with a coding challenge. Save it as a project, invite an editor or share a copy that others can remix.
            </p>
            <div className="my-6 flex flex-wrap gap-3">
              <Button size="lg" asChild className="bg-[#b7ddff] text-[#0a2148] hover:bg-white">
                <Link href="/play" data-feature="playground">Try the playground</Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="border-white/20 bg-transparent hover:bg-white/10 hover:text-white">
                <Link href="/">Open workspace</Link>
              </Button>
            </div>
            <Tasks />
          </section>

          <aside className="space-y-8 text-sm leading-relaxed text-[#b8c9e3]">
            <ContrastControl />
            <section id="shortcuts" tabIndex={-1} className="scroll-mt-5 rounded-xl border border-white/10 bg-[#101b31] p-4 sm:p-5">
              <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
                <Keyboard aria-hidden size={20} /> Keyboard shortcuts
              </h2>
              <p className="mt-2">On Mac, use ⌘ for Ctrl and Option for Alt.</p>
              {Object.entries(shortcuts).map(([context, bindings]) => (
                <div key={context} className="mt-4">
                  <h3 className="font-medium text-white">{context}</h3>
                  <dl className="divide-y divide-white/10">
                    {bindings.map(([action, keys]) => (
                      <div key={action} className="flex items-center justify-between gap-2 py-2">
                        <dt>{action}</dt>
                        <dd><Kbd className="h-6 bg-[#1d314b] px-2 font-mono whitespace-nowrap text-[#b8dcff]">{keys}</Kbd></dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </section>
            <section id="changelog" tabIndex={-1} className="scroll-mt-5">
              <h2 className="text-lg font-semibold tracking-tight text-white">Changelog</h2>
              <time dateTime="2026-12-20" className="mt-1 block text-[#b8dcff]">20 December 2026</time>
              <p className="mt-2">Choose from four learning paths and take your draft through sign-in. In a project, press F1 for commands, preview replacements across files and save selected shell changes. Owners can create checkpoints and invite editors with a one-time link.</p>
            </section>
          </aside>
        </div>

        <footer className="flex flex-wrap justify-between gap-5 border-t border-white/15 py-6 text-sm leading-relaxed text-[#b8c9e3]">
          <p className="max-w-2xl">
            Polaris counts the first click on selected features per page load. These counts exclude code and project IDs.
            Enable Do Not Track (DNT) or Global Privacy Control (GPC) to opt out.
          </p>
          <nav aria-label="GitHub" className="flex gap-5 text-[#b8dcff] underline underline-offset-4">
            <a href="https://github.com/Ansh-699/polaris#readme">Docs</a>
            <a href="https://github.com/Ansh-699/polaris/issues/new">Feedback</a>
          </nav>
        </footer>
      </div>
    </main>
  );
}
