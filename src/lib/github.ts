import { clerkClient } from "@clerk/nextjs/server";
import { NonRetriableError } from "inngest";
import { Octokit } from "octokit";

export async function getGithubToken(userId: string) {
  const client = await clerkClient();
  const tokens = await client.users.getUserOauthAccessToken(userId, "github");
  return tokens.data[0]?.token;
}

// Inngest persists event data and step results. Resolve credentials only within the worker.
export async function getGithubClient(userId: string) {
  const token = await getGithubToken(userId);
  if (!token) throw new NonRetriableError("GitHub not connected");
  return new Octokit({ auth: token });
}
