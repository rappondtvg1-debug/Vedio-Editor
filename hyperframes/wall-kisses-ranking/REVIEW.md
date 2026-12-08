# Production QA & Review — Day 11: Top 5 Millimeter Wall Kisses (`v1`)

- **Slug**: `2026-12-11_top-5-millimeter-wall-kisses-ranking` (`v1`)
- **Format**: Non-3D Fast Ranking (`5 -> 1`, `47.0s @ 60fps`, `1080×1920`, CRF 16 `--quality looks --workers 3`)
- **UI**: `Ackermann GARAGE` watermark (`top: 258px`), clean `TOP 5 MILLIMETER WALL KISSES` header (`top: 314px`, NO `"POV:"` word), progressive `1.–5.` live list top-left ONLY, ZERO bottom explanatory sentences, ZERO end-screen comment-bait.
- **Audio**: 100% real 1:1 synced wall-kiss/engine/onboard audio (`I = -14.0 LUFS`, `Peak = -1.5 dBFS`, `0` clipping — verified programmatically via `ffprobe`/`ebur128`/`astats`, not heard directly by ear).
- **QA**: `hyperframes check --json` `0` errors / `0` craft warnings / `65/65` contrast passed; `qa/safezone_v1/safezone_v1_sheet.jpg` & `cover_v1_4x5_crop.jpg` visually verified 100% inside Safe Box.
