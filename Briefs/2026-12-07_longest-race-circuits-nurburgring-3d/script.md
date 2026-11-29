# Production Script — Day 7: Longest Race Circuits in the World 3D (Monaco to Nürburgring & Isle of Man)

## 1. Header Metadata
- **Day**: 7 (`2026-12-07`)
- **Publish At**: `2026-12-07T18:30:00+07:00` (Asia/Bangkok · Thailand Prime Time)
- **Slug**: `longest-race-circuits-nurburgring-3d`
- **Folder**: `2026-12-07_longest-race-circuits-nurburgring-3d`
- **Style**: `3d_pillar_comparison` (Strict Benchmark: `open-wheel-price-3d-v2` — `AGENTS.md` Section 2)
- **Series**: `Multi`
- **Target Runtime**: **46.0s** *(strictly `<= 59.5s`)*
- **YouTube Shorts Title (NO EMOJIS, 63 chars)**: `เทียบความยาวสนามแข่งโลก 3D จาก Monaco ถึง Nurburgring 25.4 กม.`
- **Format**: `1080×1920` (9:16), `60 fps`, `H.264` CRF 16 (`hyperframes render --fps 60 --quality looks --workers 3`), `AAC 48 kHz`, `-14 LUFS`, `<= -1 dBTP`

---

## 2. Verified Circuit Lengths & 3D Vehicle Pairing
Each mirror pillar displays **one real 3D `.glb` racing machine representing that iconic circuit's signature championship**, paired with a clean high-contrast circuit/series logo on the front-left (`+Z`) pillar face and a **9-slice 3D-extruded distance counter (`km`)** floating above:

1. **Pillar 1 — Monaco GP Circuit (Monte Carlo)**: **`3.34 km`** (`3.337 km`, shortest F1 circuit)
   - Vehicle `.glb`: `Raw Footages/3d-models/f2_2024.glb` *(ALREADY IN WORKSPACE!)*
2. **Pillar 2 — Suzuka Circuit (Japan)**: **`5.81 km`** (`5.807 km`, iconic figure-8 F1 track)
   - Vehicle `.glb`: `Raw Footages/3d-models/github/alfa-romeo-c42.glb` *(ALREADY IN WORKSPACE!)*
3. **Pillar 3 — Spa-Francorchamps (Belgium)**: **`7.00 km`** (`7.004 km`, longest track on the F1 calendar)
   - Vehicle `.glb`: `Raw Footages/3d-models/2026_redbull_rb22.glb` *(ALREADY IN WORKSPACE!)*
4. **Pillar 4 — Circuit de la Sarthe (24h of Le Mans)**: **`13.63 km`** (`13.626 km`, nearly double Spa!)
   - Vehicle `.glb`: WEC Hypercar `.glb` (Ferrari 499P / Porsche 963 — download once, also reused on Day 12, Day 17, Day 22, Day 28!)
5. **Pillar 5 — Nürburgring Nordschleife ("Green Hell" North Loop)**: **`20.83 km`** (`20.832 km`, official lap-record layout)
   - Vehicle `.glb`: Porsche 911 GT3 R `.glb` *(REUSE directly from Day 2 GT3 asset!)*
6. **Pillar 6 — Nürburgring 24h Combined Layout**: **`25.38 km`** (`25.378 km`, Nordschleife + GP track, 73 official corners!)
   - Vehicle `.glb`: Ferrari 296 GT3 or BMW M4 GT3 `.glb` *(Download once — also boosts future GT3 3D comparisons!)*
7. **Pillar 7 — Isle of Man TT Mountain Course**: **`60.72 km`** (`60.725 km`, public mountain roads — dwarfs every race track on Earth!)
   - Vehicle `.glb`: 1000cc Superbike / MotoGP `.glb` *(Download once — also reused on Day 12, Day 17, Day 28!)*

---

## 3. Pure 3D Studio Production Beat Sheet (Total: 46.0s)

