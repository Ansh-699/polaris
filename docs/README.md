# Polaris documentation

[Repository](../README.md) · [Playground](https://polaris.ansht.in/play) · [Workspace guide](https://polaris.ansht.in/guide) · [Local setup](../README.md#setup) · [Architecture](#architecture) · [Deployment](#deployment) · [Troubleshooting](#troubleshooting)

## Guest playground

At [`/play`](https://polaris.ansht.in/play), edit `App.jsx` and `styles.css` without an account. **Check code** tests a separate copy of the app. It checks the heading, clicks the counter twice to verify it goes from 0 to 2 to 4, then tries the Reset button. Your visible counter stays where you left it.

The sandbox supports imports from `react` and `./styles.css`. It uses bundled React and Sucrase, with network access restricted by a content security policy. **Reset** restores both files. Refreshing clears the session. To keep your edits, open **Sign in** in a second tab and copy the files into a saved project.

## First preview

1. Open [Polaris](https://polaris.ansht.in) in its own tab in desktop Chrome or Edge. Sign in and open **React starter**. Each account gets one editable copy.
2. Choose **Split** to see `App.jsx` beside the preview. On narrow screens, switch between **Code** and **Preview** and open the file drawer with `Ctrl+B` or `⌘B`.
3. Follow `npm install` and `npm run dev` in **Logs**. Click **Collect a star**. Edit the heading and wait for **Saved** to see Vite update the preview.
4. Try the **Mobile**, **Tablet** and **Desktop** viewports. **Responsive** fills the pane. The browser remembers your layout and split sizes.

**New project** offers React + Vite, React + TS, Tailwind CSS, HTML + JS, Node.js and Blank. The [Node.js starter](../convex/templates.ts) returns JSON from `server.js`. For a one-file version, choose **Blank**, select **New file** in the explorer and save the following as `package.json` at the project root.

```json
{
  "name": "hello-polaris",
  "private": true,
  "scripts": {
    "dev": "node -e \"require('node:http').createServer((req, res) => res.end('Hello from Polaris')).listen(3000)\""
  }
}
```

The preview should display **Hello from Polaris**. Owners can change the install and start commands in **Preview settings**. The runner splits commands on whitespace. Put quoted arguments or shell pipelines in an npm script and invoke it with `npm run`.

### Shell and packages

- **Shell** runs commands in the browser’s WebContainer. Files changed there disappear on restart. Use the editor for lasting changes.
- **Packages** lets owners search the public npm registry, install an exact version or remove a dependency. After npm succeeds, Polaris saves the root `package.json` only if its revision still matches. If that save fails, restart the workspace to reload the latest files before retrying.
- **Restart workspace** reruns installation and startup. Use it after editing a server that lacks hot reload.

## Workspace tools

| Tool | How it works |
| --- | --- |
| **Search** | Use `Ctrl+Shift+F` or `⌘Shift+F` for paths and file contents. Results include the active file’s local draft and show the first matching line per file. Use the arrow keys and Enter to open a result. |
| **History** | Open a text file to compare up to ten earlier versions with the saved file. Resolve any draft first. **Restore version** saves another revision and keeps the version it replaced in history. |
| **Trash** | Restore deleted files and folders. Restore missing parents first and rename any conflicting entry. The workspace page has a separate **Trash** tab for entire projects. |
| **Access** | Use **Copy ID** to give a project owner your Clerk ID. The owner can paste it into **Invite** or choose **Revoke** to end access. |

Invited editors see **Shared with you** immediately. They can read, edit, delete and restore files, including `package.json`. Invite only people you trust to change scripts. Owners control project settings, collaborator access and sharing. **Duplicate** copies active files and settings into a separate project without collaborators or history.

[Keyboard shortcuts](https://polaris.ansht.in/guide#shortcuts) · [Search the guide](https://polaris.ansht.in/guide)

## Public snapshots

1. Wait for **Saved**. As the owner, open **Share → Link** and select the files to publish. Review the project name and each file for secrets. Include a root `package.json` with a `dev` script and the source files it needs for a runnable preview.
2. Choose **Publish link**, then **Copy link**. Anyone with the `/share/[id]` URL can read the project name and selected files without signing in. Later changes stay out of this snapshot.
3. Visitors can browse the code before selecting **Run**. This starts `npm install` and `npm run dev` in their browser. Only run code you trust. **Stop** closes the preview.

Each project has one public link at a time. **Revoke link** ends future access and lets you publish a new snapshot. Moving the project to trash also revokes the link. Restoring the project restores collaborator access, but the public link stays revoked. Recipients can keep copies they already saved.

## ZIP transfers

- **Workspace → Import ZIP** accepts an unencrypted ZIP up to 1 MB, with at most 500 entries and 750 KB uncompressed. Review the selection before creating a new project. Check imported or shared project scripts before choosing **Run preview**.
- **Share → ZIP** lets an owner download selected saved files without creating a public link.
- ZIP transfers and snapshots each allow up to 200 UTF-8 text files and 750 KB including paths and JSON formatting. The picker skips binaries, `.env` files and common private paths. Check the contents yourself for embedded credentials.

## Deploy a project to Vercel

Push your changes to a public GitHub repository first. As the Polaris project owner, open **Share → Deploy**, paste `https://github.com/owner/repository` and confirm permission to deploy it. **Deploy to Vercel** sends only the repository URL. Review the build settings and confirm on Vercel. The deployment uses the contents of the repository.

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

Polaris saves the full file 1.5 seconds after the last edit. Switching files, closing an editor tab or navigating back to the project list sends pending changes immediately. The editor footer shows the save state. If a write fails, copy or download your work. If another editor saved first, compare the versions before explicitly replacing the shared file or discarding your draft. Allow the write to finish before reloading or closing the browser.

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
    Client->>DB: updateFile with file ID, text and expected revision
    DB->>DB: Check project access and file revision
    alt Authorized with current revision
        DB->>DB: Save text and update project timestamp
        DB-->>Client: Refresh subscribed queries
        opt Preview running
            Client->>Preview: Write file to the container
        end
    else Access denied or revision changed
        DB-->>Client: Reject the change
        Client-->>User: Offer to copy unsaved text
    end
```

A development server with hot reload can pick up changes to mounted files. Restart the container to rerun installation or restart a server without hot reload.

## Privacy

Polaris stores interrupted edits per account and file in browser storage. On a shared computer, clear site data after saving your work. Publishing a snapshot makes its selected source accessible to anyone with the link. Removing the link prevents future reads, though downloaded copies remain with their recipients.

The app counts selected features once per page load in Vercel runtime logs. It sends a fixed name such as `shell` or `packages` without cookies, referrers, source code or project identifiers. Do Not Track and Global Privacy Control disable these counts.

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

Starter projects include React, TypeScript, Tailwind, HTML and Node.js. GitHub deployment of this repository works independently of the import and export controls inside Polaris.

- **GitHub import and export** require a Clerk Billing plan with the slug `pro`, GitHub OAuth with repository access and Inngest. Set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` on the Next.js server. Use the same private `POLARIS_CONVEX_INTERNAL_KEY` on that server and Convex. Redeploy and sync [the Inngest endpoint](../src/app/api/inngest/route.ts) at `/api/inngest`.
- **AI** is disabled when `ANTHROPIC_API_KEY` is unset. Before enabling it, replace the retired model IDs in [suggestions](../src/app/api/suggestion/route.ts), [quick edit](../src/app/api/quick-edit/route.ts) and the [conversation worker](../src/features/conversations/inngest/process-message.ts). Chat uses Inngest and the shared internal key. URL scraping requires `FIRECRAWL_API_KEY`. Rebuild after changing the AI configuration.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Sign-in succeeds but the project list never loads | Check that the JWT template is named `convex`, its `aud` claim is `convex`, and the issuer matches the selected Convex deployment. |
| Preview asks for a package.json | Add a file. For the default commands, the project needs a root `package.json` with a `dev` script that starts an HTTP server. |
| WebContainer fails to boot | Use HTTPS or localhost. Check for `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` on the page response. |
| The server starts but edits do not appear | Check the terminal output. If the server does not watch files, select **Restart workspace**. |
