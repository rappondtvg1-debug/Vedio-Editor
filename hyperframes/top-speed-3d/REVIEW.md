# Production QA & Review — Day 12: Top Speed Motorsport Classes 3D (`v1`)

- **Slug**: `2026-12-12_top-speed-motorsport-classes-3d` (`v1`)
- **Format**: 3D Pillar Data Comparison (`Day 2 v2` benchmark, `44.0s @ 60fps`, `1080×1920`, CRF 16 `--quality looks --workers 3`)
- **7 Authentic 3D `.glb` Models + 7 Real Official Transparent Logos**:
  1. Go-Kart (`130 KM/H`) — `modular_go-kart.glb` + `01-kart.png`
  2. WRC Rally1 (`200 KM/H`) — `wrc_modern_c1f8bb74.glb` + `09-wrc.png`
  3. FIA GT3 (`290 KM/H`) — `lamborghini_huracan_gt3.glb` + `08-gt3.png`
  4. Formula 2 (`335 KM/H`) — `f2_2024.glb` + `04-f2.png`
  5. Formula 1 (`372 KM/H`) — `2026_redbull_rb22.glb` + `07-f1.png` (Pure Gloss White pillar)
  6. IndyCar (`385 KM/H`) — `2012_dallara_dw12.glb` + `06-indycar.png`
  7. NHRA Top Fuel (`540 KM/H`) — `top_fuel_dragster_86guy.glb` + `10-nhra.png`
- **Visual & Safe-Zone QA**: `hyperframes check --json` `0` errors; `qa/safezone_v1/safezone_v1_sheet.jpg` & `cover_v1_4x5_crop.jpg` visually verified: `Ackermann GARAGE` (`top: 258px`), `TOP SPEED` (`top: 314px`), all 7 official logos, and all 7 3D-extruded `KM/H` counters cleanly visible & collision-free inside the green Safe Box.
- **Audio**: ONE continuous unbroken `44.0s` segment of `References/Song/LUNA BALA (Slowed).mp4` (`I = -14.0 LUFS`, `Peak = -7.2 dBFS`, `0` clipping — verified programmatically via `ffprobe`/`ebur128`/`astats`, not heard directly by ear).
