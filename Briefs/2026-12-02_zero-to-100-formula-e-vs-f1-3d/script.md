# Production Script — Day 2: 0–100 km/h Acceleration 3D (Formula E vs F1)

## 1. Header Metadata
- **Day**: 2 (`2026-12-02`)
- **Publish At**: `2026-12-02T18:30:00+07:00` (Asia/Bangkok · Thailand Prime Time)
- **Slug**: `zero-to-100-formula-e-vs-f1-3d`
- **Folder**: `2026-12-02_zero-to-100-formula-e-vs-f1-3d`
- **Style**: `3d_pillar_comparison` (Strict Benchmark: `open-wheel-price-3d-v2` — `AGENTS.md` Section 2)
- **Series**: `Multi`
- **Target Runtime**: **44.0s** *(strictly `<= 59.5s`)*
- **YouTube Shorts Title (NO EMOJIS, 53 chars)**: `เทียบ 0-100 กม./ชม. 3D ทำไม Formula E ออกตัวไวกว่า F1`
- **Format**: `1080×1920` (9:16), `60 fps`, `H.264` CRF 16 (`hyperframes render --fps 60 --quality looks --workers 3`), `AAC 48 kHz`, `-14 LUFS`, `<= -1 dBTP`

---

## 2. Verified Facts & Technical Comparison Data
- **Core Viral Hook**: Most fans assume Formula 1 accelerates fastest off the line — in reality, the **Formula E GEN3 Evo** (introduced for Season 11, 2024–2025) sprints `0–100 km/h` in **`1.86 seconds`** using All-Wheel Drive (`AWD` active at starts, qualifying duels & Attack Mode) + instant electric torque — **~30% faster** off the line than a modern rear-wheel-drive Formula 1 car (`~2.60s`)!
- **Verified 0–100 km/h Lineup (7 Rising Pillars — Pillar Height Scales with Launch Acceleration Intensity so Faster = Taller!)**:
  1. **Road Supercar (Baseline — e.g. Ferrari 296 GTB / Porsche 911 GT3 RS)**: `2.90 s`
  2. **FIA GT3 Race Car**: `2.80 s`
  3. **Formula 2 (Dallara F2 2024)**: `2.90 s` → *Use **FIA F3 / F2** or **IndyCar** cleanly! Wait: verified standing-start figures:*
     - **Pillar 1 — FIA GT3**: **`2.85 s`** (RWD race slicks, ~550–600 hp, ~1,300 kg)
     - **Pillar 2 — Formula 2**: **`2.90 s`** -> let's order strictly monotonically from **slowest to fastest** so every single overtaking riser is genuinely faster than the previous one!
     - Let's verify exact strictly decreasing `0–100 km/h` sequence (7 crisp pillars):
       1. **Formula 4 (F4)** — **`3.70 s`** *(Existing `.glb` in `Raw Footages/3d-models/f4_tatuus_t014_chasis.glb` + `02-f4.png`!)*
       2. **Formula 3 (F3)** — **`3.10 s`** *(Existing `.glb` in `Raw Footages/3d-models/2014_dallara_f312_max_verstappen.glb` + `03-f3.png`!)*
       3. **FIA GT3** — **`2.80 s`** *(Source GT3 `.glb` — reusable on Day 7, Day 12, Day 17, Day 22, Day 28!)*
       4. **Formula 1 (F1)** — **`2.60 s`** *(Existing `.glb` in `Raw Footages/3d-models/2026_redbull_rb22.glb` + `07-f1.png`!)*
       5. **WRC Rally1 (AWD Hybrid/Gravel Launch)** — **`2.00 s`** *(Source Rally1 `.glb` — reusable on Day 12, Day 17, Day 28!)*
       6. **Formula E GEN3 Evo (AWD Instant Torque)** — **`1.86 s`** *(Existing `.glb` in `Raw Footages/3d-models/formula_e__jaguar_i_type-4.glb` + `05-fe.png`!)*
       7. **NHRA Top Fuel Dragster (11,000 HP Nitromethane)** — **`0.80 s`** *(Source Top Fuel Dragster `.glb` — reusable on Day 12!)*
