"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const key = "display.highContrast";

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  return () => window.removeEventListener("storage", refresh);
}

function preference() {
  try {
    return localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

export function DisplayPreference() {
  const enabled = useSyncExternalStore(subscribe, preference, () => false);
  useEffect(() => { document.documentElement.toggleAttribute("data-high-contrast", enabled); }, [enabled]);
  return null;
}

export function ContrastControl() {
  const enabled = useSyncExternalStore(subscribe, preference, () => false);
  const [temporary, setTemporary] = useState<boolean>();
  return (
    <section className="border-y py-4">
      <label className="flex min-h-10 cursor-pointer items-center justify-between gap-4 font-semibold">
        High contrast theme
        <input type="checkbox" className="size-5 cursor-pointer" checked={temporary ?? enabled}
          onChange={event => {
            const on = event.target.checked;
            document.documentElement.toggleAttribute("data-high-contrast", on);
            try {
              localStorage.setItem(key, String(on));
              window.dispatchEvent(new StorageEvent("storage", { key }));
              setTemporary(undefined);
            } catch { setTemporary(on); }
          }} />
      </label>
      <p className="text-sm" role="status">{temporary !== undefined ? "Storage unavailable. Applies to this page only." : "Use stronger borders and text colors in this browser."}</p>
    </section>
  );
}
