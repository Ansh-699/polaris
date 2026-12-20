"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "../../../convex/_generated/api";
import { clearPlayDraft, type PlayDraft } from "./draft";

export function SaveProject({ draft, storageKey }: { draft: PlayDraft; storageKey: string }) {
  const save = useMutation(api.projects.keepPlayground);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function keep() {
    if (busy) return;
    setBusy(true);
    try {
      const projectId = await save(draft);
      clearPlayDraft(storageKey, draft.key);
      router.replace("/projects/" + projectId);
    } catch (error) {
      setBusy(false);
      toast.error(error instanceof ConvexError ? String(error.data) : "Save failed. Check your connection and try again.");
    }
  }

  return <Button size="sm" disabled={busy} className="bg-[#b7ddff] text-[#0a2148] hover:bg-white" onClick={keep}>
    {busy ? "Saving…" : "Save as project"}
  </Button>;
}
