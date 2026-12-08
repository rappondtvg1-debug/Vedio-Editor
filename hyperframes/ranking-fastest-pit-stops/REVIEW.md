# Production QA & Review — Day 9 Replacement: Fastest Motorsport Pit Stops (`v1`)

- **Slug**: `2026-12-09_ranking-fastest-pit-stops-motorsport` (`v1`)
- **Format**: Non-3D Fast Ranking (`5 -> 1`), modeled strictly on `References/motorsport-shorts/ranking-perfect-cut-screams-in-motorsports/video.mp4`
- **Resolution & Framerate**: `1080×1920 @ 60 fps` (`H.264`, CRF 16 `--quality looks --workers 3`), `37.0s` (strictly `<= 59.5s`)

## Visual & Safe-Zone QA
- `hyperframes check --json`: Passed with **0 errors** (`craft: 0`, `audio: 0`, `motion: 0`, `contrast: 0`).
- `qa/safezone_v1/safezone_v1_sheet.jpg`: Visually verified all 6 frames (`3.5s, 11s, 19s, 26.5s, 33.5s, 36.75s`) composited over `universal-safe-zone-1080x1920.png`:
  - `Ackermann GARAGE` watermark centered at `top: 258px`: 100% inside green Safe Box.
  - `TOP 5 MOTORSPORT PIT STOPS` header at `top: 314px`: 100% inside green Safe Box.
  - Progressive vertical `1.–5.` list filling `#5 -> #1`: 100% inside green Safe Box (`left: 104px, top: 382px`).
  - Bottom class/time callouts (`30.0 SEC`, `12.0 SEC`, `9.19 SEC`, `5.8 SEC`, `1.80 SEC`) + Thai micro-descriptions: 100% inside green Safe Box (`Y: 1125..1310px`).
  - ZERO end-screen comment-bait text.
- Cover Poster (`v1-cover.png` + `qa/safezone_v1/cover_v1_4x5_crop.jpg`): Fixed Pillow variable-font thin-weight rendering on eyebrow/subline by switching to static `Kanit-Bold.ttf`, and upgraded hero frame to `t=28.0s` (razor-sharp McLaren MCL60 papaya car & crew).

## Audio QA (Programmatic Verification)
- 100% real 1:1 synced pit-stop audio per clip (wheel guns, air jacks, engine roars, MotoGP bike swap — ZERO background music drowning out mechanical sound, ZERO radio chatter).
- Mastered with per-clip `highpass=f=80`, `loudnorm`, `0.10s/0.12s` smooth fades, 2nd-pass LUFS trim + `alimiter=limit=0.82:level=false`:
  - Master MP3 measured: **`-14.1 LUFS`**, Peak **`-1.3 dBFS`**.
  - Final MP4 loudness & zero-clipping verified programmatically via `ffprobe` / `ebur128` / `astats` (not heard directly by ear).
