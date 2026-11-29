# Technical Architecture Specification — Ackermann GARAGE 3-Agent Studio

> **Version**: 1.0  
> **Date**: 2026-11-29  
> **Intent Reference**: [ackermann-3-agent-studio.md](../intent/ackermann-3-agent-studio.md)  
> **Workspace Rules**: [AGENTS.md](../../AGENTS.md)

---

## 1. System Overview

The **Ackermann 3-Agent Studio** separates motorsport short-form production into **three strictly scoped roles** coordinated through deterministic, file-backed contracts on disk (`Briefs/`, `Memory/`, `Exports/`).

```mermaid
flowchart TD
    Owner["Owner (Antigravity Chat · Phase 2: LINE/Telegram)"]
    Cron["Antigravity Daily Automation (19:30 Asia/Bangkok · Rolling D-1)"]

    subgraph Studio["Ackermann Studio Plugin (.agents/plugins/ackermann-studio/)"]
        Sec["Agent 1: Personal Secretary (Main Session · ackermann-secretary skill)"]
        Strat["Agent 2: Content & Script Strategist (Subagent · ackermann-strategist)"]
        Edit["Agent 3: Video Editor & Producer (Subagent · ackermann-editor)"]
    end

    subgraph Contracts["File-Backed Contracts (Phase-2 Ready)"]
        Cal["Briefs/calendar-YYYY-MM.json & .md"]
        Script["Briefs/YYYY-MM-DD_slug/script.md & job.json"]
        Mem["Memory/creator-preferences.md & feedback-log.jsonl"]
        Exp["Exports/YYYY-MM-DD_slug/ (MP4 + Cover + Caption + QA)"]
    end

    MCP["ackermann-publisher MCP (YouTube Scheduled 18:30+07:00 · TikTok Drafts)"]

    Owner <-->|"1. Request / Approve 30-Day Plan / Review & Confirm"| Sec
    Cron -->|"Every 19:30 BKK: Produce D+1"| Sec
    Sec -->|"Delegate Calendar & Script"| Strat
    Strat -->|"Read Taste"| Mem
    Strat -->|"Write Plan & Scripts"| Cal
    Strat -->|"Write Scene Brief"| Script
    Sec -->|"Delegate D+1 Production"| Edit
    Edit -->|"Read Brief & Taste"| Script
    Edit -->|"Read Taste"| Mem
    Edit -->|"Render 60fps + QA + Publish Kit"| Exp
    Sec -->|"Log Feedback & Approvals"| Mem
    Sec -->|"ONLY after explicit Owner 'ยืนยัน'"| MCP
```

---

## 2. Separation of Duties & Permission Matrix

| Agent | Role & Implementation | Reads | Writes | External / MCP Tools | Prohibited Actions |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Agent 1: Personal Secretary** | Main conversation coordinator via `ackermann-secretary` skill | `AGENTS.md`, `Memory/`, `Briefs/`, `Exports/` | `Memory/*`, `Briefs/calendar-*.json` (status updates), `job.json` | `ackermann-publisher` MCP (**exclusive owner**), `invoke_subagent`, `send_message` | Never edits raw video frames directly (delegates to Editor); never publishes without explicit owner `"ยืนยัน"` |
| **Agent 2: Content & Script Strategist** | Custom subagent (`agents/ackermann-strategist.md`) | `AGENTS.md`, `Memory/creator-preferences.md`, `Exports/` (avoid duplicates), `References/` | `Briefs/calendar-YYYY-MM.json`, `Briefs/calendar-YYYY-MM.md`, `Briefs/YYYY-MM-DD_<slug>/script.md`, `job.json` | Web search for accurate motorsport dates/stats/footage leads | **NO MCP publish access**; no FFmpeg/HyperFrames rendering; no emojis in Video Titles |
| **Agent 3: Video Editor & Producer** | Custom subagent (`agents/ackermann-editor.md`) | `AGENTS.md`, `ackermann-publish-kit/SKILL.md`, `Briefs/YYYY-MM-DD_<slug>/script.md`, `Memory/creator-preferences.md` | `Raw Footages/`, `hyperframes/`, `remotion/`, `Exports/YYYY-MM-DD_<slug>/`, `job.json` | Local CLI only (`yt-dlp`, `ffmpeg`, `ffprobe`, `python`, `hyperframes`, `node`, `npx`) | **ZERO MCP publish access**; cannot approve scripts; cannot overwrite prior `-vX` exports |

---

## 3. Packaging in Antigravity

All three agents and their operational runbooks live in a single workspace-scoped Antigravity plugin committed to Git:

