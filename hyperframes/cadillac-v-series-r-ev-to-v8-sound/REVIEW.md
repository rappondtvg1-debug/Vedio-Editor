# Production Review — Cadillac V-Series.R EV-to-V8 Le Mans Sound (`v1`)

- **Project Folder**: `F:\AI\ackermann-creator\hyperframes\cadillac-v-series-r-ev-to-v8-sound\`
- **Brief / Queue Slot**: `2026-12-04_cadillac-v-series-r-ev-to-v8-sound` (Day 4 · Publish Date `2026-12-04T18:30:00+07:00`)
- **Final Status**: Passed all technical, Universal Safe-Zone, `4:5` Cover Grid, and Audio Loudness QA gates.

---

## 1. Final Deliverables (`Exports/2026-12-04_cadillac-v-series-r-ev-to-v8-sound/`)

| Deliverable | File | Verified Specs |
|---|---|---|
| **Video (`9:16`)** | `cadillac-v-series-r-ev-to-v8-sound-v1.mp4` | `40,877,900` bytes (`39.0 MB`) · `34.000000s` (≤ `59.5s` / `60.0s`) · `1080×1920` · `60/1 fps` (`2,040` frames) · `H.264 High` (`yuv420p`, `bt709`, `9,410,235 bps`) · `AAC LC 48000 Hz Stereo` (`198,609 bps`, total `9,618,329 bps`) |
| **Cover (`9:16` / `4:5` Safe)** | `cadillac-v-series-r-ev-to-v8-sound-v1-cover.png` | `882,867` bytes · `1080×1920` PNG · Real `#12` Hertz JOTA Cadillac hero frame (`wec_2025_cadillac_history.mp4`) · Headline, subline & `Ackermann GARAGE` watermark strictly inside center `4:5` IG Grid Safe Zone (`y: 285–1635px`) |
| **Caption Kit** | `cadillac-v-series-r-ev-to-v8-sound-v1-caption.md` | `2,488` bytes · YouTube Title (`57` chars, ZERO emojis) + Thai storytelling caption + 10 mixed TH/EN hashtags incl. `#AckermannGarage` + pinned comment |

---

## 2. HyperFrames Pre-Render & Render Verification

- **`hyperframes check --json`** (`qa/check_v1_final.json`, report `ce61f757-1f43-4a2a-9628-4ec9f8bea736`):
  - Overall: **`ok: true` (`0` errors)**
  - `lint`: `ok: true`, `0` errors, `0` warnings (`1` file scanned)
  - `runtime`: `ok: true`, `0` errors, `0` warnings
  - `layout`: `ok: true`, `0` errors, `0` warnings (`9` sample timestamps across `34.0s`)
  - `contrast`: `ok: true`, `0` errors, `0` warnings
  - `audio`: `ok: true`, `0` errors, `0` warnings
  - `craft`: `ok: true`, `0` errors, `1` expected `dead_stretch` informational warning on `[data-composition-id]` (GSAP timeline drives child motion inside the single composition wrapper)
- **Final Render**:
  - Command: `$env:PRODUCER_PLAYER_READY_TIMEOUT_MS = "120000"; hyperframes render --fps 60 --quality looks --workers 3`
  - Hardware GPU WebGL (`ANGLE / NVIDIA GeForce RTX 3070 Ti`), rendered `2,040` frames in `1m 15.0s`, zero HyperFrames audio-guard attenuation (`audioLoweredDb` not triggered).

---

## 3. Visual, Shot Selection & Universal Safe-Zone QA Passes

### Source Shot Selection & Crop Hygiene
1. Verified candidate `9:16` crop contact sheets (`crops2_page1.jpg`, `crops2_page2.jpg`, `crops3.jpg`) before assembling the 8-shot (`3.6–6.0s` readable shot duration) sequence:
   - Rejected non-Cadillac segments in `lemans_2024_night_flames.mp4` (`154s/199s/242s/250s` showed Toyota/Alpine/Peugeot) and replaced Shots 5, 6, and 7 with verified Cadillac V-Series.R night/fly-by segments from `lemans_2023_cadillac_flames.mp4`.
   - All 8 clips pre-cropped cleanly to `1080×1920` @ `60 fps` (`s01_ev_pit_exit.mp4` .. `s08_hero_close.mp4`).

### Pass 1 → Pass 2 Safe-Zone Fixes (`qa/safezone/`)
- **Pass 1 (`frame-00-at-0.5s_sz.jpg` .. `frame-08-at-33.75s_sz.jpg`)**: Composited `References/safe-zones/universal-safe-zone-1080x1920.png` over all 9 snapshots covering Hooks #1–#3, V8 ignition impact, and closing frame. Identified two minor visual improvements:
  1. Hook #1 copy width/line-wrapping refinement so all 4 lines sit centered well clear of left/right rail danger margins (`X: 90–890px`).
  2. `s04_night_onboard.mp4` upper WEC broadcast HUD appeared close to the `top: 314px` chapter stamp.
