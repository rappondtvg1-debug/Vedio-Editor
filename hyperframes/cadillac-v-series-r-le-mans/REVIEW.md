# Production Review — Day 4: Cadillac V-Series.R Le Mans EV-to-V8 Pure Sound

- **Date Slot**: `2026-12-04` (`2026-12-04_cadillac-v-series-r-ev-to-v8-sound`)
- **Format**: 3-Point Retention Hook + Readable On-Track Exhaust Aura Edit (`AGENTS.md` §1 & §3.1 — First 3-Point Hook Benchmark!)
- **Project Folder**: `F:\AI\ackermann-creator\hyperframes\cadillac-v-series-r-le-mans`
- **Deliverables Folder**: `F:\AI\ackermann-creator\Exports\2026-12-04_cadillac-v-series-r-ev-to-v8-sound`

---

## 1. Final Deliverable Inventory & Technical Verification

| Deliverable | File Path | Specs / Status |
|---|---|---|
| **Final 60fps Video** | `Exports/2026-12-04_cadillac-v-series-r-ev-to-v8-sound/cadillac-v-series-r-ev-to-v8-sound-v1.mp4` | `1080×1920`, `60/1 fps` CRF 16 (`--quality looks --workers 3`), `H.264 (yuv420p)`, `8.16 Mbps`, `33.1 MB` (`34,672,751` bytes), **`34.000000s`** (`≤ 59.5s` PASS), `AAC 48000 Hz Stereo` |
| **Cover Poster (9:16 + 4:5 Safe)** | `Exports/2026-12-04_cadillac-v-series-r-ev-to-v8-sound/cadillac-v-series-r-ev-to-v8-sound-v1-cover.png` | `1080×1920` PNG from real 1080p carbon-fiber Cadillac V-Series.R night pit LED blade frame (`qa/cand_blade_led.png`), visually verified in both `9:16` and `4:5` center crop (`qa/cover_4x5_crop_qa.png`) |
| **Caption & `#Hashtags` Kit** | `Exports/2026-12-04_cadillac-v-series-r-ev-to-v8-sound/cadillac-v-series-r-ev-to-v8-sound-v1-caption.md` | YT Title `57` chars (**strictly 0 emojis**: `เงียบกริบก่อนระเบิด V8 5.5L เสียงรถแข่งเฟี้ยวสุดใน Le Mans`), Thai storytelling caption, 10 mixed TH/EN `#Hashtags` (incl. `#AckermannGarage`), Pinned Comment |
| **Asset Credits** | `Raw Footages/cadillac-v-series-r-le-mans/CREDITS.md` | Full source log of 1080p pure-sound clips & Infraction NCM track |
| **Queue Status** | `Briefs/calendar-2026-12.json` | Updated via `node scripts/studio-queue.mjs set-status 2026-12-04_cadillac-v-series-r-ev-to-v8-sound ready_for_review --version v1` (`ok: true`) |

---

## 2. 3-Point Retention Hook + 8 Readable Shots (`34.000s`)

