"use client";

import dynamic from "next/dynamic";
import { useAuth } from "@clerk/nextjs";
import { guestKey } from "@/features/playground/draft";

const PlaySession = dynamic(() => import("@/features/playground/playground"), {
  ssr: false,
  loading: () => <p role="status" className="p-5">Opening playground…</p>,
});

export default function PlayPage() {
  const { userId } = useAuth();
  const storageKey = userId ? "polaris.play." + userId : guestKey;
  return <PlaySession key={storageKey} storageKey={storageKey} />;
}
