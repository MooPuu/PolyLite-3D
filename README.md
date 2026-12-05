# PolyLite 3D

**Lightweight Native 3D Modeling, Sculpting & Parametric Human Generator Studio** built with **Rust (Rayon)**, **Tauri v2**, **React + TypeScript**, **Three.js**, and a **Liquid Glass UI** (Light & Dark themes).

[![Release](https://img.shields.io/github/v/release/MooPuu/PolyLite-3D?style=flat-square&color=0A84FF)](https://github.com/MooPuu/PolyLite-3D/releases/latest)
[![License](https://img.shields.io/badge/platform-Windows%20x64%20%7C%20Web-34C759?style=flat-square)](#download)
[![Stack](https://img.shields.io/badge/stack-Rust%20%2B%20Tauri%20v2%20%2B%20Three.js-FF9F0A?style=flat-square)](#architecture)

---

## Download (Windows x64)

Grab the latest standalone builds from [GitHub Releases](https://github.com/MooPuu/PolyLite-3D/releases/latest):

- **`PolyLite-3D-1.0.0-Setup.exe`** (~3.6 MB) — Windows NSIS Installer (Start Menu shortcut + uninstaller)
- **`PolyLite-3D-1.0.0-Portable.exe`** (~6.6 MB) — Single-file portable executable (zero installation, all 66 character base `.obj` assets embedded inside)

---

## Key Features

### 1. Object Mode (Blender / 3ds Max / Maya Inspired)
- **12 Clean Primitives:** Cube, UV Sphere, Icosphere, Cylinder, Capsule, Cone, Torus, Hollow Tube, Mechanical Gear, Pyramid, Plane, and Sculpt Grid (10×10).
- **3D Transform Gizmos:** Move (`G`/`W`), Rotate (`R`), Scale (`S`), World/Local space toggle, and Grid/Angle Snapping.
- **Object Operations:** Duplicate (`Shift+D`), Join All Visible (`Ctrl+J`), Apply Transforms (`Scale`, `Rot+Scl`, `All`), Origin to Geometry, Drop to Floor (`Y=0`), Mirror X/Y/Z, Shade Smooth/Flat, Hide (`H`) / Unhide All (`Alt+H`), and Bake Modifiers.
- **5 Viewport Shading Modes & 3 Lighting Presets:** Solid, Solid + Wire, Wireframe, Clay/Sculpt, X-Ray; Studio 3-Pt, Daylight, Dramatic.

### 2. Sub-Object Edit Mode (`Tab` · Vert `1` / Edge `2` / Face `3`)
- **Extrude & Intrude:** Extrude Out (`E`), Extrude Individual (`Alt+E`), Extrude & Taper, and **Intrude Inward** (recessed pockets with adjustable depth & lip).
- **Subdivision:** Simple Quad Subdivide + **Smooth Catmull-Clark Subdivision** (Level 1 / Level 2, natively accelerated by Rust + Rayon).
- **Boolean (CSG) (`three-bvh-csg`):** Difference, Union, and Intersect using either **Quick Cutters** (Sphere / Cube / Cylinder) or **any other scene object**.
- **Topology & Shaping:** Inset (`I`), Bevel/Chamfer (`B`), Loop Cut / Slice, Bisect `-`/`+`, Symmetrize (X/Y/Z), Poke Faces, Bridge 2 Faces, Fill Face (`Shift+F`), Triangulate (`Ctrl+T`), Tris to Quads, Rip/Split Faces, Scale Each Face, Separate (`P`), Shrink/Fatten, Smooth, Randomize, To Sphere, Flatten X/Y/Z, Merge at Center, Merge by Distance, Flip/Recalculate Normals (`Shift+N`).
- **Selection Tools:** All (`A`), None (`Esc`), Invert (`Ctrl+I`), Grow (`+`), Shrink (`-`), Linked Island (`L`), Checker Deselect, and Select Boundary.

### 3. Real-Time Sculpt Mode
- **6 Surface Brushes:** Draw / Clay, Inflate, Smooth, Grab, Pinch, and Flatten with a 3D surface-aligned brush ring cursor.
- **Sculpt Controls:** Radius & Strength sliders, Invert / Carve (`Alt`), X-Axis Symmetry, and 1-click Subdivide Mesh (+Res).

### 4. Non-Destructive Modifier Stack (12 Stackable Modifiers)
- Subdivision Surface (Catmull-Clark), Mirror / Symmetry, Bevel / Chamfer, Solidify / Shell, Array / Cloner, Twist, Bend, Taper, Wave / Ripple, Cast / Spherize, Displace (Noise), and Wireframe Cage — with live sliders, reorder, toggle, and Apply to Mesh.

### 5. Focused Human Generator Studio (`Human` Tab)
Inspired by Sloyd Humans, HumGen3D, and MetaHuman Creator:
- **8 Base Archetypes:** Realistic Male/Female, Anime Male/Female, Superhero Male/Female, and Chibi/Nendoroid A/B.
- **5 Studio Sub-Tabs (`Base | Body | Face | Style | Pose`):**
  - **Base:** Age (`Youth → Elder`), Feminine ↔ Masculine blend, 8 Character Presets, 1-click Quick Export.
  - **Body:** 14 live parametric sliders (Height, Weight, Muscle, Belly, Shoulders, Chest, Waist, Hips, Head, Neck, Arms, Legs, Posture).
  - **Face:** 6 Facial Expressions + 8 Facial Sculpting sliders (Width, Jaw, Chin, Cheekbones, Nose, Brow, Forehead, Ears).
  - **Style:** 8 Skin Tones + Roughness, **12 3D Hairstyles**, **4 Facial Hair** options, **13 Clothing/Gear** options, and swappable Starter Kit Hands & Feet.
  - **Pose:** 8 Pose Presets (`A-Pose`, `T-Pose`, `Relaxed`, `Heroic`, `Victory`, `Action`, `Combat`, `Mid-Stride`) + 6 manual pose sliders.

### 6. Import / Export & Liquid Glass UI
- **Export:** `.GLB` / glTF, `.OBJ`, `.STL`, **`.USDZ`** (Apple AR / iOS / USD), and `.JSON` project save/load.
- **Import:** `.OBJ`, `.STL`, `.GLB` / `.GLTF`.
- **ExodeUI-Inspired Liquid Glass UI:** Floating translucent glass capsules over a full-bleed 3D canvas, Light & Dark themes, and collapsible Left (`T`) & Right (`N`) panels.

---

## Architecture

- **Frontend / Viewport:** React 19, TypeScript, Vite, Three.js (`OrbitControls`, `TransformControls`, `three-bvh-csg`)
- **Native Desktop & Geometry Kernel:** **Rust** + **Tauri v2** + **`rayon`** multithreaded parallel geometry/sculpt kernel (`src-tauri/src/geometry.rs`)

---

## Development

```bash
# Install dependencies
npm install

# Run web dev server (http://localhost:5173)
npm run dev

# Run native Tauri desktop app in dev mode
npm run tauri dev

# Build Windows NSIS Setup .exe & Portable .exe
npm run tauri:build
```
