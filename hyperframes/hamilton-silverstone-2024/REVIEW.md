# Lewis Hamilton Silverstone 2024 (945 Days Drought) — QA & Review Log

- **Slot / Folder**: `2026-12-01_hamilton-silverstone-2024-945-days-drought` (Day 1 · `2026-12-01T18:30:00+07:00`)
- **Project Path**: `F:\AI\ackermann-creator\hyperframes\hamilton-silverstone-2024\index.html`
- **Final Export**: `F:\AI\ackermann-creator\Exports\2026-12-01_hamilton-silverstone-2024-945-days-drought\hamilton-silverstone-2024-945-days-drought-v1.mp4`
- **Cover Poster**: `F:\AI\ackermann-creator\Exports\2026-12-01_hamilton-silverstone-2024-945-days-drought\hamilton-silverstone-2024-945-days-drought-v1-cover.png` (`1080×1920`, center `4:5` IG Grid safe)
- **Caption Kit**: `F:\AI\ackermann-creator\Exports\2026-12-01_hamilton-silverstone-2024-945-days-drought\hamilton-silverstone-2024-945-days-drought-v1-caption.md` (YouTube Title: 61 chars, strictly ZERO emojis)

---

## Creative & Technical Contract Verification
- [x] **Format & Duration Cap (`≤ 59.5s`)**: `1080×1920` (9:16), `60/1 fps`, `H.264` (`yuv420p`, `11.34 Mbps`, `--quality looks` CRF 16, `--workers 3`), `AAC 48000 Hz Stereo`, **`56.500s` exact** (`76.4 MB`).
- [x] **3-Act Emotional Storytelling Arc (Long Unbroken Takes `4.1s–14.75s`)**:
  - **Act 1 (`0.00s–17.85s`, Cold Desaturated Slate)**: Monochrome garage helmet bow (`6.4s`) → pensive overcast Silverstone grid walk (`5.1s`) → stormy wet Silverstone onboard (`7.05s`) paired with Hamilton's authentic reflection (*"There's definitely been days between 2021 and here where I didn't feel like I was good enough..."*).
  - **Act 2 (`17.50s–39.75s`, Storm Teal → Crisp Silverstone Surge)**: Side-by-side wet overtake on Russell (`4.15s`) → Lap 39 Mercedes red-walled Soft tire pit stop (`4.15s`) → **14.75s unbroken 1:1 commentary-synced final lap hunt & checkered flag** (*"Lewis Hamilton wins the British Grand Prix! He takes his ninth win at Silverstone!"*).
  - **Act 3 (`39.45s–56.50s`, Warm Sunlit British Gold)**: Uncut cockpit breakdown behind halo (`7.1s`) with Bono (*"Get in there, Lewis! You're the man!"*) & Hamilton sobbing (*"Thank you so much, guys..."*) → **Surgical `50:50` Split-Screen Climax (`46.25s–53.30s`)** with glowing gold-teal hairline seam at `y = 960px` (Top: Anthony Hamilton parc fermé embrace; Bottom: roaring `"LEWIS 44"` fans & 160,000+ standing ovation) + *"I love you, Bono."* → Full-screen closing hero frame of Hamilton draped in Union Jack hoisting the British GP Gold Trophy overhead (`52.95s–56.50s`).
- [x] **Official Brand Watermark**: Verbatim `Ackermann GARAGE` (`assets/logos/watermark-white.png`), centered at `top: 258px`, `height: 42px`, `opacity: 0.72`.
- [x] **Universal Organic Safe Zone (`X: 90–890px`, `Y: 250–1380px`)**: All chapter stamps (`top: 314px`), bilingual subtitles, split-screen seam lockups (`y: 902..1026px`), reaction tags (`y: 1322px`), and closing lockup (`y: 332..470px`) visually verified inside the green safe box on all `qa_v2_*` & `qa_v3_*` overlay composites.
- [x] **Deterministic HyperFrames Contract**: Local bundled fonts (`Montserrat`, `Playfair Display Italic`, `Kanit SemiBold/Bold/Black`), local `gsap.min.js`, unique `id` on all 11 `<video>` elements + `<audio id="aud-master">`, `window.__timelines['hamilton-silverstone-2024']`, zero CDN URLs during render, zero CSS `transform` on GSAP `scaleX` divider.

---

## Visual & Technical QA Passes & Fixes Applied
1. **Act 1 Clip Framing (`clip_qa` inspection)**:
   - Re-cropped `c02a_grid_walk.mp4` from `x_frac=0.44` → `0.31` so Hamilton's sunglasses & face sit dead-center.
   - Replaced dry slick out-lap in `c02b_rain_visor.mp4` with genuine stormy wet Silverstone onboard (`02-f1-inside-story.mp4` `658.70s–665.90s`, `x_frac=0.50`).
