# Snap 101

[![CI](https://github.com/<OWNER>/snap-101/actions/workflows/ci.yml/badge.svg)](https://github.com/<OWNER>/snap-101/actions/workflows/ci.yml)

**Snap 101** is a 100% client-side, browser-based photography learning hub and interactive visual sandbox covering camera exposure mechanics, optical physics, composition framing, and posing guidance.

> Replace `<OWNER>` in the badge URL above with your GitHub username or organization name once the repository is pushed to GitHub.

## Tech Stack

- **Framework:** React 19 + TypeScript (Strict Mode)
- **Build Tool:** Vite
- **Styling:** Tailwind CSS v4 (Soft UI light-mode chrome + calibrated neutral darkroom viewport)
- **State Management:** Zustand
- **Icons:** Lucide React
- **Testing:** Vitest + Testing Library + jsdom

## Getting Started

### Prerequisites

- Node.js (v22+ recommended for full Vitest 5 / Testing Library compatibility; CI workflows are configured in `.github/workflows/`)
- npm

### Local Setup

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Vite development server (`base: '/'`). |
| `npm run typecheck` | Run strict TypeScript checking (`tsc --noEmit`). |
| `npm run lint` | Run ESLint across `src/` and `vite.config.ts`. |
| `npm run test` | Run Vitest in watch mode. |
| `npm run test -- --run` | Run the full unit and component test suite once. |
| `npm run build` | Build the production bundle into `dist/`. |
| `npm run preview` | Preview the built production bundle locally. |

## GitHub Actions CI/CD & Pages Deployment

- **CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)):** Runs `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test -- --run`, and `npm run build` on every push and pull request targeting `main`.
- **GitHub Pages ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)):** Automatically builds and deploys `./dist` to GitHub Pages on pushes to `main` (or manual `workflow_dispatch`).
- **Base Path & Routing:** `vite.config.ts` automatically sets `base: '/snap-101/'` whenever `GITHUB_ACTIONS=true` and `'/'` locally. Top-level navigation uses URL hash routing (`#simulator`, `#knowledge`, `#framing`, `#posing`), so reloads and deep links work cleanly on GitHub Pages without server-side rewrites.

### Enabling GitHub Pages

1. Push the repository to GitHub with `main` as the default branch.
2. In your repository, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Trigger the workflow by pushing to `main` or running **Deploy to GitHub Pages** manually from the **Actions** tab.

## Architecture & Agent Rules

- Master specification: [`SNAP101_MASTER_SPEC.md`](./SNAP101_MASTER_SPEC.md)
- Persistent workspace rules: [`AGENTS.md`](./AGENTS.md)
