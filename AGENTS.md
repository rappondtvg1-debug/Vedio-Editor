# Ackermann Creator — Workspace Rules

Project workspace rules for `F:\AI\ackermann-creator`. All agents working in this repository MUST follow these standards unless the user explicitly overrides them for a specific experiment.

---

## 1. Global Ackermann Creator Standards

### 1.1 Brand Identity & Watermark
- **Official Watermark**: Always use the transparent `Ackermann GARAGE` brush logo generated from `Raw Footages/ChatGPT Image Jun 19, 2026, 08_14_52 PM.png`:
  - Light version: `Raw Footages/logos/watermark-white.png`
  - Dark version: `Raw Footages/logos/watermark-dark.png`
- **Verbatim Text**: Keep `"Ackermann GARAGE"` verbatim — never substitute `"GARAGE"` with `"THAILAND"` or redraw it in plain text.
- **Safe-Zone Placement (`top: 258px`)**: In every vertical `1080×1920` video, place the official watermark horizontally centered (`x: 540px`) at **`top: 258px`** (`height: 40–44px`, `opacity: 0.68–0.74`) — strictly inside the top edge of the Universal Organic Safe Zone so it is NEVER hidden by TikTok/Shorts/Reels top tabs or bottom captions, and never collides with subtitles below.
- **Auto-Contrast**: Crossfade smoothly between `watermark-white.png` (on dark footage/pillars) and `watermark-dark.png` (on bright/white surfaces), with subtle `drop-shadow` so edges remain legible across split light/dark transitions.

### 1.2 Export & Quality Bar
- **Primary Format**: Vertical `1080×1920` (9:16), **60 fps**, `H.264` (`yuv420p`), `AAC 48 kHz Stereo`.
- **4K Source-First Sharpness Rule (Owner Locked `2026-12-05`)**: Because cropping `16:9` `1080p` to `9:16` yields only `607×1080` (1.78× upscale blur), ALWAYS download **4K (`2160p` / `3840×2160`)** (or `1440p+` / native `1080×1920` vertical) source clips via `yt-dlp` (`-f "bestvideo[height>=2160]+bestaudio/bestvideo[height>=1440]+bestaudio/bestvideo+bestaudio"`). Scale with `-sws_flags lanczos` + subtle crispness (`unsharp=5:5:0.45:3:3:0.0`) and high-bitrate CRF `14–16` intermediate clips so final vertical exports stay razor-sharp with zero pixelation.
- **Strict Duration Cap (`≤ 60.0s`)**: Every short-form video export MUST strictly NOT exceed **60.0 seconds** (target **`≤ 59.5s`** so platform rounding never pushes it over 60s on YouTube Shorts, Instagram Reels, TikTok, or Facebook Reels). Always verify final duration via `ffprobe` before delivery.
- **Render Quality**: Use `hyperframes render --fps 60 --quality looks --workers 3` (CRF 16) for final exports.
- **Audio Normalization**: Normalize final mix to `-14 LUFS` integrated, `≤ -1 dBTP` true peak, `0` clipping samples. Duck music cleanly underneath commentary / team radio / voiceover.
- **Dated Project Publish Folders & Post-Publish Version Cleanup (Owner Locked `2026-12-05`)**: Organize every video's deliverables into its project folder inside `Exports/` (`Exports/Short/YYYY-MM-DD_<slug>/` for Track A Main Plan Shorts; `Exports/100-days-100-drivers/YYYY-MM-DD_<slug>/` for Track B). While iterating before publish, bump versions (`-v2`, `-v3`) without overwriting; **immediately AFTER the video is uploaded to both YouTube and TikTok (`published`), delete all older `-v1`/`-v2` versions** in that folder so ONLY the latest published version remains on disk. **Never commit video/audio/exports media to Git** (code & settings only).

