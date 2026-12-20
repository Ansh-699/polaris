<p align="center">
  <a href="https://polaris.ansht.in"><img src="docs/banner.svg" alt="Polaris editor on a blue star chart" width="800"></a>
</p>

<h1 align="center">Polaris</h1>

<p align="center">
  Write a Node.js app, keep your files in Convex and run the server in a browser tab.
</p>

<p align="center">
  <a href="https://polaris.ansht.in"><b>Open the editor</b></a> &nbsp;·&nbsp;
  <a href="docs/README.md"><b>Docs</b></a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#setup">Setup</a> &nbsp;·&nbsp;
  <a href="#checks">Checks</a>
</p>

<p align="center">
  <a href="https://polaris.ansht.in"><img alt="Live at polaris.ansht.in" src="https://img.shields.io/badge/live-polaris.ansht.in-164FC9?style=flat-square"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-18181B?style=flat-square">
  <img alt="Convex database" src="https://img.shields.io/badge/Convex-database-A74913?style=flat-square">
  <img alt="WebContainer runtime" src="https://img.shields.io/badge/WebContainer-runtime-176497?style=flat-square">
</p>

## Run your first project

Open Polaris in desktop Chrome or Edge and sign in with Google or email. Choose **React starter**. Polaris opens `App.jsx` and starts Vite in your browser. Select **Preview** and click **Collect a star** to see React update the counter. Change the heading in `App.jsx` and watch the preview refresh.

Each account gets its own editable starter. **New project** defaults to **React + Vite**. Choose **Blank** to follow the [one-file Node.js example](docs/README.md#first-preview).

| In the editor | What to try |
| --- | --- |
| **Projects** | Press `Ctrl+K` or `⌘K` to find a saved project. Use `Ctrl+J` or `⌘J` to create one. |
| **Code** | Hover over the project name to add a file or folder. Double-click a file to pin its tab, then use the minimap to move through the code. |
| **Preview** | Watch `npm install` and `npm run dev` in the terminal. Change the commands in **Preview settings** or choose **Restart container** to run them again. |

![Polaris editing a small Node.js server with package.json and server.js open](docs/editor.png)

## Architecture

Vercel serves the editor. Clerk authenticates the user, and Convex stores projects and files. A WebContainer on the user’s device runs the project’s own Node.js process.

```mermaid
flowchart TB
    V["Next.js on Vercel"] -->|Serve editor| E
    C["Clerk"] -->|Session and Convex token| E
    subgraph Browser["Browser tab"]
        E["CodeMirror and file explorer"]
        E -->|Mount project files| W["WebContainer"]
        W -->|Start dev server| P["Preview and terminal"]
    end
    E -->|Save by file ID| D[("Convex")]
    D -->|Stream project changes| E
    classDef app fill:#102552,stroke:#5795ED,color:#F5F9FF
    classDef data fill:#E1EDFF,stroke:#165BB6,color:#0B2950
    class E,W,P app
    class C,D,V data
```

Polaris waits 1.5 seconds after you stop typing to save. Switching to another file sends the pending edit immediately. If a write fails, **Copy text** lets you recover the unsaved contents. See the [autosave sequence](docs/README.md#autosave) for the ownership check and preview update.

### Repository map

| Component | Responsibility |
| --- | --- |
| [Providers](src/components/providers.tsx) | Connects Clerk sessions to Convex. |
| [Projects](src/features/projects/) | Manages the project list, file explorer, editor layout and preview controls. |
| [Editor](src/features/editor/) | Owns CodeMirror extensions, tabs and autosave. |
| [Preview](src/features/preview/) | Mounts files, starts the WebContainer and streams terminal output. |
| [Convex](convex/) | Defines the data model and checks project ownership before reads and writes. |

## Setup

Use Node.js 24, npm, a [Clerk application](https://dashboard.clerk.com/) and a [Convex project](https://dashboard.convex.dev/). The editor and preview work without an AI key.

```sh
git clone https://github.com/Ansh-699/polaris-public.git
cd polaris-public
npm ci
```

Enable the [Clerk and Convex integration](https://docs.convex.dev/auth/clerk). Name the JWT template `convex` and set its audience to `convex`. Add your Clerk development keys to `.env.local`.

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
```

Set `CLERK_JWT_ISSUER_DOMAIN` on the **Convex development deployment** to the issuer URL from Clerk. Run `npx convex dev` and select that project. The CLI writes the Convex deployment name and public URL to `.env.local`. Leave it running.

In another terminal, run `npm run dev` and open [localhost:3000](http://localhost:3000).

## Checks

With the app running and `ANTHROPIC_API_KEY` unset, run the first three checks. Stop the Next.js development server before building.

```sh
node scripts/check-autosave.mjs
node scripts/check-react-starter.mjs
node scripts/check-no-ai.mjs http://localhost:3000
npm run build
```

The [autosave check](scripts/check-autosave.mjs) covers rapid edits, tab switches and empty files. The [starter check](scripts/check-react-starter.mjs) installs dependencies and builds the template in a temporary directory. The [route check](scripts/check-no-ai.mjs) verifies the home page, preview headers, disabled AI endpoints and authentication on GitHub actions. For a browser check, edit a file, switch tabs immediately, then reload after the write completes and run the preview.

## Deployment

Vercel builds `main` with Next.js and Node.js 24. [Deploy Convex functions separately](docs/README.md#deployment). Keep the cross-origin headers in [next.config.ts](next.config.ts) so the browser can boot WebContainers.

The live editor supports React and blank projects. AI features and in-app GitHub import and export are disabled. See [optional integrations](docs/README.md#optional-integrations) and [troubleshooting](docs/README.md#troubleshooting).

Review the [WebContainer terms](https://webcontainers.io/enterprise) before commercial use.
