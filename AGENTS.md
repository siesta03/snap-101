# Snap 101 — Workspace Agent Rules

Read `@SNAP101_MASTER_SPEC.md` carefully before planning or modifying any feature. It is the single source of truth for Snap 101's architecture, optical formulas, design tokens, TypeScript data contracts, and phased milestones.

## Mandatory Rules

1. **Design System — Soft UI Light Mode + Neutral Darkroom Viewport**
   - Use Soft UI light-mode surfaces for all application chrome, navigation, and controls:
     - Base canvas: `#E8EDF2`
     - Secondary panels: `#F1F5F9`
     - Elevated cards / frosted surfaces: `#FFFFFF`
   - Use generous rounded corners (`rounded-[1.5rem]` for cards, `rounded-[2.5rem]` for hero panels/stages) and smooth, reduced-motion-safe entrance transitions (`200ms`–`350ms` ease-out).
   - Use clean technical blue (`#2563EB`) for active controls and subtle amber (`#D97706`) for camera metering and warning highlights.
   - Use a color-neutral calibrated darkroom viewport (`#181A1C` to `#222528`) strictly for photo previews, camera viewfinders, histograms, and HUD bars so surrounding chrome never skews perceived exposure or white balance.
   - **Prohibited:** Avoid dark purple palettes, generic dark-purple SaaS gradients, neon cyberpunk glows, or cluttered dashboard tables.

2. **Pure, Unit-Tested Optical Math in `src/engine/`**
   - Keep all optical physics, exposure triangle ($\Delta EV$) calculations, depth-of-field blur, focal length FOV/compression, motion streak math, ISO grain curves, and Kelvin-to-RGB color transforms pure, side-effect-free, and unit-tested with Vitest inside `src/engine/`.
   - Never duplicate optical math inside React components or Zustand stores.

3. **100% Client-Side Architecture (No Paid APIs)**
   - Never add paid API dependencies, API keys, authentication gates, or mandatory backend databases.
   - Every core feature (camera simulation, image upload previews, framing sandbox, lighting preview, posing library, and interactive lessons) must execute locally in the browser with zero server latency.

4. **Mandatory Pre-Completion Verification**
   - Always run the full verification suite and confirm `0` errors before finishing any task:
     ```sh
     npm run typecheck && npm run test -- --run && npm run build
     ```
   - Also run `npm run lint` when adding or refactoring TypeScript/React code.

## Workspace Directory Conventions

The active workspace layout maps to `@SNAP101_MASTER_SPEC.md` as follows:

- `src/engine/` — Pure optical math, discrete stop tables, and simulation logic + Vitest unit tests (authoritative home for optical calculations).
- `src/store/` — Zustand camera and application state stores.
- `src/types/photography.ts` — Shared TypeScript interfaces from Section 6 of `@SNAP101_MASTER_SPEC.md`. Always inspect before changing contracts; never use `any`.
- `src/components/ui/` — Reusable Soft UI light-mode components and calibrated darkroom viewport primitives.
- `src/features/simulator/` — Camera Settings & Focal Length Simulator.
- `src/features/knowledge/` — Interactive Knowledge Hub & "Fix This Shot" challenges.
- `src/features/framing/` — Framing & Composition Sandbox.
- `src/features/posing/` — Posing Assistant & Director's Guide.
- `src/data/` — Typed presets, pose catalogs, navigation manifests, and lesson definitions.

## Engineering & UX Guardrails

- **Real Photographic Increments:** Camera controls must snap to real photographic stops (e.g., `f/1.4`, `f/2.0`, `f/2.8`, `1/250`, `ISO 200`), not arbitrary continuous decimals.
- **60 FPS Canvas Hygiene:** Decouple `requestAnimationFrame` loops from React state by driving canvas renders via refs and `useCameraStore.subscribe()`.
- **Accessibility (WCAG AA):** Use semantic landmarks (`<header>`, `<nav>`, `<main>`), keyboard-operable controls, visible `:focus-visible` outlines, non-color-only active indicators, and descriptive ARIA attributes.
- **Bundle Hygiene:** Keep future Phase 3 3D packages (`three`, `@react-three/fiber`, `@react-three/drei`) isolated behind `React.lazy` dynamic imports — never import them in shared entry files.
