---
name: ackermann-daily-producer
description: Runbook for the automated Rolling D-1 daily video production pipeline (runs daily at 19:30 Asia/Bangkok inside the owner's 19:00-00:00 PC window). Selects tomorrow's (D+1) approved slot, ensures its script exists via Agent 2, produces the 60fps MP4 + Safe-Zone QA + Publish Kit via Agent 3, and pauses strictly at ready_for_review for owner inspection. Never publishes automatically.
---

# Ackermann Daily Rolling D-2 Buffer Producer Runbook

This runbook governs the **daily automated production cycle** (**Rolling D-2 — 2-Day Advance Review Buffer**, owner locked `2026-12-02`) triggered every evening at **19:30 and 21:30 Asia/Bangkok** (idempotent 2-shot safety net — if 19:30 already ran or is rendering, 21:30 exits cleanly; if the PC booted after 19:30, 21:30 catches the slot automatically) or manually when the owner tells คุณ Acker `"คุณ Acker ทำคลิปวันพรุ่งนี้"`.

## Strict Safety Invariant
> **NEVER call `ackermann-publisher` MCP tools during this runbook.** Automated daily runs MUST stop cleanly at `ready_for_review` and wait for explicit owner `"ยืนยัน"` in an interactive review turn.

## Execution Steps

### Step 1 — Resolve Next Unproduced Slot in the 2-Day Buffer (`D+1`, then `D+2`)
Run:
```powershell
node scripts/studio-queue.mjs next-buffer --ahead 2 --json
```
*(Backward-compatible `next-d1 --json` still works for single-day `D+1` inspection.)*
Inspect the returned JSON:
- **`action: "already_done"`** (BOTH `D+1` and `D+2` are already `ready_for_review`, `approved_to_publish`, or `published`): Report concisely as **คุณ Acker** that the 2-day review buffer (`D+1` & `D+2`) is already full and **STOP** without re-rendering.
- **`action: "already_in_progress"`** (a slot in `D+1..D+2` is currently `producing` from the 19:30 trigger): Report concisely and **STOP** immediately to avoid RTX 3070 Ti GPU contention.
- **`action: "needs_calendar_approval"`** (slot in `D+1..D+2` is still `planned` or no active calendar covers it): Report clearly to the owner which calendar/day needs approval and **STOP** — never invent or edit an unapproved topic.
- **`action: "produce"`**: Proceed to Step 2 with the exact `folderName`, `publishDate` (`offsetDays: 1` or `2`), `slug`, `style`, and `title`.

### Step 2 — Ensure Detailed Production Script Exists (Agent 2 — Autonomous Once Calendar Approved)
Check if `Briefs/<folderName>/script.md` exists:
- Per owner preference, once the monthly calendar is approved, **do NOT pause for script approval** — proceed directly to production so the owner reviews the finished MP4 + Cover in a single evening stop.
- If `script.md` is missing (status is `calendar_approved`):
  - Register a write-enabled subagent `ackermann-strategist-worker` via `define_subagent(Name: "ackermann-strategist-worker", EnableWriteTools: true, EnableMCPTools: false, EnableSubagentTools: false)` using the instructions from `.agents/plugins/ackermann-studio/agents/ackermann-strategist.md` (note: built-in plugin `agents/*.md` personas are read-only, so always use `define_subagent` with `EnableWriteTools: true, EnableMCPTools: false`!).
  - Invoke `ackermann-strategist-worker` to read `Memory/creator-preferences.md` + `Briefs/calendar-<id>.json` and generate `Briefs/<folderName>/script.md` with verified motorsport facts, 3-act timestamped beats (`≤ 58s`), footage/audio search leads, no-emoji Title, Caption, Hashtags, and Cover headline brief.
  - Mark status `scripted`:
    ```powershell
    node scripts/studio-queue.mjs set-status "<folderName>" scripted
    ```

### Step 3 — Produce 60fps Video + Safe-Zone QA + Publish Kit (Agent 3 + Auto-Swap Fallback)
1. Mark status `producing`:
   ```powershell
   node scripts/studio-queue.mjs set-status "<folderName>" producing
   ```
2. Register & invoke a **write-enabled, MCP-disabled** editor subagent **`ackermann-editor-worker`** via `define_subagent(Name: "ackermann-editor-worker", EnableWriteTools: true, EnableMCPTools: false, EnableSubagentTools: false)` using the prompt from `.agents/plugins/ackermann-studio/agents/ackermann-editor.md` (NEVER invoke the read-only plugin `ackermann-editor` persona directly since it lacks shell/write tools!). Pass:
   - Assigned brief path: `F:\AI\ackermann-creator\Briefs\<folderName>\script.md`
   - Preferences path: `F:\AI\ackermann-creator\Memory\creator-preferences.md`
   - Hard constraints: `AGENTS.md` (≤ 59.5s, 60fps CRF 16, `--workers 3`, `$env:PRODUCER_PLAYER_READY_TIMEOUT_MS = "120000"`, `-14 LUFS`, `Ackermann GARAGE` watermark at `top: 258px`, mandatory `universal-safe-zone-1080x1920.png` overlay QA, 9:16 + 4:5 Cover PNG, no-emoji Title in `caption.md`).
3. **AUTO-SWAP FALLBACK (Owner Approved 2026-11-29)**:
   - If Agent 3 hits an unrecoverable source footage or free `.glb` 3D-model blocker on `<targetDate>`, do **NOT** compromise visual quality with ugly placeholders AND do **NOT** leave the evening empty!
   - Pick the next approved future day in the same calendar whose assets are cleanly obtainable, execute:
     ```powershell
     node scripts/studio-queue.mjs swap-dates "<targetDate>" "<nextReadyDate>" --reason "<exact asset blocker>"
     ```
   - Ensure the newly promoted slot has `script.md`, run Agent 3 to produce it cleanly at full `AGENTS.md` quality, and clearly report the automatic date swap in the Owner Review Summary (try at most 2 swaps before falling back to `blocked_needs_owner`).
4. **QUOTA-SAFE PLAN DEFERRAL (Owner Locked `2026-11-30`)**:
   - If the active model hits quota/capacity limits mid-production, switch to the backup model pool first (e.g. Gemini ↔ Claude Opus 5.5) and resume cleanly.
   - If **ALL** available model pools hit quota limit and tomorrow's (`D+1`) episode cannot finish at full `AGENTS.md` quality, **NEVER skip/drop the episode or rush a low-quality cut**:
     ```powershell
     node scripts/studio-queue.mjs shift-schedule "<targetDate>" --days 1 --reason "AI quota limit reached"
     ```
   - This safely shifts every remaining unpublished slot `+1 day` (renaming `Briefs/` & `Exports/` folders atomically and leaving all `published` slots untouched) and resets any stuck `producing` slot back to `scripted`/`calendar_approved`. Report the `+1 day` deferral clearly to the owner — missing a daily streak is 100% acceptable.

### Step 4 — Final Verification & Pause for Owner Review
1. Confirm files exist in `Exports/<folderName>/`:
   - `<slug>-v1.mp4` (`≤ 60.0s`, `1080×1920 @ 60fps`)
   - `<slug>-v1-cover.png` (`1080×1920`, center `4:5` verified)
   - `<slug>-v1-caption.md` (no-emoji Title verified)
2. Mark slot `ready_for_review`:
   ```powershell
   node scripts/studio-queue.mjs set-status "<folderName>" ready_for_review --version v1
   ```
3. Present a crisp Thai Owner Review Summary containing clickable links to the MP4, Cover, Safe-Zone QA composite(s), and Caption, noting tomorrow's target slot (`<publishDate> 18:30 น.`), and explicitly wait for the owner to inspect and reply **“ยืนยัน”** or request edits.
