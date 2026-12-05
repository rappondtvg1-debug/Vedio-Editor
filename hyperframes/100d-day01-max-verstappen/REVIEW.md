# Visual & Audio QA Review — 100 Days 100 Drivers · Day 01 (`2026-12-08_100d-day01-max-verstappen`)

## v1 — Series Launch Flagship Cut (2026-12-05)

### Creative, 4K Sharpness & Technical Summary
- **Modern Full-Bleed `1080×1920 @ 60fps` Upgrade**: Zero old black letterbox bars, zero old `Ackermann Thailand` text, verbatim `Ackermann GARAGE` watermark at `top: 258px`, sleek series stamp `100 DAYS · 100 DRIVERS · DAY 01` at `top: 312px`, ZERO end-screen comment-bait text.
- **4K Source-First Sharpness (`AGENTS.md §1.2`)**:
  - **6 of 8 chapters + Cover Poster** sourced from **TRUE `3840×2160` 4K** (`verstappen_2024_4k_scenepack.mp4` → `1214×2160` vertical crop supersampled to `1080×1920`): `Intro`, `Skill 1 Race Start`, `Skill 2 Raw Pace`, `Skill 3 Overtaking`, `Skill 5 Clutch/Wet (Brazil 2024 P17→P1)`, and `Closing Overall Card`.
  - **2 of 8 chapters** (`Skill 4 Defending`, `Skill 6 Achievements 4× World Champion`) from official `verstappen_2024_champion_official.mp4` (`1920×1080 @ 50fps`).
  - **ALL 8 clips** encoded with `-sws_flags lanczos` + `unsharp=5:5:0.45:3:3:0.0` at **CRF 14**.
- **6 Universal Skills + Closing Overall Rating Card**:
  - `RACE START 9/10` · `RAW PACE 10/10` · `OVERTAKING 10/10` · `DEFENDING 9/10` · `CLUTCH / WET 10/10` · `ACHIEVEMENTS 10/10`
  - Closing Premium Card: **`MAX VERSTAPPEN · OVERALL 9.7 / 10 · RANK S+`** (strictly inside Universal Safe Box `X: 90–890, Y: 250–1380`).
- **Clean Original Audio (`#88`)**: ONE continuous unbroken `41.000s` slice (`10.0→51.0s`) directly from owner's clean `References/Song/Max Verstappen Song.mp4` (ALL video clips cleanly muted `-an`).

### Visual QA & Final Export Specs (`ffprobe` + `ebur128` + `astats` — verified programmatically)
- `hyperframes check --json`: **PASS (`0 errors`)**.
- `qa/safezone_v1/safezone_v1_sheet.jpg`, `frame-07-at-38.5s_safezone.jpg`, `cover_v1_4x5_crop.jpg`: All 8 chapters + Closing Overall Card + 4K Cover Poster visually verified crisp and 100% inside Universal Safe Box / `4:5` IG Grid Safe Zone.
- **Video**: `Exports/2026-12-08_100d-day01-max-verstappen/100d-day01-max-verstappen-v1.mp4` (`62.11 MB`, `41.000s`, `1080×1920 @ 60fps`, `H.264 yuv420p`, CRF 16).
- **Audio**: `AAC 48 kHz Stereo`, **`-14.20 LUFS`**, **`-4.60 dBTP`**, **`0` clipping samples**.
- **Transparency Note**: Audio loudness and zero-clipping were verified programmatically (`ffprobe`, `ebur128`, `astats`) rather than heard directly by ear.

---

## v2 Review — Funny Glaze Overhaul + Clean Permanent 100D UI (`2026-12-05`)
- **Output**: `Exports/100-days-100-drivers/2026-12-08_100d-day01-max-verstappen/100d-day01-max-verstappen-v2.mp4` (`61.8 MB`, `1080×1920 @ 60fps`, `41.0s`, CRF 16 `--quality looks --workers 3`)
- **Changes Applied**:
  - Moved `v1` deliverables into the new dedicated `Exports/100-days-100-drivers/2026-12-08_100d-day01-max-verstappen/` folder (removed old top-level folder, preserved `v1` intact).
  - Upgraded Max Verstappen ratings to hilarious >10/10 glaze scores (`12/10`, `15/10`, `15/10`, `12/10`, `20/10` Brazil 2024 P17→P1, `15/10` 4× F1 World Champion) with glowing red-gold score bars overflowing past 100%.
  - Removed ALL `SKILL 01/06` .. `SKILL 06/06` labels and removed `DAY 01 / 100 · FINAL RATING` from the closing card (permanent clean UI for all 100D episodes).
  - Closing card uses razor-sharp inline SVG glowing gold `∞` + `/10` + `RANK S+++` (zero end-screen comment-bait text).
  - Updated `v2-cover.png` (`OVERALL ∞/10 · RED BULL RACING` + `RANK S+++`) and plain-text `v2-caption.md` (zero code fences, 0 emojis in YT Title).
- **Visual QA**: Passed `hyperframes check --json` (`0 errors`), inspected `qa/safezone_v2/safezone_v2_sheet.jpg`, `qa/safezone_v2/frame-07-at-38.5s_safezone.jpg`, and `qa/safezone_v2/cover_v2_4x5_crop.jpg` — 100% inside Universal Organic Safe Zone & 4:5 IG Grid Safe Zone.
- **Audio QA**: Verified programmatically via `ffprobe`/`ebur128`/`astats` (not heard by ear).