1. **Hook #1 — Opening Context + Intrigue (`0.00–6.00s`, Shot 1)**: Continuous misty night EV pit-exit glide with on-screen hook (`Le Mans 24 ชม. — รถคันนี้ออกจากพิตเงียบกริบเหมือนรถไฟฟ้า / รอฟังวินาทีที่ 6 ตอน V8 5.5L จุดระเบิด!`) → **Shot 2 (`6.00–10.50s`)**: Exact real 5.5L NA V8 ignition explosion with deterministic micro-shake (`BOOM · 5.5L NA V8 / สะเทือนทั้งอัฒจันทร์!`).
2. **Hook #2 — Main Bass Drop + Mid-Clip Re-Hook (`10.50–24.50s`, Shots 3–6)**: **`+54 dB` Main Bass Drop at `10.50s`** on Cadillac leading turbo Porsche 963s (`คู่แข่งใช้เทอร์โบหมด — มีแค่ Cadillac ที่ใส่ V8 ไร้เทอร์โบ!`) → **Shot 4 (`14.00–18.00s`)** glowing red vertical blade taillights at night with Mid-Clip Re-Hook (`แต่เสียงตอนกลางคืนที่ 335 กม./ชม. โหดกว่านี้อีก... / รอฟังจังหวะลดเกียร์ไฟท่อแลบ!`) → Shots 5–6 night downshifts & pitch-black apex blast.
3. **Hook #3 — 335 km/h Doppler Payoff + Closing Comment Question (`24.50–34.00s`, Shots 7–8)**: Unbroken `5.0s` 335 km/h Doppler V8 fly-by (`ได้ยินเสียงมาก่อนเห็นไฟหน้ารถเป็นกิโล!`) → slow-mo night hero close with bold on-screen Thai comment question (`เสียงนี้ให้กี่เต็ม 10? / V8 NA หรือ V6 เทอร์โบ คอมเมนต์มา!`).

---

## 3. QA Checks & Programmatic Audio Audit

- **`hyperframes check --json`** (`qa/check_v1.json`): **`ok: True`, `0 errors`** (`lint`/`runtime`/`layout`/`motion`/`contrast`/`audio`: 0 errors, 0 warnings; `craft`: 0 errors, 1 warning).
- **Universal Safe Zone QA (`qa/safezone/frame-00..07_sz.jpg`)**: Visually verified via `read_file` — `Ackermann GARAGE` at `top: 258px`, chapter stamps at `top: 314px`, all 3 retention hooks strictly inside green Universal Safe Box (`X: 90–890px, Y: 250–1380px`), zero boxed stickers, zero text cutoff.
- **Cover Poster QA (`9:16` + `4:5` crop)**: Visually verified both `cadillac-v-series-r-ev-to-v8-sound-v1-cover.png` and `qa/cover_4x5_crop_qa.png` via `read_file` — clean carbon/LED hero, verbatim `Ackermann GARAGE` at `y = 325px`, full headline inside `4:5` safe box.
- **Audio Architecture & Final MP4 Measurements**:
  - Track: *No Escape* (Infraction) — ONE continuous unbroken `34.000s` slice (`128.700→162.700s`, 0 vocals, `+54 dB` main bass drop at `10.500s`, ZERO splices, ZERO `sidechaincompress`), gentle `-2.5 dB` 600 Hz pocket, wide `500ms` smooth linear ramps (`-12 dB` under `0–6s` EV whine, `-7 dB` under `6–10s` raw V8 ignition, `-4.8 dB` under `24.5–29.5s` raw 335 km/h Doppler fly-by).
  - Final MP4 `ebur128` + `astats`: **Integrated `-14.1 LUFS`** (PASS), **LRA `12.0 LU`** (authentic quiet-EV → V8-explosion dynamics), **True Peak `-4.1 dBFS`** (PASS), **`0` clipped samples (`Flat factor: 0.000000`)**.

> **Delivery Transparency (`AGENTS.md` §1.4)**: Audio loudness (`-14.1 LUFS`), LRA (`12.0 LU`), true peak (`-4.1 dBFS`), zero clipping (`0` samples), zero BGM vocals, EV→V8 ignition timing (`t = 6.00s`), and bass-drop alignment (`t = 10.50s`) were verified **programmatically** via `ffprobe`, `ffmpeg ebur128`/`astats`, 50ms/250ms energy envelope scans, and `whisper-ctranslate2` GPU, rather than auditioned directly by ear.

---

## 4. Revision `v2` Full Rebuild (`2026-12-02` — 57.0s Extended EV-to-V8 Showcase + 100% On-Subject QA)

