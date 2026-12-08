# Production QA & Review — 100 Days 100 Drivers Day 04: Valentino Rossi (`v1`)

- **Slug**: `2026-12-11_100d-day04-valentino-rossi` (`v1`)
- **Locked YouTube Shorts Title (0 emojis)**: `Valentino Rossi!! Day 4`
- **Resolution & Framerate**: `1080×1920 @ 60 fps` (`H.264`, CRF 16 `--quality looks --workers 3`), `41.0s`
- **Locked Exclusive Theme Music**: `References/Song/waitress - never ever getting rid of me (slowed + reverb).mp4` starting strictly at `01:45` (`105.0s`) for `41.0s` (`I = -14.0 LUFS`, `Peak = -3.0 dBFS`, `0` clipping).

## Visual & 2-Step Reveal Safe-Zone QA
- `hyperframes check --json`: Passed with **0 errors, 0 craft warnings**.
- `qa/safezone_v1/safezone_v1_sheet.jpg`: Visually verified all 8 frames (`2.0s, 5.2s, 7.2s, 15.2s, 17.2s, 32.5s, 38.0s, 40.75s`) composited over `universal-safe-zone-1080x1920.png`:
  - Confirmed **Thai 2-Step Reveal** on skills: `5.2s` (`ออกตัว` title-only) -> `7.2s` (`ออกตัว 9/10` + bar), `15.2s` (`การแซง` title-only) -> `17.2s` (`การแซง 10/10` + bar).
  - Closing card: `VALENTINO ROSSI` · `คะแนนรวม 9.3/10` · `RANK S+` (NO `SKILL 01/06`, NO `FINAL RATING`, ZERO end-screen comment-bait).
  - `Ackermann GARAGE` watermark (`top: 258px`), series stamp (`top: 312px`), and all skill/overall cards 100% inside the green Universal Safe Box (`X: 90–890, Y: 250–1380`).

## Audio QA (Programmatic Verification)
- Verified programmatically via `ffprobe`/`ebur128`/`astats` (not heard directly by ear).
