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

---

## v2 Review — ABBA `00:00` Start + 38s On-Track + Clean 5s Celebration + Bilingual EN/TH Subtitles (`2026-12-06`)
- **Output**: `Exports/Short/2026-12-08_f1-2021-verstappen-champions-zoom/f1-2021-verstappen-champions-zoom-v2.mp4` (`1080×1920 @ 60fps`, `48.0s`, CRF 16 `--quality looks --workers 3`, `v1` preserved intact)
- **Changes Applied per Owner Specs (`#118`)**:
  - **Music**: `References/Song/ABBA - lay all your love on me (Slowed reverb) [Reupload].mp4` starting **STRICTLY at `00:00` (`-ss 0 -t 48.0`)** unbroken, smoothly ducked underneath 1:1 synced Official F1 broadcast commentary & Red Bull pit wall celebration (ZERO `sidechaincompress`).
  - **Pacing**: `0.0–5.2s` 4K 24/24 Driver-Portrait Hall of Champions Poster Crop Zoom-In → **`5.2–43.0s` (`37.8s`) pure on-track Abu Dhabi 2021 Final Lap 58/58 racing** (Safety Car in, Turn 5 dive-bomb overtake, back-straight slipstream & Turn 9 defense, checkered flag) → **`43.0–48.0s` (strictly last `5.0s`) clean Official F1 Christian Horner & Red Bull pit wall celebration** (removed v1 clip with burned-in blue text!).
  - **Bilingual EN + TH Subtitles**: Added sleek borderless `Montserrat Bold` white EN + `Kanit SemiBold` warm gold `#ffe28a` TH subtitles synced 1:1 to official VTT timestamps strictly inside Universal Organic Safe Box (`X: 90–890, Y: 1140–1340`), ZERO boxed stickers, ZERO end-screen comment-bait text.
- **Visual & Audio QA**:
  - `hyperframes check --json` passed with **`0` errors**, `18/18` contrast checks passed, `0` craft errors, `0` audio errors.
  - Safe-Zone QA inspected: `qa/safezone_v2/safezone_v2_sheet.jpg`, `qa/safezone_v2/frame-07-celeb-clean_safezone.jpg`, `qa/safezone_v2/cover_v2_4x5_crop.jpg`.
  - Audio verified programmatically via `ffprobe`/`ebur128`/`astats` (not heard directly by ear).

---

## v3 Review — Near-60s (`58.7s`) + ZERO Mid-Sentence Commentary Cuts (`2026-12-06`)
- **Output**: `Exports/Short/2026-12-08_f1-2021-verstappen-champions-zoom/f1-2021-verstappen-champions-zoom-v3.mp4` (`1080×1920 @ 60fps`, `58.7s`, CRF 16 `--quality looks --workers 3`, `v1` & `v2` preserved intact)
- **Changes Applied per Owner Specs (`#121`)**:
  - Extended runtime to **`58.70s`** (strictly `<= 59.5s`): `0.0–5.0s` 4K 24/24 Driver-Portrait Poster Crop Zoom-In → **`5.0–53.9s` (`48.9s`) rich unbroken on-track Abu Dhabi 2021 Final Lap racing** → **`53.9–58.7s` (`4.8s`) clean Official F1 Red Bull pit wall celebration**.
  - **ZERO Mid-Sentence Cuts**: Verified every single cut boundary to `0.01s` using official VTT word timestamps with `+380ms` to `+880ms` breathing tails after complete sentences:
    1. Take 1 (`src 0.20 → 7.40s`, `7.2s`): `"The safety car is coming in at the end of this lap. We're going to have one lap of racing to decide the championship."` (last word ends `6.80s` + `0.60s` tail)
    2. Take 2 (`src 36.20 → 54.80s`, `18.6s` unbroken): `"First overtaking zone is normally down into Turn 5... late lunge by Verstappen who takes the lead... snatches the championship trophy from Lewis Hamilton, who's trying to fight back."` (last word ends `54.40s` + `0.40s` tail)
    3. Take 3 (`src 73.10 → 83.90s`, `10.8s` unbroken): `"Here comes Lewis Hamilton down the back straight... slipstream... almost make contact into Turn 9. Verstappen stays ahead of Lewis Hamilton."` (last word ends `83.52s` + `0.38s` tail)
    4. Take 4 (`src 104.50 → 116.80s`, `12.3s` unbroken): `"But the championship can only be won by one. And it's going Dutch in 2021. Max Verstappen, for the first time ever, is Champion of the World."` (last word ends `115.92s` + `0.88s` tail)
    5. Take 5 (`rb_garage 101.70 → 106.50s`, `4.8s`): Clean Official F1 Christian Horner & Red Bull pit wall celebration (ZERO burned-in text).
  - **Music**: `ABBA - lay all your love on me (Slowed reverb) [Reupload].mp4` starting **strictly at `00:00` (`-ss 0 -t 58.7`)**, verified programmatically via `ffprobe`/`ebur128`/`astats` (not heard directly by ear).
