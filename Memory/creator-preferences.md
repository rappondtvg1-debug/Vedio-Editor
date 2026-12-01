# Ackermann GARAGE — Creator Taste & Preference Memory

> **Purpose**: Living profile of the channel owner's creative taste, editing preferences, topic instincts, and quality standards.  
> **Read by**: Agent 2 (`ackermann-strategist`) before planning calendars/scripts AND Agent 3 (`ackermann-editor`) before sourcing/editing/grading.  
> **Updated by**: Agent 1 (`ackermann-secretary`) automatically via `node scripts/studio-queue.mjs log-feedback` whenever the owner approves, swaps, revises, or comments on any plan or video.

---

## 1. Confirmed Brand & Channel Identity
- **Channel**: Ackermann GARAGE (`@ackermannthailand`)
- **Personal Secretary Name (Agent 1)**: **คุณ Acker** (`Acker`)
- **Target Cadence**: **1 Short/day (30-day rolling monthly calendars)**, scheduled consistently at **18:30 Asia/Bangkok** (30 min before Thailand's 19:00–21:00 Golden Hour peak).
- **Daily Operating Rhythm (Rolling D-2 Buffer — Owner Locked `2026-12-02`)**: Automated production runs at **19:30 & 21:30 Asia/Bangkok** via `node scripts/studio-queue.mjs next-buffer --ahead 2 --json` to always keep **2 upcoming days (`D+1` and `D+2`)** produced and `ready_for_review` (buffer against missed review evenings).
- **Quota-Safe Deferral (Owner Locked `2026-11-30`)**: Switch backup model pools (Gemini ↔ Claude 5.5) first; if ALL AI pools hit quota limit and production cannot finish, **NEVER drop the episode or rush low quality** — defer all unpublished slots `+1 day` via `node scripts/studio-queue.mjs shift-schedule <targetDate> --days 1 --reason "AI quota limit reached"` until quota resets (skipping a daily streak is 100% fine).
- **Title Discipline**: Strictly **ZERO emojis in video titles** (`≤ 70` chars, clean editorial Thai/EN motorsport naming).

## 2. Proven Benchmark Formats (Updated for 2026-11-30 Aura/Hype Pivot)
1. **PRIMARY — High-Energy Driver Aura & Badass Hype Edit (`~45–50%` of calendar · `25–42s` Adrenaline Pacing)**
   - **Vibe**: Pure badass Driver Aura, cold-blooded confidence, ruthless overtakes, millimeter wall-kissing precision, exhaust/engine hype, and high replayability (*แนวเฟี้ยวๆ ตื่นเต้นๆ เน้นเพลง โชว์ Aura ความเฟี้ยวของนักขับ* — **NO slow sad tearjerker documentaries**!).
   - **Structure**: `0.0–2.5s` instant cold-blooded hook (iconic team radio / exhaust ignition / peak move) → rapid pre-drop tension → **hard-hitting bass-drop velocity montage** synced tightly to the beat → crisp mic-drop / loopable Aura close.
   - **Audio Rule (STRICT)**: **ONE continuous, unbroken exciting track window** (driving Phonk / Dark Synth / Bass-Drop Electronic / Aggressive Hybrid-Orchestral — **ZERO mid-song bar jumps or `acrossfade` splices!**). Preserve raw engine/exhaust screams cleanly. **ZERO pumping `sidechaincompress`** — use wide gentle cosine/linear volume ramps (`-4 to -5 dB` over `400–550ms`) ONLY during short iconic radio bites + `250ms` smooth head/tail fades (`+ highpass=f=120`), mastered to `-14 LUFS`, `<= -1 dBTP`, `0` clipping.
2. **3D Pillar Data Comparison (`open-wheel-price-3d-v2` · `~20%` of calendar)**
   - Pure 3D studio frame from `t = 0` + **1 clean borderless minimal metric title** (e.g. `0–100 KM/H`) centered below watermark at `top: 314px` (zero heavy HTML header cards or clutter).
   - Real `.glb` vehicles grounded on reflective planar mirror pillars (`THREE.Reflector`), crisp official series logos, 9-slice 3D-extruded white italic counters (**ALL pillar numbers clearly visible at the finale wide pullback**), silky C² PCHIP camera motion (**zero stutter into the #1 finale pillar**), live overtaking risers, exponential pullback reveal.
3. **High-Adrenaline Survival & Insane Reflex Saves (`~15–20%` of calendar · `30–45s`)**
   - Heart-pounding physics-defying saves (64° MotoGP elbow-down saves, titanium Halo miracles, Rally1 cliff walkouts, Bathurst wall impacts) cut with sharp velocity energy and clean borderless telemetry numbers — thrilling & badass, never slow/mournful.
4. **Badass Motorsport Tech, Sound & Aura Facts (`~15%` of calendar · `28–42s`)**
   - Pure sensory flex: Cadillac V-Series.R EV-to-V8 pit-exit roar, Nürburgring 24h night flames, 368.6 km/h MotoGP slipstreams, 5G superhuman driver reflexes, GT3 vs street supercar engineering beasts.
   - *(Note: Reserve surgical `50:50` split-screen with glowing hairline seam `y = 960px` for high-impact dual-angle payoffs — e.g., onboard steering/cockpit vs outside overtake or crowd explosion. Emotional tearjerker tributes are retired from routine rotation unless explicitly requested by the owner.)*

## 3. Cover Poster & Safe-Zone Taste
- **Cover Style**: Cinematic Magazine Poster from **real crisp hero frames** (never AI-distorted real driver faces), bold Thai display headline (`Kanit Bold/Black`) + sleek small English editorial subline, `1080×1920` with every key subject & text locked inside the center `4:5` IG Grid Safe Zone (`y: 285–1635px`).
- **On-Video Safe Zone**: Watermark `Ackermann GARAGE` strictly at `top: 258px`; all captions/subtitles/tags strictly inside Universal Organic Safe Box (`X: 90–890px`, `Y: 250–1380px`).

## 4. Topic & Series Affinity (Updated from Owner Feedback)
- **ERA RULE (STRICT — OWNER CONFIRMED 2026-11-29)**: **Prioritize Modern Crisp-HD Era (`2020–2026`) FIRST** across all calendars and openers! Avoid vintage 1970s–2000s footage (e.g., 1993 Senna, 1976 Lauda, 1990s/2000s races) unless the owner explicitly requests a retro throwback — modern audiences engage much stronger with crisp recent 4K/HD racing.
- **High-affinity modern series**: **Formula 1 (2021–2026)**, **MotoGP (2022–2026)**, **GT3 & Nürburgring 24h / Nordschleife / Spa 24h / Bathurst 12h**, **WEC Hypercar / Le Mans (2023–2026)**, **WRC Rally1 (2020–2026)**, **Open-Wheel / Formula E Gen3 Evo**.
- **High-performing Aura & Hype hooks**: Cold-blooded driver IQ & iconic radio flex (`"Yeah, it's on purpose"`), fearless overtakes (Max Imola Tamburello outside, Piastri Baku divebomb, Kevin Estre Grello Nürburgring traffic slicing, Pedro Acosta 19yo overtaking Marc Márquez), raw exhaust/sound drops (Cadillac EV-to-V8 pit exit, GT3 night flames), physics-defying saves (64° MotoGP elbow saves, Halo/Rally1 miracles), and crisp 3D pillar comparisons (0–100, top speed, power-to-weight, pit stops, braking G-force, circuit lengths).
- **Style Mix Baseline (Updated 2026-11-30)**: ~45–50% High-Energy Driver Aura / Hype Edits (`storytelling_tribute`), ~20% 3D Pillar Comparisons (`3d_pillar_comparison`), ~15–20% High-Adrenaline Survival/Insane Saves (`survival_micro_doc`), ~15% Badass Tech/Sound/Aura Facts (`motorsport_ranking_facts`).

## Learned Preferences (Auto-Updated)

- [2026-11-28 · `open-wheel-price-3d` · video/approved] Owner loves pure minimalist 3D studio frames with zero HTML title overlays, real .glb vehicles, official series logos, and smooth C2 camera overtaking.
- [2026-11-29 · `max-verstappen-brazil-2024` · video/approved] Owner prefers unbroken emotional broadcast takes with smooth sidechain-ducked team radio/commentary and zero boxed subtitle stickers.
- [2026-11-29 · `marc-marquez-farewell-2026` · video/approved] Owner confirmed <=60s cap (59.4s v2), top:258px watermark inside Universal Safe Zone, surgical 50:50 split-screen at emotional climax, and strictly ZERO emojis in video titles.
- [2026-11-29 · `calendar-2026-12` · calendar/revised] Prioritize modern crisp-HD era (2020-2026) major racing events first: F1, MotoGP, GT3, Nurburgring 24h/Nordschleife, WEC Hypercar, modern WRC. Avoid vintage 1970s-2000s footage in main calendar unless owner explicitly requests a throwback.
- [2026-11-29 · `calendar-2026-12` · calendar/approved] Always cover full calendar month (28-31 days incl. Day 31 NYE specials); run autonomous script->edit without extra script-approval pause; auto-swap dates on footage/3D blockers to guarantee a finished video every evening at full quality.
- [2026-11-30 · `hamilton-silverstone-2024-945-days-drought` · video/revised] Storytelling Shorts MUST open with a 0-3.5s Cold-Open Flash-Forward hook + open curiosity loop, run tight ~45-50s with escalating drama beats every 5-7s (zero slow drifting intros), and use ONE continuous unbroken Cinematic/Orchestral instrumental segment with gentle 500ms volume envelope ramps (ZERO mid-song splices, ZERO wobbly sidechaincompress pumping, 250ms fades on spoken radio clips).
- [2026-11-30 · `hamilton-silverstone-2024-945-days-drought` · publish/approved] PRIMARY CREATIVE DIRECTION SHIFT (2026-11-30): Pivot away from slow emotional tearjerker documentaries toward HIGH-ENERGY, BADASS, EXCITING MUSIC-DRIVEN EDITS showcasing Driver Aura, cold-blooded confidence, ruthless overtakes, exhaust/engine hype, bass-drop beat cuts, and high replayability (แนวเฟี้ยวๆ ตื่นเต้นๆ เน้นเพลง โชว์ Aura ความเฟี้ยวของนักขับ) — snappy ~25-45s adrenaline pacing!
- [2026-12-01 · `studio-operations` · calendar/approved] QUOTA-SAFE PLAN DEFERRAL (2026-11-30): Switch backup model pool (Gemini <-> Claude Opus 5.5) first; if ALL pools hit quota limit, NEVER drop the episode or rush low quality — run `node scripts/studio-queue.mjs shift-schedule <targetDate> --days 1 --reason "AI quota limit reached"` to defer all remaining unpublished slots +1 day (leaving published slots untouched) until quota resets. Missing a daily streak is 100% acceptable.
- [2026-12-02 · `zero-to-100-formula-e-vs-f1-3d` · video/revised] 3D PILLAR COMPARISON POLISH (2026-12-02): Show a clean minimal metric title (e.g. 0-100 KM/H) centered below watermark at top:314px, display ALL pillar counters cleanly during the finale wide pullback, and enforce silky-smooth zero-stutter C2 camera/riser transitions into the #1 finale pillar.
- [2026-12-02 · `studio-operations` · calendar/approved] ROLLING D-2 REVIEW BUFFER (2026-12-02): Always keep 2 upcoming days (D+1 and D+2) produced and ready_for_review via next-buffer --ahead 2 so a missed review evening never breaks the schedule.
- [2026-12-02 · `office-dashboard` · general/revised] DASHBOARD UI TASTE (2026-12-02): Owner prefers ultra-clean, uncluttered realistic 3D motorsport studio UI (Three.js PBR + real .glb cars) over pixel art or cluttered overlapping HUD boxes.
