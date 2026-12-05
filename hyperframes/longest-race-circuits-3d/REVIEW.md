# Visual & Audio QA Review — Day 7 (`2026-12-07_longest-race-circuits-nurburgring-3d`)

## v1 — 3D Pillar Data Comparison: Longest Race Circuits (2026-12-05)

### Architecture & Visual Standards (Cloned from Approved `Day 2 v2` Benchmark)
- **Pure 3D Studio Frame from `t = 0.0s → 46.0s`**: Verbatim `Ackermann GARAGE` watermark centered at `top: 258px`, ONE clean minimal borderless metric stamp **`TRACK LENGTH`** at `top: 314px`, ZERO heavy HTML cards, ZERO end-screen comment-bait text.
- **7 Real `.glb` Racing Vehicles + Planar Mirror `THREE.Reflector` + `ShadowMaterial` + High-Contrast Circuit Badges on `+Z` Face**:
  1. `MONACO` — `3.34 KM` (`f2_2024.glb`, Deep Riviera Navy `#162c52`)
  2. `SUZUKA` — `5.81 KM` (`alfa-romeo-c42.glb`, Crimson Slate `#8f1d28`)
  3. `SPA` — `7.00 KM` (`2026_redbull_rb22.glb`, Studio Gloss White `#f4f6fa`, dark obsidian high-contrast badge)
  4. `LE MANS` — `13.63 KM` (`audi_r8_lms_gt3_2016.glb`, Royal Blue `#0f3b8c`)
  5. `NORDSCHLEIFE` — `20.83 KM` (`lamborghini_huracan_gt3.glb`, Green Hell Emerald `#0e4d31`)
  6. `24H NÜRBURG` — `25.38 KM` (clean WRC `.glb` cloned from approved Day 2 v2 `05-wrc.glb`, Metallic Graphite `#1c2128`)
  7. `ISLE OF MAN TT` — `60.72 KM` (`2012_dallara_dw12.glb`, Matte Obsidian `#0e1015` with gold trim)
- **Silky C² Camera**: Fritsch-Carlson monotone cubic Hermite (PCHIP) spline (`createMonotoneSpline`), Gaussian continuous elevation tracking, early-onset log-space exponential wide pullback (`expLerp`) revealing **ALL 7 extruded KM counters** cleanly inside Universal Safe Box (`X: 90–890, Y: 250–1380`).
- **Owner's Curated Music Pool (`References/Song/`)**: ONE continuous unbroken `46.000s` slice (`8.0→54.0s`) from `Ogryzek - AURA Slowed (Official Visualiser).mp4` (main `+7.3 dB` Aura drop at `t = 20.0s` right into Nordschleife → 24H Nürburgring → Isle of Man TT).

### Visual QA Passes
- `hyperframes check --json`: **PASS (`0 errors`)**.
- `qa/safezone_v1/safezone_v1_sheet.jpg` & `frame-07-at-44.5s_safezone.jpg`: Caught photogrammetry pedestal artifact on `wrc_modern_e4e97d0d.glb` on Pillar #6; swapped cleanly to approved Day 2 v2 `05-wrc.glb`. Confirmed **ALL 7 extruded `KM` counters** (`3.34 KM` .. `60.72 KM`) are cleanly legible, non-overlapping, and strictly inside the Universal Safe Box during the wide finale hold.
- Cover Poster QA (`Exports/.../longest-race-circuits-nurburgring-3d-v1-cover.png` & `qa/safezone_v1/cover_v1_4x5_crop.jpg`): Re-stamped `Ackermann GARAGE` watermark at `y=318px` and nudged bottom Thai display headline to `y=1335–1545px` so ALL 7 KM counters + watermark sit 100% unclipped inside the `4:5` IG Grid Safe Zone.

### Final Export Metrics (`ffprobe` + `ebur128` + `astats` — verified programmatically)
- **Video**: `Exports/2026-12-07_longest-race-circuits-nurburgring-3d/longest-race-circuits-nurburgring-3d-v1.mp4` (`75.49 MB`, `46.000s`, `1080×1920 @ 60fps`, `H.264 yuv420p`, CRF 16).
- **Audio**: `AAC 48 kHz Stereo`, **`-14.00 LUFS`**, **`-4.10 dBTP`**, **`0` clipping samples**.
- **Transparency Note**: Audio loudness, drop alignment, and zero-clipping were verified programmatically (`ffprobe`, `ebur128`, `astats`) rather than heard directly by ear.

---

## v2 — Real 3D Extruded Circuit Track-Layout Models + Oversized Badges (2026-12-05)

### Upgrades Applied from Owner Feedback (`#80` + `#81`)
1. **Replaced all 7 unrelated car `.glb` models with REAL, ACCURATE 3D EXTRUDED CIRCUIT TRACK-LAYOUT SCULPTURES (`assets/circuits.json`)**:
   - Real-world GPS/SVG polylines verified visually in `qa/safezone_v2/circuits_silhouette_qa.jpg` (`160–180` points per circuit):
     - `MONACO` (`3.34 KM`), `SUZUKA` (`5.81 KM` — **true 3D Figure-8 with elevated crossover bridge!**), `SPA` (`7.00 KM` — obsidian carbon + crimson racing line on white pillar), `LE MANS` (`13.63 KM` — Mulsanne Straight + chicanes + Porsche Curves), `NORDSCHLEIFE` (`20.83 KM` — Green Hell glowing lime/emerald), `NÜRBURG 24H` (`25.38 KM` — Combined GP + Nordschleife), `ISLE OF MAN TT` (`60.72 KM` — Snaefell Mountain Course glowing gold).
   - Built with glossy `THREE.TubeGeometry` beveled 3D ribbon + luminous neon racing-line crown + checkered Start/Finish gate arch + chrome gallery plinth tilted toward camera, casting crisp reflections onto each `THREE.Reflector` mirror top.
2. **2.5× Bigger, Chunkier, Ultra High-Contrast Front `+Z` Circuit Badges (`#81`)**:
   - Oversized bold uppercase circuit names paired with official `F1` logos (Monaco/Suzuka/Spa), `24H WEC` gold crest (Le Mans), neon lime `GREEN HELL` badge (Nordschleife), `24H ADAC` crimson crest (Nürburg 24H), and crimson/gold `TT MOUNTAIN` emblem (Isle of Man), filling ~85% of pillar face width and legible even from the wide finale pullback.

### Visual QA & Final Export Specs (`ffprobe` + `ebur128` + `astats` — verified programmatically)
- `hyperframes check --json`: **PASS (`0 errors`)**.
- `qa/safezone_v2/circuits_silhouette_qa.jpg`, `safezone_v2_sheet.jpg`, `frame-07-at-44.5s_safezone.jpg`, `cover_v2_4x5_crop.jpg`: All 7 real 3D circuit sculptures, oversized badges, and all 7 extruded KM counters (`3.34 KM` .. `60.72 KM`) visually verified crisp and strictly inside Universal Safe Box.
- **Video**: `Exports/2026-12-07_longest-race-circuits-nurburgring-3d/longest-race-circuits-nurburgring-3d-v2.mp4` (`44.96 MB`, `46.000s`, `1080×1920 @ 60fps`, `H.264 yuv420p`, CRF 16).
- **Audio**: `AAC 48 kHz Stereo` (`Ogryzek - AURA Slowed`), **`-14.00 LUFS`**, **`-4.10 dBTP`**, **`0` clipping samples**.
- **Transparency Note**: Audio loudness and zero-clipping were verified programmatically (`ffprobe`, `ebur128`, `astats`) rather than heard directly by ear.
