# Production Review — Day 2: 0–100 km/h Acceleration 3D (Formula E vs F1)

- **Date Slot**: `2026-12-02` (`2026-12-02_zero-to-100-formula-e-vs-f1-3d`)
- **Format**: 3D Pillar Data Comparison (`AGENTS.md` §1 & §2 Approved `v2` Benchmark)
- **Project Folder**: `F:\AI\ackermann-creator\hyperframes\zero-to-100-3d`
- **Deliverables Folder**: `F:\AI\ackermann-creator\Exports\2026-12-02_zero-to-100-formula-e-vs-f1-3d`

---

## 1. Final Deliverable Inventory & Technical Verification

| Deliverable | File Path | Specs / Status |
|---|---|---|
| **Final 60fps Video** | `Exports/2026-12-02_zero-to-100-formula-e-vs-f1-3d/zero-to-100-formula-e-vs-f1-3d-v1.mp4` | `1080×1920`, `60/1 fps`, `H.264 (yuv420p)`, `13.80 Mbps`, `72.4 MB` (`75,907,950` bytes), **`44.000000s`** (`≤ 59.5s` PASS), `AAC 48000 Hz Stereo` |
| **Cover Poster (9:16 + 4:5 Safe)** | `Exports/2026-12-02_zero-to-100-formula-e-vs-f1-3d/zero-to-100-formula-e-vs-f1-3d-v1-cover.png` | `1080×1920` PNG from real 3D finale hero frame (`t=43.0s`), all headlines/focal subjects/watermark verified inside `4:5` center crop (`y: 285–1635px`) |
| **Caption & `#Hashtags` Kit** | `Exports/2026-12-02_zero-to-100-formula-e-vs-f1-3d/zero-to-100-formula-e-vs-f1-3d-v1-caption.md` | YT Title `53` chars (**strictly 0 emojis**), Thai storytelling hook/body, 10 mixed TH/EN `#Hashtags` (incl. `#AckermannGarage`), Pinned Comment |
| **Asset Credits** | `Raw Footages/3d-models/CREDITS.md` | Updated with all 7 `.glb` models, 3 new official Wikimedia logos (`08-gt3.png`, `09-wrc.png`, `10-nhra.png`), and BGM attribution |

---

## 2. 7-Pillar 3D Studio Lineup (Pure 3D Frame from `t = 0`)

- Zero HTML headers, category pills, accent bars, or vehicle model subtext on pillars.
- Every active pillar top uses real-time planar `THREE.Reflector` (`1024×1024`), translucent clearcoat lacquer (`MeshPhysicalMaterial`), and grounded tire shadow catcher (`ShadowMaterial` + `2048×2048` tracking directional shadow map).
- All dependencies (`Three.js`, `DRACOLoader`, `GSAP`, local `Kanit`/`Montserrat`/`Playfair Display` fonts, `.glb` models, logos, audio) are 100% bundled locally with zero remote network/CDN URLs.
- Camera horizontal progression uses Fritsch-Carlson monotone cubic Hermite (C² PCHIP) spline (`createMonotoneSpline`) with Gaussian continuous Y tracking, live simultaneous overtaking, and early-onset exponential pullback (`34.2s → 41.2s`).

| # | Class | Metric (`0–100 km/h`) | 3D Model (`.glb`) | Official Logo | Pillar Palette |
|---|---|---|---|---|---|
| 1 | FIA F4 | `3.70s` | `2020_tatuus_ft-60.glb` (textured) | `02-f4.png` | Metallic Cobalt Blue |
| 2 | FIA F3 | `3.10s` | `2014_dallara_f312_max_verstappen.glb` | `03-f3.png` | Crimson Metallic |
| 3 | FIA GT3 | `2.80s` | `audi_r8_lms_gt3_2016.glb` | `08-gt3.png` | Dark Gunmetal Carbon |
| 4 | Formula 1 | `2.60s` | `2026_redbull_rb22.glb` | `07-f1.png` | Pure Studio White (Red F1 ink) |
| 5 | WRC Rally | `2.00s` | `subaru_impreza_wrc_mcrae.glb` | `09-wrc.png` | WRC Rally Orange-Red |
| 6 | Formula E | `1.86s` | `formula_e__jaguar_i_type-4.glb` | `05-fe.png` | Electric Cyan |
| 7 | NHRA Top Fuel | `0.80s` | `top_fuel_dragster_86guy.glb` | `10-nhra.png` | Obsidian Black + Gold Trim |

