# Ackermann GARAGE 3-Agent Studio Plugin

Workspace-scoped Antigravity plugin implementing the **Ackermann GARAGE 3-Agent Studio** architecture:

1. **Agent 1 — Personal Secretary (`skills/ackermann-secretary`)**: Main-session coordinator that interacts with the owner, manages the 30-day calendar and `Briefs/` queue, learns owner preferences into `Memory/`, enforces review gates, and holds exclusive authority to invoke `ackermann-publisher` MCP upon explicit `"ยืนยัน"`.
2. **Agent 2 — Content & Script Strategist (`agents/ackermann-strategist.md`)**: Plans 30-day daily calendars (Day 1–30) and expands rolling scene-by-scene scripts with zero-emoji titles, Thai storytelling captions, and real motorsport research.
3. **Agent 3 — Video Editor & Producer (`agents/ackermann-editor.md`)**: Produces 60fps HyperFrames/Remotion vertical Shorts (`≤ 59.5s`), Whisper GPU subtitles, Universal Safe-Zone QA composites, and 9:16 + 4:5 Publish Kits under `Exports/YYYY-MM-DD_<slug>/`.

## Quick Commands (Talk to Your Secretary)
- `"เลขา วางแผน 30 วันให้หน่อย"` → Triggers `ackermann-30day-planner` + `ackermann-strategist`
- `"เลขา อนุมัติแผน 30 วันนี้"` → Approves calendar & prepares Week 1 detailed scripts
- `"เลขา เช็กคิวหน่อย"` → Runs `node scripts/studio-queue.mjs status`
- `"เลขา ทำคลิปวันพรุ่งนี้"` → Triggers Rolling D-1 production (`ackermann-daily-producer` + `ackermann-editor`)
- `"ยืนยัน"` (after reviewing a finished daily video) → Logs approval to `Memory/` + schedules YouTube Short at `18:30+07:00` + sends TikTok Draft
