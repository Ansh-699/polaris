[![Polaris](docs/banner.svg)](https://polaris.ansht.in)

**[Live app](https://polaris.ansht.in)** · [Documentation](docs/README.md) · [Setup](#setup) · [Architecture](docs/README.md#architecture)

# Polaris

Polaris is a browser editor for building and previewing Node.js projects. Sign in, choose **New**, and give your project a name. The editor saves your files to Convex. A WebContainer runs the project in your browser, so you can see the result alongside the terminal output.

- **Code** — organize files into folders, double-click a file to pin its tab, and navigate large files with the CodeMirror minimap.
- **Preview** — run the project’s install and start commands, inspect the logs, and open the running app in the preview pane.

Try the [one-file example](docs/README.md#first-preview) to run a small HTTP server without installing anything on your computer.

## Setup

Use Node.js 24, npm, a [Clerk application](https://dashboard.clerk.com/) and a [Convex project](https://dashboard.convex.dev/). The editor and preview work without AI credentials.

```sh
git clone https://github.com/Ansh-699/polaris-public.git
cd polaris-public
npm ci
```

1. Enable the [Clerk and Convex integration](https://docs.convex.dev/auth/clerk). The JWT template and its audience must both be `convex`.
2. In `.env.local`, set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` using the Clerk development instance.
3. Set `CLERK_JWT_ISSUER_DOMAIN` on the **Convex development deployment** to the issuer URL shown by Clerk.
4. Run `npx convex dev`. Select your project and leave the process running. The CLI writes the deployment name and public Convex URL to `.env.local`.
5. In a second terminal, run `npm run dev` and open [localhost:3000](http://localhost:3000).

## Checks

Run these against a development setup with `ANTHROPIC_API_KEY` unset. Start the local server before the route check.

```sh
npm run build
node scripts/check-no-ai.mjs http://localhost:3000
```

The [route check](scripts/check-no-ai.mjs) verifies the homepage, preview headers, disabled AI routes and authentication requirements for GitHub actions. For a manual check, [create a project, reload it and run the preview](docs/README.md#first-preview).

## Documentation

[How autosave works](docs/README.md#autosave) · [Production deployment](docs/README.md#deployment) · [Optional integrations](docs/README.md#optional-integrations) · [Troubleshooting](docs/README.md#troubleshooting)

This repository has no license file. Confirm permission before redistributing the source and review [WebContainer terms](https://webcontainers.io/enterprise) for commercial use.
