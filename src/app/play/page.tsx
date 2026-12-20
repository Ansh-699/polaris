"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "@clerk/nextjs";
import { guestKey } from "@/features/playground/draft";

const PlaySession = dynamic(() => import("@/features/playground/playground"), {
  ssr: false,
  loading: () => <p role="status" className="p-5">Opening playground…</p>,
});

export default function PlayPage() {
  const { userId, isLoaded } = useAuth();
  const [guest, setGuest] = useState(false);
  if (!isLoaded && !guest) return <main className="grid min-h-dvh place-content-center gap-4 text-center">
    <p role="status">Opening playground…</p>
    <button className="rounded-lg border px-4 py-2" onClick={() => setGuest(true)}>Open guest playground</button>
  </main>;
  const storageKey = userId && !guest ? "polaris.play." + userId : guestKey;
  return <PlaySession key={storageKey} storageKey={storageKey} />;
}
