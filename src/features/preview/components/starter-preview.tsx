import { useEffect, useRef, useState } from "react";
import { sandboxDocument } from "@/features/playground/sandbox";
import { PreviewFrame, type Viewport } from "./preview-frame";
import { reactStarter } from "../../../../convex/reactStarter";
import type { Doc } from "../../../../convex/_generated/dataModel";

// Only the bundled React entry point can run before the package manager finishes.
export function starterDocument(files: Doc<"files">[] | undefined) {
  const root = new Map(files?.filter(f => !f.parentId && !f.storageId).map(f => [f.name, f.content]));
  if (root.get("index.html") !== reactStarter["index.html"] ||
    root.get("package.json") !== reactStarter["package.json"]) return;
  const typescript = root.get("main.jsx") === reactStarter["main.jsx"].replace("./App.jsx", "./App.tsx");
  if (!typescript && root.get("main.jsx") !== reactStarter["main.jsx"]) return;
  const app = root.get(typescript ? "App.tsx" : "App.jsx");
  const css = root.get("styles.css");
  if (app && css !== undefined) return sandboxDocument(app, css, typescript ? "TypeScript" : "React");
}

export function StarterPreview({ source, device }: { source: string; device: Viewport }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    function report(event: MessageEvent) {
      if (event.origin === "null" && event.source === frame.current?.contentWindow && typeof event.data?.error === "string") {
        setError(event.data.error.slice(0, 350));
      }
    }
    window.addEventListener("message", report);
    return () => window.removeEventListener("message", report);
  }, []);
  return <div className="relative min-h-0 flex-1">
    <PreviewFrame device={device}>
      <iframe ref={frame} title="Starter preview" sandbox="allow-scripts" srcDoc={source} referrerPolicy="no-referrer" className="size-full" />
    </PreviewFrame>
    {error && <div className="absolute inset-0 overflow-auto bg-sidebar p-5 text-sm">
      <p>Quick preview supports React and styles.css. The full preview starts with the dev server.</p>
      <pre className="mt-3 break-words whitespace-pre-wrap">{error}</pre>
    </div>}
  </div>;
}
