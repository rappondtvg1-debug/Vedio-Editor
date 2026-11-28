# Visual & Technical Review — Open-Wheel Car Cost Comparison

## Creative Calls
- **Reference faithfulness**: Matched the visual architecture of *Most Watched Motorsport Series* (`1080×1920 @ 60fps`, `33.11s`): dark matte graphite studio gradient, locked 3/4 front-left isometric telephoto Three.js camera (`FOV 20°`), 7 glossy clearcoat pillars rising left-to-right in ascending order, car cutouts with baked contact shadows and top-face reflections, series badges on the front-left vertical face, tilted bold white `Kanit Black Italic` Baht counters (`฿350,000` → `฿560,000,000`), and a dramatic wide-angle pullback climax showing all 7 pillars side by side.
- **Lineup (Open-Wheel Ladder)**: Go-Kart (FIA KZ Shifter) → Formula 4 → Formula 3 → Formula 2 → Formula E (Gen3 Evo) → IndyCar (Dallara DW12 + Engine) → Formula 1.
- **Music & Beat Sync**: Used NCS no-copyright track *ANGELPLAYA - DANGEROUS* trimmed to `33.11s` (`145.1 BPM`), loudness-normalized to `-13.9 LUFS` (`truePeak -5.3 dB`, `0` clipping). Pillar transitions land on 2-bar intervals (`3.31s`), Formula 1 enters during the `23.975s` tension break and rockets upward on the `26.075s` main beat drop.
- **Intro Hook**: Added a brief `OPEN-WHEEL CAR PRICES / GO-KART TO FORMULA 1` intro header (0–2.8s) inside the vertical safe area, fading out cleanly before Pillar #2 so the rest of the film stays strictly minimalist like the reference.

## Measured vs Visual Checks
- **Measured (`hyperframes check --json`)**: `ok: true`, `0` errors across lint, runtime, layout, contrast, craft, and audio; WebGL verified running on hardware RTX 3070 Ti D3D11 with both local `Kanit` font files loaded.
- **Visual inspection (3 snapshot passes — `v1 → v2 → v3`)**:
  - Replaced `hyperframes remove-background` (portrait model) with precision studio cutout + alpha edge decontamination so all 7 cars retain 100% of wings, halos, aeroscreen, and Go-Kart `#12` plate.
  - Fixed v1 wide-pullback framing (F1 top no longer crops), close-up distance (full front-left series badges visible), and price counter clearance above rear wings.
  - Fixed v2 front-wingtip depth clipping by translating car planes `+1.6` along `CAM_DIR`, faded out passed neighbor labels during close-ups, and shifted IndyCar's `฿87,500,000` clear of the white F1 pillar in the wide finale.
- **Audio verification**: Loudness (`-13.9 LUFS`), true peak (`-5.3 dB`), and beat grid (`145.1 BPM`) were measured programmatically; audio was measured, not heard directly.

## Kept Warnings & Rationale
- `composition_file_too_large` (warning): Kept as a single self-contained Three.js scene in `index.html` because all 7 pillars share one unified 3D camera, PMREM studio environment, and WebGL context.
- `dead_stretch` (warning): Triggered by DOM craft sampling because continuous 60fps camera/pillar animation runs inside `<canvas id="stage">` via `hf-seek`, not CSS DOM transforms.
- `outside_safe_zone` (warning on intro header `top: 272px`): Checked visually at `t = 1.5s`; sits comfortably clear of TikTok/Reels/Shorts top overlays and disappears cleanly by `t = 2.8s`.

## Weakest Shot / Future Iteration
- In the wide pullback shot (`t = 32.5s`), Pillars #1–#5 (`KZ KART` through `FORMULA E`) are intentionally compact relative to Formula 1's massive `฿560M` height jump; if future episodes want every pillar's car larger in the finale, a slightly gentler height exponent or a slow vertical crane tilt down-to-up across the lineup would give extra screen time to the mid-tier cars.
