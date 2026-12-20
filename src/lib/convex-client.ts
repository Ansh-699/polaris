import { auth } from "@clerk/nextjs/server";
import { ConvexHttpClient } from "convex/browser";
import { fetchQuery } from "convex/nextjs";

import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

export const convex = new ConvexHttpClient(
  process.env.NEXT_PUBLIC_CONVEX_URL!
);

export async function canAccessProject(projectId: string) {
  const { getToken } = await auth();
  const token = await getToken({ template: "convex" });
  if (!token) return false;

  try {
    await fetchQuery(api.projects.getById, { id: projectId as Id<"projects"> }, { token });
    return true;
  } catch {
    return false;
  }
}
