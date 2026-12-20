# Polaris documentation

[Repository](../README.md) · [Live app](https://polaris.ansht.in) · [Local setup](../README.md#setup) · [Architecture](#architecture) · [Deployment](#deployment) · [Troubleshooting](#troubleshooting)

## React starter

Sign in with Google or email and open **React starter**. Polaris creates the [five starter files](../convex/reactStarter.ts) once per account. `App.jsx` opens first. In **Preview**, wait for the terminal to start Vite and click **Collect a star**. Edit the heading in **Code** to see the change after autosave. Reopening the project keeps your edits. Each project starts its own preview when you open it.

For another copy, select **New project**, enter a name and leave **React + Vite** selected. To start with no files, select **Blank** instead.

## First preview

Use a desktop browser with WebContainer support, such as Chrome or Edge.

1. Sign in, select **New project**, name the project `hello-polaris`, choose **Blank** and submit.
2. Hover over the project name in the file explorer, select the file-plus icon, enter `package.json` and press Enter.
3. Open the file and paste this JSON.

```json
{
  "name": "hello-polaris",
  "private": true,
  "scripts": {
    "dev": "node -e \"require('node:http').createServer((req, res) => res.end('Hello from Polaris')).listen(3000)\""
  }
}
```

4. Pause for a few seconds so the edit saves. Reload the page and reopen the file to check that the contents persisted.
5. Open **Preview**. If the container started before the file was ready, select **Restart container**. The terminal shows `npm install` followed by `npm run dev`. The preview should display **Hello from Polaris**.

Use **Preview settings** to change the install and start commands for a project. The runner splits commands on whitespace. Put complex shell commands into `package.json` scripts and run them with `npm run`. Only open projects whose install and start scripts you trust.

## Architecture

Next.js serves the editor and API routes. After sign-in, the Convex client in the browser authenticates with Clerk and subscribes to project data. The preview runs on the user’s device.

```mermaid
flowchart TB
    web["Next.js on Vercel"] -->|Serves the editor| ui
    subgraph browser["Browser"]
        ui["Project explorer and CodeMirror"]
        runtime["WebContainer"]
        output["Terminal and preview pane"]
        ui -->|Mount project files| runtime
        runtime -->|Logs and server URL| output
    end
    ui -->|Sign in| clerk["Clerk"]
    clerk -->|JWT for Convex| ui
    ui -->|Authenticated queries and mutations| db["Convex"]
    db -->|Project and file updates| ui
```

| Area | Start here |
| --- | --- |
| Clerk session and Convex client | [Providers](../src/components/providers.tsx) and [issuer configuration](../convex/auth.config.ts) |
| Project ownership and file operations | [Projects](../convex/projects.ts), [files](../convex/files.ts) and [schema](../convex/schema.ts) |
| Editor and tab state | [Editor view](../src/features/editor/components/editor-view.tsx) and [Zustand store](../src/features/editor/store/use-editor-store.ts) |
| Preview runtime and file mounting | [WebContainer hook](../src/features/preview/hooks/use-webcontainer.ts) and [file tree](../src/features/preview/utils/file-tree.ts) |

## Autosave

Polaris saves the full file 1.5 seconds after the last edit. Switching files, closing an editor tab or navigating back to the project list sends pending changes immediately. If a save fails, select **Copy text** in the notification to recover your edit. Allow the write to finish before reloading or closing the browser.

```mermaid
sequenceDiagram
    actor User
    participant Editor as CodeMirror
    participant Client as Polaris
    participant DB as Convex
    participant Preview as WebContainer
    User->>Editor: Edit a text file
    Editor->>Client: Report updated contents
    Note over Client: Save after 1.5 seconds of inactivity or on editor exit
    Client->>DB: updateFile with original file ID and latest contents
    DB->>DB: Check identity and project ownership
    alt Authorized
        DB->>DB: Save text and update project timestamp
        DB-->>Client: Refresh subscribed queries
        opt Preview running
            Client->>Preview: Write file to the container
        end
    else Access denied
        DB-->>Client: Reject the change
        Client-->>User: Offer to copy unsaved text
    end
```

A development server with hot reload can pick up changes to mounted files. Restart the container to rerun installation or restart a server without hot reload.

## Deployment

The [live site](https://polaris.ansht.in) builds the `main` branch on Vercel with the Next.js preset and Node.js 24. Convex functions deploy separately.

| Setting | Where it belongs |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Next.js environment, from the matching Clerk instance |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex environment, from the same Clerk instance |
| `NEXT_PUBLIC_CONVEX_URL` | Next.js environment, pointing to the corresponding Convex deployment |
| `CONVEX_DEPLOYMENT` | Local `.env.local`, managed by `npx convex dev` |

1. Configure a production Clerk instance for the site domain and verify its DNS records. Enable email sign-in and the `convex` JWT template. Configure any [Google sign-in connection](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google) separately in Clerk using the callback URL for that instance.
2. Set the production issuer in Convex. From the linked project directory, run `npx convex deploy` and confirm the target deployment.
3. Add the production Clerk keys and Convex URL to the Vercel project. Build with `npm run build`. Keep secrets out of Git. Only public values belong in variables prefixed with `NEXT_PUBLIC_`.
4. Preserve HTTPS and the [cross-origin headers](../next.config.ts). With AI disabled, run `node scripts/check-no-ai.mjs https://polaris.ansht.in` against the live site or substitute your deployment URL.

## Optional integrations

The live editor runs React starters and blank projects. GitHub deployment of this repository works independently of the import and export controls inside Polaris.

- **GitHub import and export** require a Clerk Billing plan with the slug `pro`, GitHub OAuth with repository access and Inngest. Set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` on the Next.js server. Use the same private `POLARIS_CONVEX_INTERNAL_KEY` on that server and Convex. Redeploy and sync [the Inngest endpoint](../src/app/api/inngest/route.ts) at `/api/inngest`.
- **AI** is disabled when `ANTHROPIC_API_KEY` is unset. Before enabling it, replace the retired model IDs in [suggestions](../src/app/api/suggestion/route.ts), [quick edit](../src/app/api/quick-edit/route.ts) and the [conversation worker](../src/features/conversations/inngest/process-message.ts). Chat uses Inngest and the shared internal key. URL scraping requires `FIRECRAWL_API_KEY`. Rebuild after changing the AI configuration.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Sign-in succeeds but the project list never loads | Check that the JWT template is named `convex`, its `aud` claim is `convex`, and the issuer matches the selected Convex deployment. |
| Preview asks for a package.json | Add a file. For the default commands, the project needs a root `package.json` with a `dev` script that starts an HTTP server. |
| WebContainer fails to boot | Use HTTPS or localhost. Check for `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` on the page response. |
| The server starts but edits do not appear | Check the terminal output. If the server does not watch files, select **Restart container**. |
