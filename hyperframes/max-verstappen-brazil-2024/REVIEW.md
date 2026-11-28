# Visual & Technical Review — Max Verstappen Brazil GP 2024 Edit (`max-verstappen-brazil-2024`)

## Reference Style Alignment (`was-this-the-best-race-of-verstappen`)
- **Kinetic Typography**: ALL-CAPS geometric `Montserrat` ExtraBold/Black on top with AE signature color-glow highlights (`#6ea8ff` electric blue, `#ff4d63` crimson red, `#fff36b` neon yellow) appearing word-by-word synced to verified Whisper commentary timestamps, paired with slightly smaller `Kanit SemiBold` Thai translation directly below.
- **PiP Zoom-Expand Transition (`18.305s → 20.885s`)**: Floating inset window of Max's RB20 charging head-on through Interlagos rain spray expands exponentially over his tense cockpit helmet right onto the **+15.4 dB** orchestral drop of *Ludovico Einaudi – Experience (Epic Version)* (`92.5 BPM`).
- **B&W CRT Scanline Helmet Impact Flash (`28.340s → 29.100s`)**: High-contrast monochrome close-up of Max's staring `Red Bull / ORACLE / EA SPORTS` helmet with CRT scanlines and bloom recoil synced to the strong `0.78` percussion hit right before taking the P1 lead.
- **Brand Watermark**: Transparent `Ackermann GARAGE` brush logo (`watermark-white.png` with drop-shadow) centered at bottom (`bottom: 92px`).

## Source Transparency Note
- The exact pit-radio quote *"What position are we?" / "Seventeen."* is exclusive to **Netflix Drive to Survive (Season 7, Episode 10)** and unavailable on public YouTube. All footage and audio in this edit use 100% authentic official FORMULA 1 `1080p @ 60fps` broadcast footage (Q2 Red Flag commentary, Max's real Q2 crash radio, Max jumping out furiously in the pit garage, `"dropping down to 17th"`, rainy P17→P1 overtakes, victory call, and `"Simply lovely / Never give up"` radio).

## QA Passes & Fixes
- **Pass 1 (`max-snap-v1` + `hyperframes check --json`)**:
  - Caught `media_missing_id` error on `<video>` tags (would have frozen video during render) — fixed by adding unique `id="vid-01"`..`id="vid-16"` to all 16 clips (also cleared all 16 `studio_missing_editable_id` warnings).
  - Caught `outside_safe_zone` warning on right edge — constrained `#caption-stage` cleanly inside `128px–884px` X (`top: 57%` Y so Max's helmet visor stays unobstructed on close-up celebration shots).
  - Centered the RB20 car vertically inside `#shot-pip` (`scale: 0.62, y: 120 → scale: 1.12, y: 0`) so the car sits dead-center inside the floating inset card.
  - Added explicit balanced line breaks (`br: true`) to prevent orphan single-word wraps (`VERSTAPPEN / OUT IN Q2`, `HE FINISHED P12 / +5 GRID PENALTY`, `VERSTAPPEN / WINS BRAZIL`) and added a soft invisible radial dark aura + brightened blue/red core ink for crisp readability.
- **Pass 2 (`max-snap-v2` + final render verification)**: `hyperframes check --json` passed with `0` errors; verified PiP framing, B&W scanline flash, and full 60fps rendered MP4 output (`max-verstappen-brazil-2024-v1.mp4`).
- **V2 Storytelling Overhaul (`max-verstappen-brazil-2024-v2.mp4`, `52.80s`)**:
  - **Root-cause fix for `v1` feedback** (choppy audio stutter, fragmented 16-shot cutting, unclear story):
    1. Replaced 13 choppy voice snippets + hard step-function `if(between(...))` gain expression with **6 long, unbroken real FORMULA 1 broadcast takes** (`48.10s–66.55s` Q2 Red Flag & Pit Garage fury, `68.70s–75.35s` Max face interview *"but we'll have a look"*, `82.50s–86.90s` dropping to P17, `122.15s–129.35s` Lap 1 P17 onboard rain charge, `432.85s–444.10s` victory hill climb & chequered flag call, `461.45s–465.85s` *"Simply lovely. Never give up."*).
    2. Replaced abrupt music gain jumps with smooth studio **`sidechaincompress`** (`attack=140ms, release=480ms, ratio=3.0`) over *Ludovico Einaudi – Experience (Epic Version)* (`19.30s → 72.10s`, +15.4 dB orchestral drop landing cleanly at `t = 29.585s`), achieving `-13.4 LUFS`, `-1.2 dBTP`, and `0` clipping with zero stuttering.
    3. Reduced 16 rapid cuts down to **6 cohesive storytelling chapters** (holding 4.6–12.1s per unbroken take, skipping the 1.1s red F1 replay wipe cleanly, and selecting 100% center-framed shots so no cars crop off the edges), while keeping the two signature Reference FX (`PiP Zoom-Expand` into the drop + `B&W CRT Scanline Helmet Flash`) and calm 3–6s bilingual Ref Glow typography.
- **Audio note**: Loudness (`~ -13.4 LUFS`, `-1.2 dBTP` true peak, `0` clipping samples) and speech word alignment were verified programmatically via `hyperframes audio`, `ffprobe`, and Whisper GPU — audio was measured, not listened to directly.
