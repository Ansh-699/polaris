<p align="center">
  <a href="https://polaris.ansht.in"><img src="docs/banner.svg" alt="Polaris editor on a blue star chart" width="800"></a>
</p>

<h1 align="center">Polaris</h1>

<p align="center">
  Practice React without signing in, or build and share a Node.js project in your browser.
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

**Guest edits last until you leave or refresh the page.** To keep them, [sign in](https://polaris.ansht.in), open **React starter** and copy your changes to `App.jsx` and `styles.css`.

## Work on a saved project

Use desktop Chrome or Edge for Node.js previews. Choose **New project** for React + Vite, React + TS, Tailwind CSS, HTML + JS, Node.js or Blank. You can also [import a ZIP](docs/README.md#zip-transfers).

| Task | Where to go |
| --- | --- |
| Organize projects | Find a project with `Ctrl+K` or `⌘K`. Use its menu to pin, duplicate or move it to **Trash**. |
| Edit and preview | Drag the divider in **Split**. Use **Logs** to follow startup, **Shell** for temporary commands and **Packages** to manage npm dependencies as the owner. |
| Find or recover code | Press `Ctrl+Shift+F` or `⌘Shift+F` to search paths and code. Open **Tools → History** to compare revisions or **Tools → Trash** to restore files. |
| Invite an editor | In **Tools → Access**, the owner can add or remove collaborators by Clerk ID. |
| Share a copy | Owners can use **Share** to [publish a read-only snapshot](docs/README.md#public-snapshots), download a ZIP or send a public GitHub repository URL to Vercel. |

## Architecture

Next.js serves two browser runtimes. The playground bundles React and a JSX transform. Saved projects and runnable snapshots use WebContainers to install packages and start a Node.js server on the visitor’s device.

```mermaid
flowchart TB
    V["Next.js on Vercel"] --> G
    V --> E
    V --> S
    subgraph Browser["Browser tab"]
        G["Guest playground"] --> R["Sandboxed React preview"]
        E["Project editor"] -->|Saved files| W["WebContainer"]
        S["Read-only snapshot"] -->|Run after review| W
    end
    C["Clerk"] -->|Session and token| E
    E <-->|Files and revisions| D[("Convex")]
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
| [Playground](src/features/playground/) | Runs JSX and the challenge checks in a sandboxed frame. |
| [Projects](src/features/projects/) and [editor](src/features/editor/) | Manage the workspace, CodeMirror, search, history and draft recovery. |
| [Preview](src/features/preview/) | Mounts project files, starts Node.js and connects the terminal and npm controls. |
| [Exchange](src/features/exchange/) | Reviews ZIP files and snapshot selections, and validates Vercel repository URLs. |
| [Convex](convex/) | Checks project access and stores files, revisions, collaborators and snapshots. |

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

Open the [guide](https://polaris.ansht.in/guide) to enable a high contrast theme. The setting stays in this browser.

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
node src/features/tools/check-search.mjs
node --import tsx src/features/exchange/check-archive.mjs
npm run build
node scripts/check-play.mjs
```

Stop the development server before building. Both `npm run dev` and `npm run build` bundle the playground runtime automatically. To test the playground alone, run `npm run build:play` followed by `node scripts/check-play.mjs`.

## Deployment

Vercel hosts the Next.js app. [Deploy Convex separately](docs/README.md#deployment) and preserve the [cross-origin headers](next.config.ts) for WebContainers. Review the [WebContainer terms](https://webcontainers.io/enterprise) before commercial use.

[Privacy](docs/README.md#privacy) · [Troubleshooting](docs/README.md#troubleshooting) · [Report an issue](https://github.com/Ansh-699/polaris/issues/new)