---

## 3. Visual QA Passes & Fixes

### Deterministic Contract Check (`hyperframes check --json`)
- Pass 1 (`qa/check_p1.json`) and Pass 2 (`qa/check_p2.json` / `.hyperframes/artifacts/checks/7d8f61d9-4b72-4b43-a66f-ce39f281f69b.json`):
  - **Result**: `OVERALL ok: True`, **`0 errors`**, **`0 warnings`** across `motion`, `contrast`, `craft`, and `audio`.

### Universal Multi-Platform Safe-Zone QA (`References/safe-zones/universal-safe-zone-1080x1920.png`)
- **Pass 1 (`qa/safezone_p1/qa_grid_1.jpg`, `qa_grid_2.jpg`)**:
  - Identified two edge intrusions:
    1. Finale wide shot (`t=43.0s`): The `0.80s` 3D counter above Top Fuel slightly poked above `y = 250px` and past `x = 890px`.
    2. Close-up shots (F4 `t=2.0s` & WRC `t=23.5s`): Pillar front-left logos lightly grazed the `x = 90px` left margin.
  - Also verified early `08-gt3.png` auto-crop had a faint silver sliver above `FIA`; re-cropped cleanly via exact pixel gap detection (`split_y=210`, `fia_start_x=390`, `gt3_end_x=785`).
- **Pass 2 Fixes Applied (`index.html`)**:
  - Shifted close-up `targetX` offset (`-0.20 → -0.58`) and widened close-up `baseCloseDist` (`28.5–31.2 → 29.2–31.8`) so all pillar faces & logos sit comfortably right of `x = 90px`.
  - Adjusted finale pullback framing (`dist: 158 → 178`, `wideX: xs[3] + 1.15 → xs[3] + 2.55`, `wideY: 20.5 → 25.2`) and Top Fuel counter offset (`y: 4.35 → 3.55`, `x: -0.85 → -1.55`, `scale: 2.35 → 2.02`).
- **Pass 2 Verification (`qa/safezone_p2/frame-00..04_sz.jpg` at `2s, 23.5s, 32.5s, 39.5s, 43s`)**:
  - Visually confirmed every vehicle faces front-left cleanly, zero overlapping counters, `Ackermann GARAGE` watermark sits cleanly at `top: 258px` (`height: 42px`, `opacity: 0.72`) with auto-contrast, and ALL 7 pillars + `0.80s`, `1.86s`, `2.60s` counters stay **100% inside the green Universal Safe Box (`X: 90–890px, Y: 250–1380px`)**.

### Cover Poster QA (`9:16` + Simulated `4:5` Center Crop)
- Inspected both `zero-to-100-formula-e-vs-f1-3d-v1-cover.png` (`1080×1920`) and `qa/cover_4x5_crop_qa.png` (`crop=1080:1350:0:285`).
- Confirmed: verbatim `Ackermann GARAGE` watermark crisp at `y = 325px`; real 3D Top Fuel (`0.80s`), Formula E (`1.86s`), and F1 (`2.60s`) hero subjects clearly legible; Thai headline (`1.86 วิ vs 2.60 วิ / ทำไม FE ไวกว่า F1`) + English editorial sublines strictly inside `4:5` safe zone with zero cropping or overlap.

---

## 4. Audio Architecture & Programmatic Measurement Report

- **Source Track**: *Atomic (Cyberpunk + Electro + Sport)* — Infraction & Alexi Action (No Copyright Music, `Raw Footages/zero-to-100-3d/audio/infraction_atomic.mp3`).
- **Unbroken Segment (`AGENTS.md` §3.2)**: ONE continuous unbroken `44.000s` slice (`83.00s → 127.00s`) — **ZERO mid-song splices**, **ZERO `sidechaincompress` pumping**. Natural snare riser (`t = 29–33s`) hits main sub-bass drop at `t = 33.00s`, synced directly to Top Fuel `0.80s` skyrocket overtake, resolving on the track's natural final downbeat (`t = 43.2–44.0s`).
- **Mastering Chain**: Linear gain `-8.90 dB` + transparent `alimiter` (`limit=-1.5dB`, `level=disabled`), no dynamic pumping.
- **Final Export Measurements (`ffprobe`, `ffmpeg ebur128` + `astats`, `whisper-ctranslate2` GPU)**:
  - **Integrated Loudness**: **`-14.1 LUFS`** (Target `-14.0 ± 0.5 LUFS` — PASS)
  - **Loudness Range (LRA)**: **`3.6 LU`** (consistent driving energy)
  - **True Peak**: **`-6.5 dBTP`** (Target `≤ -1.0 dBTP` — PASS)
  - **Clipped Samples**: **`0`** (PASS)
  - **Vocals Check**: `0` speech segments detected by Whisper `large-v3-turbo` GPU + Silero VAD (pure instrumental confirmed).