```text
F:\AI\ackermann-creator\.agents\plugins\ackermann-studio\
├── plugin.json                            # Valid Antigravity plugin manifest
├── README.md                              # Operator guide
├── agents/
│   ├── ackermann-strategist.md            # Persistent subagent persona (Agent 2)
│   └── ackermann-editor.md                # Persistent subagent persona (Agent 3)
├── skills/
│   ├── ackermann-secretary/SKILL.md       # Agent 1 Coordinator + Gatekeeper + Taste Learner + Publisher
│   ├── ackermann-30day-planner/SKILL.md   # 30-day calendar & rolling weekly script expansion runbook
│   └── ackermann-daily-producer/SKILL.md  # Rolling D-1 automated daily production runbook
└── rules/
    └── AGENTS.md                          # Always-on routing trigger for Secretary mode
```

Plus a lightweight workspace CLI helper **`scripts/studio-queue.mjs`** (pure Node.js, zero external deps) so Secretary, Strategist, Editor, the 19:30 automation, and a future LINE/Telegram bot all read/update queue status, find tomorrow's `D+1` job, validate no-emoji titles, and append feedback entries atomically with zero JSON corruption!

---

## 4. Disk Contract Schemas (Phase-2 LINE/Telegram Ready)

### 4.1 30-Day Master Calendar (`Briefs/calendar-YYYY-MM.json` + `.md`)
- `Briefs/calendar-YYYY-MM.md` is the **owner-friendly scannable view** (30 rows in one clean table: Day, Publish Date, Style, Clean No-Emoji Title, Hook, 3-Act Summary, Status).
- `Briefs/calendar-YYYY-MM.json` is the **machine-readable source of truth**:

```json
{
  "calendarId": "2026-12",
  "timezone": "Asia/Bangkok",
  "defaultPublishTime": "18:30:00+07:00",
  "dailyEditTriggerTime": "19:30",
  "status": "pending_owner_approval",
  "createdAt": "2026-11-29T19:15:00+07:00",
  "updatedAt": "2026-11-29T19:15:00+07:00",
  "items": [
    {
      "day": 1,
      "publishDate": "2026-12-01",
      "publishAt": "2026-12-01T18:30:00+07:00",
      "slug": "senna-donington-1993-lap-of-gods",
      "folderName": "2026-12-01_senna-donington-1993-lap-of-gods",
      "style": "storytelling_tribute",
      "series": "F1",
      "title": "รอบแรกที่ฝนตกหนักสุด แต่ Senna แซง 4 คันรวดในตำนาน 1993",
      "hook": "ออกสตาร์ทอันดับ 5 กลางพายุฝน — จบรอบแรกนำโด่งแบบทั้งสนามช็อก",
      "threeActSummary": {
        "act1": "พายุฝนถล่ม Donington 1993 รถ McLaren เสียเปรียบ Williams ทุกด้าน หล่นไป P5",
        "act2": "Senna อ่านไลน์ฝนระดับเทพ แซง Schumacher, Wendlinger, Hill, Prost 4 คันภายในรอบเดียว",
        "act3": "Lap of the Gods — บทพิสูจน์ว่าพรสวรรค์เอาชนะรถที่แรงกว่าได้"
      },
      "status": "planned",
      "currentVersion": null,
      "youtubeVideoId": null,
      "tiktokPublishId": null,
      "notes": ""
    }
  ]
}
```

**Lifecycle Status Enum (`items[].status`)**:
`planned` → `calendar_approved` → `scripted` → `producing` → `ready_for_review` → `revision_requested` → `approved_to_publish` → `published` (or `blocked_needs_owner` if footage/render fails).

### 4.2 Daily Production Brief (`Briefs/YYYY-MM-DD_<slug>/script.md` + `job.json`)
- Expanded by **Agent 2 (Strategist)** either in rolling 7-day batches or right before D-1 editing if still `calendar_approved`.
- Contains: exact verified facts, Act 1/2/3 timestamped beat sheet (`≤ 59.5s` total), footage search queries / verified source URLs, music mood/BPM/key suggestion, bilingual spoken/sign lines (if any), **strictly no-emoji YouTube Title (`≤ 70` chars)**, Thai storytelling Caption + 8–12 `#Hashtags` (`#AckermannGarage`), Pinned Comment, and 9:16/4:5 Cover headline brief.

