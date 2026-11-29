---
name: ackermann-30day-planner
description: Runbook for creating, validating, approving, and expanding 30-day daily content calendars (Day 1-30, 1 video/day) for Ackermann GARAGE using Agent 2 (ackermann-strategist).
---

# Ackermann 30-Day Content Calendar Runbook

Use this workflow whenever creating a new monthly 30-day schedule (Days 1–30, 1 video/day) or expanding the next rolling 7-day batch of detailed production scripts.

## Phase 1 — Generate 30-Day Master Calendar
1. Read `Memory/creator-preferences.md` and list all existing folders under `Exports/` to avoid duplicate topics.
2. Determine the start date (typically tomorrow `D+1` in `Asia/Bangkok` or the 1st of the next month — 30 consecutive days, each scheduled for `18:30:00+07:00`).
3. Delegate to **Agent 2 (`ackermann-strategist`)** with explicit instructions:
   - Produce exactly **30 items** (`day: 1..30`) spanning 30 consecutive dates.
   - Mix Ackermann GARAGE benchmark styles aligned with `Memory/creator-preferences.md`:
     - `storytelling_tribute` (~45% — 13–14 videos)
     - `3d_pillar_comparison` (~20% — 6 videos)
     - `survival_micro_doc` (~20% — 6 videos)
     - `motorsport_ranking_facts` (~15% — 4–5 videos)
   - Vary pacing across each week so the audience never sees the exact same format two days in a row unless part of an intentional mini-series.
   - **ZERO EMOJIS in any `title`** (`≤ 70` chars, clean high-CTR Thai/EN motorsport wording).
   - Write BOTH:
     - `Briefs/calendar-YYYY-MM.json` (strict schema matching `docs/specs/ackermann-3-agent-studio-spec.md`)
     - `Briefs/calendar-YYYY-MM.md` (clean scannable 30-row Markdown table for the owner)
4. Validate automatically:
   ```powershell
   node scripts/studio-queue.mjs validate-calendar <calendarId>
   ```
   Fix any errors (duplicate slugs, emoji in titles, bad dates, missing fields) before presenting to the owner.
5. Present the calendar cleanly to the owner (link to `Briefs/calendar-YYYY-MM.md` + highlight breakdown by style) and wait for owner swaps/approval.

## Phase 2 — Owner Approval & Rolling Weekly Script Expansion
1. If the owner swaps or edits specific days:
   - Log the taste signal with `node scripts/studio-queue.mjs log-feedback`.
   - Update `Briefs/calendar-YYYY-MM.json` & re-render `calendar-YYYY-MM.md`.
2. When the owner approves the 30-day calendar:
   - Run `node scripts/studio-queue.mjs approve-calendar <calendarId>`.
   - Delegate to **Agent 2 (`ackermann-strategist`)** to write detailed scene-by-scene scripts (`Briefs/YYYY-MM-DD_<slug>/script.md` + `job.json`) for the **next 7 approved days** (rolling weekly buffer — keeps flexibility to inject breaking F1/MotoGP/GT race news mid-month!).
   - Mark each expanded day `scripted` via `node scripts/studio-queue.mjs set-status <folderName> scripted`.