> **STRICT `AGENTS.md` Section 2 Compliance (`open-wheel-price-3d-v2` Benchmark)**:
> - **PURE 3D FRAME FROM `t = 0.0s`**: **ZERO HTML top header cards**, **ZERO category pills**, **ZERO side accent bars**, **ZERO extra model subtext on pillars**.
> - **Brand Watermark ONLY**: Official transparent `Ackermann GARAGE` (`watermark-white.png` / `watermark-dark.png` auto-contrast) centered at `x: 540px, top: 258px`, `height: 42px`, `opacity: 0.72`.
> - **Every Active Pillar Top**: Planar `THREE.Reflector` (`1024×1024`) + translucent clearcoat lacquer + grounded tire contact shadow (`ShadowMaterial` + `2048×2048` shadow map), real `.glb` normalized flush at `y = 0.012`.
> - **9-Slice 3D-Extruded Counters**: Bold white italic typography (`Kanit Black Italic`) floating cleanly above each vehicle showing `3.34 KM` → `60.72 KM`, rolling smoothly up as each pillar overtakes.
> - **Pillar Height Curve**: Use controlled power-law scaling (`h ~ km^0.72` so Monaco `3.34 km` is visibly readable while Nürburgring `25.38 km` towers dramatically and Isle of Man `60.72 km` triggers a breathtaking exponential pullback without crushing the early pillars to invisible slivers!).
> - **Blender-Style C² Camera**: Fritsch-Carlson PCHIP monotone spline (`createMonotoneSpline`), Gaussian continuous `targetY`, live simultaneous overtaking, early-onset exponential pullback (`expLerp`) during Pillar 7 climb.

### Act 1 — Formula 1's Classic Benchmarks (`0.0s – 16.5s`)
- **`0.0s – 5.5s` — Pillar 1: Monaco (`3.34 KM`)**
  - **Pillar Color & Front Logo**: Deep Riviera Navy `#162c52` | Clean white transparent `MONACO` circuit outline + crisp `MONACO` badge PNG centered on `+Z` face.
  - **3D Model**: `Raw Footages/3d-models/f2_2024.glb` (ALREADY IN WORKSPACE).
  - **Motion**: Smooth studio reveal (`0.0s`), pillar glides to height `1.4`, counter locks at `3.34 KM`.
- **`4.5s – 11.0s` — Pillar 2: Suzuka (`5.81 KM`)** *(Live simultaneous overtaking starting at `4.5s`)*
  - **Pillar Color & Front Logo**: Crimson Slate `#8f1d28` | Crisp white `SUZUKA` figure-8 map + wordmark PNG.
  - **3D Model**: `Raw Footages/3d-models/github/alfa-romeo-c42.glb` (ALREADY IN WORKSPACE).
  - **Motion**: Rises past Monaco to height `2.1`, counter lands on `5.81 KM`.
- **`10.0s – 16.5s` — Pillar 3: Spa-Francorchamps (`7.00 KM`)**
  - **Pillar Color & Front Logo**: Pure Studio Gloss White `#f4f6fa` | Full-color official `07-f1.png` + clean dark `SPA` emblem (high contrast on white!).
  - **3D Model**: `Raw Footages/3d-models/2026_redbull_rb22.glb` (ALREADY IN WORKSPACE).
  - **Motion**: Overtakes Suzuka smoothly to height `2.5`, counter locks at `7.00 KM` (the longest F1 track!).

### Act 2 — Enter Endurance & The Green Hell (`16.5s – 34.0s`)
- **`15.5s – 22.0s` — Pillar 4: Le Mans (`13.63 KM`)**
  - **Pillar Color & Front Logo**: Royal Endurance Blue `#0f3b8c` | Crisp white `LE MANS 24H` emblem PNG.
  - **3D Model**: WEC Hypercar `.glb` (Ferrari 499P / Porsche 963).
  - **Motion**: Doubles Spa's height visibly to `4.0`, counter climbs smoothly to `13.63 KM`.