2. **Audio Pipeline Timestamp Fix (`master-mix-v1.mp3`)**:
   - Initial `amix` without a `t=0` silent anchor shifted delayed vocal stems by `8.90s` (`47.60s` total). Added `anullsrc=r=48000:cl=stereo,atrim=0:56.50` base track and separate `-ss/-t -i` inputs → verified exact `56.500s` duration and verified every single spoken phrase via Whisper GPU (`large-v3-turbo`) directly on the final mastered mix.
3. **Pass 1 → Pass 2 Safe-Zone & Typography Polish (`qa_check_*` → `qa_v2_*`)**:
   - Added `immediateRender: false` to second `#impact-flash` `fromTo` (`33.85s`) → eliminated `gsap_repeated_fromto_without_baseline` warning (`0` errors, `0` GSAP warnings, `0` runtime warnings).
   - Tightened subtitle container width (`left: 215px; width: 650px` — dead-center at `x=540px` with `25px+` right clearance inside `x=890px`) and added balanced explicit `<br/>` breaks to remove single-word Thai orphan wraps (`"ไหม"`, `"โบโน่"`).
4. **Pass 3 Closing Gold Trophy Framing (`qa_v3_frame-54.6s.jpg`)**:
   - Moved `#final-tribute` (`King of Silverstone / LEWIS HAMILTON · #44`) to clean dark upper podium backdrop (`top: 332px`) directly below the watermark so neither the gleaming British GP Gold Trophy nor Hamilton's face is obstructed.
5. **Cover Poster 9:16 + 4:5 Crop QA (`cover_4x5_crop_qa.png`)**:
   - Rendered from clean real 1080p frame (`05-bein-hamilton-emotional.mp4` `327.70s`, ZERO AI faces). Visually verified both full `1080×1920` (9:16) and center `1080×1350` (`crop=1080:1350:0:285`, 4:5 IG Grid): zero clipped faces/trophy/text, crisp verbatim `Ackermann GARAGE` logo at `y=325px`.

---

## Final Programmatic Verification (`hamilton-silverstone-2024-945-days-drought-v1.mp4`)
- **Video Stream (`ffprobe`)**: `h264 (yuv420p)`, `1080×1920`, `60/1 fps`, **`56.500000s`** (`≤ 60.0s` PASS), `11.34 Mbps`, `76.4 MB`
- **Audio Stream (`ffprobe`)**: `aac`, `48000 Hz`, Stereo (`2 ch`)
- **Loudness & Peaks (`ffmpeg ebur128` + `astats`)**:
  - **Integrated Loudness**: **`-14.0 LUFS`** (target `-14.0 ± 0.5 LUFS` PASS)
  - **Loudness Range (LRA)**: `9.6 LU`
  - **True Peak**: **`-1.6 dBTP`** (`≤ -1.0 dBTP` PASS)
  - **Sample Peak**: `-1.61 dBFS` (`Min -0.831 / Max +0.721`, **`0` clipping samples** PASS)
- **Verification Transparency**: Audio loudness, dynamic balance, true peak, zero clipping, and speech-to-subtitle timing were verified **programmatically** (`ffmpeg ebur128`, `astats`, `ffprobe`, and Whisper `large-v3-turbo` GPU transcription of the final mix) rather than auditioned by ear directly.


---

## v2 Upgraded Release (`2026-11-30` — Permanent Cold-Open + Escalating Stakes + Seamless Unbroken Audio Benchmark)

- **Final Export**: `F:\AI\ackermann-creator\Exports\2026-12-01_hamilton-silverstone-2024-945-days-drought\hamilton-silverstone-2024-945-days-drought-v2.mp4` (`v1` preserved untouched)
- **Cover Poster**: `F:\AI\ackermann-creator\Exports\2026-12-01_hamilton-silverstone-2024-945-days-drought\hamilton-silverstone-2024-945-days-drought-v2-cover.png` (approved gold trophy 9:16 + 4:5 IG Grid safe poster)
- **Caption Kit**: `F:\AI\ackermann-creator\Exports\2026-12-01_hamilton-silverstone-2024-945-days-drought\hamilton-silverstone-2024-945-days-drought-v2-caption.md` (YouTube Title: 61 chars, strictly ZERO emojis)

