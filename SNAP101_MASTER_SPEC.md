# Snap 101 — Master Project Specification & Agent Reference

> **Purpose:** This document is the single source of truth for building **Snap 101**, an interactive web platform for beginner and intermediate photographers. All AI coding agents and contributors must read and follow these architectural constraints, mathematical models, design tokens, and phased milestones before writing code.

---

## 1. Project Identity & Core Vision

**Snap 101** is a fast, browser-based photography learning hub and interactive visual sandbox. Unlike fragmented legacy simulators or heavy paid desktop 3D studio software, Snap 101 unifies camera exposure mechanics, focal length optics, composition framing, lighting visualization, and subject posing guidance inside one modern web application.

### Target Audience

- **Beginners:** Photographers moving off Auto mode who need instant visual cause-and-effect feedback for aperture, shutter speed, ISO, white balance, and composition.
- **Intermediates:** Shooters practicing intentional lighting setups, lens compression choices, and directing subjects naturally during shoots (portraits, events, convocations, editorial, and action).

### Core Product Pillars

1. **Camera Settings Simulator:** Real-time interactive viewfinder demonstrating Exposure Triangle trade-offs, White Balance color casts, Focal Length perspective/compression, and Sensor Crop Factor.
2. **Framing & Composition Sandbox:** Interactive viewfinder with toggleable composition guides, aspect ratio cropping, sample scenes, user photo uploads, and actionable framing feedback.
3. **Lighting Visualizer:** Interactive studio lighting planner transitioning from a lightweight 2D top-down + multi-pass blended preview (Phase 2) to a real-time 3D lighting sandbox (Phase 3).
4. **Posing Assistant:** Filterable pose reference library with silhouette overlays, verbal director cues, and common-mistake corrections.
5. **Interactive Knowledge Hub:** Concise, hands-on lessons embedding live mini-widgets and "Fix This Shot" challenges rather than passive walls of text.

### Non-Goals (Scope Guardrails)

- Do **not** build a full RAW photo editor or Lightroom clone.
- Do **not** require user authentication, paid cloud APIs, or a mandatory backend database for core simulator tools. The application must be **client-side first** so core tools work instantaneously with zero server latency.
- Do **not** implement physically exact ray-tracing in Phase 1 or Phase 2; prioritize real-time 60 FPS perceptual accuracy that teaches photographic intuition cleanly.

---

## 2. Tech Stack & Architectural Decisions

All agents must adhere to the following stack unless explicitly instructed otherwise by the project owner:

| Layer                        | Technology                                                               | Rationale                                                                                                           |
| :--------------------------- | :----------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------ |
| **Framework**                | React 19 + TypeScript (Strict Mode)                                      | Component modularity and type-safe camera/lighting state contracts.                                                 |
| **Build Tool**               | Vite                                                                     | Fast HMR and clean code-splitting for heavy canvas/3D modules.                                                      |
| **Styling**                  | Tailwind CSS                                                             | Utility-first styling matching the custom Soft UI / Glassmorphism tokens.                                           |
| **State Management**         | Zustand                                                                  | Lightweight, zero-boilerplate stores for high-frequency slider/canvas updates without unnecessary React re-renders. |
| **Routing**                  | React Router (or TanStack Router)                                        | Clean URL structure (`/simulator`, `/framing`, `/lighting`, `/posing`, `/learn/:slug`).                             |
| **2D Rendering (Phase 1-2)** | HTML5 Canvas 2D API / WebGL Shaders                                      | Smooth 60 FPS layered blur, motion trails, noise grain, and Kelvin tinting.                                         |
| **3D Rendering (Phase 3)**   | Three.js + React Three Fiber (`@react-three/fiber`, `@react-three/drei`) | Lazy-loaded 3D lighting & posing sandbox (`React.lazy`) so initial bundle size stays small.                         |
| **Icons & Motion**           | `lucide-react` + CSS / Motion transitions                                | Crisp technical camera iconography and subtle blur-fade entrance transitions.                                       |
| **Content Storage**          | Local Markdown/MDX + Typed JSON manifests                                | Zero-cost static hosting on Vercel or GitHub Pages.                                                                 |

