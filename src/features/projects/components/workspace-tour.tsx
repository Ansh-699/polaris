"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ArrowRight, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@clerk/nextjs";
import { useProjects } from "../hooks/use-projects";

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  return () => window.removeEventListener("storage", refresh);
}

export function useWorkspaceFlag(name: string) {
  const { userId } = useAuth();
  const key = "polaris." + name + "." + userId;
  const [session, setSession] = useState<{ key: string; value: boolean }>();
  const saved = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key) === "true"; } catch { return false; }
  }, () => false);
  return [session?.key === key ? session.value : saved, (value: boolean) => {
    try {
      localStorage.setItem(key, String(value));
      window.dispatchEvent(new StorageEvent("storage", { key }));
    } catch { setSession({ key, value }); }
  }] as const;
}

export function WorkspaceTour() {
  const [hidden, hide] = useWorkspaceFlag("tour");
  const [step, setStep] = useState(0);
  const starter = useProjects()?.find(p => p.starter);
  const steps = [
    ["Start with a small edit", "Change the heading in App.jsx. The preview updates as you save.", starter ? "Open starter" : "Try playground", starter ? "/projects/" + starter._id : "/play"],
    ["Find your way around", "Press F1 in the editor for commands. Search all files with Ctrl or ⌘ + Shift + F.", "See shortcuts", "/guide#shortcuts"],
    ["Invite an editor or share a copy", "Use Tools → Access to work together. Share → Link publishes only the files you select.", "Read the guide", "/guide"],
  ];
  const [title, text, action, url] = steps[step];
  if (hidden) return <button className="mb-2 inline-flex min-h-9 items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
    onClick={() => { setStep(0); hide(false); }}><Compass size={15} />Workspace tour</button>;
  return <section aria-label="Workspace tour" className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-sky-300/20 bg-[#101e36] px-5 py-4 text-sm text-white">
    <div className="min-w-52 flex-1 space-y-1" aria-live="polite">
      <h2 className="font-semibold"><span className="mr-3 font-mono text-xs text-sky-200">{step + 1}/3</span>{title}</h2>
      <p className="leading-relaxed text-[#bfd1eb]">{text}</p>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <Link className="inline-flex min-h-10 items-center gap-1 font-medium text-sky-200 hover:underline" href={url}>{action}<ArrowRight size={15} /></Link>
      <Button size="sm" className="bg-sky-200 text-[#0a2148] hover:bg-white" onClick={() => step === 2 ? hide(true) : setStep(step + 1)}>
        {step === 2 ? "Finish" : "Next"}
      </Button>
      <button className="min-h-10 px-2 text-xs text-[#bfd1eb] hover:text-white" onClick={() => hide(true)}>Skip tour</button>
    </div>
  </section>;
}
