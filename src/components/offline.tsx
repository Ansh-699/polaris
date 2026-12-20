"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function subscribe(refresh: () => void) {
  window.addEventListener("online", refresh);
  window.addEventListener("offline", refresh);
  return () => {
    window.removeEventListener("online", refresh);
    window.removeEventListener("offline", refresh);
  };
}

export function Offline() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  if (online) return null;
  return <div role="status" className="pointer-events-none fixed inset-x-0 top-0 z-[100] mx-auto flex w-fit max-w-full items-center gap-2 rounded-b-lg bg-amber-100 px-4 py-2 text-xs font-medium text-amber-950">
    <WifiOff size={16} />Offline. Wait for changes to sync before closing.
  </div>;
}