- **Owner & Coordinator Fixes (`#53` & `#54`)**:
  1. Extended runtime from `34.0s` to **`57.000s`** (`≤ 59.5s` PASS) with an **18-second Extended EV Pit-Exit → V8 BOOM Showcase (`0.0–18.0s`)** featuring **2 distinct, unmistakable full-car EV-rollout → 5.5L NA V8 ignition boom angles** (`t = 5.5s` & `t = 14.5s`) with BGM deeply ducked `-18 dB` (`0.126`) so raw pit-lane V8 thunder dominates.
  2. **100% On-Subject Full-Car Framing Verified Pre-Render (`qa/clip_qa_v2/all_11_clips_mid.jpg` + `qa/safezone_v2/frame-00..07_sz.jpg`)**: Eliminated ALL 4 `v1` off-subject defects (blurry pit wall, taillight streak, empty sunset sky, mechanic's back). Re-cropped 4 shots (`v2_02` `x_frac=0.35`, `v2_07` `47.5–49.8s`, `v2_09` `x_frac=0.65`, `v2_10` scarlet `#311 Whelen Cadillac`) and replaced closing Shot 8 with dead-center low-angle `#12 Hertz Team JOTA Cadillac V-Series.R` hero (`v2_11_hero_close`).
  3. **Natural, Punchy 2-Line Thai Subtitles**: Rewrote all hooks cleanly (`Le Mans 24 ชม. / ออกจากพิตเงียบกริบ... รอฟังตอน V8 จุดระเบิด!`, `5.5L V8 ไร้เทอร์โบ / สะเทือนทั้งพิทเลน!`, `คู่แข่งใช้เทอร์โบหมด / มีแค่ Cadillac ที่จัด V8 สด!`, `พอกลางคืนที่ 335 กม./ชม. / รอฟังจังหวะลดเกียร์ไฟท่อแลบ!`, `เสียงมาก่อนตัวรถเป็นกิโล!`, `ให้คะแนนเสียง V8 คันนี้กี่เต็ม 10? / V8 สด หรือ V6 เทอร์โบ คอมเมนต์เลย!`).
- **Final `v2` Deliverables (`Exports/2026-12-04_cadillac-v-series-r-ev-to-v8-sound/`)**:
  - Video `v2`: `cadillac-v-series-r-ev-to-v8-sound-v2.mp4` (`1080×1920`, `60/1 fps` CRF 16 `--quality looks --workers 3`, **`57.000000s`**, `9.00 Mbps`, `61.1 MB` / `64,116,663` bytes, `AAC 48000 Hz Stereo`)
  - Cover `v2`: `cadillac-v-series-r-ev-to-v8-sound-v2-cover.png` (9:16 + 4:5 verified)
  - Caption `v2`: `cadillac-v-series-r-ev-to-v8-sound-v2-caption.md` (YT Title 57 chars, **0 emojis**)
- **Checks & Audio (`v2` Final MP4)**:
  - `hyperframes check --json` (`qa/check_v2.json`): **`ok: True`, `0 errors`** (`lint`/`runtime`/`layout`/`motion`/`contrast`/`audio`: 0 errors, 0 warnings).
  - Programmatic Audio Audit (`ebur128` + `astats` on `v2.mp4`, verified programmatically rather than heard directly): ONE continuous unbroken `57.000s` *No Escape* slice (`121.20→178.20s`, `+54 dB` main bass drop at `18.00s`, ZERO splice, ZERO `sidechaincompress`) → **Integrated `-14.1 LUFS`**, **LRA `6.9 LU`**, **True Peak `-3.9 dBFS`**, **`0` clipped samples (`Flat factor: 0.000000`)**.
  - Queue Status: `studio-queue.mjs set-status 2026-12-04_cadillac-v-series-r-ev-to-v8-sound ready_for_review --version v2` (`ok: true`).

---

## v3 — F1HYPE / After Effects Aura Edit Rebuild (2026-12-02)

### Root Causes Fixed from v2
1. **Strict 1:1 Audio-Video Lock (ZERO Cross-Clip Audio Pasting)**:
   - Opening `0.00–4.80s` (`v3_01_ev_to_v8_real.mp4`) extracts **BOTH video AND audio from the EXACT SAME raw file & EXACT SAME timestamps** (`Raw Footages/cadillac-v-series-r-le-mans/video/cadillac_ev_to_v8_dpc.mp4`, `30.500s → 35.300s`) at **`1.00x` exact real time** (ZERO `setpts` stretch!).
   - Programmatic 0.10s RMS bin audit verified EV glide (`-24.2` to `-25.9 dB`) from `0.00–2.60s` exploding `+12.8 dB` (`-24.3 dB → -11.5 dB`) at **`t = 2.70–2.80s` (`src = 33.20–33.30s`)** — locked to the exact visual exhaust mist burst & `5.5L NA V8` kinetic hit (`t = 2.72s`).
   - All 12 post-drop clips (`4.80–36.00s`) are **100% muted (`-an`)** under **ONE continuous unbroken instrumental** (`infraction_no_escape.mp3`, `134.400s → 170.400s` = `36.000s`, exact `+54 dB` main bass drop at `src = 139.200s` = `t = 4.800s`, 0 vocals, 0 splices, 0 `sidechaincompress`).
2. **F1HYPE / After Effects Aura Style (Ref: F1HYPE + `was-this-the-best-race-of-verstappen`)**:
   - Cool moody teal-shadow / high-contrast metallic-highlight color grade, beat-synced zoom-punch (`1.15–1.18 → 1.00`), 3-frame deterministic micro camera-shake, white/cyan exposure flash, and horizontal scan-glitch transition hits on major 100.00 BPM bars (`2.40s`).
   - Minimal text: ONLY 4 sleek Universal Safe Box moments (opening EV hook, synced `5.5L NA V8` hit, `CADILLAC V-Series.R` drop stamp, closing 1-line Thai question) — pure unadulterated Aura visuals from `6.95s → 32.45s`.

### Visual & Safe-Zone QA
- `hyperframes check --json`: **PASS (`0 errors`)**.
- `qa/clip_qa_v3/all_clips_v3.jpg`: All 13 clips visually verified 100% on-subject full-car Cadillac V-Series.R.
- `qa/safezone_v3/safezone_v3_sheet1.jpg`, `safezone_v3_sheet2.jpg`, `fix_frame-00-at-4.95s_safezone.jpg`, `fix_frame-01-at-5.6s_safezone.jpg`: Caught clip 2 (`v3_02_drop_hero`) entering slightly late at `5.2s`, immediately re-encoded from `LM25 206.95s → 208.45s` and visually verified dead-center `#12` Hertz JOTA Cadillac hero face from frame 1 of the `4.80s` bass drop. All text & watermark (`top: 258px`) strictly inside Universal Organic Safe Box (`X: 90–890, Y: 250–1380`).

### Final Export Metrics (`ffprobe` + `ebur128` + `astats` — verified programmatically)
- **Video**: `Exports/2026-12-04_cadillac-v-series-r-ev-to-v8-sound/cadillac-v-series-r-ev-to-v8-sound-v3.mp4` (`51.52 MB`, `36.000s`, `1080×1920 @ 60fps`, `H.264 yuv420p`, CRF 16).
- **Audio**: `AAC 48 kHz Stereo`, **`-14.00 LUFS`**, **`-4.10 dBTP`**, **`0` clipping samples**.
- **Transparency Note**: Audio sync, loudness, and zero-clipping were verified programmatically (`ffprobe`, `ebur128`, `astats`, 0.10s RMS waveform bins) rather than heard directly by ear.

---

## v4 — 100% Pure Raw 5.5L NA V8 Sound Showcase (2026-12-02)

### Root Causes Fixed from v3
1. **100% Pure Raw 1:1 V8 Engine Audio on EVERY SINGLE CLIP (ZERO Background Music, ZERO Muted Clips, ZERO `setpts`, ZERO Cross-Clip Audio Pasting)**:
   - Studied viral pure-sound Cadillac V-Series.R Shorts (`yt-dlp` search: `INSANE LAUNCH: Cadillac LMDh 5.5 Liter V8` 1.46M views, `19Bozzy92` 239K views, `NM2255`).
   - Built 6 clean, readable `5.5–7.0s` real-time (`1.00x`) clips (`36.300s` total) where **BOTH video and audio** of every clip come from the exact same source file and exact same timestamps, with smooth `120–140ms` head/tail fades and `0.000s` cumulative sync drift.
2. **Exact Verbatim Natural Thai Copy**:
   - Opening Hook (`0.15–4.10s`): `PURE SOUND · เปิดเสียงให้สุด` / `เงียบกริบก่อนระเบิด V8 5.5L!`
   - Minimal Moment Labels (`top: 318px`, strictly below `Ackermann GARAGE` watermark at `top: 258px`, never covering the car): `1. EV → V8 STARTUP`, `2. PIT EXIT BOOM`, `3. NIGHT PIT LAUNCH`, `4. BRUTAL DOWNSHIFTS`, `5. FULL THROTTLE 8,800 RPM`, `6. PURE V8 FLYBY`.
   - Closing Question (`31.20–36.15s`, exact verbatim): **`ให้คะแนนเสียง V8 คันนี้กี่คะแนน เต็ม 10`** (also matched in `v4-caption.md` & Pinned Comment; `0` emojis in YouTube Title).

### Per-Clip Active Engine Audio Proof (Measured Directly on Final `v4.mp4`)
- Clip 1 `0.0–6.2s` (`cadillac_ev_to_v8_dpc.mp4` `30.30–36.50s`): `LUFS=-14.50`, `RMS=-25.7..-12.9 dB`
- Clip 2 `6.2–13.2s` (`cadillac_insane_launch.mp4` `19.80–26.80s`): `LUFS=-14.30`, `RMS=-26.9..-12.4 dB`
- Clip 3 `13.2–19.4s` (`cadillac_insane_launch.mp4` `27.80–34.00s`): `LUFS=-14.50`, `RMS=-23.1..-12.3 dB`
- Clip 4 `19.4–24.9s` (`cadillac_lemans_loud_v8.mp4` `181.50–187.00s`): `LUFS=-14.40`, `RMS=-33.7..-14.9 dB`
- Clip 5 `24.9–30.7s` (`cadillac_ev_to_v8_dpc.mp4` `11.80–17.60s`): `LUFS=-14.40`, `RMS=-24.4..-12.8 dB`
- Clip 6 `30.7–36.3s` (`cadillac_lemans_loud_v8.mp4` `36.30–41.90s`): `LUFS=-12.40`, `RMS=-15.9..-12.2 dB`

### Visual QA & Final Export Specs (`ffprobe` + `ebur128` + `astats` — verified programmatically)
- `hyperframes check --json`: **PASS (`0 errors`, 15/15 contrast passed)**.
- `qa/safezone_v4/safezone_v4_sheet.jpg` & `qa/safezone_v4/frame-06-at-33.5s_safezone.jpg`: All 6 clips visually verified 100% on-subject full-car Cadillac V-Series.R, all text & watermark inside Universal Safe Box (`X: 90–890, Y: 250–1380`), exact verbatim Thai spelling confirmed.
- **Video**: `Exports/2026-12-04_cadillac-v-series-r-ev-to-v8-sound/cadillac-v-series-r-ev-to-v8-sound-v4.mp4` (`48.21 MB`, `36.300s`, `1080×1920 @ 60fps`, `H.264 yuv420p`, CRF 16).
- **Audio**: `AAC 48 kHz Stereo`, **`-14.00 LUFS`**, **`-1.40 dBTP`**, **`0` clipping samples**.
- **Transparency Note**: Per-clip loudness, RMS dynamics, sync, and zero-clipping were verified programmatically (`ffprobe`, `ebur128`, `astats`, waveform RMS) rather than heard directly by ear.