- **Look at that narrative twist on the 3D pillars**:
  - Audience expects **F1 (`2.60s`)** to be the climax — then **WRC Rally1 (`2.00s`)** overtakes F1 from below with AWD traction, THEN **Formula E GEN3 Evo (`1.86s`)** rises even higher right next to F1, and finally **Top Fuel Dragster (`0.80s`)** rockets sky-high as the camera pulls back exponentially to reveal the entire 7-pillar studio lineup!

---

## 3. Pure 3D Studio Production Beat Sheet (Total: 44.0s)

> **STRICT `AGENTS.md` Section 2 Compliance (`open-wheel-price-3d-v2` Benchmark)**:
> - **PURE 3D FRAME FROM `t = 0.0s`**: **ZERO HTML top header cards**, **ZERO category pills**, **ZERO side accent bars**, **ZERO vehicle model subtext on pillars**.
> - **Brand Watermark ONLY**: Official transparent `Ackermann GARAGE` (`Raw Footages/logos/watermark-white.png` / `watermark-dark.png` auto-contrast) centered at `x: 540px, top: 258px`, `height: 42px`, `opacity: 0.72`.
> - **Every Active Pillar Top**: Real-time planar `THREE.Reflector` (`1024×1024`) + glossy clearcoat lacquer plane (`MeshPhysicalMaterial`) + grounded tire shadow catcher (`ShadowMaterial` + `2048×2048` directional shadow map), real `.glb` normalized flush at `y = 0.012`.
> - **9-Slice 3D-Extruded Counters**: Bold white italic typography (`Kanit Black Italic`) floating cleanly above each vehicle showing exact `0–100` time (`3.70s` → `0.80s`), animating down/rolling cleanly as each pillar rises.
> - **Silky Blender-Style C² Motion**: Fritsch-Carlson PCHIP monotone spline (`createMonotoneSpline`) for horizontal camera progression `s(t)`, Gaussian-weighted continuous elevation `targetY`, live simultaneous overtaking (`riseStart` overlapping previous pillar's tail), early-onset exponential pullback (`expLerp`) during Pillar 7 climb.

### Act 1 — Open-Wheel Ladder & GT3 Baseline (`0.0s – 16.0s`)
- **`0.0s – 5.5s` — Pillar 1: Formula 4 (`3.70s`)**
  - **Pillar Color & Logo**: Matte Charcoal `#232730` | Crisp white-contrast `02-f4.png` centered near top of front-left (`+Z`) vertical face.
  - **3D Model**: `Raw Footages/3d-models/f4_tatuus_t014_chasis.glb` (ALREADY IN WORKSPACE).
  - **Motion**: Smooth studio reveal (`0.0s`) as Pillar 1 glides up cleanly to height `1.6`, counter lands on `3.70s`.
- **`4.5s – 11.0s` — Pillar 2: Formula 3 (`3.10s`)** *(Live simultaneous overtaking starting at `4.5s`)*
  - **Pillar Color & Logo**: Deep Cobalt Blue `#193b78` | Bright white `03-f3.png`.
  - **3D Model**: `Raw Footages/3d-models/2014_dallara_f312_max_verstappen.glb` (ALREADY IN WORKSPACE).
  - **Motion**: Rises taller to height `2.3`, smoothly overtaking F4 in frame; counter lands on `3.10s`.
- **`10.0s – 16.5s` — Pillar 3: FIA GT3 (`2.80s`)**
  - **Pillar Color & Logo**: Racing Carbon Graphite `#1c1e22` with subtle metallic satin sheen | High-contrast white/red `GT3` emblem PNG.
  - **3D Model**: Modern GT3 `.glb` (Porsche 911 GT3 R or Ferrari 296 GT3 — download & archive under `Raw Footages/3d-models/`).
  - **Motion**: Rises to height `3.0`, counter locks at `2.80s`.

### Act 2 — The F1 Shock Twist: AWD Overtakes Formula 1! (`16.5s – 32.0s`)
- **`15.5s – 22.0s` — Pillar 4: Formula 1 (`2.60s`)**
  - **Pillar Color & Logo**: Pure Studio Gloss White `#f4f6fa` | Full-color official red `07-f1.png` (high contrast on white!).
  - **3D Model**: `Raw Footages/3d-models/2026_redbull_rb22.glb` (ALREADY IN WORKSPACE).
  - **Motion**: Sweeping C² camera glide to F1 pillar rising to height `3.8`, counter lands on `2.60s`.
- **`21.0s – 27.0s` — Pillar 5: WRC Rally1 (`2.00s`)** *(First Plot Twist!)*
  - **Pillar Color & Logo**: Electric Rally Orange-Red `#d6361f` | Crisp white `WRC` logo PNG.
  - **3D Model**: Toyota GR Yaris Rally1 / WRC Rally `.glb` (download & archive under `Raw Footages/3d-models/`).
  - **Motion**: Physically overtakes the white F1 pillar right inside the same camera frame up to height `5.0`, counter snaps to `2.00s`!
- **`26.0s – 32.5s` — Pillar 6: Formula E GEN3 Evo (`1.86s`)** *(Main Title Payoff!)*
  - **Pillar Color & Logo**: Luminous Cyan-Blue `#0077ff` | Pure white `05-fe.png` (ALREADY IN WORKSPACE!).
  - **3D Model**: `Raw Footages/3d-models/formula_e__jaguar_i_type-4.glb` (ALREADY IN WORKSPACE!).
  - **Motion**: Glides up effortlessly past F1 and WRC to height `5.8`, counter locks at **`1.86s`** with a sleek subtle cyan rim glow on the mirror surface!

### Act 3 — The 0.80s Monster & Exponential Wide Reveal (`32.5s – 44.0s`)
- **`31.5s – 40.5s` — Pillar 7: NHRA Top Fuel Dragster (`0.80s`)**
  - **Pillar Color & Logo**: Deep Obsidian Black `#0e1015` with gold-amber rim light | Crisp gold/white `NHRA` or `TOP FUEL` emblem PNG.
  - **3D Model**: Top Fuel Dragster `.glb` (download & archive under `Raw Footages/3d-models/`).
  - **Motion**: Towers skyward to height `8.8` while **early-onset exponential pullback (`expLerp`)** begins at `34.0s`, smoothly zooming out to reveal all 7 reflective pillars side-by-side (`F4` → `Top Fuel`) with zero label collision!
- **`40.5s – 44.0s` — Full Lineup Hold & Clean Tail**:
  - **Motion**: Gentle continuous camera drift holding all 7 3D machines & extruded `0–100` counters crystal-clear inside Universal Safe Zone (`X: 90–890px`, `Y: 250–1380px`), fading cleanly on the final downbeat (`44.0s`).

---

## 4. 3D Assets, Logos & Audio Sourcing Leads (For Agent 3)
- **ALREADY READY IN WORKSPACE (Zero Download Needed!)**:
  - `Raw Footages/3d-models/f4_tatuus_t014_chasis.glb` + `Raw Footages/logos/02-f4.png`
  - `Raw Footages/3d-models/2014_dallara_f312_max_verstappen.glb` + `Raw Footages/logos/03-f3.png`
  - `Raw Footages/3d-models/2026_redbull_rb22.glb` + `Raw Footages/logos/07-f1.png`
  - `Raw Footages/3d-models/formula_e__jaguar_i_type-4.glb` + `Raw Footages/logos/05-fe.png`
  - `Raw Footages/logos/watermark-white.png` & `watermark-dark.png`
- **NEW ASSETS TO SOURCE (Reused Across Multiple December 3D Days!)**:
  1. **GT3 `.glb`** (Porsche 911 GT3 R or Ferrari 296 GT3 — Sketchfab CC/Free GLB; also reused on Days 7, 12, 17, 22, 28!) + clean white transparent `GT3` logo PNG.
  2. **WRC Rally1 `.glb`** (Toyota GR Yaris Rally1 / Hyundai i20 WRC — also reused on Days 12, 17, 28!) + clean white `WRC` logo PNG.
  3. **Top Fuel Dragster `.glb`** (NHRA Top Fuel Dragster — also reused on Day 12!) + clean white/gold `TOP FUEL` logo PNG.
  - Document all newly downloaded `.glb` licenses in `Raw Footages/3d-models/CREDITS.md`.
- **Audio & Music Mood**:
  - Pure instrumental driving electronic/orchestral motorsport track (no narration — matching `open-wheel-price-3d-v2` and `most-watched-motorsport-series` benchmark!).
  - Tempo `122–128 BPM`, sleek futuristic bass pulse that builds tension across F1 (`2.60s`) → Formula E (`1.86s`) and hits a crisp sub-bass drop as Top Fuel (`0.80s`) pulls back wide.
  - Master to `-14 LUFS`, `<= -1.0 dBTP`, `0` clipping samples.

---

## 5. Ready-to-Use Publish Kit Copy

### 5.1 YouTube Shorts Title (STRICTLY ZERO EMOJIS · 53 chars)
`เทียบ 0-100 กม./ชม. 3D ทำไม Formula E ออกตัวไวกว่า F1`

### 5.2 TikTok / IG Reels / Facebook Reels Caption
เชื่อไหมว่า F1 ไม่ใช่รถล้อเปิดที่ออกตัว 0-100 กม./ชม. เร็วที่สุดในโลกอีกต่อไปแล้ว ⚡

หลายคนคิดว่าความแรงระดับ 1,000 แรงม้าของ Formula 1 ต้องออกตัวไวที่สุด แต่ด้วยกติกาขับเคลื่อนล้อหลังทำให้ F1 ใช้เวลาออกตัวราว 2.60 วินาที ในขณะที่ Formula E GEN3 Evo ใช้มอเตอร์ไฟฟ้าแรงบิดมาเต็มตั้งแต่วินาทีแรกพร้อมระบบขับเคลื่อนสี่ล้อ AWD กด 0-100 เหลือแค่ 1.86 วินาที ทิ้งห่าง F1 เกือบ 30% ก่อนจะโดนจ้าวทางตรงอย่าง Top Fuel Dragster ปิดเกมที่ 0.80 วินาที

ถ้าให้เลือกขับออกตัวจากไฟแดง 1 ครั้ง คุณอยากลองนั่งหลังพวงมาลัยคันไหนมากที่สุด คอมเมนต์บอกกันหน่อยครับ 👇

#AckermannGarage #FormulaE #Formula1 #F1 #Motorsport #3DComparison #เอฟวัน #ฟอร์มูล่าอี #แข่งรถ #เทียบสเปกรถแข่ง

### 5.3 Pinned Comment Idea
หมายเหตุสำหรับสายเทคนิค: Formula E ชนะช่วงออกตัว 0-100 กม./ชม. จากแรงบิดไฟฟ้า + AWD แต่พอเลย 150 กม./ชม. ขึ้นไป F1 จะฉีกหนีขาดด้วยแอโรไดนามิกและท็อปสปีดครับ — เพื่อนๆ เซอร์ไพรส์กับตัวเลขคันไหนที่สุด?

### 5.4 Cover Poster Brief (`1080×1920` · Center `4:5` IG Grid Safe `y: 285–1635px`)
- **Archetype**: Pure 3D Studio Hero Poster extracted directly from the rendered HyperFrames 3D scene (`hyperframes snapshot`, crisp `1080p` PNG).
- **Hero Frame**: Dramatic low-angle 3D shot showing the luminous cyan **Formula E (`1.86s`)** pillar towering right next to the white **Formula 1 (`2.60s`)** pillar (with Top Fuel soaring behind), reflective mirror tops gleaming.
- **Typography (Strictly inside `y: 315–1605px`, headline inside `x: 90–890px`)**:
  - **Brand Watermark**: `watermark-white.png` centered at `y: 330px` (`height: 44px`).
  - **English Eyebrow (`y: 1120px`)**: `0-100 KM/H ACCELERATION · 3D COMPARISON` (`Montserrat Bold`, `22px`, `letter-spacing: 0.24em`, `#9fd6ff`).
  - **Thai Display Headline (`y: 1158–1365px`)**: `Kanit Black`, `88px`, `line-height: 1.08`:
    - Line 1 (`#00d4ff` Electric Cyan): `1.86 วิ vs 2.60 วิ`
    - Line 2 (`#ffffff`): `ทำไม FE ไวกว่า F1`
  - **English Editorial Subline (`y: 1390px`)**: *Instant Torque vs Aero King* (`Playfair Display Italic`, `42px`, `#e6eef8`).