### 1.3 Asset Hygiene & Documentation
- **Raw Footages**: Archive all downloaded source clips, 3D `.glb` models, official logos, and audio tracks under `Raw Footages/<project-or-category>/` and document their sources/licenses in `CREDITS.md`.
- **References**: Store reference Shorts/videos under `References/<category>/<slug>/` as a complete Reference Kit: `video.mp4` (`H.264/AAC`), `metadata.json`, `transcript.srt` + `transcript.json` (Whisper `large-v3-turbo` GPU + Silero VAD), and update `index.md`.
- **Per-Project Review**: Record visual QA passes, fixes, and audio-measurement notes in `<project>/REVIEW.md`.

### 1.4 Hardware & HyperFrames Deterministic Contract
- **Workstation**: Windows 11, Intel i7-14700K, 31.7 GB RAM, **NVIDIA GeForce RTX 3070 Ti (8 GB VRAM)**.
- **VRAM Cap**: Never exceed `--workers 3` on heavy WebGL / multi-video compositions, and always set `$env:PRODUCER_PLAYER_READY_TIMEOUT_MS = "120000"`.
- **Deterministic Rendering**: All animations MUST be driven purely by `hf-seek` / paused GSAP timelines (`window.__timelines[compositionId]`). Never rely on `Math.random()`, `Date.now()`, `requestAnimationFrame` loops, or remote network URLs (CDN fonts, external Three.js, hotlinked images) during render — bundle all assets locally inside the project folder. Every `<video data-start="...">` element MUST have a unique `id`.
- **Pre-Render Verification**: Run `hyperframes check --json` (must pass with `0` errors) and visually inspect rendered snapshots (`hyperframes snapshot --at "..."`) covering transitions, peak moments, and end frames before committing to a full 60fps render.
- **Delivery Transparency**: Always note when audio loudness/sync was verified programmatically (`hyperframes audio` / `ffprobe`) rather than heard directly.

### 1.5 Mandatory Publish Kit (Cover + Caption + `#Hashtags`)
Every finalized video export inside `Exports/YYYY-MM-DD_<slug>/<slug>-vX.mp4` MUST automatically be delivered with its matching **Ackermann Publish Kit** inside the same dated folder (follow `.agents/skills/ackermann-publish-kit/SKILL.md`):
- **Cover Poster (`Exports/YYYY-MM-DD_<slug>/<slug>-vX-cover.png`)**:
  - Format: `1080×1920` (`9:16`) PNG designed so all headline text, key focal subjects, and brand logo stay strictly inside the center **`4:5` Instagram Grid Safe Zone (`1080×1350`, `y: 285px – 1635px`)** so one cover works cleanly across TikTok, IG Reels, YouTube Shorts, and Facebook Reels.
  - Visual Style: **Cinematic Magazine Poster** — built from razor-sharp **real hero frame(s)** extracted from clean source footage (never AI-distorted real driver faces), graded with rich film-poster lighting & gradients, big impactful **Thai display headline** (`Kanit Bold` / `Black`) paired with sleek small **English editorial subline** (`Montserrat` / `Playfair Display Italic`), and verbatim `Ackermann GARAGE` watermark.
  - Visual QA: Always inspect both the full `9:16` cover PNG and its simulated `4:5` center crop before delivery.
- **Caption & `#Hashtags` (`Exports/YYYY-MM-DD_<slug>/<slug>-vX-caption.md` + pasted directly in final reply)**:
  - **YouTube Shorts Title (NO EMOJIS)**: High-CTR Thai/English title (`≤ 70` chars) with **strictly ZERO emojis** (clean, editorial motorsport naming; enforced programmatically by `ackermann-publisher` MCP).
  - **TikTok / IG Reels / FB Reels Caption**: Emotional Thai storytelling structure — punchy 1st-line Hook + 2–3 line micro-story arc + comment-sparking question (1–2 subtle emojis allowed in body text).
  - **Hashtags**: 8–12 curated Thai + English motorsport hashtags, always including `#AckermannGarage`.
  - **Pinned Comment Idea**: 1 concise conversation starter.