> **Delivery Transparency (`AGENTS.md` §1.4)**: Audio loudness (`-14.1 LUFS`), true peak (`-6.5 dBTP`), zero clipping (`0` samples), zero vocals, and beat-drop sync (`t = 33.00s`) were verified **programmatically** via `ffprobe`, `ffmpeg ebur128`/`astats`, sub-bass energy envelope analysis, and `whisper-ctranslate2`, rather than auditioned directly by ear.

---

## 5. Revision `v2` QA Log (`2026-12-02` — Owner Visual Feedback Addressed)

- **Video Export**: `Exports/2026-12-02_zero-to-100-formula-e-vs-f1-3d/zero-to-100-formula-e-vs-f1-3d-v2.mp4` (`1080×1920`, `60/1 fps`, `H.264 yuv420p`, **`44.000000s`** ≤ 59.5s PASS, `14.11 Mbps`, `74.0 MB` / `77,595,284` bytes, `AAC 48000 Hz Stereo`)
- **Cover Poster**: `Exports/2026-12-02_zero-to-100-formula-e-vs-f1-3d/zero-to-100-formula-e-vs-f1-3d-v2-cover.png` (`1080×1920`, `4:5` center crop QA verified in `qa/cover_v2_4x5_crop_qa.png` — all 7 numbers `3.70s..0.80s` visible cleanly above lockup, zero double watermark)
- **Caption Kit**: `Exports/2026-12-02_zero-to-100-formula-e-vs-f1-3d/zero-to-100-formula-e-vs-f1-3d-v2-caption.md` (YT Title 53 chars, **0 emojis**)

### Exact Owner Fixes Applied & Verified
1. **Minimal Borderless `0–100 KM/H` Top Header**: Added centered `#metric-header` (`Montserrat-Variable` 900, `36px`, `0.22em` tracking, diffused shadow, zero boxy card) directly below `Ackermann GARAGE` at **`top: 314px`**. Visually verified legible across close-ups (`3s`, `18s`, `29.5s`, `32s`, `33.5s`, `35.5s`) and finale (`43s`).
2. **ALL 7 Speed Counters Visible at Finale Pullback**: Refined monotonic pillar staircase heights (`2.8 → 6.2 → 10.0 → 14.2 → 19.4 → 25.4 → 42.0`) and finale pullback label offsets/re-reveals so **ALL 7 extruded counters (`3.70s`, `3.10s`, `2.80s`, `2.60s`, `2.00s`, `1.86s`, `0.80s`)** display simultaneously with zero overlap, zero pillar occlusion, and 100% Universal Safe-Box compliance (`qa/safezone_v2/frame-06-at-43s_sz.jpg`).
3. **Eliminated Pillar #7 Launch Stutter (`t = 29s–36s`)**: Replaced `v1`'s discontinuous 2-phase `smootherstep`→`easeOutQuart` splice at `33.00s` (which stalled velocity to `0.0` then jumped instantaneously by `+10.97 units/s`, `|d²Y/dt²| ≈ 658`) with a single zero-slope-guarded C² PCHIP spline (`tfHeightSpline` + `tfAccelSpline`), upgraded `overtakeBreathe` from C⁰ `|sin(πs)|` to C∞ `sin²(πs)`, and smoothed the `40.5–44.0s` finale drift (`max |d²Y/dt²| = 5.11`, **>128× smoother**, zero downward Y dip).
4. **Checks & Audio (`v2` Final MP4)**:
   - `hyperframes check --json` (`.hyperframes/artifacts/checks/d5114f18-3295-4fc2-ae4e-c377e77b5aa6.json`): **`ok: true`, `0 errors`**.
   - Programmatic Audio Audit (`ebur128` + `astats` on `v2.mp4`, verified programmatically rather than listened by ear): **Integrated `-14.1 LUFS`**, **LRA `3.6 LU`**, **True Peak `-6.5 dBFS`**, **`0` clipped samples (`Flat factor: 0.000000`)**.
