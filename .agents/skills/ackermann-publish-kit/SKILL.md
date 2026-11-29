---
name: ackermann-publish-kit
description: >-
  Generate the mandatory Ackermann GARAGE Publish Kit for every completed video export:
  a Cinematic Magazine Poster cover (1080x1920 9:16 with center 4:5 IG Grid Safe Zone)
  rendered from real hero footage frames + ready-to-paste Thai Storytelling Caption &
  mixed TH/EN Motorsport #Hashtags saved alongside Exports/<slug>-vX.mp4.
  Use automatically right after rendering any final video in F:\AI\ackermann-creator,
  or whenever the user asks for a video cover/thumbnail, caption, or hashtags.
---

# Ackermann GARAGE — Publish Kit Skill

Every finalized video export lives inside its scheduled publish-date folder `Exports/YYYY-MM-DD_<slug>/` (and MUST strictly be **≤ 60.0 seconds**, target `≤ 59.5s`) and MUST ship with two companion publish assets using the exact same versioned stem inside that folder:
1. `Exports/YYYY-MM-DD_<slug>/<slug>-vX-cover.png` — **Cinematic Magazine Poster Cover** (`1080×1920`, `9:16` with `4:5` center IG Grid Safe Zone)
2. `Exports/YYYY-MM-DD_<slug>/<slug>-vX-caption.md` — **Ready-to-Paste Title, Caption, `#Hashtags`, and Pinned Comment** (also included cleanly in the final chat reply)

---

## 1. Cover Poster Specification (`1080×1920` · 4:5 IG Grid Safe)

### 1.1 Safe-Zone Geometry (Non-Negotiable)
- **Canvas**: `1080 × 1920` px (`9:16` full bleed for TikTok, YouTube Shorts, IG Reels, FB Reels).
- **Center `4:5` Instagram Profile Grid Safe Box**: `x: 0..1080`, **`y: 285..1635`** (`1080 × 1350` px).
- **Universal UI Overlay Safe Box (TikTok / Shorts / Reels)**: **`x: 90..890`**, **`y: 250..1380`** (keeps `190px` right rail & `540px` bottom UI clear when viewed in feed). Reference overlay: `References/safe-zones/universal-safe-zone-1080x1920.png`.
- **Placement Rule**:
  - Background footage/bleed fills the full `0..1920` canvas cleanly (no black bars).
  - **ALL critical focal subjects (driver face/eyes, trophy, handwritten sign, hero 3D vehicle), ALL typography (eyebrow, Thai display headline, English subline), AND the `Ackermann GARAGE` brand logo MUST sit strictly inside `y: 315..1605` (and for feed-safe headlines, prefer `x: 90..890` and `y: 295..1380` whenever layout permits)** so nothing gets sliced off on Instagram's `4:5` profile grid OR covered by TikTok/Shorts UI chrome!

### 1.2 Authentic Visual Sourcing (Zero AI Face Distortion)
- **Real People / Real Motorsport Footage**: Always extract crisp, text-free `1080p` PNG hero frame(s) directly from clean source clips in `Raw Footages/` (or clean render frames for 3D Pillar videos) via `ffmpeg -ss ... -frames:v 1`. Never generate synthetic AI faces for real drivers/riders!
- **Compositional Archetypes**:
  - **Single Hero Poster**: One arresting peak-emotion real frame (e.g., Max rain victory / F1 `$20M` towering 3D lineup) with cinematic dark editorial gradient vignette + radial rim-light accent.
  - **Dual-Moment Split/Blend Poster**: Seamlessly feathered vertical or diagonal composite contrasting Act 1 vs Climax (e.g., Marc holding `"THIS WILL BE MY LAST RACE IN MOTOGP"` paired with exploding gold championship confetti glow).

### 1.3 Cinematic Magazine Typography & Brand Lockup
- **Fonts** (always loaded locally from project or shared `assets/fonts/`):
  - **Thai Display Headline**: `Kanit Bold` / `Black` (`76–108px`, tight `line-height: 1.06–1.12`), bold white `#ffffff` + single hero highlight word in signature accent color (Ducati Crimson `#ff3b52`, Championship Gold `#ffd866`, or Red Bull Racing Amber `#ffc83d`).
  - **English Editorial Eyebrow / Subline**: `Montserrat` Bold tracked uppercase (`22–28px`, `letter-spacing: 0.28em`) and/or `Playfair Display` Italic (`42–56px`) for prestige magazine polish.