### 1.6 Universal Multi-Platform Safe Zone (TikTok · YouTube Shorts · IG/FB Reels)
To guarantee that ZERO lyrics, subtitles, titles, reaction tags, counters, or brand logos are covered by platform UI buttons or captions on `1080×1920` vertical video:
- **Universal Organic Safe Box (`800 × 1130 px`)**:
  - **Horizontal (`X`)**: **`90 px – 890 px`** (leave `90 px` left margin + **`190 px` right rail clearance** for TikTok/Shorts/Reels Like, Comment, Share, Save, Remix, and Audio icons).
  - **Vertical (`Y`)**: **`250 px – 1380 px`** (leave **`250 px` top clearance** for Status/Tabs/Search + **`540 px` bottom clearance** for Creator Handle, Subscribe, Title, Caption, and Audio ticker).
- **Element Placement Map**:
  - **Watermark (`Ackermann GARAGE`)**: Centered at `top: 258px` (`height: 40–44px`).
  - **Optional Era / Chapter Stamp**: Centered right below watermark at `top: 314px` (never at `y < 250px`).
  - **Kinetic Lyrics / Subtitles / Callouts**: Strictly inside `x: 90–890px` (max width `800px`) and `y: 980–1350px` (or straddling `y: 960px` seam during 50:50 split-screen), with reaction tags tucked cleanly at `y ≤ 1350px` (never near `y = 1700px`).
- **Mandatory Overlay QA Check**: Reference templates live in `References/safe-zones/` (`tiktok-overlay-1080x1920.png`, `youtube-shorts-overlay-1080x1920.png`, `universal-safe-zone-1080x1920.png`). Before every full 60fps render, composite `universal-safe-zone-1080x1920.png` over key QA snapshots (`ffmpeg -i snap.png -i universal-safe-zone-1080x1920.png -filter_complex overlay qa_check.jpg`) and visually confirm zero critical text or logos enter the red danger margins.

---

## 2. Style Playbook — 3D Pillar Data Comparison (`v2` Approved Benchmark)

Apply these exact rules whenever creating or iterating on a **3D Pillar Data Comparison** video (modeled after `open-wheel-price-3d-v2.mp4` and *Most Watched Motorsport Series*):

### 2.1 Visual Minimalism & 3D Studio Craft
- **Pure 3D Frame from `t = 0` + Minimal Metric Stamp**: Zero heavy HTML header cards, zero category pills, zero side accent bars, and zero vehicle model subtext on pillars. Place ONLY one clean, borderless minimal metric title (e.g., `0–100 KM/H`, `TOP SPEED`, `TRACK LENGTH`) centered right below the watermark at **`top: 314px`** inside the Universal Safe Box so viewers instantly know what the 3D pillars measure.
- **Real 3D Models**: Use real `.glb` 3D meshes (`GLTFLoader`) normalized to consistent scale and grounded flush on the pillar top (`y = 0.012`), with PBR clearcoat/specular lighting and studio PMREM reflections. Never substitute 2D cutouts unless explicitly requested.
- **Planar Mirror Reflections + Soft Contact Shadows**: Every active pillar top MUST combine:
  1. Real-time planar `THREE.Reflector` (`1024×1024`)
  2. Translucent glossy clearcoat lacquer plane (`MeshPhysicalMaterial`)
  3. Grounded tire shadow catcher (`ShadowMaterial` + `2048×2048` tracking directional shadow map)

### 2.2 Official Circuit, Series & Brand Logos on Pillars (ZERO DIY Typed Text Badges — Locked `2026-12-05`)
- **REAL OFFICIAL LOGOS ONLY**: Always download and place **real official transparent PNG/SVG logos** of the exact circuit, racing series, or manufacturer brand (contrast-polished and archived in `Raw Footages/logos/`) centered cleanly near the top edge of the front-left (`+Z`) vertical face of each pillar — **NEVER hand-type plain text labels or DIY box badges** (plain typed text looks stiff/amateur).
- Ensure every official logo has crisp high contrast against its specific pillar color (e.g., bright/inverted white ink on dark pillars; full-color red `F1` on pure white pillar).

