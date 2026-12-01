# Production Review — Day 3: Carlos Sainz Singapore 2023 (200 IQ Aura Edit)

- **Date Slot**: `2026-12-03` (`2026-12-03_sainz-singapore-2023-on-purpose-aura`)
- **Format**: High-Energy Driver Aura & Bass-Drop Edit (`AGENTS.md` §1 & §3 Primary Standard — First Benchmark!)
- **Project Folder**: `F:\AI\ackermann-creator\hyperframes\sainz-singapore-2023`
- **Deliverables Folder**: `F:\AI\ackermann-creator\Exports\2026-12-03_sainz-singapore-2023-on-purpose-aura`

---

## 1. Final Deliverable Inventory & Technical Verification

| Deliverable | File Path | Specs / Status |
|---|---|---|
| **Final 60fps Video** | `Exports/2026-12-03_sainz-singapore-2023-on-purpose-aura/sainz-singapore-2023-on-purpose-aura-v1.mp4` | `1080×1920`, `60/1 fps`, `H.264 (yuv420p)`, `11.87 Mbps`, `48.1 MB` (`50,464,899` bytes), **`34.000000s`** (snappy `25–42s` Aura sweet spot, `≤ 59.5s` PASS), `AAC 48000 Hz Stereo` |
| **Cover Poster (9:16 + 4:5 Safe)** | `Exports/2026-12-03_sainz-singapore-2023-on-purpose-aura/sainz-singapore-2023-on-purpose-aura-v1-cover.png` | `1080×1920` PNG from real official 1080p F1 hero frame (Sainz's intensely focused eyes behind scarlet Ferrari helmet visor — zero AI faces), verified in both `9:16` and `4:5` center crop (`qa/cover_4x5_crop_qa.png`) |
| **Caption & `#Hashtags` Kit** | `Exports/2026-12-03_sainz-singapore-2023-on-purpose-aura/sainz-singapore-2023-on-purpose-aura-v1-caption.md` | YT Title `59` chars (**strictly 0 emojis**: `200 IQ ตัวพ่อ Sainz แจก DRS ให้ Norris เก็บ Mercedes นิ่มๆ`), Thai storytelling caption, 10 mixed TH/EN `#Hashtags` (incl. `#AckermannGarage`), Pinned Comment |
| **Asset Credits** | `Raw Footages/sainz-singapore-2023/CREDITS.md` | Full source log of 4 official `@Formula1` 1080p clips + Infraction & Lazerpunk NCM track |

---

## 2. Beat-Synced Aura Choreography & Visual QA (`34.000s` · `100.00 BPM`)

- **100% Clean Zero-Burnt-Subtitle Footage**: Extracted 16 crisp pre-cropped 60fps H.264 shots from official `@Formula1` 1080p 50fps broadcasts (`f1_sainz_masterclass_2023.mp4` & `f1_russell_crash_2023.mp4`) with exact visually verified `x_frac` framing, stripping all F1 YouTube burnt-in subtitles.
- **Act 1 (`0.00–11.00s`)**: Instant cold-blooded hook — scarlet Ferrari SF-23 tearing under Marina Bay lights → Ferrari rear-wing looking back at Norris `0.8s` behind → extreme close-up of Sainz's calculating eyes inside his visor on ***"Yeah, it's on purpose."*** → Mercedes charging on fresh yellow Mediums → natural `7–11s` bass breakdown pre-drop tension.
- **Act 2 (`11.00–24.20s`)**: **`+39 dB` Main Bass Drop at `11.00s`** triggers crimson-white impact flash + velocity beat-zoom cuts (McLaren DRS tunnel → wheel-to-wheel Turn 14 → titanium spark shower) → **2nd Bass Drop at `20.60s`** slams George Russell straight into the Turn 10 Tecpro barrier!
- **Act 3 (`24.20–34.00s`)**: Checkered flag flash → **Surgical `50:50` Split-Screen (`27.20–31.20s`)** (Top = Sainz raising arms atop Ferrari under golden Singapore fireworks; Bottom = Ferrari crew & flags erupting in front of the red `SAINZ` wall, separated by a glowing crimson-gold `y=960px` hairline divider) → slow-mo nocturnal `#55` cockpit close cutting cleanly to black at `33.78–34.00s` for instant TikTok/Shorts looping.

### Visual QA Passes & Fixes
- **`hyperframes check --json`** (`.hyperframes/artifacts/checks/21d3d5e6-eb07-418f-b4a2-26f31afb7844.json`): **`ok: true`, `0 errors`** across all checks (`lint`, `runtime`, `layout`, `motion`, `contrast`, `craft`, `audio`).
- **Pass 1 → Pass 2 Universal Safe-Zone QA (`qa/safezone/` → `qa/safezone_p2/`)**:
  - Pass 1 caught 3 micro-polish items: (1) `.seam-bot-th` sat slightly close to the glowing `y=960px` split hairline; (2) `SHIELD` and `สุดท้าย!` wrapped as single orphan words; (3) `.speaker-tag` crimson over scarlet Ferrari nose had low contrast (`1.37:1`).
  - Pass 2 fixed all 3: increased `.seam-top-en` spacing (`36px → 58px`), balanced 2-line breaks (`DRS SHIELD ENABLED`, `ความกดดันทำงาน — Russell พลาด / อัดกำแพงรอบสุดท้าย!`), switched `.speaker-tag` to high-contrast warm gold (`#ffe28a`). Visually re-verified in `qa/safezone_p2/frame-00..03_sz.jpg` — **100% inside Universal Safe Box (`X: 90–890px, Y: 250–1380px`)**, zero boxed stickers, zero overlap!
- **Cover Poster QA (`9:16` + Simulated `4:5` Crop)**: Visually inspected both `sainz-singapore-2023-on-purpose-aura-v1-cover.png` and `qa/cover_4x5_crop_qa.png`. Verbatim `Ackermann GARAGE` sits cleanly at `y = 325px`; Sainz's eyes dominate the center upper frame; Thai display headline + English italic subline sit crisply inside `4:5` (`y = 1135–1565px`) with zero cropping.

---

## 3. Seamless Unbroken High-Energy Audio Architecture & Verification

- **Source Track**: *Digiphonk (Phonk Cyberpunk)* — Infraction & Lazerpunk (`Raw Footages/sainz-singapore-2023/audio/infraction_digiphonk.mp3`).
- **ONE Continuous Unbroken `34.000s` Window (`123.400s → 157.400s`)**: **ZERO mid-song splices**, **ZERO `sidechaincompress` pumping**, **0 vocal segments** (verified via Whisper `large-v3-turbo` GPU). Exact 100.00 BPM kick grid with `+39 dB` main bass drop at `t = 11.000s` and 2nd drop at `t = 20.600s`.
- **Smooth Wide Volume Ramps + Radio Polish (`AGENTS.md` §3.2)**:
  - Dipped BGM smoothly `-4.8 dB` (`gain = 0.5754`) over `450–500ms` wide linear ramps ONLY during the 2 real Sainz radio clips (`0.20–5.65s` *"Lando 0.8 behind... Yeah, it's on purpose."* and `26.25–30.05s` *"This is my first smooth operation in Ferrari!"*), each treated with `250ms` head/tail fades and `highpass=f=140,lowpass=f=4800`, plus light raw F1 engine/crash impact texture under the drops.
  - Caught & corrected an initial `ebur128` parser bug (initial `t=0` `-70 LUFS` match vs final `Summary:` value) before render, applying exact `-6.30 dB` linear gain + transparent `-1.5 dBTP` limiter (`level=disabled`).
- **Final Export Measurements (`ffprobe`, `ffmpeg ebur128` + `astats` directly on final MP4)**:
  - **Integrated Loudness**: **`-14.1 LUFS`** (Target `-14.0 ± 0.5 LUFS` — PASS)
  - **Loudness Range (LRA)**: **`3.1 LU`** (tight driving energy, zero pumping)
  - **True Peak**: **`-4.8 dBFS`** (Target `≤ -1.0 dBTP` — PASS)
  - **Clipped Samples**: **`0`** (`Flat factor: 0.000000`, `NaNs: 0` — PASS)
  - **Radio Intelligibility**: Verified via Whisper GPU on `master-34s.mp3` — both iconic Sainz exchanges decoded clearly at exact timestamps (`0.0–5.5s` & `26.3–29.9s`).

> **Delivery Transparency (`AGENTS.md` §1.4)**: Audio loudness (`-14.1 LUFS`), LRA (`3.1 LU`), true peak (`-4.8 dBFS`), zero clipping (`0` samples), zero pumping, 100 BPM beat-drop alignment (`11.00s` & `20.60s`), zero BGM vocals, and radio intelligibility were verified **programmatically** via `ffprobe`, `ffmpeg ebur128`/`astats`, 50ms sub-bass energy envelope analysis, and `whisper-ctranslate2` GPU, rather than auditioned directly by ear.

---

## 4. Revision `v2` Complete Rebuild (`2026-12-02` — Pure On-Track Driving Aura Edit)

- **Owner Direction (`#40`)**: Replace choppy 16-cut dialogue-heavy `v1` with **85%+ pure, readable, badass on-track F1 driving & battles** synced cleanly to the hype beat, minimal radio (ONLY 1 tiny 1.6s quote), minimal text, zero talking heads, zero split-screen clutter.
- **Deliverables (`Exports/2026-12-03_sainz-singapore-2023-on-purpose-aura/`)**:
  - Video `v2`: `sainz-singapore-2023-on-purpose-aura-v2.mp4` (`1080×1920`, `60/1 fps` CRF 16 `--quality looks --workers 3`, **`32.000000s`** ≤ 59.5s PASS, `12.89 Mbps`, `49.2 MB` / `51,568,157` bytes, `AAC 48000 Hz Stereo`)
  - Cover `v2`: `sainz-singapore-2023-on-purpose-aura-v2-cover.png` (approved `v1` 9:16 + 4:5 visor-eyes poster)
  - Caption `v2`: `sainz-singapore-2023-on-purpose-aura-v2-caption.md` (YT Title 59 chars, **0 emojis**)
- **8 Clean Long On-Track Driving Shots (`3.6s–5.5s` each, ZERO dizzy cuts)**:
  1. `0.00–5.50s`: Continuous low-angle night prowl of Sainz's Ferrari SF-23 + ONLY ONE 1.6s quote (*"Yeah, it's on purpose."*, `3.30–4.90s`) right before the drop
  2. `5.50–9.10s` (**`+39 dB` Main Bass Drop**): Sainz cockpit onboard tearing razor-close past Marina Bay walls (`SINGAPORE NIGHTS`)
  3. `9.10–12.70s`: Pure Ferrari rear-wing chicane flow with Norris locked behind in DRS (zero text)
  4. `12.70–16.30s` (**2nd drop @ `15.1s`**): Wheel-to-wheel Turn 14 battle (`0.8S DRS SHIELD`)
  5. `16.30–19.90s`: Pure titanium spark shower under night floodlights (zero text)
  6. `19.90–23.50s`: Lap 62 onboard Russell clipping Turn 10 wall into Tecpro (`TURN 10 · GAME OVER`)
  7. `23.50–27.10s`: Pure checkered flag finish P1 (zero text)
  8. `27.10–32.00s`: Full-frame slow-mo Sainz raising arms under exploding golden fireworks (*Smooth Operator.*)
- **Checks & Audio (`v2` Final MP4)**:
  - `hyperframes check --json` (`qa/check_v2.json`): **`ok: True`, `0 errors`** (`lint`/`runtime`/`layout`/`motion`/`contrast`/`audio`: 0 errors, 0 warnings; `craft`: 0 errors, 1 warning).
  - Universal Safe Zone (`qa/safezone_v2/frame-00..07_sz.jpg`): visually verified via `read_file` — `Ackermann GARAGE` at `top: 258px`, `CARLOS SAINZ · #55` at `top: 314px`, all minimal punches 100% inside green Safe Box.
  - Programmatic Audio Audit (`ebur128` + `astats` on `v2.mp4`, verified programmatically rather than heard directly): ONE unbroken 32.0s *Digiphonk* slice (`128.90→160.90s`, drop at `5.50s`, ZERO splice, ZERO `sidechaincompress`), smooth `-4.5 dB / 450ms` ramp ONLY for the single 1.6s quote → **Integrated `-14.1 LUFS`**, **LRA `4.6 LU`**, **True Peak `-5.1 dBFS`**, **`0` clipped samples (`Flat factor: 0.000000`)**.
  - Queue Status: `studio-queue.mjs set-status 2026-12-03_sainz-singapore-2023-on-purpose-aura ready_for_review --version v2` (`ok: true`).
