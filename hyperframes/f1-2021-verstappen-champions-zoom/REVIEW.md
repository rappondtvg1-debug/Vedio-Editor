# Visual & Audio QA Review — Track A Day 8: World Champions Zoom-In — F1 2021 Max Verstappen (v1)

## v1 Production Summary (`2026-12-05`)
- **Format**: World Champions Zoom-In (`champions_zoom_highlight`, modeled after `References/Sequence 01_8.mp4`)
- **Export Folder**: `Exports/Short/2026-12-08_f1-2021-verstappen-champions-zoom/`
  - `f1-2021-verstappen-champions-zoom-v1.mp4` (`1080×1920 @ 60fps`, `48.0s`, CRF 16 `--quality looks --workers 3`)
  - `f1-2021-verstappen-champions-zoom-v1-cover.png` (`9:16` with center `4:5` IG Grid Safe Zone — razor-sharp 4K Hall of Champions `2021 · VERSTAPPEN` crop-lock poster!)
  - `f1-2021-verstappen-champions-zoom-v1-caption.md` (plain-text, zero code fences, 0 emojis in YouTube Shorts Title)
- **4K+ Hall of Champions Posters Archived (`Raw Footages/champions-posters/`)**:
  - `f1-world-champions-4k.png` (`3840×2400`)
  - `motogp-world-champions-4k.png` (`3840×2400`)
  - `nurburgring-24h-champions-4k.png` (`3840×2400`)
- **Visual QA Fixes Applied Pre-Render**:
  - Upgraded `#crop-frame` from CSS `left/top/width/height` to pure GPU `x/y/scaleX/scaleY` transforms (eliminating StaticGuard integer-pixel snap warnings for silky 60fps crop-box zoom) and bumped all reading typography to `>= 28px`.
  - Upgraded Cover Poster from a motion-blurred car pan to the razor-sharp native 4K `2021 · VERSTAPPEN` Hall of Champions crop-lock visual.
  - Safe-Zone QA: `qa/safezone_v1/safezone_v1_sheet.jpg`, `qa/safezone_v1/frame-02-poster-lock_safezone.jpg`, `qa/safezone_v1/cover_v1_4x5_crop.jpg` — 100% inside Universal Organic Safe Box & 4:5 IG Grid Safe Zone; ZERO end-screen comment-bait text.
- **Audio Architecture**:
  - 1:1 synced Official F1 Abu Dhabi 2021 Final Lap broadcast commentary + Max Verstappen `"YEEESSS!"` & Christian Horner `"Max Verstappen, you are the World Champion!"` cockpit radio (`highpass=f=120`, `250ms` smooth head/tail fades) layered over ONE unbroken 48.0s segment of `References/Song/Adele - Skyfall (Official Lyric Video).mp4` with smooth cosine/linear ducking ramp (ZERO `sidechaincompress` pumping), verified programmatically via `ffprobe`/`ebur128`/`astats` (not heard directly by ear).