### 2.3 3D-Extruded Counters
- Render animated price / metric counters as **9-slice 3D-extruded bold white typography** (`Kanit Black Italic` or matched bold italic display font) floating cleanly above each active vehicle.
- **Full Finale Readability**: During the climax wide pullback, **ALL** pillar counters MUST be displayed cleanly and legibly without collision or clipping (delay secondary pullback label re-entry only until clear of foreground pillars, then keep every pillar's number visible through the final frame).

### 2.4 Silky Blender-Style C² Camera & Transitions
- **No Piecewise Hard Stops or Finale Stutter**: Drive camera horizontal progression `s(t)` with a **Fritsch-Carlson monotone cubic Hermite (PCHIP) spline** (`createMonotoneSpline`) so velocity and acceleration flow smoothly without abrupt braking — especially into the **#1 finale pillar** (zero stutter, zero sudden velocity kink on the final riser/pullback!).
- **Continuous Y Tracking**: Use Gaussian-weighted continuous elevation tracking (`targetY`) instead of discrete step jumps.
- **Live Simultaneous Overtaking**: Overlap each incoming pillar's `riseStart` window with the tail of the previous pillar so the audience watches the next pillar physically overtake from below inside the same shot.
- **Early-Onset Exponential Pullback**: For the climax wide reveal, transition distance in log-space (`expLerp`) starting while the tallest hero pillar is still ascending, revealing the full lineup cleanly with zero clipping.

---

## 3. Style Playbook — High-Energy Driver Aura, Hype Edits & Storytelling (PRIMARY STANDARD · 2026-11-30 Pivot)

Apply these exact rules whenever editing a **Driver Aura / Badass Hype Edit** (primary Ackermann GARAGE format, `~45–50%` of calendar) or **Adrenaline Survival / Tech-Sound Short** (permanent standard locked by owner feedback on `2026-11-30`):

### 3.1 Strict Reference-Only Aura Format & Zero End-Screen Comment-Bait (Locked `2026-12-03`)
- **STRICT REFERENCE-ONLY RULE (Owner Locked `2026-12-03`)**: Every video MUST strictly model ONLY the owner's approved Reference formats in `References/motorsport-shorts/` + the approved F1HYPE Aura Edit look — NEVER invent unrequested documentary or mashup formats:
  1. **F1HYPE / Verstappen Aura Edit** (`References/motorsport-shorts/was-this-the-best-race-of-verstappen/video.mp4`): Dark moody teal/emerald cinematic color grade, subtle bloom, bass-hit zoom-punch/micro-shake/flash synced tightly to ONE continuous unbroken Phonk/Hype instrumental track, muted track clips (`-an`) OR strict 1:1 synced real audio from the exact same clip (ZERO cross-clip audio pasting).
  2. **3D Pillar Data Comparison** (`References/motorsport-shorts/most-watched-motorsport-series/video.mp4`, benchmark `Day 2 v2`).
  3. **Adrenaline Survival / Crazy Moments** (`References/motorsport-shorts/how-did-he-even-survive/video.mp4`).
  4. **Fast Ranking / Perfect Cut Screams** (`References/motorsport-shorts/ranking-perfect-cut-screams-in-motorsports/video.mp4`).
- **ZERO End-Screen Comment-Bait Text (Owner Locked `2026-12-03`)**: **NEVER** put closing `"ให้คะแนนกี่คะแนน เต็ม 10 / คอมเมนต์เลย"` or any comment-bait question text on screen at the end of a video! Close cleanly on pure badass Aura visuals (keep any comment question strictly in the written Caption/Pinned Comment only).
- **Ultra-Minimal On-Screen Text & Readable Velocity (`25–38s` Sweet Spot, strictly `≤ 59.5s`)**: Use only a crisp 1-line opening context hook (and optional 1 brief drop punch) inside the Universal Organic Safe Box (`X: 90–890, Y: 980–1350`) — leave the middle and ending completely clean so the cars, speed, and beat drops own the frame.

### 3.2 Seamless Unbroken High-Energy Audio Architecture (Zero Splice, Zero Pumping)
- **Owner's Curated Aura Farming Music Pool (`References/Song/` — Owner Locked `2026-12-05`)**: ALWAYS prioritize and extract audio directly from the owner's curated viral Aura Farming tracks in **`References/Song/`** (27 tracks including *Ogryzek - AURA Slowed*, *NUNCA MUDA*, *LUNA BALA*, *Montagem Bandido*, *MENTE MÁ*, *BRODYAGA FUNK*, *BMW FUNK*, *Skyfall*, driver anthems for Verstappen/Hamilton/Leclerc/Checo, etc.) — rotate cleanly across episodes and match the track mood/driver to the video!
- **ONE Continuous Unbroken Hype Instrumental Segment**: Always select **ONE single continuous, unbroken track window** (**ZERO mid-song bar jumps or `acrossfade` splices between distant parts of a track!**) whose natural pre-drop tension and main bass drop align directly with the edit's payoff moment.
- **Engine & Exhaust Hype + Wide Gentle Envelope Ramps (ZERO Pumping `sidechaincompress`)**: Preserve raw high-impact engine screams, downshift crackles, and pit-exit V8 ignitions cleanly in the mix! **NEVER use `sidechaincompress`** (causes audible pumping/"ฮึ่งๆ" artifacts) and **NEVER use hard `volume='if(between(...))'` steps**. Dip music ONLY during short iconic radio/commentary bites using smooth wide cosine/linear FFmpeg volume ramps (**`-4 to -5 dB` over `400–550ms`** entering and exiting each quote).
- **Smooth Spoken Clip Fades & Clean Master**: Apply **`250ms` smooth head/tail fades** (`afade=t=in:d=0.25` + `afade=t=out:d=0.25`, plus gentle `highpass=f=120` on radio/broadcast clips so background engine room tone never cuts abruptly). Master final audio to **`-14.0 LUFS` (±0.5)**, **`≤ -1.0 dBTP`**, **`0` clipping samples**, and verify smooth per-second loudness programmatically (`ebur128` / `astats`).

### 3.3 Editorial Typography & Bilingual Subtitle Discipline
- **Zero Boxed Stickers**: Float borderless editorial typography cleanly with deep diffused cinema shadows — never trap lyrics or titles inside heavy rectangular boxes.
- **Kinetic Lyrics vs Spoken/Sign Subtitles**:
  - **Song Lyrics**: Keep **English-only editorial kinetic typography** (`Montserrat` ExtraBold/Black paired with `Playfair Display Italic` crimson/gold hero accents) synced word-by-word to Whisper GPU timestamps of the final mastered audio.
  - **Spoken Dialogue / Farewell Signs**: Add clean **Thai translation** (`Kanit SemiBold` in warm gold `#ffe28a`) paired with English strictly when conveying key commentary, team radio, or handwritten farewell messages.
- **Clean Subject Framing**: Center subjects deliberately on `9:16` crops (`x_frac` visually verified per clip) and keep floating text completely off faces, helmets, and key signs.

### 3.4 Surgical Split-Screen Usage
- **Reserve Split-Screen for Peak Payoff Only**: Stay full-screen `1080×1920` throughout standard narrative chapters. Trigger a `50:50` Top/Bottom (`1080×960` + `1080×960`) split-screen **exclusively** during a high-emotion dual-perspective moment (e.g., Marc holding `"THIS WILL BE MY LAST RACE IN MOTOGP"` on top while live grandstand fans and stunned fellow riders react below).
- **Center Seam Polish**: Separate halves with a sleek glowing hairline divider (`y = 960px`) and soft seam vignette so bilingual subtitles straddle the seam cleanly with zero overlap on top or bottom faces.

---

## 4. 3-Agent Studio Operations & Rolling D-1 Cadence

The workspace operates via the bundled `.agents/plugins/ackermann-studio/` plugin with strict separation of duties and file-backed contracts (`Briefs/`, `Memory/`, `Exports/`) designed for Antigravity today and LINE/Telegram integration in Phase 2:

- **Agent 1 — Personal Secretary (`ackermann-secretary` skill, Main Session)**: Talks directly to the owner, tracks the 30-day calendar via `node scripts/studio-queue.mjs`, logs every preference/revision into `Memory/creator-preferences.md` + `Memory/feedback-log.jsonl`, enforces human review gates, and holds **exclusive authority** to call `ackermann-publisher` MCP tools.
- **Agent 2 — Content & Script Strategist (`ackermann-strategist` subagent)**: Plans 30-day daily calendars (`Briefs/calendar-YYYY-MM.json` + `.md`) and expands rolling weekly/daily scene scripts (`Briefs/YYYY-MM-DD_<slug>/script.md`), adapting continuously to `Memory/creator-preferences.md`. Strictly prohibited from video rendering or MCP publishing.
- **Agent 3 — Video Editor & Producer (`ackermann-editor` subagent)**: Executes end-to-end 60fps production, Safe-Zone QA, and Publish Kits (`Exports/YYYY-MM-DD_<slug>/`) strictly obeying Sections 1–3 above. Strictly prohibited from calling `ackermann-publisher` MCP tools.
- **Rolling D-2 (2-Day Advance Buffer) Automation & Dual-Track 2-Videos/Day Schedule (`Asia/Bangkok`, Locked `2026-12-05`)**:
  - **Track A — Main Plan (`18:30:00+07:00` daily, `Briefs/calendar-YYYY-MM.json`, `Exports/Short/`)**: Includes **Non-3D Fast Ranking (`5 → 1`)** (~3 clips/week modeled strictly on `References/motorsport-shorts/ranking-perfect-cut-screams-in-motorsports/video.mp4` with real 1:1 synced audio, **punchy POV-style header + `1.–5.` list ONLY — ZERO bottom explanatory sentences**), **World Champions Zoom-In (`champions_zoom_highlight`)** (1–2 clips/week modeled on `References/Sequence 01_8.mp4`: `0–5s` 4K+ Hall of Champions poster crop zoom-in from `Raw Footages/champions-posters/` — 24/24 unique year-specific driver portraits for **F1 · MotoGP**, winning team+co-drivers for **24h Nürburgring** → mostly on-track decisive race/final-lap highlights (`57.5–59.0s` total runtime, strictly `≤ 59.5s`) with **synced commentary/radio cut strictly at complete sentence-end pauses (NEVER mid-sentence!) + EN/TH subtitles** + **only last ~5s championship celebration reaction**, scored EXCLUSIVELY with **`References/Song/ABBA - lay all your love on me (Slowed reverb) [Reupload].mp4` starting strictly at `00:00` (`0.0s`)**; ALWAYS ask owner which series & year before cutting, defaulting to modern `2021–2025` plan if none), **F1HYPE Aura Edits**, **3D Pillar Data Comparisons** (real official logos + authentic 3D models/track layouts), and **Adrenaline Survival**.
  - **Track B — `100 Days 100 Drivers` (`12:00:00+07:00` daily, `Briefs/series-100-drivers.json`, `Exports/100-days-100-drivers/`)**:
    - Fresh **Day 1 / 100** start (`2026-12-08 12:00 BKK`), famous **Multi-Motorsport** drivers first (**F1 · MotoGP · GT3/WEC · WRC**).
    - **Exclusive Theme Music & Exact Start Timestamp (Owner Locked `2026-12-06`)**: **`References/Song/waitress - never ever getting rid of me (slowed + reverb).mp4` starting strictly at `01:45` (`105.0s`)** from `t = 0.0s` of the video through the end of the clip!
    - **Title Naming Format (Owner Locked `2026-12-06`)**: Ultra-punchy `<Driver or Team Name>!! Day <N>` (e.g., `Charles Leclerc!! Day 3`, `Lewis Hamilton!! Day 4`, strictly ZERO emojis — keep it clean with just the driver/team name + day number!).
    - **Format (Thai 2-Step Reveal — Owner Locked `2026-12-06`)**: 6 universal skills (`/10` each) in **Thai** — **`ออกตัว` · `ความเร็ว` · `การแซง` · `การป้องกัน` · `ขับฝน / คลัตช์` · `ความสำเร็จ`** — ALWAYS **reveal the Thai Skill Heading FIRST (`~1.5s`), THEN pop in the Score + bar** + closing **`คะแนนรวม` (`X.X/10` + Rank `S+ / S / A / B`)** card. Modern full-bleed `1080×1920 @ 60fps` 4K Source-First Ackermann GARAGE typography & `top: 258px` watermark (NO old black letterbox bars, NO `SKILL 01/06`, NO `FINAL RATING`, ZERO end-screen comment-bait text).
    - **Daily Driver-Request Check**: Always ask the owner before cutting each new `100 Days 100 Drivers` day whether they have a specific driver in mind or a viewer comment request; if none, proceed with the tentative famous driver in `Briefs/series-100-drivers.json`.
  - **On-Demand Cutting Only — Publish Schedule Plan Only (Owner Locked `2026-12-06`)**: Automated `19:30 / 21:30` daily cutting is **CANCELLED/DISABLED**. Maintain ONLY the Dual-Track Publish Schedule Plan (`Briefs/calendar-YYYY-MM.json` for Track A `18:30` + `Briefs/series-100-drivers.json` for Track B `12:00`); cut videos **strictly on-demand** whenever the owner commands how many clips and which topics to produce.
  - **1-Step Confirm-to-Publish**: After owner inspects the finished video/cover/QA and replies **“ยืนยัน”**, Agent 1 immediately logs approval to `Memory/`, schedules YouTube Shorts for **`<publishDate>T18:30:00+07:00`** (Thailand Prime Time — 30 min ahead of 19:00–21:00 Golden Hour), sends to TikTok Drafts Inbox (when Production review is active), and provides ready-to-paste IG/FB Reels caption copy.
  - **Quota-Safe Plan Deferral Rule (Owner Locked `2026-11-30`)**: If an agent hits an AI quota/capacity limit during daily production, switch to the backup model pool first (e.g., Gemini ↔ Claude Opus 5.5). If **ALL** model pools hit quota limit and tomorrow's episode cannot be completed at full quality, **NEVER skip/drop the episode or rush a low-quality cut** — run `node scripts/studio-queue.mjs shift-schedule <targetDate> --days 1 --reason "AI quota limit reached"` to defer all remaining unpublished slots `+1 day` (leaving all `published` slots untouched) until quota resets and that episode publishes. Missing a daily upload streak is 100% acceptable.

---

## 5. Viral Motorsport Documentary & Evidence-Based Standards (Owner Approved `2026-12-09`)

Adopted across all upcoming Track A (`18:30`) and Track B (`12:00`) productions starting `2026-12-15` to elevate **Ackermann GARAGE / Ackermann Thailand** into a repeatable, high-craft Short-Form Motorsport Documentary channel:

1. **Cold-Open Hook (`0.0–1.5s`)**: Every video MUST open immediately on its most compelling visual frame paired with a crisp, accurate Thai hook (`0–1.5s`). Eliminate slow multi-second intro cards; do not force loud impact SFX on every clip if it does not serve the story.
2. **Story First, Effects Second**: Follow the flexible narrative arc (`Hook → Context → Development → Payoff → Optional Loop`). NEVER add flashes, camera shakes, zooms, whooshes, or speed-ramps solely because a beat exists — every visual/audio effect must have a narrative or visual justification.
3. **Beat-Sync Assisted Editing (`scripts/detect-beats.py`)**: Run `python scripts/detect-beats.py <audio> --start <sec> --duration <sec> --out beats.json` as an **editor assistant** (never treat algorithmic BPM/drop output as 100% accurate). Agent 3 (`ackermann-editor` / Nitro) MUST verify and choose cut/speed-ramp points against the actual footage and story before rendering.
4. **Format-Specific Editing Levels**:
   - **Level 1 (`Cinematic`)** — *World Champions (`40–55s`)*: Grand visuals, smooth transitions, tightened `~3.0–3.5s` poster zoom-in, complete-sentence commentary + EN/TH subs, minimal unnecessary motion effects, `ABBA @ 00:00`.
   - **Level 2 (`Dynamic`)** — *1v1 Rivalry Battle (`25–35s`), Thai Pride (`20–35s`), 100 Days 100 Drivers (`32–36s`, `waitress @ 01:45`)*: Beat-sync assisted pacing, dynamic typography, selective speed-ramps (`1x → 0.25x → 3x` on key overtakes/apexes/finishes), layered engine + subtle SFX.
   - **Level 3 (`Technical`)** — *Banned / Rule Loophole Tech (`30–45s`), 99% Missed / Technical Breakdown (`18–30s`)*: Freeze-frames, zoom annotations, slow-motion replays, clean technical graphics.
   - *Duration Discipline*: Never cut essential factual/story context just to force a duration target, and do not mandate `>100%` retention on every episode.
5. **Fact-Check Before Production**: Every Brief MUST verify names, teams, cars, years, race/lap records (separating *Race Distance Record* from *Lap Record*), regulation history (separating *Voluntarily Withdrawn* vs *Ruled Legal* vs *Banned in Following Season*), and attach **Research Sources** separating verified facts from assumptions. *(Historical Documentary Exception: vintage 1970s–2000s footage is permitted for verified Banned/Rule Loophole Tech and 1v1 Legend episodes.)*
6. **No Empty Viral Claims**: NEVER use `BANNED`, `WORLD RECORD`, `99%`, `FIRST EVER`, or `MOST POWERFUL` on screen or in titles unless backed by verified primary evidence.
7. **Copyright & Content ID Verification**: Crediting a source (`CREDITS.md` / caption) does NOT grant legal usage rights. Every Brief MUST flag footage/audio copyright & Content ID monetization risk (`Low / Medium / High`); whenever rights cannot be verified, explicitly warn the owner BEFORE rendering and BEFORE publishing.
8. **Performance-Based Editing & Evidence-Based Content Strategy (Updated `2026-12-09` — `1v1` PERMANENTLY BANNED)**: **NEVER produce `1v1 Rivalry Battle` ("who is better" subjective driver-vs-driver judging) videos** — permanently banned by the owner. Focus Track A strictly on objective, factual Short-Form Motorsport Documentary pillars (**Banned / Rule Loophole Tech**, **Technical Breakdown / Engineering Physics**, **Thai Pride / Real Race Stories**, **World Champions**) tested with real analytics data.
9. **Analytics Feedback Loop (`Memory/analytics-log.json`)**: Record real YouTube Shorts & TikTok metrics at **`24h`, `72h`, and `7d`** across 8 KPIs (`Shown in Feed`, `Viewed vs Swiped Away`, `AVD`, `APV`, `Likes/Views`, `Shares/Views`, `Comments/Views`, `Subscribers Gained`). Diagnose each clip by **Hook / Storytelling / Retention / Payoff / Shareability / Audience Match** — never judge by raw views alone and NEVER fabricate placeholder analytics.
10. **YouTube Studio Privacy Verification**: Because `YOUTUBE_APP_AUDITED=false` forces API uploads to `private`, always verify actual `Public/Scheduled` status in YouTube Studio before attributing low distribution (`Shown in Feed`) to the algorithm.
