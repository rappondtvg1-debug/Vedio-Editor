# Statement of Intent — Ackermann GARAGE 3-Agent Studio

> **Status**: Confirmed by Owner (`2026-11-29`)  
> **Workspace**: `F:\AI\ackermann-creator`  
> **Channel**: Ackermann GARAGE (`@ackermannthailand`)

---

## Confirmed Intent

- **Outcome**: Build a 3-Agent motorsport short-form production studio inside Antigravity:
  1. **Agent 1 — Personal Secretary (`ackermann-secretary`)**: Single human-facing coordinator that talks directly to the owner, tracks the 30-day calendar and job queue, enforces human review gates, logs taste/feedback into persistent memory, and holds exclusive authority to execute `ackermann-publisher` MCP uploads.
  2. **Agent 2 — Content & Script Strategist (`ackermann-strategist`)**: Plans a full **30-day daily content calendar** ahead of time (1 video/day, Day 1–30) mixing Ackermann GARAGE benchmark styles, then expands detailed scene-by-scene production scripts on a rolling weekly/daily cadence while continuously adapting to the owner's taste profile.
  3. **Agent 3 — Video Editor & Producer (`ackermann-editor`)**: Runs automatically every evening (**Rolling D-1**: editing today to publish tomorrow) to download source footage/music, generate Whisper GPU subtitles, build 60fps HyperFrames/Remotion edits, pass Universal Safe-Zone QA + 9:16/4:5 Cover + Caption Publish Kit under `AGENTS.md`, and hand the finished package back to the Secretary for owner inspection.
- **User**: The solo owner/producer of **Ackermann GARAGE**, operating primarily via Antigravity on this Windows 11 workstation (RTX 3070 Ti), with a planned Phase 2 remote interface via LINE or Telegram.
- **Why Now**: To sustain a consistent **daily upload cadence (1 Short/day for 30 days)** without manually micromanaging ideation, scripting, footage sourcing, editing, QA, and scheduling every single day — while having the studio learn the owner's taste over time.
- **Success Criteria**:
  1. Strategist delivers a scannable **30-day master calendar** (`Day 1–30` with no-emoji Title, style, hook, and 3-act outline) in one view for owner approval, then expands detailed per-day scripts (`Briefs/YYYY-MM-DD_<slug>/script.md`).
  2. Every evening at **19:30 Asia/Bangkok** (inside the owner's active PC window `19:00–00:00+`), the automated Rolling D-1 producer builds **tomorrow's (`D+1`)** video and Publish Kit and pauses cleanly for owner inspection and optional revision (`v2`, `v3`).
  3. When the owner replies **"ยืนยัน" (Confirm)**, the Secretary immediately runs the MCP upload workflow to schedule **YouTube Shorts for tomorrow at 18:30 Asia/Bangkok** (Thailand prime-time sweet spot — 30 min ahead of 19:00–21:00 peak) and push to **TikTok Drafts Inbox** (when TikTok Production review is approved), while logging the owner's approval/feedback to `Memory/`.
- **Binding Constraints**:
  - Host PC active window is **19:00–00:00+ (Asia/Bangkok)**; automated daily editing must fire inside this window and respect `--workers 3` (8 GB VRAM cap).
  - **Zero unauthorized publishing**: Neither Strategist nor Editor nor the unattended 19:30 automation may ever call `ackermann-publisher` MCP upload tools directly. Only the interactive Secretary may publish after explicit owner `"ยืนยัน"`.
  - **Full `AGENTS.md` compliance**: Every deliverable strictly obeys `≤ 60.0s` (`≤ 59.5s` target), `1080×1920 @ 60fps` CRF 16, `-14 LUFS`, `Ackermann GARAGE` watermark at `top: 258px`, Universal Safe Zone overlay QA, **ZERO emojis in video titles**, and full Publish Kit (`Exports/YYYY-MM-DD_<slug>/`).
  - **Future-ready file contracts**: Calendar, per-day briefs, job states, and preference memory live in structured JSON/Markdown files on disk so a Phase 2 LINE/Telegram bot can plug into the exact same queue without rewriting the agents.
- **Out of Scope (Phase 1)**:
  - Building a live LINE or Telegram webhook bot server (architecture is Phase-2 ready, not deployed yet).
  - Automated direct publishing to Instagram Reels or Facebook Reels (Phase 1 prepares ready-to-paste `Exports/YYYY-MM-DD_<slug>/` files instead).
