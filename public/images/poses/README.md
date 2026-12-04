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

## Expected Filenames (16 Poses)

### Studio (Indoor) — 8 Poses

| Category | Pose Title | Filename | Default `photoFocalPoint` |
| :--- | :--- | :--- | :--- |
| Solo Portrait | 45° Back-Foot Weight Shift | `solo-weight-shift.jpg` | `center top` |
| Solo Portrait | Over-the-Shoulder Studio Glance | `solo-over-shoulder.jpg` | `center 20%` |
| Couple | Forehead-to-Temple Close Connection | `couple-forehead-close.jpg` | `center 25%` |
| Couple | Studio Stool & Back-Hug Editorial | `couple-studio-stool.jpg` | `center 24%` |
| Graduation / Convocation | Scroll & Gown Diagonal Stance | `grad-scroll-diagonal.jpg` | `center top` |
| Graduation / Convocation | Classic Studio Seated Regalia Portrait | `grad-studio-chair.jpg` | `center 22%` |
| Editorial / Fashion | Jawline Fingertip Frame | `editorial-jawline-frame.jpg` | `center 24%` |
| Editorial / Fashion | Apple-Box & Stool Diagonal Lean | `editorial-seated-lean.jpg` | `center 25%` |

### Outdoor — 8 Poses

| Category | Pose Title | Filename | Default `photoFocalPoint` |
| :--- | :--- | :--- | :--- |
| Solo Portrait | Relaxed Wall Lean & Pocket Anchor | `solo-wall-lean.jpg` | `center 22%` |
| Solo Portrait | Golden-Hour Hair Tuck & Stroll | `solo-golden-walk.jpg` | `center top` |
| Couple | Stroll Hand-in-Hand & Look Back | `couple-walk-glance.jpg` | `center 30%` |
| Couple | Park Bench Wrap & Chin-on-Shoulder | `couple-seated-wrap.jpg` | `center 28%` |
| Graduation / Convocation | Hero Low-Angle Cap Toss | `grad-cap-toss.jpg` | `center 30%` |
| Graduation / Convocation | Classic Stole Hold & Architectural Step | `grad-stole-step.jpg` | `center 25%` |
| Editorial / Fashion | Sculpted Triangle Arm & Power Stance | `editorial-triangle-power.jpg` | `center 24%` |
| Editorial / Fashion | Mid-Stride Street Lookbook Turn | `editorial-archway-stride.jpg` | `center 26%` |