### v2 Creative & Audio Upgrades Verified
- [x] **0.0–3.5s Cold-Open Flash-Forward Hook**: Instant emotional punch (`v2_c00a_cry_flash.mp4` cockpit sobbing + `v2_c00b_union_jack.mp4` Union Jack celebration) + Hamilton choked-up audio (`"Yeah, I can't stop crying..."`) + bold Thai hook (`945 วัน... 56 สนาม... ที่ทุกคนบอกว่าแชมป์โลก 7 สมัย "หมดยุคแล้ว"`) & open curiosity loop (`แต่ 52 รอบนี้... กำลังจะทำให้คนทั้งสนาม ร้องไห้`).
- [x] **Tight 48.0s High-Retention Escalation (Stakes Every 5–6s)**:
  - `3.5–11.5s` Tight Cold-Slate Setback + complete unbroken doubt quote (`"There's definitely been days between 2021 and here where I didn't feel like I was good enough, or whether I was going to get back to where I am today."`).
  - `11.5–17.5s` Stormy Rain Chaos & wheel-to-wheel overtake on Russell (`v2_c03_rain_overtake.mp4`, re-cropped `cx=637` to frame both Mercedes cleanly).
  - `17.5–22.5s` Lap 39 Tactical Gamble (`WORN SOFTS vs MAX · FRESH HARDS`, `c04_soft_pit.mp4` → `v2_c04b_max_hards.mp4` Red Bull T-cam onboard).
  - `22.5–28.0s` Final-Laps Siege (`v2_c05a_hunt_lap49.mp4` + `v2_c05b_hunt_lap51.mp4`) with crisp borderless tabular telemetry inside Safe Box (`LAP 49 · GAP TO MAX: 3.3S` → `LAP 51 · GAP: 2.8S → 1.5S`).
  - `28.0–34.5s` Cinema Checkered Flag + Bono & Toto pit-wall eruption (`v2_c06_checkered.mp4` from `02-f1-inside-story.mp4`, zero sidebar clutter) synced 1:1 to Crofty commentary.
  - `34.5–40.5s` Uncut cockpit tears + Bono/Hamilton radio → `40.5–45.5s` Surgical `50:50` Split-Screen (Anthony Hamilton hug + roaring Silverstone fans + `"I love you, Bono."`) → `45.5–48.0s` Gold Trophy Hero Close pre-rolled `1.0s` so the trophy is hoisted high right on Hans Zimmer's natural solo piano drop!
- [x] **Seamless Unbroken Audio Fix (Eliminated "ฮึ่งๆ / ตัดชับ")**:
  - **ZERO mid-song splices**: ONE single continuous unbroken segment of *Hans Zimmer – Time* (`168.00s → 216.00s`, exact `48.00s`), hitting the `183.25s` brass swell at `t=15.25s` and dropping naturally into solo piano at `t=45.50s` (Beat 3D Gold Trophy close!).
  - **ZERO `sidechaincompress` pumping**: Replaced completely with sample-accurate `C¹` cosine S-curve envelopes (`-4.5 dB` over `550–600ms` ramps, holding ONE flat continuous bed across `28.10s–43.15s`), plus `250ms` cosine head/tail fades + `highpass>=120 Hz` on every spoken stem.
  - **Per-Second RMS Smoothness Audit (`1s..44s`)**: Smooth transitions at every quote boundary (`-0.3 dB` at `11s→12s`, `-1.4 dB` at `27s→28s`, `-0.7 dB` at `33s→34s`, `+0.9 dB` at `42s→43s`); max 1s delta `+3.22 dB` at `t=15s` (track's own original orchestral downbeat).
- [x] **HyperFrames Check & Visual Safe-Zone QA**:
  - `hyperframes check --json` (`50469839-b45e-4ff5-af0a-a4c0ef85c77c.json`): **`ok: true`**, `lint 0 errors`, `runtime 0 errors/0 warnings`, `motion 0 errors/0 warnings`, `audio 0 errors/0 warnings`.
  - Visually inspected all 16 `qa/v2_safezone/` composites + 3 Pass-2 polish composites (`19.0s`, `32.8s`, `46.5s` after balancing `WORN SOFTS / VS MAX · FRESH HARDS`, removing Thai orphan `"วิ)!"`, eliminating `#tag-b1`/`#tag-b2` overlap at `43.17s`, and pre-rolling `vid-09` so the gold trophy is hoisted high at `46.5s`). Zero critical text or watermark intrusion outside green Safe Box (`X: 90–890px`, `Y: 250–1380px`).

### Final Programmatic Verification (`hamilton-silverstone-2024-945-days-drought-v2.mp4`)
- **Video Stream (`ffprobe`)**: `h264 (yuv420p)`, `1080×1920`, `60/1 fps`, **`48.000000s`** (`≤ 59.5s` PASS), `11.63 Mbps`, `66.6 MB` (`69,797,231` bytes)
- **Audio Stream (`ffprobe`)**: `aac`, `48000 Hz`, Stereo (`2 ch`)
- **Loudness & Peaks (`ffmpeg ebur128` + `astats`)**:
  - **Integrated Loudness**: **`-14.0 LUFS`** (target `-14.0 ± 0.5 LUFS` PASS)
  - **Loudness Range (LRA)**: **`3.2 LU`** (silky continuous cinema smoothness)
  - **True Peak**: **`-1.8 dBTP`** (`≤ -1.0 dBTP` PASS)
  - **Clipped Samples**: **`0`** (PASS)
- **Verification Transparency**: Audio loudness, continuous per-second smoothness curve, true peak, zero clipping, and speech-to-subtitle timing were verified **programmatically** (`ffmpeg ebur128`, `astats`, `ffprobe`, Python per-second stereo RMS audit, and Whisper `large-v3-turbo` GPU transcription of `master-mix-v2.mp3`) rather than listened to directly by ear.
