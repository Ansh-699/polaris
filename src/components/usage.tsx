"use client";

import { useEffect } from "react";

export function Usage() {
  useEffect(() => {
    if (navigator.doNotTrack === "1" || ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl)) return;
    const seen = new Set<string>();
    const count = (event: MouseEvent) => {
      if (!event.isTrusted || !(event.target instanceof Element)) return;
      const feature = event.target.closest<HTMLElement>("[data-feature]")?.dataset.feature;
      if (!feature || seen.has(feature)) return;
      seen.add(feature);
      void fetch("/api/usage", {
        method: "POST", headers: { "x-feature": feature }, credentials: "omit",
        referrerPolicy: "no-referrer", keepalive: true,
      }).catch(() => {});
    };
    document.addEventListener("click", count, true);
    return () => document.removeEventListener("click", count, true);
  }, []);
  return null;
}
