"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { readPlayDraft, rememberPlayDraft, clearPlayDraft, guestKey } from "./draft";
import { SaveProject } from "./save-project";
import { Braces, Check, Download, FileCode2, Lightbulb, RefreshCcw, SquareTerminal, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadZip } from "@/features/exchange/archive";
import { DevicePicker, PreviewFrame, responsive } from "@/features/preview/components/preview-frame";
import { playgroundFiles } from "../../../convex/reactStarter";
import { sandboxDocument } from "@/features/playground/sandbox";
import { SourceEditor, Workspace } from "@/features/playground/workspace";
import { lessons, paths, type Lesson } from "./lessons";

const levels = ["log", "info", "debug", "warn", "error", "clear"];
type Log = { level: string; text: string };

function Playground({ reset, scope, lesson, select }: {
  reset: () => void;
  scope: string;
  lesson: Lesson;
  select: (value: Lesson) => void;
}) {
  const starter = lessons[lesson];
  const { challenges } = starter;
  const storageKey = scope + "." + lesson;
  const appName = lesson === "TypeScript" ? "App.tsx" : "App.jsx";
  const router = useRouter();
  const [initial] = useState(() => readPlayDraft(storageKey) ?? { app: starter.app, css: starter.css, key: crypto.randomUUID(), typescript: lesson === "TypeScript" });
  const [files, setFiles] = useState(initial);
  const [stored, setStored] = useState(true);
  const guest = scope === guestKey;
  const [srcDoc, setSrcDoc] = useState("");
  const [device, setDevice] = useState(responsive);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const [error, setError] = useState("");
  const [checks, setChecks] = useState<boolean[]>([]);
  const [step, setStep] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const draft = useMemo(() => sandboxDocument(files.app, files.css, lesson, true), [files, lesson]);
  const count = checks.filter(Boolean).length;
  const solved = count === challenges.length;
  const [title, goal, hint] = challenges[step];

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSrcDoc(draft);
      setError("");
      setLogs([]);
    }, 250);
    return () => clearTimeout(timer);
  }, [draft]);

  useEffect(() => {
    function receive({ source, origin, data }: MessageEvent) {
      if (origin !== "null" || source !== frame.current?.contentWindow) return;
      if (typeof data?.error === "string") setError(data.error.slice(0, 1000));
      if (Array.isArray(data?.logs) && data.logs.length > 0 && data.logs.length <= 101 &&
          data.logs.every((line: Log) => levels.includes(line?.level) && typeof line.text === "string" && line.text.length <= 1000)) {
        setLogs(previous => (data.logs[0].level === "clear" ? data.logs.slice(1) : previous.concat(data.logs)).slice(-100));
      }
      if (Array.isArray(data?.checks) && data.checks.length === challenges.length &&
          data.checks.every((result: unknown) => typeof result === "boolean")) {
        setChecks(data.checks);
        const next = data.checks.indexOf(false);
        if (next >= 0) setStep(next);
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [challenges.length]);

  function transfer() {
    if (!rememberPlayDraft(storageKey, files)) {
      setStored(false);
      toast.error("Storage unavailable. Copy your changes before signing in.");
      return;
    }
    router.push("/play/save/" + files.key);
  }

  return (
    <Workspace title={lesson + " playground"} note={stored ? "Draft stays in this tab" : "Storage blocked · Download ZIP before leaving"}
      action={<div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" aria-label="Download ZIP" title="Download ZIP" onClick={() => {
          try {
            const source = playgroundFiles(files.app, files.css, files.typescript);
            downloadZip("polaris-" + lesson.toLowerCase(), Object.entries(source).map(([path, content]) => ({ path, content })));
          } catch {
            toast.error("Could not create the ZIP. Copy your edits before leaving.");
          }
        }}>
          <Download /> <span className="hidden sm:inline">Download ZIP</span>
        </Button>
        {guest ? <Button size="sm" onClick={transfer} className="bg-[#b7ddff] text-[#0a2148] hover:bg-white">
          Sign in to save
        </Button> : <SaveProject storageKey={storageKey} draft={files} />}
      </div>}>
      <div className="grid min-h-0 flex-1 md:grid-cols-2 lg:grid-cols-[1.08fr_1fr]">
        <Tabs defaultValue={appName} className="h-[52dvh] min-h-80 min-w-0 gap-0 border-white/10 md:h-full md:min-h-0 md:border-r">
          <div className="flex h-12 shrink-0 items-center border-b border-white/10 px-2">
            <TabsList aria-label="Files" className="gap-1 bg-transparent">
              <TabsTrigger value={appName}><FileCode2 className="text-sky-300" />{appName}</TabsTrigger>
              <TabsTrigger value="styles.css"><Braces className="text-indigo-300" />styles.css</TabsTrigger>
            </TabsList>
            <Button size="sm" variant="ghost" className="ml-auto text-slate-300" onClick={() => {
              if ((files.app === starter.app && files.css === starter.css) ||
                  confirm("Discard your changes to both files and reset the playground?")) {
                clearPlayDraft(storageKey, files.key);
                reset();
              }
            }}><RefreshCcw />Reset</Button>
          </div>
          {([[appName, "app"], ["styles.css", "css"]] as const).map(([name, field]) => (
            <TabsContent forceMount value={name} key={name} className="min-h-0 data-[state=inactive]:hidden">
              <SourceEditor name={name} initial={initial[field]} onEdit={text => {
                const next = { ...files, key: crypto.randomUUID(), [field]: text };
                setStored(rememberPlayDraft(storageKey, next));
                setFiles(next);
                setChecks([]);
              }} />
            </TabsContent>
          ))}
        </Tabs>
        <div className="flex min-h-0 min-w-0 flex-col">
          <div className="flex h-12 shrink-0 items-center gap-2 border-y border-white/10 px-3 text-sm font-medium sm:px-5 md:border-t-0">
            <span className={error ? "size-2 rounded-full bg-amber-300" : "size-2 rounded-full bg-emerald-300"} />
            <h2 className="mr-auto max-[360px]:capitalize"><span className="max-[360px]:hidden">Live </span>preview</h2>
            <Button variant="ghost" size="sm" aria-label="Console" title="Console" aria-expanded={consoleOpen}
              className="relative max-lg:size-9 aria-expanded:bg-sky-300/15 aria-expanded:text-sky-200"
              onClick={() => setConsoleOpen(!consoleOpen)}>
              <SquareTerminal /><span className="hidden lg:inline">Console</span>
              {!consoleOpen && logs.length > 0 && <span className="absolute top-0.5 right-0.5 size-2 rounded-full bg-sky-300" />}
            </Button>
            <DevicePicker value={device} onChange={setDevice} />
            <select aria-label="Learning path" value={lesson} onChange={event => {
              if (stored || confirm("Storage is unavailable. Switch paths and discard unsaved changes?")) select(event.target.value as Lesson);
            }}
              className="h-9 rounded-md border border-white/15 bg-[#101b31] px-2 text-sm text-sky-200">
              {paths.map(path => <option key={path}>{path}</option>)}
            </select>
          </div>
          <div className="relative min-h-72 flex-1 md:min-h-36">
            <div className="absolute inset-0">
              <PreviewFrame device={device}>
                {srcDoc && <iframe ref={frame} key={srcDoc} sandbox="allow-scripts" title="React preview"
                  srcDoc={srcDoc} referrerPolicy="no-referrer" className="size-full" />}
              </PreviewFrame>
            </div>
            {error && <p role="alert" className="absolute inset-0 overflow-auto bg-[#0d1626] p-6 font-mono text-sm break-words text-amber-200">
              {appName} · {error}
            </p>}
          </div>
          {consoleOpen && <section aria-label="Playground console" className="border-t border-white/10 bg-[#080f1d] px-4 pb-2">
            <div className="flex items-center justify-between py-1 text-xs text-[#b8c9e3]">
              <h2>Console{logs.length === 100 && " · Last 100 messages"}</h2>
              <Button variant="ghost" size="sm" disabled={!logs.length} onClick={() => setLogs([])}>Clear console</Button>
            </div>
            <div className="flex h-24 flex-col-reverse overflow-auto overscroll-contain font-mono text-xs leading-5"
              role="log" aria-label="Console output" tabIndex={0}>
              {!logs.length ? <p className="my-auto text-[#a5bad6]">Try <code className="text-sky-200">console.log(&quot;Hello&quot;)</code> in {appName}.</p> :
                <ol className="min-h-full shrink-0 divide-y divide-white/10">
                  {logs.map(({ level, text }, i) => <li key={i} className="flex gap-2 py-0.5">
                    <span className={level === "error" ? "text-rose-300" : level === "warn" ? "text-amber-200" : "text-sky-300"}>{level}</span>
                    <span className="min-w-0 wrap-anywhere whitespace-pre-wrap">{text}</span>
                  </li>)}
                </ol>}
            </div>
          </section>}
          <section aria-label="Coding challenges" className="space-y-3 overflow-y-auto border-t border-white/10 bg-[#101b31] p-5 sm:px-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm text-[#b8c9e3]" aria-live="polite">Challenges · {count} of 3 complete</h2>
              <div className="flex items-center">
                {challenges.map(([title], index) => (
                  <button key={title} aria-label={title} title={title} aria-pressed={index === step}
                    onClick={() => setStep(index)}
                    className="rounded p-2.5 text-[#adc4e2] hover:text-white aria-pressed:bg-sky-300/15 aria-pressed:text-sky-200">
                    <Star className={checks[index] ? "size-5 fill-sky-200 text-sky-200" : "size-5"} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-xl font-semibold tracking-tight">{solved ? "All three stars collected!" : title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#b8c9e3]">
                {solved ? "Keep experimenting, or save both files to your workspace." : goal}
              </p>
            </div>
            {!solved && <div className="flex items-start gap-4">
              <Button size="sm" className="bg-[#b7ddff] text-[#0a2148] hover:bg-white" disabled={!!error || draft !== srcDoc}
                onClick={() => frame.current?.contentWindow?.postMessage("check", "*")}>
                <Check />Check code
              </Button>
              <details key={step} className="min-w-0 text-sm text-sky-200">
                <summary className="flex h-8 w-fit cursor-pointer items-center gap-1.5"><Lightbulb size={15} />Hint</summary>
                <code className="block break-words text-slate-200">{hint}</code>
              </details>
            </div>}
            {checks[step] === false && <p role="status" className="text-sm text-amber-200">This challenge still needs a change. Try the hint.</p>}
          </section>
        </div>
      </div>
    </Workspace>
  );
}

export default function PlaySession({ storageKey }: { storageKey: string }) {
  const [session, setSession] = useState(0);
  const [lesson, setLesson] = useState<Lesson>(() => {
    try { return paths.find(path => path === sessionStorage.getItem(storageKey + ".path")) ?? "React"; }
    catch { return "React"; }
  });

  function select(path: Lesson) {
    try { sessionStorage.setItem(storageKey + ".path", path); }
    catch { /* Navigation still works in private browsing. */ }
    setLesson(path);
  }

  return <Playground key={lesson + session} scope={storageKey} lesson={lesson} select={select} reset={() => setSession(session + 1)} />;
}
