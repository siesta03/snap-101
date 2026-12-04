# Pose Reference Photos — Drop-In Guide

Snap 101's Posing Assistant is built with a **photo-ready architecture**. Until real reference photography is added to this directory, cards and detail modals render crisp vector silhouette guides with a subtle `"Photo slot ready"` badge in **Photo Reference** and **Overlay** modes—with zero broken images or 404 errors.

## Image Specifications

- **Recommended Aspect Ratio:** `4:5` vertical portrait (e.g. `800×1000 px` or `960×1200 px`)
- **Format:** `WebP` (`.webp`, recommended) or progressive `JPEG` (`.jpg`)
- **Target File Size:** `< 200 KB` per image (keeps client-side browsing instant on mobile)
- **Framing & Focal Point:** Keep generous natural headroom near the top third; each pose entry defines a `photoFocalPoint` (CSS `object-position`, e.g., `'center top'` or `'center 24%'`) so both `11:7` grid cards and `4:5` detail modals keep faces and eyes cleanly framed.

## How to Activate Photos (Zero Refactoring)

1. Drop your optimized image files into `public/images/poses/` using the exact slugs listed below.
2. In `src/data/poses.ts`, set the `photoUrl` property on each matching pose entry:
   ```ts
   photoUrl: '/images/poses/solo-weight-shift.jpg',
   ```
3. That's it! **Photo Reference** mode will automatically display the real photograph, **Overlay** mode will layer the translucent pose guide lines on top of the photograph, and if any file fails to load, the UI falls back seamlessly to the vector silhouette guide.

---

## Active Pose Reference Artworks (16 / 16 Included)

All 16 poses now include matching `4:5` minimalist charcoal-ink & soft watercolor reference artwork (`6` illustrated `.jpg` sketches + `10` crisp `800×1000` vector `.svg` sketches). You can swap any entry with a real photograph at any time by dropping a `.webp` or `.jpg` into this folder and updating `photoUrl` in `src/data/poses.ts`.

### Studio (Indoor) — 8 Poses

| Category | Pose Title | Active File | Status | Default `photoFocalPoint` |
| :--- | :--- | :--- | :--- | :--- |
| Solo Portrait | 45° Back-Foot Weight Shift | `solo-weight-shift.svg` | **Included (vector sketch)** | `center 20%` |
| Solo Portrait | Over-the-Shoulder Studio Glance | `solo-over-shoulder.svg` | **Included (vector sketch)** | `center 22%` |
| Couple | Forehead-to-Temple Close Connection | `couple-forehead-close.jpg` | **Included (sketch art)** | `center 20%` |
| Couple | Studio Stool & Back-Hug Editorial | `couple-studio-stool.svg` | **Included (vector sketch)** | `center 22%` |
| Graduation / Convocation | Scroll & Gown Diagonal Stance | `grad-scroll-diagonal.svg` | **Included (vector sketch)** | `center 20%` |
| Graduation / Convocation | Classic Studio Seated Regalia Portrait | `grad-studio-chair.svg` | **Included (vector sketch)** | `center 20%` |
| Editorial / Fashion | Jawline Fingertip Frame | `editorial-jawline-frame.jpg` | **Included (sketch art)** | `center 22%` |
| Editorial / Fashion | Apple-Box & Stool Diagonal Lean | `editorial-seated-lean.svg` | **Included (vector sketch)** | `center 22%` |

### Outdoor — 8 Poses

| Category | Pose Title | Active File | Status | Default `photoFocalPoint` |
| :--- | :--- | :--- | :--- | :--- |
| Solo Portrait | Relaxed Wall Lean & Pocket Anchor | `solo-wall-lean.jpg` | **Included (sketch art)** | `center 16%` |
| Solo Portrait | Golden-Hour Hair Tuck & Stroll | `solo-golden-walk.svg` | **Included (vector sketch)** | `center 22%` |
| Couple | Stroll Hand-in-Hand & Look Back | `couple-walk-glance.jpg` | **Included (sketch art)** | `center 26%` |
| Couple | Park Bench Wrap & Chin-on-Shoulder | `couple-seated-wrap.svg` | **Included (vector sketch)** | `center 26%` |
| Graduation / Convocation | Hero Low-Angle Cap Toss | `grad-cap-toss.jpg` | **Included (sketch art)** | `center 32%` |
| Graduation / Convocation | Classic Stole Hold & Architectural Step | `grad-stole-step.svg` | **Included (vector sketch)** | `center 18%` |
| Editorial / Fashion | Sculpted Triangle Arm & Power Stance | `editorial-triangle-power.jpg` | **Included (sketch art)** | `center 18%` |
| Editorial / Fashion | Mid-Stride Street Lookbook Turn | `editorial-archway-stride.svg` | **Included (vector sketch)** | `center 18%` |
