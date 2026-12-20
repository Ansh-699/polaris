"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useProject } from "../hooks/use-projects";
import { Allotment } from "allotment";

import { ConversationSidebar } from "@/features/conversations/components/conversation-sidebar";

import { Navbar } from "./navbar";
import { Id } from "../../../../convex/_generated/dataModel";

const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 800;
const DEFAULT_CONVERSATION_SIDEBAR_WIDTH = 400;
const DEFAULT_MAIN_SIZE = 1000;

export const ProjectIdLayout = ({
  children,
  projectId,
}: {
  children: React.ReactNode;
  projectId: Id<"projects">;
}) => {
  const mobile = useIsMobile();
  const { userId } = useAuth();
  const project = useProject(projectId);
  if (project === undefined) return <main className="p-8" role="status">Opening workspace…</main>;
  if (!project) return <main className="grid h-dvh place-content-center gap-4 p-8">
    <h1 className="text-xl font-semibold">Project unavailable</h1>
    <p>Access may have changed or this project moved to the trash.</p>
    <Link className="underline" href="/">Back to projects</Link>
  </main>;
  return (
    <div className="w-full h-dvh flex flex-col">
      <Navbar projectId={projectId} />
      <div className="flex-1 overflow-hidden">
        {process.env.NEXT_PUBLIC_AI_ENABLED === "true" && !mobile && project.ownerId === userId ? (
          <Allotment
            className="flex-1"
            defaultSizes={[
              DEFAULT_CONVERSATION_SIDEBAR_WIDTH,
              DEFAULT_MAIN_SIZE
            ]}
          >
            <Allotment.Pane
              snap
              minSize={MIN_SIDEBAR_WIDTH}
              maxSize={MAX_SIDEBAR_WIDTH}
              preferredSize={DEFAULT_CONVERSATION_SIDEBAR_WIDTH}
            >
              <ConversationSidebar projectId={projectId} />
            </Allotment.Pane>
            <Allotment.Pane>
              {children}
            </Allotment.Pane>
          </Allotment>
        ) : children}
      </div>
    </div>
  );
};