- **`21.0s – 27.5s` — Pillar 5: Nürburgring Nordschleife (`20.83 KM`)**
  - **Pillar Color & Front Logo**: Deep Green Hell Emerald `#0e4d31` | High-contrast luminous white/lime `NORDSCHLEIFE` outline & wordmark PNG.
  - **3D Model**: Porsche 911 GT3 R `.glb` (shared with Day 2!).
  - **Motion**: Massive upward surge dwarfing every F1 circuit to height `5.6`, counter locks at `20.83 KM`.
- **`26.5s – 34.0s` — Pillar 6: Nürburgring 24h Combined (`25.38 KM`)**
  - **Pillar Color & Front Logo**: Signature Manthey/Green Hell Charcoal-Crimson `#b81d2a` (or deep metallic graphite `#1c2128` with luminous white `24H NURBURGRING` logo!).
  - **3D Model**: Ferrari 296 GT3 or BMW M4 GT3 `.glb`.
  - **Motion**: Climbs even higher right beside Nordschleife to height `6.6`, counter locks at **`25.38 KM`**!

### Act 3 — The 60.72 KM Monster & Exponential Wide Reveal (`34.0s – 46.0s`)
- **`33.0s – 42.5s` — Pillar 7: Isle of Man TT (`60.72 KM`)**
  - **Pillar Color & Front Logo**: Matte Obsidian Black `#0e1015` with gold trim highlight | Crisp white/red `ISLE OF MAN TT` triskelion/badge PNG.
  - **3D Model**: 1000cc Superbike / MotoGP `.glb`.
  - **Motion**: Towers dramatically upward to height `11.2` while **early-onset exponential pullback (`expLerp`)** begins smoothly at `35.0s`, zooming back cleanly so all 7 glowing pillars from tiny `3.34 KM` Monaco up to `25.38 KM` Nürburgring and towering `60.72 KM` Isle of Man TT sit collision-free in one jaw-dropping wide frame!
- **`42.5s – 46.0s` — Wide Studio Finale Hold**:
  - **Motion**: Silky slow horizontal drift holding all 7 extruded `KM` numbers sharp inside Universal Safe Zone (`X: 90–890px`, `Y: 250–1380px`), fading cleanly on the final note (`46.0s`).

---

## 4. 3D Assets, Logos & Audio Sourcing Leads (For Agent 3)
- **ALREADY READY IN WORKSPACE (Zero Download Needed!)**:
  - `Raw Footages/3d-models/f2_2024.glb` (Monaco)
  - `Raw Footages/3d-models/github/alfa-romeo-c42.glb` (Suzuka)
  - `Raw Footages/3d-models/2026_redbull_rb22.glb` (Spa-Francorchamps)
  - `Raw Footages/logos/07-f1.png`, `watermark-white.png`, `watermark-dark.png`
- **REUSED FROM DAY 2**:
  - GT3 `.glb` (Porsche 911 GT3 R — Nürburgring Nordschleife!)
- **NEW ASSETS TO SOURCE (Reused Across Days 12, 17, 22, 28!)**:
  1. **WEC Hypercar `.glb`** (Ferrari 499P or Porsche 963 — reused on Days 12, 17, 22, 28!)
  2. **Second GT3 `.glb`** (Ferrari 296 GT3 or BMW M4 GT3 — optional; can also use distinct livery variant of GT3 `.glb` if needed!)
  3. **Superbike / MotoGP `.glb`** (Ducati Panigale / MotoGP bike — reused on Days 12, 17, 28!)
  4. High-contrast transparent white circuit/series PNG logos (`MONACO`, `SUZUKA`, `SPA`, `LE MANS`, `NORDSCHLEIFE`, `24H NURBURGRING`, `ISLE OF MAN TT`) saved under `Raw Footages/logos/`.
  - Record all new `.glb` sources/licenses in `Raw Footages/3d-models/CREDITS.md`.
