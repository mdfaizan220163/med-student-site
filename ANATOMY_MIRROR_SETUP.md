# DrFaizan Anatomy Mirror: setup guide

## 1. Files

| File | Put it at |
|---|---|
| `AnatomyMirror.jsx` | `components/AnatomyMirror.jsx` |
| `anatomyData.js` | `components/anatomyData.js` (same folder, imported as `./anatomyData`) |
| Page route | `app/anatomy-mirror/page.js` (App Router) or `pages/anatomy-mirror.js` (Pages Router) |
| Tracking files (recommended) | `public/mediapipe/...` (step 4) |
| 3D models (you supply) | `public/models/anatomy/head.glb`, `hand.glb`, `upper_body.glb` (step 5) |
| Credits | `public/models/anatomy/ATTRIBUTION.txt` (step 6) |

## 2. Install

```bash
npm i three @mediapipe/tasks-vision
```

If Next.js complains about importing `three/examples/jsm/...`, add this to `next.config.js`:

```js
module.exports = { transpilePackages: ['three'] };
```

## 3. Page route

App Router, `app/anatomy-mirror/page.js`:

```jsx
import AnatomyMirror from '@/components/AnatomyMirror';
export const metadata = { title: 'Anatomy Mirror | DrFaizan' };
export default function Page() { return <AnatomyMirror />; }
```

If `@/` is not set up in your project, import with a relative path such as `../../components/AnatomyMirror`.
Pages Router: same body in `pages/anatomy-mirror.js` with `export default function Page()`.
The component already has `'use client'`. Deploy over HTTPS (Vercel does this), because camera access needs it.

## 4. Self-host the tracking files (fixes the "Loading tracking models…" hang)

PowerShell, from the project root:

```powershell
mkdir public\mediapipe\models
Copy-Item -Recurse node_modules\@mediapipe\tasks-vision\wasm public\mediapipe\wasm
Invoke-WebRequest "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task" -OutFile public\mediapipe\models\hand_landmarker.task
Invoke-WebRequest "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task" -OutFile public\mediapipe\models\face_landmarker.task
Invoke-WebRequest "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task" -OutFile public\mediapipe\models\pose_landmarker_lite.task
```

If any local file is missing, the component falls back to the corresponding jsDelivr or Google Storage file independently. A partial local install will not force the other trackers to use missing local paths. The local WASM check uses `public/mediapipe/wasm/vision_wasm_internal.js`.

## 5. Real 3D anatomical models (required for real anatomy)

The package does not contain any anatomical GLB models. Without them the tool shows a clearly labelled **schematic fallback**, which is not anatomically accurate. Tracking can still work, but the schematic must not be mistaken for a real anatomical overlay.

**Where to get properly licensed models** (check the exact licence and version on each site before use):

- Z-Anatomy: open anatomical atlas, published under CC BY-SA. Download the Blender file, delete everything except what you need, and export.
- BodyParts3D (DBCLS, Japan): CC BY-SA.
- NIH 3D: a mix of licences. Check each model.

CC BY-SA means you must credit the source, and any adapted model you publish must stay under the same licence. Make sure that suits your site.

**Required model format**

1. `.glb` (glTF binary). Do not use Draco or Meshopt compression (the loader is not configured for it).
2. Y-up, **facing +Z** (the front of the face or palm toward +Z). If a model comes in rotated, fix it with `rotationDeg` in `MODELS` at the top of `AnatomyMirror.jsx`.
3. Keep the original mesh names. The component classifies meshes by name:
   - `head.glb`: skull bones (`Frontal bone`, `Mandible`, ...), brain (`Frontal lobe`, `Cerebellum`, ...), eyes (`Eyeball`, `Medial rectus`, ...), facial muscles (`Masseter`, `Orbicularis oculi`, ...). **Export skull, brain, eyes and muscles from the same source file** so they stay registered to each other.
   - `hand.glb`: one mesh per bone. Phalanges and metacarpals need the finger in the name (`Proximal phalanx of index finger`) or ordinal numbering (`First metacarpal bone`). Carpals (`Scaphoid`, ...) and forearm `Radius`/`Ulna` are optional.
   - `upper_body.glb`: `Clavicle`, `Humerus`, `Radius`, `Ulna`, one set per side (`.l` / `.r`). Model in anatomical position (arms down).
   - A `.l` / `.r` suffix lets the tool use real left and right bones. If a hand model has only one side, the other is mirrored.
4. Keep each file under about 25 MB (decimate in Blender if needed).

Meshes whose names are not recognised are hidden, not guessed.

## 6. Credits file

Create `public/models/anatomy/ATTRIBUTION.txt` listing, for each model: title, author or project, source URL, licence and version, and any changes you made. Link it from your site footer.

## 7. Aligning the skull to your head

Open the page, press Start, choose **Solid**, set Transparency to about 50%, and use the **Fit to my head** sliders. Settings are saved in your browser. If the whole model is rotated or upside down, fix `rotationDeg` for `head` in `MODELS` instead. Sliders only fine-tune.

## 8. Test checklist

1. Page loads, Start camera, permission prompt appears, the status text steps through the loading stages.
2. Tracking panel shows Face: tracked and moving head angles.
3. Hold up a hand: Hands shows right or left. If it shows the wrong hand, tick **Swap left/right hands**.
4. With models installed, the Tracking panel shows `head ✓ hand ✓ upper ✓`.
5. Tap a label or a structure: the information panel fills.
6. Stop camera, then leave the page: the camera light must switch off.
7. Test on an Android phone in Chrome (front camera) and on a tablet.

## 9. Known limits

- When licensed GLB assets are installed, the overlay uses generic adult models scaled from landmarks. It shows typical positions, not your anatomy. Without the assets, the visible fallback is schematic only.
- Head orientation comes from face landmarks. Depth is estimated, so strong head turns can drift.
- Eyes, brain and muscles follow the head rigidly. No gaze tracking, no facial deformation.
- Bone twist about its own axis (forearm pronation/supination) is not tracked for the upper-body layer. Hand bones use the palm orientation.
- Facing away uses body pose to place the head, so it is less exact than the face view. Side profiles are not tracked.
- Scapula, ribs and thorax are not included.
- The study notes are a revision aid. Check them against your textbook.