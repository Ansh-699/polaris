"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { Button } from "@/components/ui/button";
import { api } from "../../../../convex/_generated/api";

export default function Join() {
  const { token } = useParams<{ token: string }>();
  const join = useMutation(api.team.join);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <main className="mx-auto grid min-h-dvh max-w-md content-center gap-5 px-6">
    <h1 className="text-2xl font-semibold">Join as an editor</h1>
    <p className="text-muted-foreground">You can edit and restore files. Other editors can see your cursor and first name. Review the code before running it.</p>
    {error && <p role="alert">{error}</p>}
    <div className="flex gap-3">
      <Button disabled={busy} onClick={async () => {
        setBusy(true);
        try {
          const id = await join({ token });
          router.replace("/projects/" + id);
        } catch (err) {
          setError(err instanceof ConvexError ? String(err.data) : "Could not join. Check your connection and try again.");
          setBusy(false);
        }
      }}>{busy ? "Opening…" : "Accept invitation"}</Button>
      <Button variant="ghost" asChild><Link href="/">Back to workspace</Link></Button>
    </div>
  </main>;
}