### 4.3 Taste & Feedback Memory (`Memory/creator-preferences.md` + `Memory/feedback-log.jsonl`)
- **`Memory/creator-preferences.md`**: Curated living summary of what the owner loves, dislikes, preferred pacing, music vibe, typography tweaks, favorite series/drivers, and recurring revision notes — seeded immediately from our proven `open-wheel-price-3d-v2`, `max-verstappen-brazil-2024-v2`, and `marc-marquez-farewell-2026-v2` benchmarks!
- **`Memory/feedback-log.jsonl`**: Append-only structured event log (`timestamp`, `date`, `slug`, `stage` [`calendar`|`script`|`video`|`cover`|`publish`], `action` [`approved`|`revised`|`swapped`|`rejected`], `feedback`, `extractedPreference`) updated automatically by `scripts/studio-queue.mjs log-feedback` whenever the owner gives feedback.

---

## 5. Rolling D-1 Automation & Prime-Time Publishing Flow

### 5.1 Daily Operating Rhythm (Asia/Bangkok, UTC+7)
- **18:30 (Day D)**: Yesterday's confirmed video goes live on YouTube Shorts (`Scheduled` at peak-minus-30m window to catch the 19:00–21:00 Thailand Golden Hour).
- **19:30 (Day D)** (inside owner's active PC window `19:00–00:00+`):
  - Antigravity Scheduled Automation **`Ackermann Daily D-1 Video Producer`** (`ackermann-daily-d1-producer`, cron `CRON_TZ=Asia/Bangkok 30 19 * * *`) starts a fresh conversation.
  - Runs `node scripts/studio-queue.mjs next-d1` to locate tomorrow's (`D+1`) approved slot.
  - **Idempotent guard**: If `D+1` is already `ready_for_review` or `published`, reports status cleanly and exits without wasting GPU time.
  - **Missing approval guard**: If `D+1` is still `planned` (calendar not yet approved) or no calendar covers `D+1`, pauses and notifies the owner — never guesses unapproved topics.
  - Otherwise:
    1. If `Briefs/<D+1>/script.md` does not exist yet, invokes **Agent 2 (`ackermann-strategist`)** to write the scene-by-scene script.
    2. Invokes **Agent 3 (`ackermann-editor`)** to produce `Exports/<D+1>/<slug>-v1.mp4`, Safe-Zone QA composite snapshots, `cover.png`, and `caption.md`.
    3. Marks slot `ready_for_review` and presents the review summary (video path, duration, loudness, Safe-Zone QA images, 9:16 + 4:5 cover preview, no-emoji Title, Caption) and **STOPS** — waiting for owner inspection.
- **Evening Review (Owner between 19:45–00:00+)**:
  - Owner inspects MP4/Cover/QA.
  - If revision requested → Secretary logs preference to `Memory/` + dispatches **Agent 3** for `-v2` (never overwrites `-v1`).
  - If owner replies **“ยืนยัน”** (or “อนุมัติ / อัปโหลดเลย”) → Secretary logs approval to `Memory/` and executes **1-step Auto-Publish**:
    1. Calls `publish_youtube_short` (`dry_run=true` → validates compliance & no-emoji rule → `dry_run=false` with `confirm_token`, `privacy_status="private"`, `publish_at="<D+1>T18:30:00+07:00"` — or `privacy_status="public"` if publishing same day and audited). *Transparency note: while `YOUTUBE_APP_AUDITED=false`, YouTube API keeps uploads in Private Studio state with full metadata + schedule timestamp until Google API audit is approved.*
    2. Calls `upload_tiktok_draft` (`dry_run=true` → `dry_run=false` with `confirm_token`) when TikTok Production app review is active; if Sandbox/pending error returns, reports gracefully without failing the YouTube upload.
    3. Marks `D+1` as `published` in `Briefs/calendar-YYYY-MM.json` and returns links + ready-to-paste IG/FB Reels caption.

### 5.2 Unattended Safety Boundary
The Antigravity scheduled automation sidecar (`~/.gemini/config/sidecars/ackermann-daily-d1-producer/sidecar.json`) intentionally **omits all `mcp(ackermann-publisher/*)` grants** so that unattended background runs are technically incapable of publishing to YouTube or TikTok.

---

## 6. Phase 2 Extension Point — LINE / Telegram Bot Bridge

Because all state lives in plain JSON/Markdown files (`Briefs/`, `Memory/`, `Exports/`) and CLI commands (`scripts/studio-queue.mjs`):
1. A future lightweight Node.js webhook service (Telegram Bot API or LINE Messaging API) only needs to:
   - Watch `Briefs/calendar-*.json` for `ready_for_review` transitions → push cover PNG + summary + MP4 link to the owner's phone with inline buttons **`[✅ ยืนยันอัปโหลด]`** / **`[✏️ สั่งแก้]`**.
   - Forward owner text/button replies into an Antigravity CLI/SDK session invoking the exact same `ackermann-secretary` skill!
2. Zero agent prompts, zero folder paths, and zero `mcp-publisher` code will need refactoring when Phase 2 is added.
