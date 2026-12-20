"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

export function InviteLinks({ projectId }: { projectId: Id<"projects"> }) {
  const link = useQuery(api.team.link, { projectId });
  const setLink = useMutation(api.team.updateLink);
  const [busy, setBusy] = useState(false);
  async function update(create: boolean) {
    setBusy(true);
    try { await setLink({ projectId, create }); }
    catch { toast.error("Could not update the invitation. Check your access and try again."); }
    finally { setBusy(false); }
  }
  const href = link ? window.location.origin + "/join/" + link._id : "";
  return <section className="grid gap-2 border-b pb-4">
    <h3>Invite by link</h3>
    <p className="text-xs text-muted-foreground">The first new person to accept can edit and delete files. Share privately. Links expire after 24 hours.</p>
    {link && <>
      <input readOnly aria-label="Editor invitation" value={href} onFocus={e => e.target.select()} className="w-full rounded border px-2 py-2 text-xs" />
      <p className="text-xs">Valid until {new Date(link.expires).toLocaleString()}</p>
    </>}
    <div className="flex flex-wrap gap-2">
      {link && <Button size="sm" onClick={async () => {
        try { await navigator.clipboard.writeText(href); toast.success("Invitation copied"); }
        catch { toast.error("Select the link above and copy it manually."); }
      }}>Copy invitation</Button>}
      <Button size="sm" disabled={busy || link === undefined} variant="outline" onClick={() => void update(!link)}>
        {link ? "Revoke invitation" : "Create invitation"}
      </Button>
    </div>
  </section>;
}