- **Audio & Music Mood**:
  - Pure instrumental epic building electronic-orchestral score (no narration — `open-wheel-price-3d-v2` benchmark!), `118–124 BPM`, sleek expansive risers building scale from Monaco (`3.34 km`) through Nürburgring (`25.38 km`) into a cinematic wide crescendo as Isle of Man TT (`60.72 km`) pulls back!
  - Master to **`-14 LUFS`**, **`<= -1.0 dBTP`**, `0` clipping samples.

---

## 5. Ready-to-Use Publish Kit Copy

### 5.1 YouTube Shorts Title (STRICTLY ZERO EMOJIS · 63 chars)
`เทียบความยาวสนามแข่งโลก 3D จาก Monaco ถึง Nurburgring 25.4 กม.`

### 5.2 TikTok / IG Reels / Facebook Reels Caption
สนาม F1 ที่ยาวที่สุดอย่าง Spa แค่ 7 กม. — แต่พอเทียบกับนรกสีเขียว Nurburgring กลายเป็นสนามจิ๋วทันที 🏁

มาเทียบสเกลความยาวสนามแข่งระดับโลกแบบ 3D เต็มตา ตั้งแต่สนามแคบสุดโหดอย่าง Monaco (3.34 กม.), Suzuka (5.81 กม.), Spa-Francorchamps (7.00 กม.) พุ่งทะยานสู่ Le Mans (13.63 กม.) และนรกสีเขียว Nurburgring Nordschleife (20.83 กม. / ศึก 24 ชม. ยาวถึง 25.38 กม.) ก่อนปิดท้ายด้วยตำนานทางถนนที่โหดที่สุดในโลก Isle of Man TT ยาวถึง 60.72 กิโลเมตรต่อหนึ่งรอบ!

ใน 7 สนามนี้ สนามไหนที่คุณอยากลองไปขับจริงสักครั้งในชีวิต (หรือขับบ่อยสุดในเกม Sim Racing) คอมเมนต์มาเลยครับ 👇

#AckermannGarage #Nurburgring #Nordschleife #F1 #GT3 #IsleOfManTT #3DComparison #สนามแข่งรถ #นูร์บูร์กริง #มอเตอร์สปอร์ต

### 5.3 Pinned Comment Idea
สาย Sim Racing ยกมือขึ้น! รอบเดียวของ Nordschleife 20.83 กม. จำโค้งกันครบหรือยังครับ หรือมีใครเคยลองวิ่ง Isle of Man TT 60.72 กม. แบบไม่ชนเลยบ้าง?

### 5.4 Cover Poster Brief (`1080×1920` · Center `4:5` IG Grid Safe `y: 285–1635px`)
- **Archetype**: Pure 3D Studio Hero Poster captured directly via `hyperframes snapshot` from the finished 3D scene.
- **Hero Frame**: Dramatic low-angle wide 3D studio frame showing tiny **Monaco (`3.34 km`)** and **Spa (`7.00 km`)** dwarfed beside the towering emerald **Nürburgring (`25.38 km`)** GT3 pillar and soaring obsidian **Isle of Man TT (`60.72 km`)** pillar (`y: 360–1160px`).
- **Typography (Strictly inside `y: 315–1605px`, headline inside `x: 90–890px`)**:
  - **Brand Watermark**: `watermark-white.png` centered at `y: 330px` (`height: 44px`).
  - **English Eyebrow (`y: 1115px`)**: `LONGEST RACE CIRCUITS · 3D SCALE` (`Montserrat Bold`, `22px`, `letter-spacing: 0.24em`, `#8ef0b8`).
  - **Thai Display Headline (`y: 1152–1362px`)**: `Kanit Black`, `88px`, `line-height: 1.07`:
    - Line 1 (`#38e889` Green Hell Emerald): `3.3 กม. ถึง 60.7 กม.`
    - Line 2 (`#ffffff`): `สนามแข่งไหนโหดสุด`
  - **English Editorial Subline (`y: 1388px`)**: *Monaco · Spa · Le Mans · Nürburgring · TT* (`Playfair Display Italic`, `38px`, `#eef4f8`).