### Performance & Rendering Rules

- **Decouple animation loops from React state:** Drive `requestAnimationFrame` loops inside refs or subscribe directly to Zustand via `useCameraStore.subscribe()` so sliders and moving canvas elements never trigger full DOM tree re-renders at 60 FPS.
- **Lazy-load heavy modules:** Any Three.js, GLTF loader, or large sample image pack must be dynamically imported only when the user navigates to that route.
- **Responsive First:** Desktop shows a split workspace (interactive stage on the left/top, tactile controls on the right/bottom). Mobile stacks the viewfinder sticky at the top with compact thumb-friendly control drawers underneath.

---

## 3. Design System & UI/UX Standards

Snap 101 follows a **clean, minimalist Soft UI / iOS-inspired light-mode glassmorphism** aesthetic for the application shell, paired with a **color-neutral calibrated darkroom frame** strictly around photo/viewfinder canvases so surrounding UI brightness never skews perceived exposure or white balance.

### Visual Tokens

- **App Background Surfaces:** `#E8EDF2` (base canvas), `#F1F5F9` (secondary panels), `#FFFFFF` (elevated cards with subtle border/glass blur).
- **Calibrated Viewfinder Surround:** Neutral charcoal `#181A1C` to `#222528` exclusively for the active camera viewport, histogram, and HUD bars.
- **Primary Accent:** Clean technical blue `#2563EB` (active controls) and subtle amber `#D97706` (camera metering/warning highlights).
- **Prohibited Aesthetics:** Avoid generic dark-purple SaaS gradients, neon cyberpunk glows, or cluttered dashboard tables.
- **Radii & Motion:** Generous rounded containers (`rounded-[1.5rem]` for cards, `rounded-[2.5rem]` for hero panels) with smooth blur-fade entrance transitions (`200ms` to `350ms` ease-out).

### Tactile Photography UX Patterns

- Camera dials and sliders must snap to **real photographic stop increments** (full stops or one-third stops), not arbitrary continuous decimals (e.g., `f/1.4`, `f/2.0`, `f/2.8`, `f/4.0`, `f/5.6`, `f/8`, `f/11`, `f/16`).
- Every simulator must display a concise, plain-English **Live Diagnostic Pill** summarizing current trade-offs (e.g., _"Balanced exposure - Shallow depth of field - Motion frozen - Minimal noise"_).
- Include a one-click **"Reset to Baseline"** and curated **"Scenario Presets"** (e.g., _Bright Sun Portrait_, _Night Street Action_, _Indoor Low Light_, _Silky Waterfall_).

---

## 4. Repository Directory Structure

Agents must place new files according to this structure:

```text
snap-101/
├── public/
│   ├── assets/
│   │   ├── scenes/           # Multi-layer PNG/WebP plates (bg, subject, moving)
│   │   ├── lighting-passes/  # Pre-lit portrait layers for Phase 2 Lighting V1
│   │   ├── silhouettes/      # SVG posing overlay guides
│   │   └── models/           # Compressed .glb/.gltf assets for Phase 3 3D Studio
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── routes.tsx
│   ├── components/
│   │   ├── ui/               # Reusable Soft UI cards, sliders, segmented pills, modals
│   │   ├── layout/           # Navbar, workspace split shells, mobile drawers
│   │   └── hud/              # Camera HUD bar, EV meter, live histogram, diagnostic pill
│   ├── features/
│   │   ├── simulator/        # Module 1: Camera Settings & Focal Length Simulator
│   │   │   ├── engine/       # Pure TS optical math + Canvas 2D / WebGL renderer
│   │   │   ├── components/   # ViewfinderCanvas, ControlDeck, PresetBar
│   │   │   └── store.ts      # Zustand camera state store
│   │   ├── framing/          # Module 2: Composition & Framing Sandbox
│   │   ├── lighting/         # Module 3: 2D Studio Planner (V1) & 3D Studio (V2)
│   │   ├── posing/           # Module 4: Posing Library & Director Cues
│   │   └── learn/            # Module 5: Interactive Lessons & "Fix This Shot" quizzes
│   ├── data/
│   │   ├── presets.ts        # Camera scenario presets
│   │   ├── poses.ts          # Structured pose catalog
│   │   └── lessons/          # Interactive lesson definitions
│   ├── lib/
│   │   ├── optics.ts         # Exposure, DOF, FOV, and Kelvin-to-RGB pure functions
│   │   └── imageUtils.ts     # Client-side image resize, luminance histogram, noise gen
│   └── types/
│       └── photography.ts    # Shared TypeScript interfaces
├── SNAP101_MASTER_SPEC.md    # This master specification
└── package.json
```