- **Pass 2 (`p2_frame_0.5s_sz.jpg`, `p2_frame_15s_sz.jpg`)**:
  - Tightened Hook #1 container bounds (`left: 170px; width: 710px`) for crisp 4-line editorial rhythm inside the Universal Organic Safe Box (`qa/safezone/p2_frame_0.5s_sz.jpg`).
  - Re-cropped `s04_night_onboard.mp4` below the WEC broadcast bar (`518:920:840:160`) so the `Ackermann GARAGE` watermark (`top: 258px`) and chapter stamp (`top: 314px`) stay completely unobstructed (`qa/safezone/p2_frame_15s_sz.jpg`).
- **Cover Poster QA**:
  - Visually inspected both full `9:16` `cadillac-v-series-r-ev-to-v8-sound-v1-cover.png` and simulated `4:5` center crop `qa/cover_4x5_crop_qa.png` (`y: 285–1635px`). Headline typography (`y: 1110–1535px`), `Ackermann GARAGE` logo (`y: 325px`), and hero `#12` Cadillac silhouette sit cleanly inside the `4:5` IG grid frame.

---

## 4. Seamless Audio Engineering & Final MP4 Programmatic Audit

### Track & Mix Architecture
- **BGM**: ONE single continuous, unbroken `34.000s` instrumental window (`128.750s → 162.750s`) of `infraction_no_escape.mp3` (`100.00 BPM`, `0.600s/beat`, `0` vocals verified via Whisper GPU `medium` + VAD), with natural `-55 dB` riser (`9.3–10.2s`) and `+22.4 dB` sub-bass drop aligned cleanly to `t = 10.50s` after the V8 ignition blast (`6.00s`), ZERO mid-song splices, and ZERO `sidechaincompress` pumping.
- **Raw Motorsport Audio**: Layered 11 timed raw stems (`250ms` head/tail fades, targeted `65–450 Hz` highpass filtering where needed) capturing eerie EV pit-exit whine (`0–6s`), raw `5.5L NA V8` pit ignition explosion (`6.0s`), onboard downshifts (`S4`), night flame crackles (`S5–S6`), and continuous `335 km/h` Doppler fly-by (`S7`) using smooth `450–500ms` linear gain ramps on BGM.

### Root-Cause Fix for AAC Peak Overshoot
- Initial `.mp3` master encoding introduced `+5.8 dB` AAC MDCT frame-boundary overshoots (`-0.6/-0.1 dBFS`), triggering HyperFrames' `-1.0 dBTP` guard (`-3.2 dB` reduction to `-17.2 LUFS`).
- Switched composition audio to lossless `48 kHz` stereo WAV (`assets/audio/master-34s.wav`, `volume=-6.90dB,alimiter=limit=0.50:attack=5:release=60:level=disabled`), completely eliminating guard attenuation while delivering target loudness and headroom cleanly.

### Verified Final MP4 Audio Metrics (`ffprobe` / `ffmpeg ebur128` / `astats`)
- **Integrated Loudness**: **`-14.0 LUFS`** (Threshold: `-24.1 LUFS`)
- **Loudness Range (LRA)**: `7.7 LU` (`-19.3 LUFS` low to `-11.6 LUFS` high)
- **True Peak (`ebur128=peak=true`)**: **`-2.3 dBFS`** (strictly `≤ -1.0 dBTP`)
- **Sample Peak (`astats`)**: **`-3.749537 dB`** | **RMS level**: `-15.317460 dB` (`RMS peak: -11.375538 dB`)
- **Clipping / Artifacts**: `Flat factor: 0.000000`, `NaNs: 0`, `Infs: 0`, `Denormals: 0` across `1,632,256` samples
- **0.5s RMS Dynamic Arc**: Smooth progression from eerie EV pit exit (`-29.3 .. -21.9 dBFS` at `0–5.5s`) -> ignition breath (`-27.5 dBFS` at `5.5–6.0s`) -> V8 explosion (`-13.7 dBFS` at `6.5–7.0s`) -> pre-drop tension (`-19.7..-18.2 dBFS` at `9.0–10.5s`) -> bass drop (`-14.8..-15.2 dBFS` at `10.5–11.5s`) -> night backfire peak (`-13.0 dBFS` at `20.0–20.5s`) -> 335 km/h Doppler fly-by (`-13.0..-13.8 dBFS` at `25.5–27.5s`) -> smooth tail fade (`-22.3 dBFS` at `33.5–34.0s`).

> **Delivery Transparency**: Audio loudness, true-peak ceiling, zero-clipping compliance, zero-vocal verification, beat grid timing, and 0.5s dynamic envelope smoothness were verified **programmatically** via `ffprobe`, `ffmpeg` (`ebur128`, `astats`), and Whisper GPU + Silero VAD rather than auditioned directly by ear.
