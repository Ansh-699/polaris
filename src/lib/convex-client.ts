import { auth } from "@clerk/nextjs/server";
import { ConvexHttpClient } from "convex/browser";
import { fetchQuery } from "convex/nextjs";

import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

export const convex = new ConvexHttpClient(
  process.env.NEXT_PUBLIC_CONVEX_URL!
);

export async function canAccessProject(projectId: string) {
  const { getToken, userId } = await auth();
  if (!userId) return false;
  const token = await getToken({ template: "convex" });
  if (!token) return false;

  try {
    const project = await fetchQuery(api.projects.getById, { id: projectId as Id<"projects"> }, { token });
    return project?.ownerId === userId;
  } catch {
    return false;
  }
}
