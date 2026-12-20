"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useAuth } from "@clerk/nextjs";
import { Users } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { useProject } from "../hooks/use-projects";

type Cursor = { projectId: Id<"projects">; fileId?: Id<"files">; line: number; column: number };

export function Presence({ projectId }: Pick<Cursor, "projectId">) {
  const { userId } = useAuth();
  const project = useProject(projectId);
  const owner = project?.ownerId === userId;
  const members = useQuery(api.projects.getCollaborators, project && owner ? { id: projectId } : "skip");
  const shared = !!project && (!owner || !!members?.length);
  const peers = useQuery(api.team.peers, shared ? { projectId } : "skip");
  const heartbeat = useMutation(api.team.heartbeat);
  const [now, setNow] = useState(0);
  const visible = peers?.filter(peer => peer.seen > now - 30000);
  const show = useEffectEvent(() => {
    window.dispatchEvent(new CustomEvent("polaris:peers", { detail: { projectId, peers: visible ?? [] } }));
  });
  useEffect(() => { show(); }, [peers, now, projectId]);
  useEffect(() => {
    if (!shared) return;
    let cursor: Cursor = { projectId, line: 1, column: 1 };
    let timer = 0;
    function send() {
      timer = 0;
      if (!document.hidden) void heartbeat(cursor).catch(() => { /* Retry with the next heartbeat. */ });
    }
    function move(event: Event) {
      const next = (event as CustomEvent<Cursor>).detail;
      if (next.projectId !== projectId) return;
      if (cursor.fileId !== next.fileId) queueMicrotask(() => show());
      cursor = next;
      if (!timer) timer = window.setTimeout(send, 500);
    }
    window.addEventListener("polaris:cursor", move);
    send();
    const tick = window.setInterval(() => { setNow(Date.now()); if (!timer) send(); }, 10000);
    return () => {
      clearInterval(tick);
      clearTimeout(timer);
      window.removeEventListener("polaris:cursor", move);
    };
  }, [shared, heartbeat, projectId]);
  if (!visible?.length) return null;
  const label = "Editing now · " + visible.map(peer => peer.name).join(", ");
  return <span title={label} aria-label={label} className="flex shrink-0 items-center gap-1 text-xs text-teal-400">
    <Users className="size-4" />{visible.length}
  </span>;
}
