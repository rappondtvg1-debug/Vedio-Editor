# Production Script — Track B `100D` Day 16 (Level 2 Dynamic): Colin McRae!! Day 16

## 1. Header Metadata
- **Track / Day**: Track B (`100 Days 100 Drivers`) · **Day 16 / 100** (`2026-12-23`)
- **Publish At**: `2026-12-23T12:00:00+07:00` (Asia/Bangkok · Noon Daily Slot)
- **Slug**: `100d-day16-colin-mcrae`
- **Folder**: `2026-12-23_100d-day16-colin-mcrae`
- **Export Path**: `Exports/100-days-100-drivers/2026-12-23_100d-day16-colin-mcrae/`
- **Format & Editing Level**: `100_days_100_drivers` — **Level 2: Dynamic** (Target: **`35.0s`**, `0–1.5s` Cold-Open Hook, Beat-Sync assisted via `scripts/detect-beats.py`, Thai 2-Step Skill Reveal)
- **Series / Driver**: `WRC` · **Colin McRae** (`Subaru (Legend)`)
- **YouTube Shorts Title (NO EMOJIS, 20 chars — Locked Format)**: `Colin McRae!! Day 16`
- **Format Spec**: `1080×1920` (9:16), `60 fps`, `H.264` CRF 16 (`--quality looks --workers 3`), `AAC 48 kHz`, `-14.0 LUFS` (±0.5), `<= -1.0 dBTP`, `0` clipping

---

## 2. Fact-Check & Research Sources (Section 5 Mandatory)

### Verified Primary Facts
- 1995 FIA World Rally Champion with Subaru (at age 27, the youngest WRC champion at the time).
- 25 WRC rally wins and 42 podiums across Subaru, Ford, and Citroën — famous for iconic blue-and-gold Subaru Impreza 555 sideways commitment.
- Inspired an entire generation of motorsport fans and sim racers worldwide.
- **Ackermann Ratings**: `ออกตัว 9/10 · ความเร็ว 10/10 · การแซง 9/10 · การป้องกัน 8/10 · ขับฝน / คลัตช์ 9/10 · ความสำเร็จ 8/10` → **`คะแนนรวม 8.8/10` · `RANK S`**.

### Assumptions / Editor Notes
- Numerical skill scores (`/10`) are Ackermann GARAGE editorial ratings grounded in the verified career milestones above.
- **Daily Driver-Request Check**: Before cutting, ask the owner whether they have a viewer comment request to swap into Day 16; otherwise proceed with **Colin McRae**.

### Research Sources
- WRC Official Hall of Fame — Colin McRae (wrc.com)
- FIA 1995 World Rally Championship Official Results

### Copyright & Content ID Risk Flag
- **Footage Risk**: Medium-High (Archival WRC broadcast footage — Content ID monitored; warn owner)
- **Music Risk**: **High** (`References/Song/waitress - never ever getting rid of me (slowed + reverb).mp4` is commercial music — Content ID claim expected on YouTube Shorts; warn owner before publishing).

---

## 3. Level 2 Dynamic Beat Sheet (Total: `35.0s` · Thai 2-Step Reveal)

> **Locked `100 Days 100 Drivers` UI Rules (`AGENTS.md` Section 4 & 5)**:
> - **Cold-Open Hook (`0.0–1.5s`)**: Open IMMEDIATELY on a peak dynamic **Colin McRae** action shot + crisp Thai hook — **ZERO slow static intro cards!**
> - **Thai 2-Step Reveal (MANDATORY)**: Reveal **Thai Skill Heading FIRST (`~1.5s`)**, THEN pop in the **Score + glowing bar** on the verified beat!
> - **Clean UI**: `Ackermann GARAGE` watermark at `top: 258px`; ALL text inside Universal Organic Safe Box (`X: 90–890px, Y: 250–1380px`). **NO `SKILL 01/06`**, **NO `FINAL RATING`**, **NO black letterbox bars**, **ZERO end-screen comment-bait text!**

- **`0.0s – 4.0s` (Cold-Open `0–1.5s` Hook + Identity)**:
  - Peak dynamic 4K/upscaled action shot of **Colin McRae** + `DAY 16 / 100` · **`COLIN MCRAE`** + Thai hook: *`ตำนาน "If in doubt, flat out" — ให้คะแนน Colin McRae!`*