- **Zero Clutter**: No cheap yellow clickbait stickers, no thick cartoon outlines, no boxy rectangles behind text. Use rich layered dark film-poster gradients behind typography so every letter pops cleanly even at tiny mobile thumbnail size (`120px` wide!).
- **Brand Watermark**: Official transparent `Ackermann GARAGE` (`Raw Footages/logos/watermark-white.png` or `watermark-dark.png` matching luminance), placed cleanly centered near the top (`y: 325px`) or bottom (`y: 1545px`) inside the `4:5` safe box.

### 1.4 Deterministic Rendering Pipeline (HyperFrames Snapshot)
Build a lightweight static cover composition (`cover.html`, `data-width="1080" data-height="1920" data-duration="0.2"`) inside `<project>/cover/` (or a temp cover folder) bundling local fonts, extracted PNG hero frame(s), and `watermark-white.png`, then render a lossless crisp PNG via:
```powershell
$env:PRODUCER_PLAYER_READY_TIMEOUT_MS="120000"
hyperframes snapshot "<cover-dir>" --at "0.1" -o "<out-dir>" --json
```
Copy `frame-00-at-0.1s.png` to `Exports/YYYY-MM-DD_<slug>/<slug>-vX-cover.png`.

### 1.5 Mandatory Visual QA (9:16 + 4:5 Crop Check)
Before delivering any cover:
1. Generate a simulated **`4:5` IG Grid crop preview** (`crop=1080:1350:0:285`) via FFmpeg into scratch.
2. Visually inspect BOTH the full `9:16` cover PNG AND the `4:5` center crop preview using `read_file` to verify:
   - Zero clipped heads, faces, signs, or letters inside `4:5`!
   - Headline readable immediately at small phone thumbnail scale!
   - Verbatim `Ackermann GARAGE` watermark crisp and unobstructed!

---

## 2. Caption & `#Hashtags` Specification (`Exports/YYYY-MM-DD_<slug>/<slug>-vX-caption.md`)

Save a clean UTF-8 Markdown file at `Exports/YYYY-MM-DD_<slug>/<slug>-vX-caption.md` AND present the ready-to-copy block concisely in the final Thai response using this exact structure:

```markdown
# Publish Kit — <Video Title>

- **Publish Date**: `YYYY-MM-DD`
- **Video**: `Exports/YYYY-MM-DD_<slug>/<slug>-vX.mp4` (`≤ 60.0s`)
- **Cover**: `Exports/YYYY-MM-DD_<slug>/<slug>-vX-cover.png` (`1080×1920`, center `4:5` IG Grid safe)

---

## 1. YouTube Shorts Title (≤ 70 ตัวอักษร · ห้ามใส่อิโมจิเด็ดขาด)
<Punchy high-CTR Thai + English title with ZERO emojis — clean editorial text only>

---

## 2. TikTok / IG Reels / Facebook Reels Caption
<Line 1: Emotional or curiosity-gap Hook that stops the scroll>

<Lines 2–4: Concise 2–3 line Thai storytelling arc matching the video's exact factual journey>

<Final line: Natural Thai engagement question inviting viewers to share their memory/opinion in comments>

#AckermannGarage #<TopicTag1> #<TopicTag2> ... (8–12 mixed TH/EN motorsport hashtags)

---

## 3. Pinned Comment Idea (ปักหมุดกระตุ้นคอมเมนต์)
<1 concise, authentic Thai comment prompt>
```

### Copywriting Rules
- **ZERO Emojis in Titles (Mandatory)**: Never put ANY emoji inside video titles (YouTube Shorts Title, cover display headlines, or filenames). Keep titles clean editorial text. Subtle emojis (1–2 max) remain allowed inside TikTok/Reels Caption body & Pinned Comments.
- **100% Factually Accurate**: Match exact years, teams, positions, and quotes shown in the video (e.g., Repsol Honda → Ducati Lenovo 2025–2026 10× World Champion → Valencia 2026 farewell; Max P17 → P1 Interlagos 2024).
- **Natural Thai Motorsport Voice**: Sounds like a genuine motorsport storyteller & enthusiast — emotional, respectful, punchy, never stiff robotic translation or clickbait spam.
- **Hashtag Balance (8–12 tags)**: Always start with `#AckermannGarage`, followed by 3–4 global English tags (`#MotoGP`, `#MarcMarquez`, `#F1`, `#Motorsport`, etc.) + 3–5 high-search Thai motorsport tags (`#โมโตจีพี`, `#เอฟวัน`, `#แข่งรถ`, `#เรื่องเล่ามอเตอร์สปอร์ต`, etc.).