---

## 5. Core Modules & Engineering Specifications

### Module 1: Camera Settings & Focal Length Simulator (`/simulator`)

#### Interactive Controls

1. **Aperture ($N$):** Discrete stops `[1.4, 1.8, 2.0, 2.8, 4.0, 5.6, 6.3, 8.0, 11, 16, 22]`.
2. **Shutter Speed ($t$):** Discrete fractions from `1/4000s` down to `20s` (e.g., `1/1000`, `1/500`, `1/250`,`1/160`, `1/125`, `1/60`, `1/30`, `1/15`, `1/8`, `1/4`, `1/2`, `1`, `5`, `10`, `15`, `20`).
3. **ISO:** `[100, 200, 400, 800, 1600, 3200, 6400, 12800,25600]`.
4. **White Balance (Kelvin $K$):** Continuous slider (`2500K` to `10000K`) + quick presets (`Tungsten 3200K`, `Fluorescent 4000K`, `Daylight 5500K`, `Cloudy 6500K`, `Shade 7500K`).
5. **Focal Length ($f$):** `[18, 24, 35, 50,70, 85, 135, 200]` mm.
6. **Sensor Format Toggle:** Full Frame ($C = 1.0$) vs. APS-C ($C = 1.5$ or $1.6$ Canon) to teach crop factor equivalence.
7. **Shooting Mode Toggle:** Manual (`M`), Aperture Priority (`Av/A`), Shutter Priority (`Tv/S`).

#### Optical & Mathematical Models (`src/lib/optics.ts`)

All visual effects must be derived deterministically from real photographic math:

1. **Exposure Value Offset ($\Delta EV$):**
   Given a scene's balanced baseline $(N_0, t_0, \text{ISO}_0)$ and current user settings $(N, t, \text{ISO})$:
   $$\Delta EV = \log_2\left(\frac{\text{ISO}}{\text{ISO}_0}\right) + \log_2\left(\frac{t}{t_0}\right) - 2\log_2\left(\frac{N}{N_0}\right)$$
   - **Brightness Multiplier:** Map $\Delta EV$ to display luminance gain with soft highlight roll-off (filmic shoulder curve) so overexposure clips highlights smoothly rather than turning flat grey. Clamp meter display between $-3$ EV and $+3$ EV with blinking arrows beyond limits.

2. **Background Depth-of-Field Blur Radius ($r_{\text{blur}}$):**
   Blur increases with wider aperture (lower $N$) and longer effective focal length ($f_{\text{eq}} = f \times C$):
   $$r_{\text{blur}} = k_{\text{dof}} \cdot \frac{f_{\text{eq}}}{N \cdot f_{\text{ref}}}$$
   where $f_{\text{ref}} = 50\text{ mm}$ and $k_{\text{dof}}$ is a scene-calibrated pixel blur constant (e.g., `24` px at $f/1.4$, `50mm`). Apply $r_{\text{blur}}$ exclusively to the **Background Plane** and distant bokeh highlights while keeping the **Subject Plane** sharp.

