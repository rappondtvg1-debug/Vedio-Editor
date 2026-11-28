# Visual & Technical Review — True-3D Open-Wheel Benchmark (`open-wheel-price-3d`)

## Comparison vs 2D-Cutout Pipeline (Research Notes)
- **True 3D Geometry**: Replaced 2D studio cutouts with 7 real high-polygon `.glb` models (98k–498k tris, ~1.6M tris total) loaded locally via Three.js `GLTFLoader`, normalized to flush wheel contact (`y = 0.012`), with authentic 3D parallax, PBR clearcoat/carbon speculars, and real racing liveries (Toyota Gazoo FT-60, Verstappen #30 Dallara F312, Campos Red Bull #20 F2 2024, Panasonic Jaguar Formula E, Metallic Blue Dallara DW12, and 2026 Oracle Red Bull RB22).
- **Real-Time Planar Mirror Reflections**: Added `THREE.Reflector` (1024×1024 mirror RT per active pillar top) beneath a translucent clearcoat lacquer coat + `ShadowMaterial` (`2048×2048 PCFSoftShadowMap`), producing ray-accurate upside-down sponsor/wheel reflections on every glossy pillar top.
- **3D-Extruded Typography & Reference Minimalism**: Removed all HTML top headers (100% pure 3D studio from frame 0 matching *Most Watched Motorsport Series*) and built 9-slice stacked 3D-extruded white `Kanit Black Italic` Baht counters (`฿350,000 → ฿560,000,000`).
- **Audio Sync**: Trimmed Official Formula 1 Theme (Brian Tyler) to `34.5s` (`100.1 BPM`, `-14 LUFS`), aligning the iconic brass anthem climax (`24.2s`) directly onto the Red Bull RB22 skyscraper ascent and wide pullback finale (`29.0s → 34.5s`).

## Measured & Visual QA Passes
- **`hyperframes check --json`**: `ok: true`, `0` errors across lint, runtime, layout, contrast, craft, and audio.
- **Pass 1 (`snap-3d-v1`) fixes**:
  - Added missing `lib/three/examples/jsm/utils/SkeletonUtils.js` transitive helper for `GLTFLoader`.
  - Fixed Dallara DW12 cutaway twin removal regex (`/(?:\.|LODA|CPIT)001_/`) to account for Three.js stripping `.` from glTF node names.
  - Smoothed 3D counter extrusion from 5 coarse slices to 9 ultra-tight slices (`0.015` step).
  - Softened `wallGlowLight` and faded it out during wide pullback to eliminate a specular hotspot over the `INDYCAR` badge.
- **Pass 2 (`snap-3d-v2`)**: Visually verified Go-Kart, IndyCar (cutaway gone, centered full-scale), Red Bull RB22, and the full 7-pillar wide finale — zero clipping, zero overlap, razor-sharp mirror reflections.
- **V2 Upgrade (`open-wheel-price-3d-v2.mp4`) — Official Series Logos, C² Transitions & Ackermann GARAGE Watermark**:
  - **Official Series Logos**: Replaced text badges on all 7 pillars with contrast-polished official series logos (`FIA CIK Karting`, `F4 South East Asia`, `FIA F3`, `FIA F2`, `ABB Formula E`, `NTT IndyCar Series` shield, red `F1` logo) centered cleanly near the top of the front-left (`+Z`) pillar face (`createOfficialLogoMesh`), with no side accent bars or model subtext to match *Most Watched Motorsport Series*.
  - **Blender-Style C² Spline Transitions**: Replaced piecewise hold/move camera segments with a Fritsch-Carlson monotone cubic Hermite (PCHIP) spline (`createMonotoneSpline`) for `s(t) ∈ [0, 6]`, continuous Gaussian-weighted Y tracking, overlapping pillar `riseStart` windows for live dual-pillar overtaking inside the frame, and early-onset log-space exponential wide pullback (`26.2s → 33.2s`).
  - **Auto-Contrast `Ackermann GARAGE` Watermark**: Processed the user's brush logo (`Raw Footages/ChatGPT Image Jun 19, 2026, 08_14_52 PM.png`) into lossless anti-aliased transparent cutouts (`watermark-white.png` / `watermark-dark.png`) kept verbatim as `"Ackermann GARAGE"`, smoothly crossfading from white to dark charcoal while the white F1 pillar occupies bottom-center.
  - **Pass 3 (`snap-3d-v3`) & Micro-Polish (`snap-3d-v4`)**: Verified 12 keyframes including live overtaking frames (`14.2s`, `15.0s`, `23.5s`), dark watermark legibility over white F1 pillar (`26.8s`), and wide 7-pillar finale (`33.8s`); adjusted IndyCar's mid-pullback label fade (`pullU` threshold `0.48`) and left clearance (`-2.40`) so `฿87,500,000` never grazes the F1 pillar edge during zoom-out (`30.2s`).
- **Audio note**: Loudness and beat grid were verified programmatically; audio was measured, not listened to directly.

## Kept Warnings & Rationale
- `composition_file_too_large` & `sweep_static`: Expected because the entire 7-car WebGL 3D scene runs deterministically inside `<canvas id="stage">` via `hf-seek`.
- `console_warning`: Standard Three.js glTF material extension info warning from external Sketchfab `.glb` files; zero runtime errors.
