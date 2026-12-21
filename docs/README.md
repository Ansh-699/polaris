# Polaris documentation

[Repository](../README.md) · [Playground](https://polaris.ansht.in/play) · [Workspace guide](https://polaris.ansht.in/guide) · [Local setup](../README.md#setup) · [Architecture](#architecture) · [Deployment](#deployment) · [Troubleshooting](#troubleshooting)

## Guest playground

At [`/play`](https://polaris.ansht.in/play), use **Learning path** beside **Live preview** to switch lessons. Each path has its own files, three challenges and a hint for each step. **Check code** tests a separate copy, so the visible counter stays where you left it.

| Path | Exercise |
| --- | --- |
| React | Rename the heading, count from 0 to 2 to 4 and add a Reset button. |
| JavaScript | Filter a list of star names, convert them to uppercase and sort them. |
| TypeScript | Add a return type and calculate travel time with a delay in `App.tsx`. Sucrase strips types for preview. The checks inspect syntax and output without running a full type checker. |
| Tailwind | Style a star chart with the six utility classes bundled in `styles.css`. For a full Tailwind setup, create a Tailwind CSS project. |

The sandbox accepts imports from `react` and `./styles.css`. A content security policy restricts network access. Each guest or signed-in account gets a separate draft per path in this tab’s session storage. Refreshing restores edits. **Reset** restores the current lesson’s two files.

**Console** shows output from the current playground preview. Try adding `console.log({ stars })` below the React starter’s `useState` line and clicking **Collect a star**. The panel keeps the last 100 messages, shortens long values and limits rapid bursts. Choose **Clear console** to empty it. Editing either file starts a fresh run.

**Viewport** works in the playground and the project editor. Pick a preset or enter dimensions from 100 to 4096 CSS pixels and choose **Apply**. **Rotate** swaps width and height. The preview scales to fit, preserving the running app. This tests CSS layout. Use a real device to check touch input and browser behavior.

**Before closing the tab**, keep your work in either place.

- **On your computer** choose **Download ZIP** without signing in. Extract the five files and run `npm install`, then `npm run dev` in that folder with Node.js installed. The ZIP includes your current code and CSS, even if browser storage is blocked.
- **In Polaris** choose **Sign in to save**, finish signing in on this tab and review both files. Choose **Save as project** to create a private project. If you’re already signed in, choose **Save as project** directly.

## First preview

1. Open [Polaris](https://polaris.ansht.in) in its own tab in desktop Chrome or Edge. Sign in and open **React starter**. Each account gets one editable copy. The workspace includes a skippable tour and a choice of list or thumbnail grid.
2. Choose **Split** to see `App.jsx` beside the preview. On narrow screens, switch between **Code** and **Preview** and open the file drawer with `Ctrl+B` or `⌘B`.
3. Follow `npm install` and `npm run dev` in **Logs**. Click **Collect a star**. Edit the heading and wait for **Saved** to see Vite update the preview.
4. Try the **Mobile**, **Tablet** and **Desktop** viewports. **Responsive** fills the pane. The browser remembers your layout and split sizes. Open tabs and cursor positions return for the same account and project.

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

The preview should display **Hello from Polaris**. A React starter can show a quick preview of App.jsx and styles.css while packages install. The full development server replaces it when ready. Imported and previously shared projects ask before running on each visit. Owners can change the install and start commands in **Preview settings**. The runner splits commands on whitespace. Put quoted arguments or shell pipelines in an npm script and invoke it with `npm run`.

### Shell and packages

- In **Logs**, select a recognized file location to jump to the editor. If a startup step takes longer than 30 seconds, Polaris offers recovery actions.
- In **Shell**, choose **Review changes** before restarting. Compare the shell and saved versions, check for sensitive data, tick the files to keep and choose **Save selected**. Shell changes left unselected disappear on restart. If an editor saves over a file you changed in the shell, the preview keeps your shell version and logs a warning. Review both copies before saving.
- Each shell save accepts up to 100 new or modified text files and 750 KB combined. Deletions, hidden files, common build outputs and lockfiles stay out. Save local drafts first. If a shared revision changes, refresh the review and try again.
- **Packages** lets owners search the public npm registry, install an exact version or remove a dependency. After npm succeeds, Polaris saves the root `package.json` only if its revision still matches. If that save fails, restart the workspace to reload the latest files before retrying.
- **Restart workspace** reruns installation and startup. Use it after editing a server that lacks hot reload.

## Workspace tools

Press `F1` or `Ctrl+Shift+P` (`⌘Shift+P` on Mac) to open **Commands**. Try **Go to line**, **Editor settings** or **Enter focus mode**. Press `Esc` to exit focus mode. Use breadcrumbs to navigate folders. Drag tabs to reorder them, or focus a tab and press `Alt+Left` or `Alt+Right`.

| Tool | How it works |
| --- | --- |
| **Search** | Use `Ctrl+Shift+F` or `⌘Shift+F` for paths and file contents. Matches include local drafts and are grouped by file. Select a match to jump to its location. Choose **Show more** for the next 100 matches per file. |
| **Replace** | In Search, enter literal text, optionally enable **Match case**, then choose **Replace → Preview changes**. Deselect files you want to keep unchanged. Applying a replacement affects every match in each selected saved file. Files with unsaved drafts are excluded. |
| **History** | Open a text file to compare up to ten earlier versions with the saved file. Resolve any draft first. **Restore version** saves another revision and keeps the version it replaced in history. |
| **Project checkpoints** | In **History**, owners can name and save up to ten checkpoints. Each captures the saved file tree and preview settings, up to 500 entries and 750 KB. **Restore as copy** creates a private project and leaves the original intact. |
| **Trash** | Restore deleted files and folders. Restore missing parents first and rename any conflicting entry. The workspace page has a separate **Trash** tab for entire projects. |
| **Access** | Invite an editor by link or Clerk ID. See [Edit together](#edit-together). |
| **Storage** | Inspect local usage, open a draft, discard an inactive draft, clear remembered tabs and positions or reset editor settings. Changes here leave saved files intact. |

## Edit together

1. As the owner, open **Tools → Access → Create invitation**. Use **Copy invitation** and send it privately. The link expires after 24 hours or when the first new editor joins. **Revoke invitation** cancels an unused link.
2. The recipient signs in and chooses **Accept invitation**. Alternatively, an editor can use **Copy ID** in another project and send you their Clerk ID. Paste the ID into **Access** and choose **Invite**.
3. When you work together, the toolbar shows how many other editors are online. Their cursors appear in the file you’re editing. To remove an editor, choose **Revoke** beside their ID.

Invited editors see **Shared with you** immediately. They can read, edit, delete and restore files, including `package.json`. Invite only people you trust to change scripts. Owners control project settings, collaborator access and sharing. **Duplicate** copies active files and settings into a separate project without collaborators or history.

[Keyboard shortcuts](https://polaris.ansht.in/guide#shortcuts) · [Search the guide](https://polaris.ansht.in/guide)

## Public snapshots

1. Wait for **Saved**. As the owner, open **Share → Link** and select the files to publish. Review the project name and each file for secrets. Include a root `package.json` with a `dev` script and the source files it needs for a runnable preview.
2. Choose **Publish link**, then **Copy link**. Anyone with the `/share/[id]` URL can read the project name and selected files without signing in. Later changes stay out of this snapshot.
3. Visitors can browse the code before selecting **Run**. This starts `npm install` and `npm run dev` in their browser. Only run code you trust. **Stop** closes the preview.
4. To edit a copy, choose **Sign in to remix** if prompted, then **Remix privately**. This copies the published files into your own project. Check the scripts before choosing **Run preview**.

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
        runtime -->|Review selected shell files| ui
        output -->|Jump to source| ui
        runtime -->|Logs and server URL| output
    end
    ui -->|Sign in| clerk["Clerk"]
    clerk -->|JWT for Convex| ui
    ui -->|Authenticated queries and mutations| db["Convex"]
    db -->|Files, checkpoints and collaborator cursors| ui
    db -->|Published files| shared["Public snapshot"]
    shared -->|Private remix after sign-in| db
```

| Area | Start here |
| --- | --- |
| Clerk session and Convex client | [Providers](../src/components/providers.tsx) and [issuer configuration](../convex/auth.config.ts) |
| Project ownership and file operations | [Projects](../convex/projects.ts), [files](../convex/files.ts) and [schema](../convex/schema.ts) |
| Invitations and presence | [Team queries and mutations](../convex/team.ts) |
| Shell file review | [Review panel](../src/features/preview/components/shell-changes.tsx) and [save transaction](../convex/shell.ts) |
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
    Client->>Client: Keep a local draft for this account and file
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
        Client-->>User: Keep the draft for review or download
    end
```

A development server with hot reload can pick up changes to mounted files. Restart the container to rerun installation or restart a server without hot reload.

## Privacy

Polaris keeps playground drafts in tab storage and saves editor preferences, tabs, cursor positions and interrupted edits in local browser storage. On a shared computer, save your work and clear site data before leaving. In shared projects, Convex records your latest cursor location and activity time. Other editors see your first name or an editor label and your cursor location. Publishing a snapshot makes its selected source accessible to anyone with the link. Removing the link prevents future reads, though downloaded copies remain with their recipients.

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
| Playground draft is missing | Return to the original tab, account and learning path. A closed tab or blocked storage can prevent recovery. |
| An invitation has expired | Ask the owner to revoke the old invitation in **Access** and create a new one. |
| Preview asks for a package.json | Add a file. For the default commands, the project needs a root `package.json` with a `dev` script that starts an HTTP server. |
| WebContainer fails to boot | Use HTTPS or localhost. Check for `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` on the page response. |
| The server starts but edits do not appear | Check the terminal output. If the server does not watch files, select **Restart workspace**. |