3. **Focal Length & Background Compression Simulation:**
   When the user changes focal length $f$ while maintaining constant subject framing ("stepping back with a longer lens"):
   - Compute effective focal length: $f_{\text{eq}} = f \times C$.
   - Compute horizontal field of view for a $36\text{ mm}$ full-frame reference width:
     $$\text{FOV} = 2 \arctan\left(\frac{36}{2 f_{\text{eq}}}\right)$$
   - **Layered Compression Effect:** Keep the midground subject at near-constant visual height while scaling the background layer proportionally to $f_{\text{eq}} / f_{\text{ref}}$. At `18mm`, the background appears wide and distant; at `85mm` to `200mm`, the background magnifies and compresses directly behind the subject.

4. **Motion Blur (Shutter Speed):**
   For animated scene elements (e.g., a running athlete, spinning pinwheel, or passing car with angular/linear speed $v$):
   $$L_{\text{streak}} = k_{\text{motion}} \cdot v \cdot t$$
   - At fast shutter speeds ($t \le 1/500\text{ s}$), render crisp frames.
   - At slower shutter speeds ($t \ge 1/60\text{ s}$), render directional multi-sample alpha trails or motion blur shader passes along the movement vector.
   - Trigger a **"Camera Shake Risk"** indicator when handheld shutter speed is slower than the reciprocal rule:
     $$t > \frac{1}{f_{\text{eq}}}$$

5. **ISO Sensor Noise:**
   Compute grain opacity $\alpha_{\text{noise}}$ logarithmically above base ISO (`100`):
   $$\alpha_{\text{noise}} = \text{clamp}\left(0, 0.55, \, k_{\text{iso}} \cdot \max\left(0, \log_2\left(\frac{\text{ISO}}{200}\right)\right)\right)$$
   Blend procedural luminance noise plus subtle chroma speckle at $\text{ISO} \ge 3200$, scaled slightly stronger in shadow regions.

6. **White Balance Color Shift:**
   Compare scene ambient color temperature ($K_{\text{ambient}}$, e.g., `5500K` daylight) against camera White Balance setting ($K_{\text{camera}}$):
   - Convert both $K_{\text{ambient}}$ and $K_{\text{camera}}$ to RGB multipliers using a standard Planckian locus / Kelvin-to-RGB approximation.
   - Apply the relative RGB ratio $(R_{\text{cam}}/R_{\text{amb}}, G_{\text{cam}}/G_{\text{amb}}, B_{\text{cam}}/B_{\text{amb}})$: setting camera WB _lower_ than ambient shifts the image cooler (blue); setting camera WB _higher_ than ambient shifts the image warmer (amber).

#### Layered Canvas Rendering Pipeline

Render the viewfinder in strict z-order each animation frame:

1. **Layer 0 (Background Plate):** Scaled by focal length compression, blurred by $r_{\text{blur}}$.
2. **Layer 1 (Subject Plate):** Sharp focal plane subject (e.g., portrait subject or still object).
3. **Layer 2 (Dynamic Moving Element):** Continuously animated subject (runner, cyclist, waterfall droplets, or rotating fan) drawn with shutter-dependent motion trails.
4. **Layer 3 (Exposure & White Balance Post-Pass):** Apply $\Delta EV$ exposure curve and Kelvin RGB tint.
5. **Layer 4 (ISO Grain Overlay):** Pre-generated tileable noise canvas offset randomly each frame at opacity $\alpha_{\text{noise}}$.
6. **Layer 5 (Viewfinder HUD):** Toggleable grid overlay, focus point reticle, live mini luminance histogram, and bottom technical strip (`1/250`, `f/2.8`, `ISO 200`, `5500K`, `50mm`, EV meter).

---

### Module 2: Framing & Composition Sandbox (`/framing`)

#### Features

