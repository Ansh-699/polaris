// This bundle runs only inside the opaque, script-only preview frame.
import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { transform } from "sucrase";

function report(error: unknown) {
  parent.postMessage({ error: error instanceof Error ? error.message : String(error) }, "*");
}

function load(name: string) {
  if (name === "react") return React;
  if (name === "./styles.css") return {};
  throw new Error(`Cannot import "${name}". The playground includes React and styles.css.`);
}

function check(app: React.ReactElement, lesson: string, source: string) {
  // Exercise a separate copy so checks never change the visible counter.
  const probe = document.createElement("div");
  const root = createRoot(probe, { onUncaughtError: report });
  try {
    flushSync(() => root.render(app));
    if (lesson === "JavaScript") {
      const names = [...probe.querySelectorAll("li")].map(item => item.textContent?.trim() ?? "");
      const sorted = names.map(name => name.toUpperCase()).sort();
      const filtered = sorted.join() === "POLARIS,RIGEL,VEGA";
      parent.postMessage({ checks: [
        filtered,
        filtered && names.every(name => name === name.toUpperCase()),
        filtered && names.map(name => name.toUpperCase()).join() === sorted.join(),
      ] }, "*");
      return;
    }
    if (lesson === "TypeScript") {
      const result = Number(probe.querySelector("output")?.textContent);
      parent.postMessage({ checks: [
        /function\s+hours\s*\([^)]*\)\s*:\s*number\b/.test(source),
        /\.distance\s*\/\s*\w+\.speed/.test(source) && (result === 4 || result === 6),
        /\bdelay\s*:\s*number\b/.test(source) && /\.delay\b/.test(source) && result === 6,
      ] }, "*");
      return;
    }
    if (lesson === "Tailwind") {
      const article = probe.querySelector("article");
      const checks = [["grid", "gap-4"], ["p-4", "rounded-lg"], ["bg-sky-200", "text-slate-950"]]
        .map(names => names.every(name => article?.classList.contains(name)));
      parent.postMessage({ checks }, "*");
      return;
    }
    const heading = probe.querySelector("h1")?.textContent?.trim();
    const buttons = [...probe.querySelectorAll("button")];
    const reset = buttons.find(button => /reset/i.test(button.textContent ?? ""));
    const collect = buttons.find(button => button !== reset);
    const stars = () => Number(collect?.textContent?.match(/\d+\s*$/)?.[0]);
    const start = stars();
    flushSync(() => collect?.click());
    const first = stars();
    flushSync(() => collect?.click());
    const second = stars();
    flushSync(() => reset?.click());
    parent.postMessage({ checks: [
      !!heading && heading !== "Hello, React!",
      start === 0 && first === 2 && second === 4,
      !!reset && second > 0 && stars() === 0,
    ] }, "*");
  } finally {
    root.unmount();
  }
}

window.addEventListener("error", event => report(event.message));
window.addEventListener("unhandledrejection", event => report(event.reason));
try {
  const { app, css, lesson } = JSON.parse(document.getElementById("files")!.textContent!);
  document.querySelector("style")!.textContent = css;
  const { code } = transform(app, { transforms: lesson === "TypeScript" ? ["typescript", "jsx", "imports"] : ["jsx", "imports"], production: true });
  const exports: { default?: React.ComponentType } = {};
  new Function("require", "exports", "React", code)(load, exports, React);
  if (!exports.default) throw new Error("Export your App component as the default export.");
  const element = React.createElement(exports.default);
  const root = createRoot(document.getElementById("root")!, { onUncaughtError: report });
  flushSync(() => root.render(element));
  window.addEventListener("message", event => {
    if (event.source === parent && event.data === "check") check(element, lesson, app);
  });
} catch (error) {
  report(error);
}
