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

function check(app: React.ReactElement) {
  // Exercise a separate copy so checks never change the visible counter.
  const probe = document.createElement("div");
  const root = createRoot(probe, { onUncaughtError: report });
  try {
    flushSync(() => root.render(app));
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
  const { app, css } = JSON.parse(document.getElementById("files")!.textContent!);
  document.querySelector("style")!.textContent = css;
  const { code } = transform(app, { transforms: ["jsx", "imports"], production: true });
  const exports: { default?: React.ComponentType } = {};
  new Function("require", "exports", "React", code)(load, exports, React);
  if (!exports.default) throw new Error("Export your App component as the default export.");
  const element = React.createElement(exports.default);
  const root = createRoot(document.getElementById("root")!, { onUncaughtError: report });
  flushSync(() => root.render(element));
  window.addEventListener("message", event => {
    if (event.source === parent && event.data === "check") check(element);
  });
} catch (error) {
  report(error);
}
