# Marc Márquez Farewell Tribute (2026 Valencia GP) — QA & Review Log

- **Project Path**: `F:\AI\ackermann-creator\hyperframes\marc-marquez-farewell-2026\index.html`
- **Final Export**: `F:\AI\ackermann-creator\Exports\marc-marquez-farewell-2026-v1.mp4`
- **Format**: `1080×1920` (9:16), `60 fps`, `62.2s`, `H.264` (`yuv420p`, `13.45 Mbps`, `--quality looks` CRF 16, `--workers 3`), `AAC 48 kHz Stereo`, `99.7 MB`
- **Music**: Coldplay – *Fix You* (3-act seamless `acrossfade` master mix: Verse 1 haunting organ → Electric guitar/stadium drum climax → Tender closing organ refrain)

---

## Creative Contract Verification
- [x] **Factual Accuracy**: Repsol Honda crash era (2022 Mandalika highside + 2023 Sachsenring front-end crash & kneeling alone in gravel) → Factory Ducati Lenovo 2025–2026 back-to-back World Champion (10× overall) → Valencia GP Nov 2026 shock retirement announcement.
- [x] **Strict Split-Screen Scope**: 50:50 Top/Bottom split-screen active **only** during Marc's handwritten farewell sign reveal (`46.10s → 56.35s`: `"THIS WILL BE MY LAST RACE IN MOTOGP"` → `"WE MADE HISTORY"`). Full-screen `1080×1920` everywhere else.
- [x] **Subtitles & Lyrics Scope**:
  - English-only editorial kinetic lyrics (`Montserrat` + `Playfair Display` Italic) word-synced via Whisper GPU (`large-v3-turbo`) during music chapters.
  - English + Thai subtitles (`Kanit` SemiBold) strictly during Marc's farewell sign reveal along the glowing center divider seam.
- [x] **Brand Watermark**: Official transparent `Ackermann GARAGE` (`watermark-white.png`), verbatim, bottom-centered.
- [x] **Deterministic Contract**: Local GSAP, local fonts, unique `id` on all 14 `<video>` elements and `<audio>` master track, `window.__timelines['marc-marquez-farewell-2026']`, pure `hf-seek` timeline.

---

## Visual & Technical QA Fixes Applied Before Final Render
1. **Lint & Runtime Cleanliness (`hyperframes check --json` → `ok: true`, `0` errors, `0` runtime warnings)**:
   - Registered `window.__timelines['marc-marquez-farewell-2026'] = master` as keyed object instead of array.
   - Removed CSS `transform: scaleX(0)` from `#split-divider` so GSAP owns the full transform state via `master.set` / `master.fromTo`.
   - Ended continuous lyric block float tween strictly `0.02s` before phrase exit tween to eliminate `gsap_tween_tail` overlap warnings.
2. **Sachsenring Kneeling Storytelling Beat (`m03_honda_kneel.mp4`)**:
   - Re-cut from `ss=33.8s, dur=5.3s` with `1.52×` slow motion (`8.07s`) so Marc kneeling broken on all fours in the Sachsenring gravel lands directly on *"Stuck in reverse."* (`21.74s → 23.85s`).
3. **Lead-In Sign Clearance (`45.4s`)**:
   - Raised `#lyr-7` (*"Lights will guide you home"*) to `top: 1030px` so it sits over Marc's dark red Ducati suit cleanly above the handwritten sign `"I HOPE YOU'VE ENJOYED IT AS MUCH AS I HAVE"`.
4. **Split-Screen Polish (`46.10s → 56.35s`)**:
   - Faded `#era-valencia` out cleanly at `45.75s` before the split-screen opens so Marc's red Ducati #93 cap is unobstructed.
   - Moved `#split-overlay` (glowing divider, English + Thai sign subtitles, and bottom reaction subject tags) to `z-index: 42` above `#vignette` (`z-index: 25`) for crisp legibility across all 4 reaction cuts (`VALENCIA GRANDSTAND`, `ÁLEX MÁRQUEZ · #73`, `JORGE MARTÍN · #89`, `VALENCIA · TEARS & APPLAUSE`).
5. **Centered Closing Kiss & Goodbye Wave (`m09b_kiss_wave.mp4`)**:
   - Re-cropped from `x_frac=0.46` (which clipped Marc's face on the right edge) to exact `crop=608:1080:820:0` (`x_frac=0.585`) so Marc's tearful close-up kiss & goodbye wave sits dead-center above `"And I will try / to fix you"` and `GRACIAS MARC · #93`.

---

## Final Programmatic Verification (`Exports/marc-marquez-farewell-2026-v1.mp4`)
- **Video Stream**: `H.264 (yuv420p)`, `1080×1920`, `60/1 fps`, `62.200s`, `13.45 Mbps`, `99.7 MB`
- **Audio Stream**: `AAC`, `48000 Hz`, Stereo (`2 ch`)
- **Loudness (`hyperframes audio`)**: `-14.1 LUFS` integrated, `-11.1 LUFS` short-term max, `-2.4 dBTP` true peak, `0` clipping samples *(verified programmatically via `hyperframes audio` and `ffprobe`, not auditioned directly)*
- **Rendered MP4 Frame Verification**: Confirmed frames at `23.2s`, `33.5s`, `49.8s`, and `60.6s` match QA snapshots with zero encoding artifacts.

---

## v2 Update — `≤ 60.0s` Cap Compliance (`59.40s` Final)
- **Export Path**: `F:\AI\ackermann-creator\Exports\2026-11-30_marc-marquez-farewell-2026\marc-marquez-farewell-2026-v2.mp4`
- **Changes**:
  - Tightened P2→P3 crossfade (`1.5s`) and trimmed empty organ tail (`master-mix-v2.mp3`, `59.40s`) so every syllable of *"And I will try to fix you"* plays cleanly before `59.10s` with natural fade-out to `59.40s`.
  - Re-cut closing kiss & goodbye wave (`m09b_kiss_wave_v2.mp4`, `1.36×` slow-mo, `3.80s`) so Marc completes both the kiss and goodbye wave cleanly inside `55.65s → 59.40s`.
  - Preserved full `10.20s` Top/Bottom split-screen (`44.10s → 54.30s`) and all 4 live crowd/rider reaction shots.
- **Final Programmatic Verification (`v2`)**:
  - **Video Stream**: `H.264 (yuv420p)`, `1080×1920`, `60/1 fps`, **`59.400s` (`≤ 60.0s` PASS)**, `13.51 Mbps`, `95.7 MB`
  - **Audio Stream**: `AAC`, `48000 Hz`, Stereo (`2 ch`)
  - **Loudness (`hyperframes audio`)**: **`-14.0 LUFS`** integrated, `-10.7 LUFS` short-term max, **`-2.2 dBTP`** true peak, **`0` clipping samples** *(verified programmatically, not auditioned directly)*
  - **Lint/Runtime Check**: `hyperframes check --json` passed `ok: true`, `0` errors, `0` runtime warnings.