- **Interactive Viewport:** Pan, zoom, and rotate an active camera crop frame over high-resolution built-in scenes (Street, Portrait, Architecture, Sports) **or** any user-uploaded local photo (processed 100% locally via `URL.createObjectURL`).
- **Toggleable Overlay Grids (SVG):**
  - Rule of Thirds ($3 \times 3$)
  - Golden Ratio / Phi Grid ($1 : 0.618 : 1$)
  - Fibonacci Spiral (flippable horizontally and vertically)
  - Dynamic Symmetry / Diagonal Triangles
  - Portrait Headroom & Eye-Line Guide
  - Center Crosshair
- **Aspect Ratio Switcher:** `3:2` (DSLR/Mirrorless native), `4:5` (Instagram Portrait), `16:9` (Cinema/YouTube), `1:1` (Square), `9:16` (Vertical Reels).
- **Interactive Framing Challenges (Practice Mode):** Present an uncropped wide scene with a defined focal point metadata coordinate $(x_s, y_s)$ and subject gaze direction. Score the user's crop based on:
  - Proximity of key focal point (e.g., subject's eye) to nearest rule-of-thirds intersection.
  - Proper **Lead Room / Nose Room** (more empty space in the direction the subject is facing or moving).
  - Absence of awkward limb/headroom clipping.

---

### Module 3: Lighting Visualizer (`/lighting`)

Implement in two distinct phases to guarantee rapid delivery without blocking the MVP.

#### Phase 2 Implementation (Lighting V1 — 2D Floorplan + Multi-Pass Portrait Blending)

- **Why:** Delivers photorealistic shadow falloff at 60 FPS with minimal asset weight.
- **Mechanism:** Capture or render a single neutral subject photographed from 8 fixed light directions (Front, $45^\circ$ Left, $45^\circ$ Right, $90^\circ$ Left, $90^\circ$ Right, Back Rim Left, Back Rim Right, Overhead Butterfly) plus a background plate.
- **Additive Light Mixing:** Because light is physically additive in linear color space, composite active light passes using additive (`lighter` / linear RGB sum) blending weighted by each light's intensity, inverse-square distance factor ($I \propto 1/d^2$), and gel RGB color tint.
- **Interactive Floorplan:** Drag lights around a top-down 2D studio diagram; display named lighting pattern badges automatically when positions match classics: **Rembrandt**, **Loop**, **Butterfly (Paramount)**, **Split**, and **Broad vs. Short Lighting**.

#### Phase 3 Implementation (Lighting V2 — Real-Time 3D Studio)

- Built with **React Three Fiber** inside a lazy-loaded route.
- Features a studio cyclorama backdrop, a rigged neutral 3D bust/mannequin (`.glb`), moveable `SpotLight` / `RectAreaLight` (softbox) rigs, barn-door spread sliders, RGB color gels, and a movable virtual camera synced with Module 1's focal length and exposure controls.

---

### Module 4: Posing Assistant & Director's Guide (`/posing`)

#### Phase 2 Implementation (Curated Director Library + Silhouette Overlays)

- **Filter Taxonomy:**
  - _Subject Count:_ Solo, Couple, Small Group.
  - _Category:_ Casual Portrait, Graduation / Formal, Editorial / Fashion, Street / Candid, Action / Sports.
  - _Framing:_ Close-Up, Waist-Up, Full Body, Seated.
- **Pose Card Anatomy:**
  - Clean SVG silhouette diagram showing weight distribution, shoulder angle, and hand placement.
  - **3-Second Director Cues:** Actionable verbal prompts photographers can say out loud to stiff subjects (e.g., _"Shift 80% of your weight onto your back foot,"_ _"Push your chin slightly forward and down toward the lens"_).
  - **Why It Works:** Brief visual psychology note (e.g., creating triangles with limbs, avoiding flat shoulders facing the camera).
  - **Common Mistake vs. Fix:** Side-by-side tip (e.g., _"Flat hand pressed to cheek"_ vs. _"Light fingertips resting gently along jawline"_).
  - **Camera Companion Spec:** Recommended focal length range and camera height (e.g., _Eye-level or slightly above, 50mm-85mm_).
- **Field Mode (Mobile Quick Reference):** A minimal bookmarkable "Shot List" drawer photographers can save to `localStorage` before an actual shoot.

#### Phase 3 Upgrade (Optional 3D Mannequin)

- Integrate a lightweight rigged GLTF mannequin inside the Phase 3 3D Studio with preset pose keyframes (avoid manual per-bone raw rotation unless inverse kinematics is implemented).

---

### Module 5: Interactive Knowledge Hub (`/learn`)

- Organized into bite-sized tracks:
  1. **Foundations:** Exposure Triangle, Stops Explained, Metering Modes, White Balance.
  2. **Lenses & Optics:** Focal Length & Compression, Aperture & Bokeh, Crop Factor.
  3. **Seeing Light:** Hard vs. Soft Light, Inverse Square Law, Natural Golden Hour vs. Harsh Midday.
  4. **Composition & Directing:** Visual Weight, Leading Lines, Directing Non-Models.
- **Interactive Embedding Rule:** Every lesson page must embed at least one **mini interactive control** (e.g., a compact 2-slider aperture vs. focal length demo) or a **"Fix This Shot" Challenge** where the user is given a flawed shot (e.g., blurry dark runner) and must dial in valid camera settings to pass.

---

## 6. Shared TypeScript Data Contracts (`src/types/photography.ts`)

All agents must conform to these interfaces to keep modules interoperable:

```typescript
export type ShootingMode = "M" | "Av" | "Tv";
export type SensorFormat = "full-frame" | "apsc-1.5" | "apsc-1.6";

export interface CameraSettings {
  aperture: number; // e.g., 2.8
  shutterSeconds: number; // e.g., 1 / 250 = 0.004
  iso: number; // e.g., 200
  whiteBalanceK: number; // Kelvin, e.g., 5500
  focalLengthMm: number; // e.g., 50
  sensorFormat: SensorFormat;
  mode: ShootingMode;
}

export interface SceneBaseline {
  id: string;
  name: string;
  description: string;
  ambientEv: number;
  ambientKelvin: number;
  baselineSettings: Pick<CameraSettings, "aperture" | "shutterSeconds" | "iso">;
  subjectMotionSpeed: number; // 0 (static) to 10 (fast sprint/vehicle)
  layers: {
    backgroundUrl: string;
    subjectUrl: string;
    movingElementUrl?: string;
  };
}

export interface DerivedExposureMetrics {
  evOffset: number; // Stops from balanced 0.0
  equivalentFocalMm: number; // focalLengthMm * cropFactor
  horizontalFovDeg: number;
  backgroundBlurPx: number;
  motionStreakPx: number;
  noiseAlpha: number;
  cameraShakeWarning: boolean;
  diagnosticSummary: string;
}

export type CompositionGuideType =
  | "none"
  | "rule-of-thirds"
  | "golden-ratio"
  | "fibonacci-spiral"
  | "diagonal-triangles"
  | "portrait-headroom";

export type AspectRatioPreset = "3:2" | "4:5" | "16:9" | "1:1" | "9:16";

export interface StudioLight {
  id: string;
  role: "key" | "fill" | "rim" | "background";
  enabled: boolean;
  angleDeg: number; // -180 to 180 around subject (0 = camera front)
  elevationDeg: number; // -30 to 90
  distanceM: number; // 0.5 to 5.0 meters
  powerStops: number; // relative output -3 to +3
  modifier: "bare" | "softbox" | "umbrella" | "snoot";
  gelColorHex: string; // '#FFFFFF' for neutral
}

export interface PoseReference {
  id: string;
  title: string;
  subjectCount: "solo" | "couple" | "group";
  category: "portrait" | "graduation" | "editorial" | "candid" | "sports";
  framing: "close-up" | "waist-up" | "full-body" | "seated";
  silhouetteSvgPath: string;
  directorCues: string[];
  whyItWorks: string;
  mistakeVsFix: {
    mistake: string;
    fix: string;
  };
  recommendedFocalMm: [number, number];
  cameraAngle: "low" | "eye-level" | "slightly-high";
}
```

---

## 7. Phased Implementation Roadmap

Agents must complete phases sequentially and verify all acceptance criteria before starting the next phase.

### Phase 1: Core MVP (Simulator + Foundations Hub)

- [ ] Initialize Vite + React + TypeScript + Tailwind CSS + Zustand scaffold.
- [ ] Build the Soft UI layout shell, top navigation, and calibrated neutral-gray viewfinder frame.
- [ ] Implement `src/lib/optics.ts` with unit tests verifying Exposure Triangle EV math, crop factor math, and Kelvin RGB conversion.
- [ ] Build **Module 1 (Camera Settings Simulator)** with at least 3 distinct scenes (e.g., _Daylight Street Portrait_, _Moving Runner Action_, _Dusk City Bokeh_).
- [ ] Implement live EV meter, camera shake warning, scenario presets, and live diagnostic text.
- [ ] Ship **Module 5 (Knowledge Hub)** with 4 foundational interactive lessons + 3 "Fix This Shot" mini-challenges.

### Phase 2: Visual Practice (Framing, Posing & 2D Lighting V1)

- [ ] Build **Module 2 (Framing & Composition Sandbox)** with pan/zoom crop viewport, SVG overlays, aspect ratios, local user photo upload, and 5 scored framing challenges.
- [ ] Build **Module 4 (Posing Assistant)** with at least 20 structured pose cards, filter chips, SVG silhouettes, director cues, and `localStorage` Shot List saving.
- [ ] Build **Module 3 (Lighting Visualizer V1)** with interactive 2D studio top-down floorplan, additive multi-pass lighting preview, gel tinting, and automatic pattern detection (_Rembrandt, Loop, Butterfly, Split_).

### Phase 3: Interactive 3D Studio & Polish

- [ ] Implement lazy-loaded **Module 3 (Lighting Visualizer V2)** in Three.js / React Three Fiber with moveable softboxes, color gels, inverse-square falloff, and virtual camera lens controls.
- [ ] Add optional preset-based 3D mannequin poses inside the 3D studio.
- [ ] Add shareable URL state encoding (e.g., `/simulator?f=2.8&s=250&iso=200&wb=5500&fl=85`) so users can share exact camera setups with friends or students.
- [ ] Run Lighthouse performance, mobile responsiveness, and accessibility audit.

---

## 8. Agent Execution Rules & Quality Guardrails

1. **Read Before Writing:** Before modifying any module, inspect `src/types/photography.ts` and `src/lib/optics.ts`. Never duplicate optical math inside UI components.
2. **Pure Math Separation:** Keep all physics, EV calculations, and color-temperature transforms in pure, side-effect-free TypeScript functions so they can be unit-tested with Vitest.
3. **Zero Placeholder Assets That Break Layout:** When building prototypes before final photography plates are supplied, generate clean procedural Canvas 2D vector/layered scenes (skyline bokeh circles, stylized portrait silhouette/figure, animated moving runner/wheel) so every feature works visually out of the box without broken `<img>` tags.
4. **Accessibility & Keyboard Control:** All camera sliders and toggles must support keyboard arrow stepping, ARIA labels announcing exact values (e.g., `"Aperture f/2.8"`), and sufficient text contrast (`WCAG AA`).
5. **Bundle Hygiene:** Never import `three` or `@react-three/fiber` inside shared entry files (`App.tsx`, `optics.ts`, or `simulator/`). Keep 3D dependencies strictly isolated inside dynamically imported Phase 3 modules.
6. **Commit & Documentation Discipline:** Whenever adding a new simulator preset, pose card, or lighting pattern, update its typed data manifest and verify TypeScript compilation (`tsc --noEmit`) with zero warnings or `any` casts.
