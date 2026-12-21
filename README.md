<p align="center">
  <a href="https://polaris.ansht.in"><img src="docs/banner.svg" alt="Polaris editor on a blue star chart" width="800"></a>
</p>

<h1 align="center">Polaris</h1>

<p align="center">
  Practice frontend skills, build a Node.js project and share a working copy from your browser.
</p>

<p align="center">
  <a href="https://polaris.ansht.in/play"><b>Try the playground</b></a> &nbsp;·&nbsp;
  <a href="https://polaris.ansht.in/guide">Guide</a> &nbsp;·&nbsp;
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

## Try a React challenge

Open the [playground](https://polaris.ansht.in/play), change the heading in `App.jsx` and choose **Check code**. Next, make each click add two stars and give the counter a reset button. Use **Hint** if you get stuck.

[![Polaris React playground with App.jsx, a live preview and three challenges](docs/playground.png)](https://polaris.ansht.in/play)

Switch **Learning path** to practice JavaScript, TypeScript or Tailwind. Each path has three [guided exercises](docs/README.md#guest-playground). Drafts survive a refresh in this tab when browser storage is available.

Open **Console** to see logs as you interact with the preview. Use **Viewport** to test a phone layout, enter an exact size or rotate the preview without losing your current count.

**Before closing the tab**, choose **Download ZIP** for a runnable Vite project. To keep working in Polaris, choose **Sign in to save**, review both files and select **Save as project**.

<details>
<summary>Tour the four learning paths</summary>

![React, TypeScript, JavaScript and Tailwind exercises running in the browser](docs/lessons.gif)
</details>

## Work on a saved project

Use desktop Chrome or Edge for Node.js previews. Choose **New project** for React + Vite, React + TS, Tailwind CSS, HTML + JS, Node.js or Blank. You can also [import a ZIP](docs/README.md#zip-transfers).

| Task | Where to go |
| --- | --- |
| Find a project | Take the workspace tour, switch between the list and thumbnail grid or search with `Ctrl+K` or `⌘K`. |
| Resume editing | Reopen your tabs and cursor positions on the same device. Press `F1` for the command palette, editor settings and focus mode. |
| Run code | Choose **Split**. Follow error locations in **Logs** or [save selected shell edits](docs/README.md#shell-and-packages) before restarting. |
| Find and recover code | Use **Tools → Search** to jump to matches and preview replacements. In **History**, restore a file revision or [open a checkpoint as a private copy](docs/README.md#workspace-tools). |
| Edit together | Create a [single-use invitation](docs/README.md#edit-together) in **Tools → Access**. See who’s online and where they’re editing. |
| Share a copy | Use **Share** to publish a [read-only snapshot](docs/README.md#public-snapshots), download a ZIP or send a public GitHub URL to Vercel. Visitors can remix a snapshot in their own workspace. |

<details>
<summary>See the desktop and mobile editors</summary>

![React starter with file navigation, code, quick preview and logs](docs/editor.png)
<img alt="Polaris code view on a phone" src="docs/mobile.png" width="320">
</details>

## Architecture

Next.js serves two browser runtimes. The playground bundles React and transforms JSX and TSX with Sucrase. Saved projects and runnable snapshots use WebContainers to install packages and start a Node.js server on the visitor’s device.

```mermaid
flowchart TB
    V["Next.js on Vercel"] --> G
    V --> E
    V --> S
    subgraph Browser["Browser tab"]
        G["Guest playground"] --> R["Sandboxed React preview"]
        G -->|Save after sign-in| E["Project editor"]
        E -->|Saved files| W["WebContainer"]
        W -->|Review shell changes| E
        S["Read-only snapshot"] -->|Run after review| W
    end
    C["Clerk"] -->|Session and token| E
    S -->|Remix privately| E
    E <-->|Files, revisions and presence| D[("Convex")]
    D -->|Published files| S
    classDef app fill:#102552,stroke:#5795ED,color:#F5F9FF
    classDef data fill:#E1EDFF,stroke:#165BB6,color:#0B2950
    class G,R,E,W,S app
    class C,D,V data
```

The editor queues [autosaves](docs/README.md#autosave) and checks file revisions before writing. If another editor saves first, you can recover your draft and decide which version to keep.

### Repository map

| Component | Responsibility |
| --- | --- |
| [Playground](src/features/playground/) | Runs JSX, TSX and challenge checks in a sandboxed frame. |
| [Projects](src/features/projects/) and [editor](src/features/editor/) | Manage the workspace, CodeMirror, search, history and draft recovery. |
| [Preview](src/features/preview/) | Mounts project files, starts Node.js and connects the terminal and npm controls. |
| [Exchange](src/features/exchange/) | Reviews ZIP files and snapshot selections, and validates Vercel repository URLs. |
| [Convex](convex/) | Checks project access and stores files, revisions, checkpoints, invitations and snapshots. |

## Setup

Use Node.js 24, npm, a [Clerk application](https://dashboard.clerk.com/) and a [Convex project](https://dashboard.convex.dev/).

```sh
git clone https://github.com/Ansh-699/polaris.git
cd polaris
npm ci
```

Enable the [Clerk and Convex integration](https://docs.convex.dev/auth/clerk). Name the JWT template `convex` and set its audience to `convex`. Add your Clerk development keys to `.env.local`.

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
```

Set `CLERK_JWT_ISSUER_DOMAIN` on the **Convex development deployment** to the issuer URL from Clerk. Run `npx convex dev` and select that project. The CLI writes the Convex deployment name and public URL to `.env.local`. Leave it running.

In another terminal, run `npm run dev` and open [localhost:3000](http://localhost:3000).

## Display preferences

Open [the guide](https://polaris.ansht.in/guide) to enable high contrast. Inside a text file, open **Editor settings** to choose a theme, font, size, indentation, line wrapping and minimap visibility.

## Checks

[GitHub Actions](.github/workflows/checks.yml) runs these checks on pull requests and pushes to `main`. The template check installs and builds the four client starters in temporary directories and checks the Node.js server syntax. The playground check needs Chrome (`google-chrome` or `CHROME_BIN`).

```sh
npm run lint
npx tsc --noEmit
node scripts/check-usage.mjs
node scripts/check-workspace.mjs
node scripts/check-autosave.mjs
npx tsx scripts/check-draft.ts
node --import tsx scripts/check-templates.mjs
node src/features/preview/check-preview.mjs
node src/features/preview/check-shell.mjs
node src/features/editor/check-tabs.mjs
node src/features/tools/check-search.mjs
node --import tsx src/features/exchange/check-archive.mjs
npm run build
node scripts/check-play.mjs
```

Stop the development server before building. Both `npm run dev` and `npm run build` bundle the playground runtime automatically. To test the playground alone, run `npm run build:play` followed by `node scripts/check-play.mjs`.

### Browser checks

After building, run `npm start -- -p 3410` in one terminal and `node scripts/check-browser.cjs` in another. These checks use Chrome. Set `CHROME_BIN` to select another Chromium executable.

To include signed-in flows on localhost, use a **development Clerk instance** and run `BROWSER_AUTH=1 node --env-file=.env.local scripts/check-browser.cjs`. The script creates temporary test accounts and removes them afterward. GitHub Actions runs only the guest checks.

## Deployment

Vercel hosts the Next.js app. [Deploy Convex separately](docs/README.md#deployment) and preserve the [cross-origin headers](next.config.ts) for WebContainers. Review the [WebContainer terms](https://webcontainers.io/enterprise) before commercial use.

[Privacy](docs/README.md#privacy) · [Troubleshooting](docs/README.md#troubleshooting) · [Report an issue](https://github.com/Ansh-699/polaris/issues/new)