- **`4.0s – 8.5s` — `ออกตัว` → `9 / 10`**: Full-throttle gravel launch kicking stones (`4.0–5.5s` Heading → `5.5–8.5s` Score + bar)
- **`8.5s – 13.0s` — `ความเร็ว` → `10 / 10`**: Flat-out forest crest jumps in Subaru 555 (`8.5–10.0s` Heading → `10.0–13.0s` Score + bar)
- **`13.0s – 17.5s` — `การแซง` → `9 / 10`**: Massive sideways Scandinavian flicks (`13.0–14.5s` Heading → `14.5–17.5s` Score + bar, selective speed-ramp on apex)
- **`17.5s – 22.0s` — `การป้องกัน` → `8 / 10`**: Car control inches from trees & ditches (`17.5–19.0s` Heading → `19.0–22.0s` Score + bar)
- **`22.0s – 26.5s` — `ขับฝน / คลัตช์` → `9 / 10`**: Mud, snow, and Safari Rally grit (`22.0–23.5s` Heading → `23.5–26.5s` Score + bar)
- **`26.5s – 31.0s` — `ความสำเร็จ` → `8 / 10`**: 1995 WRC World Champion Subaru celebration (`26.5–28.0s` Heading → `28.0–31.0s` Score + bar)
- **`31.0s – 35.0s` — Closing Rating Card (`ZERO` Comment-Bait Text!)**:
  - Clean metallic gold/crimson card over hero **Colin McRae** celebration shot: **`COLIN MCRAE`** · **`คะแนนรวม 8.8 / 10`** · **`RANK S`**

---

## 4. 4K Sourcing & Exclusive Theme Audio Spec (For Agent 3)
- **4K Source-First `yt-dlp` Rule**: `-f "bestvideo[height>=2160]+bestaudio/bestvideo[height>=1440]+bestaudio/bestvideo+bestaudio"` + `-sws_flags lanczos` + `unsharp=5:5:0.45:3:3:0.0` CRF 14 into `Raw Footages/100d-day16-colin-mcrae/`.
- **Sourcing Queries**:
  - `WRC "Colin McRae" Subaru Impreza 555 best jumps flat out HD`
  - `Colin McRae 1995 WRC Champion highlights`
- **Exclusive Theme Music (`AGENTS.md` Section 4)**:
  - **`References/Song/waitress - never ever getting rid of me (slowed + reverb).mp4` starting strictly at `01:45` (`105.0s`)** for `35.0s` (`--start 105.0 --duration 35.0`).
  - Run `python scripts/detect-beats.py "References/Song/waitress - never ever getting rid of me (slowed + reverb).mp4" --start 105.0 --duration 35.0 --out beats.json` as an editor assistant and verify cuts against real footage.
- **Audio Master**: Muted clips (`-an`) under unbroken theme window, mastered to **`-14.0 LUFS` (±0.5)**, **`<= -1.0 dBTP`**, `0` clipping.

---

## 5. Publish Kit Copy (Plain Text — NO Code Fences)

YouTube Shorts Title (0 emojis, 20 chars):
Colin McRae!! Day 16

Caption (TikTok / IG Reels / FB Reels):
100 Days 100 Drivers วันที่ 16 — Colin McRae (WRC · Subaru (Legend))

ออกตัว 9/10 · ความเร็ว 10/10 · การแซง 9/10 · การป้องกัน 8/10 · ขับฝน/คลัตช์ 9/10 · ความสำเร็จ 8/10 — คะแนนรวม 8.8/10 (Rank S)

Day 17 อยากให้ให้คะแนนนักขับคนไหน คอมเมนต์ขอชื่อกันเข้ามาได้เลยครับ

#AckermannGarage #100Days100Drivers #ColinMcRae #WRC #SubaruImpreza #RallyLegend #แรลลี่ #แข่งรถ

Pinned Comment:
รถ Subaru Impreza 555 สีน้ำเงินล้อทองของ Colin McRae คือลายรถแรลลี่ที่สวยที่สุดตลอดกาลไหมครับ?

Cover Poster Brief (`1080×1920`, center `4:5` safe `y: 285–1635px`):
- Sharp 4K hero frame of Colin McRae (WRC), `watermark-white.png` at `y: 330px`, `DAY 16 / 100` badge, Display Headline (`Kanit Black`): `COLIN MCRAE` (`#ffffff`) / `คะแนนรวม 8.8/10` (`#ffd866`), Subline: `RANK S · WRC`.
