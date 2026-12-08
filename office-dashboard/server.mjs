#!/usr/bin/env node
/**
 * Ackermann GARAGE — Tokyo Midnight Pixel Office Monitor (backend)
 * ----------------------------------------------------------------
 * Zero-dependency Node.js ES module (no npm install). Reads REAL disk state:
 *   Briefs/calendar-*.json + Briefs/<folder>/job.json   → calendar & agent states
 *   Exports/YYYY-MM-DD_<slug>/                           → publish kits (cover/mp4/caption)
 *   Memory/feedback-log.jsonl + creator-preferences.md   → owner memory
 *   <appData>/sidecar_data/ackermann-daily-d1-producer/logs/sidecar.log → cron status
 *   <appData>/brain/<conv>/.system_generated/swarm/      → live swarm roster/board (read-only)
 *
 * 2-in-1 runtime:
 *   • Antigravity UI sidecar (has_web_ui): port from ANTIGRAVITY_SIDECAR_WEB_PORT,
 *     POST requests validated against ANTIGRAVITY_SIDECAR_UI_TOKEN (X-Sidecar-Token / ?token=)
 *     exactly like sidecar_sdk's SidecarApp; serves /preload.js from the SDK.
 *   • Standalone: http://127.0.0.1:48300 (Start-Ackermann-Office.bat).
 * Runtime costs 0% AI quota — pure file reads.
 */
import { execFile } from 'node:child_process';
import { createReadStream, existsSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const PUBLIC_DIR = join(__dirname, 'public');
const BRIEFS = join(ROOT, 'Briefs');
const EXPORTS = join(ROOT, 'Exports');
const MEMORY = join(ROOT, 'Memory');
const MODELS = join(ROOT, 'Raw Footages', '3d-models');
const HYPERFRAMES = join(ROOT, 'hyperframes');
const QUEUE_SCRIPT = join(ROOT, 'scripts', 'studio-queue.mjs');
const CMD_HISTORY_FILE = join(__dirname, '.command-history.json');
const TARGET_LABELS = {
  acker: 'คุณ Acker (Secretary & Producer)',
  apex: 'คุณ Apex (Content & Scripts)',
  nitro: 'คุณ Nitro (Lead Video Editor)',
  radar: 'คุณ Radar (Ops & Automation)',
};
const isBridgeConnected = () => Boolean(process.env.ANTIGRAVITY_LS_ADDRESS && process.env.ANTIGRAVITY_CSRF_TOKEN);

function readCommandHistory() {
  const arr = readJson(CMD_HISTORY_FILE);
  return Array.isArray(arr) ? arr : [];
}
function appendCommandHistory(entry) {
  const list = [entry, ...readCommandHistory()].slice(0, 30);
  try { writeFileSync(CMD_HISTORY_FILE, JSON.stringify(list, null, 2), 'utf-8'); } catch { /* ignore */ }
  return entry;
}
function runQueueCmd(args) {
  return new Promise((resolve) => {
    execFile(process.execPath, [QUEUE_SCRIPT, ...args], { cwd: ROOT, timeout: 60000, windowsHide: true, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      const out = String(stdout || '').trim();
      let parsed = null;
      try { parsed = JSON.parse(out); } catch { const i = out.indexOf('{'); if (i >= 0) { try { parsed = JSON.parse(out.slice(i)); } catch { /* */ } } }
      resolve({ ok: !err && (parsed ? parsed.ok !== false : true), parsed, stdout: out, stderr: String(stderr || '').trim(), error: err ? err.message : null });
    });
  });
}
const APP_DATA = process.env.ANTIGRAVITY_APP_DATA_DIR || join(homedir(), '.gemini', 'antigravity');
const CRON_LOG_DIR = join(APP_DATA, 'sidecar_data', 'ackermann-daily-d1-producer', 'logs');
const HOST = '127.0.0.1';
const PORT = Number(process.env.ANTIGRAVITY_SIDECAR_WEB_PORT || process.env.SIDECAR_PORT || process.env.PORT || 48300);
const UI_TOKEN = process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN || '';
const SSE_INTERVAL_MS = 2000;
const BKK_OFFSET_MS = 7 * 3600 * 1000;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary', '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

// ───────────────────────────── helpers ─────────────────────────────
const safeReaddir = (p) => { try { return readdirSync(p); } catch { return []; } };
const safeStat = (p) => { try { return statSync(p); } catch { return null; } };
const readText = (p) => { try { return readFileSync(p, 'utf-8'); } catch { return null; } };
const readJson = (p) => { const t = readText(p); if (t == null) return null; try { return JSON.parse(t.replace(/^\uFEFF/, '')); } catch { return null; } };
const isInside = (child, parent) => { const c = resolve(child); const p = resolve(parent); return c === p || c.startsWith(p.endsWith(sep) ? p : p + sep); };
const clip = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

function bkkParts(ms = Date.now()) {
  const d = new Date(ms + BKK_OFFSET_MS);
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  return { date, time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`, iso: `${date}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}+07:00` };
}
function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** Next wall-clock occurrence of HH:MM Asia/Bangkok. */
function countdownTo(hh, mm, now = Date.now()) {
  const { date } = bkkParts(now);
  let target = Date.parse(`${date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+07:00`);
  if (target <= now) target += 86400000;
  const s = Math.max(0, Math.round((target - now) / 1000));
  return { targetIso: bkkParts(target).iso, seconds: s, label: `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` };
}

// ───────────────────────────── calendar (Dual-Track: Main 18:30 + 100 Drivers 12:00) ─────────────────────────────
const STATUS_ORDER = ['planned', 'calendar_approved', 'scripted', 'approved', 'producing', 'in_production', 'ready_for_review', 'scheduled', 'published', 'blocked', 'skipped'];

function readCalendars() {
  return safeReaddir(BRIEFS).filter((f) => /^calendar-\d{4}-\d{2}\.json$/.test(f)).sort().map((f) => {
    const cal = readJson(join(BRIEFS, f));
    return cal && Array.isArray(cal.items) ? { file: f, ...cal } : null;
  }).filter(Boolean);
}

function read100DriversSeries() {
  const s = readJson(join(BRIEFS, 'series-100-drivers.json'));
  return s && Array.isArray(s.items) ? s : null;
}

function mapCalendarItem(it, track) {
  const job = it.folderName ? readJson(join(BRIEFS, it.folderName, 'job.json')) : null;
  const hasScript = it.folderName ? existsSync(join(BRIEFS, it.folderName, 'script.md')) : false;
  const rawStatus = job?.status || it.status || 'planned';
  const status = rawStatus === 'in_production' ? 'producing' : rawStatus;
  const dayNum = track === '100drivers' ? (it.driverDay ?? it.day) : it.day;
  return {
    track,
    publishSlotTime: track === '100drivers' ? '12:00' : '18:30',
    day: dayNum,
    driverDay: track === '100drivers' ? dayNum : null,
    driver: it.driver || null,
    overallRating: it.overallRating ?? null,
    rank: it.rank || null,
    skills: it.skills || null,
    publishDate: it.publishDate,
    publishAt: it.publishAt || (it.publishDate ? `${it.publishDate}T${track === '100drivers' ? '12:00:00+07:00' : '18:30:00+07:00'}` : null),
    slug: it.slug,
    folderName: it.folderName,
    style: it.style || (track === '100drivers' ? '100_days_100_drivers' : null),
    series: it.series || (track === '100drivers' ? '100 Days' : null),
    title: it.title,
    hook: it.hook || null,
    threeActSummary: it.threeActSummary || null,
    status,
    calendarStatus: it.status,
    jobStatus: job?.status || null,
    jobUpdatedAt: job?.updatedAt || null,
    currentVersion: job?.currentVersion ?? it.currentVersion ?? null,
    youtubeVideoId: it.youtubeVideoId || job?.youtubeVideoId || null,
    tiktokPublishId: it.tiktokPublishId || job?.tiktokPublishId || null,
    notes: it.notes || job?.notes || '',
    hasScript,
  };
}

function buildCalendar(now) {
  const cals = readCalendars();
  const today = bkkParts(now).date;
  const tomorrow = addDays(today, 1);
  const contains = (c, d) => c.items.some((i) => i.publishDate === d);
  const active = cals.find((c) => contains(c, tomorrow)) || cals.find((c) => contains(c, today)) || cals[cals.length - 1] || null;
  const items = active ? active.items.map((it) => mapCalendarItem(it, 'main')) : [];
  const raw100d = read100DriversSeries();
  const items100d = raw100d ? raw100d.items.map((it) => mapCalendarItem(it, '100drivers')) : [];
  const dualItems = [...items, ...items100d].sort((a, b) => {
    const dc = String(a.publishDate || '').localeCompare(String(b.publishDate || ''));
    if (dc !== 0) return dc;
    return a.publishSlotTime.localeCompare(b.publishSlotTime);
  });

  const counts = {};
  for (const it of items) counts[it.status] = (counts[it.status] || 0) + 1;
  const dualCounts = {};
  for (const it of dualItems) dualCounts[it.status] = (dualCounts[it.status] || 0) + 1;
  const publishedCount = items.filter((i) => i.status === 'published').length;
  const nextD1 = items.find((i) => i.publishDate === tomorrow) || null;
  const nextUnpublished = items.find((i) => i.publishDate >= tomorrow && i.status !== 'published') || items.find((i) => i.status !== 'published') || null;
  const next100d = items100d.find((i) => i.publishDate >= tomorrow && i.status !== 'published') || items100d.find((i) => i.status !== 'published') || null;

  return {
    active: active ? { calendarId: active.calendarId, file: active.file, timezone: active.timezone, status: active.status, defaultPublishTime: active.defaultPublishTime, dailyEditTriggerTime: active.dailyEditTriggerTime, updatedAt: active.updatedAt } : null,
    calendars: cals.map((c) => ({ calendarId: c.calendarId, file: c.file, items: c.items.length, status: c.status })),
    items,
    dualItems,
    series100Drivers: {
      available: Boolean(raw100d),
      seriesId: raw100d?.seriesId || '100-days-100-drivers',
      total: items100d.length,
      publishedCount: items100d.filter((i) => i.status === 'published').length,
      nextUp: next100d,
      items: items100d,
    },
    counts,
    dualCounts,
    publishedCount,
    total: items.length,
    today,
    tomorrow,
    nextD1,
    nextUnpublished,
    statusOrder: STATUS_ORDER,
  };
}

// ───────────────────────────── exports ─────────────────────────────
function parseCaption(md) {
  if (!md) return {};
  const section = (n) => {
    const re = new RegExp(`^##\\s*${n}\\.[^\\n]*\\n([\\s\\S]*?)(?=^---\\s*$|^##\\s|(?![\\s\\S]))`, 'm');
    const m = md.match(re); return m ? m[1].trim() : '';
  };
  const title = section(1).split('\n').map((l) => l.trim()).find(Boolean) || (md.match(/^#\s*Publish Kit\s*[—-]\s*(.+)$/m)?.[1] || '').trim();
  const body = section(2);
  const hashtags = (body.match(/#[\p{L}\p{N}_]+/gu) || []);
  const durationMatch = md.match(/\.mp4`?\s*\(`?([\d.]+)\s*s`?\)/);
  return { title, caption: body, pinnedComment: section(3), hashtags, durationSec: durationMatch ? Number(durationMatch[1]) : null };
}

const PROJECT_LABELS = {
  Short: 'Short',
  '100-days-100-drivers': '100 Days 100 Drivers',
};
const formatProjectLabel = (p) => PROJECT_LABELS[p] || (p ? p.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Short');

function listExportProjectSubdirs() {
  return safeReaddir(EXPORTS).filter((name) => {
    if (!/^[\w.-]+$/.test(name) || name.startsWith('.') || /^\d{4}-\d{2}-\d{2}_/.test(name)) return false;
    return Boolean(safeStat(join(EXPORTS, name))?.isDirectory());
  }).sort();
}

function buildExports(calendarItems) {
  const byFolder = new Map(calendarItems.map((i) => [i.folderName, i]));
  const kits = [];

  const scanRoot = (baseDir, subdir = null) => {
    for (const folder of safeReaddir(baseDir).filter((f) => /^\d{4}-\d{2}-\d{2}_[\w.-]+$/.test(f))) {
      const dir = join(baseDir, folder);
      if (!safeStat(dir)?.isDirectory()) continue;
      const files = safeReaddir(dir);
      const versions = new Map();
      const urlPrefix = subdir
        ? `/api/media/${encodeURIComponent(subdir)}/${encodeURIComponent(folder)}`
        : `/api/media/${encodeURIComponent(folder)}`;
      for (const f of files) {
        const m = f.match(/^(.+)-v(\d+)(-cover\.png|-caption\.md|\.mp4)$/i);
        if (!m) continue;
        const v = Number(m[2]);
        if (!versions.has(v)) versions.set(v, { version: `v${v}`, n: v, slug: m[1] });
        const e = versions.get(v);
        const kind = m[3].toLowerCase();
        const st = safeStat(join(dir, f));
        const url = `${urlPrefix}/${encodeURIComponent(f)}`;
        if (kind === '.mp4') { e.mp4 = f; e.mp4Url = url; e.mp4Bytes = st?.size || 0; e.renderedAt = st ? new Date(st.mtimeMs).toISOString() : null; }
        else if (kind === '-cover.png') { e.cover = f; e.coverUrl = url; }
        else { e.captionFile = f; e.captionUrl = url; Object.assign(e, parseCaption(readText(join(dir, f)))); }
      }
      const list = [...versions.values()].sort((a, b) => b.n - a.n);
      if (!list.length) continue;
      const cal = byFolder.get(folder);
      const date = folder.slice(0, 10);
      const project = subdir || (folder.includes('_100d-') ? '100-days-100-drivers' : 'Short');
      kits.push({
        folder,
        relativeFolder: subdir ? `${subdir}/${folder}` : folder,
        project,
        projectLabel: formatProjectLabel(project),
        projectSubdir: subdir,
        date,
        slug: folder.slice(11),
        latest: list[0].version,
        versions: list,
        track: project === '100-days-100-drivers' ? '100drivers' : (cal?.track || 'main'),
        calendarStatus: cal?.status || null,
        day: cal?.day ?? null,
        youtubeVideoId: cal?.youtubeVideoId || null,
        calendarTitle: cal?.title || null,
        extraFiles: files.filter((f) => !/-v\d+(-cover\.png|-caption\.md|\.mp4)$/i.test(f)),
      });
    }
  };

  scanRoot(EXPORTS, null);
  for (const sub of listExportProjectSubdirs()) {
    scanRoot(join(EXPORTS, sub), sub);
  }

  return kits.sort((a, b) => b.date.localeCompare(a.date) || b.folder.localeCompare(a.folder));
}

// ───────────────────────────── pre-render previews (hyperframes/*) ─────────────────────────────
function buildPreviews() {
  const list = [];
  for (const project of safeReaddir(HYPERFRAMES)) {
    if (!/^[\w.-]+$/.test(project) || project.startsWith('.')) continue;
    const dir = join(HYPERFRAMES, project);
    const dirSt = safeStat(dir);
    if (!dirSt?.isDirectory()) continue;
    const indexPath = join(dir, 'index.html');
    const draftPath = join(dir, 'preview', 'draft.mp4');
    const idxSt = safeStat(indexPath);
    const drSt = safeStat(draftPath);
    const hasLiveHtml = Boolean(idxSt?.isFile());
    const hasDraftMp4 = Boolean(drSt?.isFile());
    if (!hasLiveHtml && !hasDraftMp4) continue;

    let title = project.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    let durationSec = null;
    if (hasLiveHtml) {
      const html = readText(indexPath) || '';
      const tm = html.match(/<title>([^<]+)<\/title>/i);
      if (tm && tm[1].trim()) title = tm[1].trim();
      const dm = html.match(/data-duration=["']([\d.]+)["']/i);
      if (dm) durationSec = Number(dm[1]);
    }

    const updatedMs = Math.max(drSt?.mtimeMs || 0, idxSt?.mtimeMs || 0, dirSt.mtimeMs || 0);
    const encProj = encodeURIComponent(project);
    list.push({
      project,
      title,
      durationSec,
      hasDraftMp4,
      draftUrl: hasDraftMp4 ? `/api/preview/${encProj}/preview/draft.mp4` : null,
      draftSizeMB: hasDraftMp4 ? Number((drSt.size / (1024 * 1024)).toFixed(2)) : null,
      hasLiveHtml,
      liveUrl: hasLiveHtml ? `/api/preview/${encProj}/index.html` : null,
      updatedAt: updatedMs ? new Date(updatedMs).toISOString() : null,
      _ms: updatedMs,
    });
  }
  return list.sort((a, b) => b._ms - a._ms).map(({ _ms, ...rest }) => rest);
}

// ───────────────────────────── memory ─────────────────────────────
function buildMemory() {
  const raw = readText(join(MEMORY, 'feedback-log.jsonl')) || '';
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  const feedback = [];
  for (const l of lines.slice(-20).reverse()) { try { feedback.push(JSON.parse(l)); } catch { /* skip */ } }
  const prefsMd = readText(join(MEMORY, 'creator-preferences.md')) || '';
  const strip = (s) => s.replace(/\*\*|`|\*/g, '').replace(/\s+/g, ' ').trim();
  const identity = []; const learned = [];
  let sect = '';
  for (const line of prefsMd.split(/\r?\n/)) {
    if (/^##\s/.test(line)) sect = line.toLowerCase();
    const m = line.match(/^\s*-\s+(.+)/);
    if (!m) continue;
    if (sect.includes('learned preferences')) learned.push(strip(m[1]));
    else if (sect.includes('identity') || sect.includes('safe-zone') || sect.includes('cover')) identity.push(strip(m[1]));
  }
  return { feedbackLog: feedback, feedbackTotal: lines.length, preferences: { identity: identity.slice(0, 10).map((s) => clip(s, 260)), learned: learned.slice(-8).reverse().map((s) => clip(s, 320)) } };
}

// ───────────────────────────── cron log ─────────────────────────────
function buildCronLog(now) {
  const file = join(CRON_LOG_DIR, 'sidecar.log');
  const st = safeStat(file);
  const text = readText(file);
  if (!text) return { available: false, file };
  const lines = text.split(/\r?\n/).filter(Boolean);
  const out = { available: true, file, modifiedAt: st ? new Date(st.mtimeMs).toISOString() : null, lines: [] };
  let lastStart = null; let schedule = null; let lastTrigger = null; let lastCompleted = null; let nextRun = null; let lastConversationId = null; let lastError = null;
  for (const l of lines) {
    let m;
    if ((m = l.match(/^=== sidecar ".+" started at (\S+) ===/))) lastStart = m[1];
    if ((m = l.match(/Scheduler started for schedule: "(.+)"/))) schedule = m[1];
    if ((m = l.match(/^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}) \[schedule\] Triggering command/))) lastTrigger = `${m[1].replace(' ', 'T')}Z`;
    if ((m = l.match(/^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}) \[schedule\] Command completed/))) lastCompleted = `${m[1].replace(' ', 'T')}Z`;
    if ((m = l.match(/^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}) \[schedule\] .*(?:error|failed)/i))) lastError = { at: `${m[1].replace(' ', 'T')}Z`, line: clip(l, 240) };
    if ((m = l.match(/Next execution scheduled in .*\(at (\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}) UTC\)/))) nextRun = `${m[1].replace(' ', 'T')}Z`;
    if ((m = l.match(/"conversationId":\s*"([0-9a-f-]+)"/))) lastConversationId = m[1];
  }
  const summarize = (l) => clip(l.replace(/\[new-conversation -- [\s\S]*$/, '[new-conversation …]'), 200);
  out.lines = lines.filter((l) => /\[schedule\]|=== sidecar/.test(l)).slice(-8).map(summarize);
  const statusLine = [...lines].reverse().find((l) => /\[schedule\]/.test(l));
  out.latestStatus = statusLine ? summarize(statusLine) : null;
  Object.assign(out, { lastStart, schedule, lastTrigger, lastCompleted, lastConversationId, lastError });
  if (nextRun) {
    const nextMs = Date.parse(nextRun);
    out.nextRunUtc = nextRun; out.nextRunBkk = bkkParts(nextMs).iso; out.nextRunPassed = nextMs < now;
  }
  const sm = (schedule || '').match(/(\d{1,2})\s+([\d,]+)\s+\*\s+\*\s+\*/);
  if (sm) {
    const mins = Number(sm[1]);
    const cands = sm[2].split(',').map((h) => countdownTo(Number(h), mins, now)).sort((a, b) => a.seconds - b.seconds);
    const c = cands[0];
    out.nextCron = { ...c, label: c.targetIso.slice(11, 16), inLabel: c.label, hours: sm[2], minute: mins };
  }
  return out;
}

// ───────────────────────────── live swarm (read-only) ─────────────────────────────
let swarmCache = { at: 0, dir: null };
function findSwarmDir(now) {
  if (now - swarmCache.at < 10000) return swarmCache.dir;
  let best = null; let bestM = 0;
  const brain = join(APP_DATA, 'brain');
  for (const conv of safeReaddir(brain)) {
    const dir = join(brain, conv, '.system_generated', 'swarm');
    const st = safeStat(join(dir, 'board.jsonl'));
    if (st && st.mtimeMs > bestM && existsSync(join(dir, 'members.json'))) { best = dir; bestM = st.mtimeMs; }
  }
  swarmCache = { at: now, dir: best };
  return best;
}
function buildSwarm(now) {
  const dir = findSwarmDir(now);
  if (!dir) return { active: false, members: [], board: [] };
  const roster = readJson(join(dir, 'members.json')) || {};
  const plan = readJson(join(dir, 'plan.json'));
  const boardSt = safeStat(join(dir, 'board.jsonl'));
  const msgs = [];
  const raw = readText(join(dir, 'board.jsonl')) || '';
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  for (const l of lines.slice(-40)) { try { const m = JSON.parse(l); msgs.push({ seq: m.seq, agent: m.agent, time: m.time, text: clip(String(m.text || '').replace(/\s+/g, ' '), 260) }); } catch { /* skip */ } }
  const lastPostBy = {};
  for (const m of msgs) lastPostBy[m.agent] = m;
  const members = Object.entries(roster.members || {}).map(([name, m]) => {
    const tr = m.conversation_id ? safeStat(join(APP_DATA, 'brain', m.conversation_id, '.system_generated', 'logs', 'transcript.jsonl')) : null;
    const lastActiveMs = tr?.mtimeMs || 0;
    const fresh = lastActiveMs && now - lastActiveMs < 90 * 1000;
    const state = m.killed ? 'killed' : fresh ? 'working' : 'waiting';
    return { name, role: m.role || 'worker', model: m.model || m.applied_model || null, state, lastActive: lastActiveMs ? new Date(lastActiveMs).toISOString() : null, task: plan?.tasks?.[name] || null, lastPost: lastPostBy[name] ? { seq: lastPostBy[name].seq, text: clip(lastPostBy[name].text, 160), time: lastPostBy[name].time } : null };
  });
  const recent = boardSt && now - boardSt.mtimeMs < 6 * 3600 * 1000;
  return { active: Boolean(recent || members.some((m) => m.state === 'working')), title: roster.title || null, goal: plan?.goal || null, head: msgs.length ? msgs[msgs.length - 1].seq : 0, boardUpdatedAt: boardSt ? new Date(boardSt.mtimeMs).toISOString() : null, members, board: msgs.slice(-14).reverse() };
}

// ───────────────────────────── 4 studio agents ─────────────────────────────
function buildAgents(calendar, cron, swarm, now) {
  const items = calendar.dualItems || calendar.items || [];
  const producing = items.find((i) => i.status === 'producing' || i.status === 'in_production');
  const review = items.filter((i) => i.status === 'ready_for_review');
  const sm = (n) => swarm.members.find((m) => m.name === n);
  const iso = (ms) => (ms ? new Date(ms).toISOString() : null);
  const jobMs = (i) => (i?.jobUpdatedAt ? Date.parse(i.jobUpdatedAt) : 0);
  const fromSwarm = (name, fallbackTask) => {
    const m = sm(name);
    const freshPost = m?.lastPost && m.lastPost.time && Date.now() - Date.parse(m.lastPost.time.replace(' ', 'T') + '+07:00') < 15 * 60 * 1000;
    if (m && m.state === 'working') return { state: 'working', currentTask: (freshPost ? m.lastPost.text : m.task) || fallbackTask, lastActive: m.lastActive, swarm: { model: m.model, state: m.state } };
    return m ? { swarm: { model: m.model, state: m.state }, lastActive: m.lastActive } : {};
  };
  const nd = calendar.nextD1;

  // คุณ Acker — Secretary / Producer (coordinator)
  let acker = { id: 'acker', name: 'คุณ Acker', role: 'Secretary · Producer', state: 'idle', station: 'lounge', currentTask: 'พักจิบเอสเปรสโซ รอคำสั่งเจ้าของช่อง', lastActive: null };
  const ackSw = fromSwarm('coordinator');
  if (review.length) acker = { ...acker, state: 'review', station: 'desk', currentTask: `รอเจ้าของพิมพ์ "ยืนยัน" · ${review.map((r) => `Day ${r.day}`).join(', ')} ${clip(review[0].title, 60)}`, lastActive: iso(jobMs(review[0])) };
  else if (ackSw.state === 'working') acker = { ...acker, ...ackSw, station: 'desk' };
  else if (nd && nd.status !== 'published') acker = { ...acker, state: 'waiting', station: 'lounge', currentTask: `คิว D+1: Day ${nd.day} · ${clip(nd.title, 60)} (${nd.status})` };
  acker = { ...acker, swarm: ackSw.swarm || null, lastActive: acker.lastActive || ackSw.lastActive || null };

  // คุณ Apex — Content & Script Strategist
  let strategist = { id: 'strategist', name: 'คุณ Apex', role: 'Content · Scripts', state: 'idle', station: 'lounge', currentTask: 'คิดไอเดียคลิป Aura/Hype ใหม่ๆ ที่โซฟา', lastActive: null };
  const stSw = fromSwarm('strategist');
  const needScript = items.find((i) => i.publishDate >= calendar.tomorrow && i.status !== 'published' && !i.hasScript);
  if (stSw.state === 'working') strategist = { ...strategist, ...stSw, station: 'board' };
  else if (needScript && needScript.publishDate <= addDays(calendar.tomorrow, 2)) strategist = { ...strategist, state: 'waiting', station: 'board', currentTask: `ต้องเขียนสคริปต์ Day ${needScript.day} · ${clip(needScript.title, 50)}` };
  else { const scripted = items.filter((i) => i.hasScript).length; strategist.currentTask = `สคริปต์พร้อม ${scripted}/${items.length} วัน · ปฏิทิน ${calendar.active?.calendarId || '-'}`; }
  strategist = { ...strategist, swarm: stSw.swarm || null, lastActive: strategist.lastActive || stSw.lastActive || null };

  // คุณ Nitro — Lead Video Editor (RTX 3070 Ti rig)
  let editor = { id: 'editor', name: 'คุณ Nitro', role: 'Lead Editor · RTX 3070 Ti', state: 'idle', station: 'lounge', currentTask: 'พักสายตา · Rig เย็นฉ่ำ', lastActive: null };
  const edSw = fromSwarm('editor');
  if (producing) editor = { ...editor, state: 'rendering', station: 'rig', currentTask: `เรนเดอร์ 60fps Day ${producing.day} · ${clip(producing.title, 56)}`, lastActive: iso(jobMs(producing)) };
  else if (edSw.state === 'working') editor = { ...editor, ...edSw, state: 'working', station: 'rig' };
  else if (nd && ['scripted', 'approved'].includes(nd.status)) editor = { ...editor, state: 'waiting', station: 'lounge', currentTask: `สแตนด์บาย Day ${nd.day} · เริ่มตัด 19:30` };
  editor = { ...editor, swarm: edSw.swarm || null, lastActive: editor.lastActive || edSw.lastActive || null };

  // คุณ Radar — Ops & Automation Monitor (cron + swarm health)
  let monitor = { id: 'monitor', name: 'คุณ Radar', role: 'Ops · Cron & Swarm', state: 'waiting', station: 'board', currentTask: 'เฝ้าเรดาร์ cron 19:30 / 21:30', lastActive: cron.modifiedAt || null };
  const moSw = fromSwarm('monitor');
  if (moSw.state === 'working') monitor = { ...monitor, ...moSw };
  else if (cron.available && cron.nextCron) monitor.currentTask = `รอบถัดไป ${cron.nextCron.label} BKK (อีก ${cron.nextCron.inLabel}) · Auto-Edit D-2`;
  else if (!cron.available) { monitor.state = 'idle'; monitor.currentTask = 'ไม่พบ cron log — เปิด sidecar Daily D-1'; }
  monitor = { ...monitor, swarm: moSw.swarm || null, lastActive: monitor.lastActive || moSw.lastActive || null };

  return [acker, strategist, editor, monitor];
}

// ───────────────────────────── state ─────────────────────────────
function buildState() {
  const now = Date.now();
  const calendar = buildCalendar(now);
  const cronLog = buildCronLog(now);
  const swarm = buildSwarm(now);
  const memory = buildMemory();
  return {
    ok: true,
    serverTimeBkk: bkkParts(now).iso,
    serverTimeMs: now,
    countdownToEdit1930: countdownTo(19, 30, now),
    countdownToPublish1830: countdownTo(18, 30, now),
    calendar,
    agents: buildAgents(calendar, cronLog, swarm, now),
    exports: buildExports(calendar.dualItems || calendar.items || []),
    previews: buildPreviews(),
    feedbackLog: memory.feedbackLog,
    feedbackTotal: memory.feedbackTotal,
    preferences: memory.preferences,
    cronLog,
    swarm,
    bridgeConnected: isBridgeConnected(),
    recentCommands: readCommandHistory().slice(0, 8),
    capabilities: { shiftSchedule: (readText(QUEUE_SCRIPT) || '').includes('shift-schedule'), sidecarMode: Boolean(process.env.ANTIGRAVITY_SIDECAR_WEB_PORT), bridgeConnected: isBridgeConnected() },
  };
}

// ───────────────────────────── HTTP ─────────────────────────────
const sseClients = new Set();
let sseTimer = null;
function broadcast() {
  if (!sseClients.size) return;
  let payload;
  try { payload = `event: state\ndata: ${JSON.stringify(buildState())}\n\n`; } catch (e) { payload = `event: error\ndata: ${JSON.stringify({ error: e.message })}\n\n`; }
  for (const res of sseClients) { try { res.write(payload); } catch { sseClients.delete(res); } }
}
function ensureSseTimer() {
  if (sseClients.size && !sseTimer) sseTimer = setInterval(broadcast, SSE_INTERVAL_MS);
  if (!sseClients.size && sseTimer) { clearInterval(sseTimer); sseTimer = null; }
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

function streamFile(req, res, file, { cache = 'no-cache' } = {}) {
  const st = safeStat(file);
  if (!st || !st.isFile()) { res.writeHead(404); res.end('Not found'); return; }
  const type = MIME[extname(file).toLowerCase()] || 'application/octet-stream';
  const range = req.headers.range;
  const base = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': cache, 'Last-Modified': new Date(st.mtimeMs).toUTCString() };
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
    let start; let end;
    if (m && (m[1] || m[2])) {
      if (m[1] === '') { const suffix = Number(m[2]); start = Math.max(0, st.size - suffix); end = st.size - 1; }
      else { start = Number(m[1]); end = m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1; }
    }
    if (start === undefined || Number.isNaN(start) || Number.isNaN(end) || start > end || start >= st.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); res.end(); return;
    }
    res.writeHead(206, { ...base, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
    return;
  }
  res.writeHead(200, { ...base, 'Content-Length': st.size });
  if (req.method === 'HEAD') { res.end(); return; }
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

function serveMedia(req, res, folder, file, subdir = null) {
  let f; let n; let sub = null;
  try {
    f = decodeURIComponent(folder);
    n = decodeURIComponent(file);
    if (subdir != null) sub = decodeURIComponent(subdir);
  } catch { res.writeHead(400); res.end('Bad request'); return; }
  if (sub && (!/^[\w.-]+$/.test(sub) || sub.startsWith('.') || sub.includes('..'))) { res.writeHead(403); res.end('Forbidden'); return; }
  if (!/^\d{4}-\d{2}-\d{2}_[\w.-]+$/.test(f) || f.includes('..') || !/^[\w.-]+\.(png|jpe?g|webp|mp4|md)$/i.test(n) || n.includes('..')) { res.writeHead(403); res.end('Forbidden'); return; }
  let target = sub ? join(EXPORTS, sub, f, n) : join(EXPORTS, f, n);
  if (!sub && !existsSync(target)) {
    for (const s of listExportProjectSubdirs()) {
      const alt = join(EXPORTS, s, f, n);
      if (existsSync(alt)) { target = alt; break; }
    }
  }
  if (!isInside(target, EXPORTS)) { res.writeHead(403); res.end('Forbidden'); return; }
  let real;
  try { real = realpathSync(target); } catch { res.writeHead(404); res.end('Not found'); return; }
  let exportsReal; try { exportsReal = realpathSync(EXPORTS); } catch { exportsReal = EXPORTS; }
  if (!isInside(real, exportsReal)) { res.writeHead(403); res.end('Forbidden'); return; }
  streamFile(req, res, real, { cache: 'private, max-age=60' });
}

function servePreview(req, res, project, relPath) {
  let proj; let rel;
  try {
    proj = decodeURIComponent(project);
    rel = decodeURIComponent(relPath || 'index.html');
  } catch { res.writeHead(400); res.end('Bad request'); return; }
  if (!/^[\w.-]+$/.test(proj) || proj.startsWith('.') || proj.includes('..') || rel.includes('\0') || rel.includes('..')) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  if (!rel || rel === '/') rel = 'index.html';
  const projRoot = join(HYPERFRAMES, proj);
  if (!isInside(projRoot, HYPERFRAMES)) { res.writeHead(403); res.end('Forbidden'); return; }
  const target = normalize(join(projRoot, rel));
  if (!isInside(target, projRoot)) { res.writeHead(403); res.end('Forbidden'); return; }
  let real; let projReal; let hfReal;
  try {
    hfReal = realpathSync(HYPERFRAMES);
    projReal = realpathSync(projRoot);
    real = realpathSync(target);
  } catch { res.writeHead(404); res.end('Not found'); return; }
  if (!isInside(projReal, hfReal) || !isInside(real, projReal)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  streamFile(req, res, real, { cache: 'no-cache' });
}

function serveModel(req, res, file) {
  let n;
  try { n = decodeURIComponent(file); } catch { res.writeHead(400); res.end('Bad request'); return; }
  if (!/^[\w.-]+\.glb$/i.test(n) || n.includes('..')) { res.writeHead(403); res.end('Forbidden'); return; }
  const target = join(MODELS, n);
  if (!isInside(target, MODELS)) { res.writeHead(403); res.end('Forbidden'); return; }
  let real;
  try { real = realpathSync(target); } catch { res.writeHead(404); res.end('Not found'); return; }
  let modelsReal; try { modelsReal = realpathSync(MODELS); } catch { modelsReal = MODELS; }
  if (!isInside(real, modelsReal)) { res.writeHead(403); res.end('Forbidden'); return; }
  streamFile(req, res, real, { cache: 'public, max-age=86400' });
}

function serveStatic(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { res.writeHead(400); res.end('Bad request'); return; }
  if (rel.includes('\0')) { res.writeHead(400); res.end('Bad request'); return; }
  if (rel === '/' || rel === '') rel = '/index.html';
  const target = normalize(join(PUBLIC_DIR, rel));
  if (!isInside(target, PUBLIC_DIR) || target === PUBLIC_DIR) { res.writeHead(403); res.end('Forbidden'); return; }
  streamFile(req, res, target, { cache: /\.(ttf|woff2?|png)$/i.test(target) ? 'public, max-age=86400' : 'no-cache' });
}

let preloadJs = null;
function getPreload() {
  if (preloadJs != null) return preloadJs;
  const candidates = [join(homedir(), '.gemini', 'config', 'node_modules', 'sidecar_sdk', 'preload.js'), join(APP_DATA, 'lib', 'node_modules', 'sidecar_sdk', 'preload.js')];
  for (const c of candidates) { const t = readText(c); if (t) { preloadJs = t; return t; } }
  preloadJs = '/* standalone: no sidecar_sdk preload */ window.sidecar = window.sidecar || null;';
  return preloadJs;
}

function readBody(req, limit = 16 * 1024) {
  return new Promise((ok, fail) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > limit) { fail(new Error('payload too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', fail);
  });
}

function checkWriteAuth(req, url) {
  // Antigravity sidecar contract: X-Sidecar-Token / ?token= when a UI token is provisioned.
  if (UI_TOKEN) {
    const provided = req.headers['x-sidecar-token'] || url.searchParams.get('token');
    if (provided !== UI_TOKEN) return 'unauthorized';
  }
  // CSRF hardening for standalone mode: custom header + same-origin (simple cross-site forms can't set it).
  if (req.headers['x-ackermann-office'] !== '1') return 'missing X-Ackermann-Office header';
  const origin = req.headers.origin;
  if (origin && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin) && !origin.startsWith('vscode-webview://') && origin !== 'null') return 'cross-origin request blocked';
  return null;
}

async function handleShift(req, res, url) {
  const authErr = checkWriteAuth(req, url);
  if (authErr) return sendJson(res, authErr === 'unauthorized' ? 401 : 403, { ok: false, error: authErr });
  let body;
  try { body = JSON.parse((await readBody(req)) || '{}'); } catch { return sendJson(res, 400, { ok: false, error: 'invalid JSON body' }); }
  const fromDate = String(body.fromDate || '');
  const days = Number(body.days ?? 1);
  const reason = String(body.reason || 'AI quota limit reached').replace(/[\u0000-\u001f\u007f"]/g, ' ').trim().slice(0, 160) || 'AI quota limit reached';
  const dryRun = body.dryRun === true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || Number.isNaN(Date.parse(`${fromDate}T00:00:00Z`))) return sendJson(res, 400, { ok: false, error: 'fromDate must be YYYY-MM-DD' });
  if (!Number.isInteger(days) || days < 1 || days > 14) return sendJson(res, 400, { ok: false, error: 'days must be an integer 1–14' });
  if (!existsSync(QUEUE_SCRIPT)) return sendJson(res, 500, { ok: false, error: 'scripts/studio-queue.mjs not found' });
  if (!(readText(QUEUE_SCRIPT) || '').includes('shift-schedule')) {
    return sendJson(res, 501, { ok: false, error: 'studio-queue.mjs ยังไม่มีคำสั่ง shift-schedule (รอ Strategist เพิ่มคำสั่งก่อน)', notImplemented: true });
  }
  const args = [QUEUE_SCRIPT, 'shift-schedule', fromDate, '--days', String(days), '--reason', reason];
  if (dryRun) args.push('--dry-run');
  execFile(process.execPath, args, { cwd: ROOT, timeout: 60000, windowsHide: true, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
    let parsed = null;
    const out = String(stdout || '').trim();
    try { parsed = JSON.parse(out); } catch { const i = out.indexOf('{'); if (i >= 0) { try { parsed = JSON.parse(out.slice(i)); } catch { /* raw */ } } }
    const ok = !err && (parsed ? parsed.ok !== false : true);
    console.log(`[ackermann-office] shift-schedule ${fromDate} +${days}d dryRun=${dryRun} → ${ok ? 'ok' : 'FAILED'}`);
    sendJson(res, ok ? 200 : 500, { ok, dryRun, command: `node scripts/studio-queue.mjs ${args.slice(1).map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ')}`, result: parsed, stdout: parsed ? undefined : clip(out, 4000), stderr: clip(String(stderr || ''), 2000), error: err ? clip(err.message, 600) : undefined });
    setTimeout(broadcast, 150);
  });
}

async function handleCommand(req, res, url) {
  const authErr = checkWriteAuth(req, url);
  if (authErr) return sendJson(res, authErr === 'unauthorized' ? 401 : 403, { ok: false, error: authErr });
  let body;
  try { body = JSON.parse((await readBody(req)) || '{}'); } catch { return sendJson(res, 400, { ok: false, error: 'invalid JSON body' }); }
  const text = String(body.text || '').trim().slice(0, 1000);
  const target = TARGET_LABELS[body.target] ? body.target : 'acker';
  if (!text) return sendJson(res, 400, { ok: false, error: 'กรุณาพิมพ์คำสั่งก่อนส่ง' });

  const nowIso = bkkParts().iso;
  const cmdId = `cmd-${Date.now().toString(36)}`;
  const targetLabel = TARGET_LABELS[target];

  // 1. Live Antigravity ConversationService bridge (available in Antigravity UI Sidecar)
  if (isBridgeConnected()) {
    try {
      const promptText = target === 'acker'
        ? `[คำสั่งจากเจ้าของช่องผ่าน Ackermann 3D Office Monitor · Workspace: ${ROOT}]\nถึง คุณ Acker (Personal Secretary): ${text}`
        : `[คำสั่งจากเจ้าของช่องผ่าน Ackermann 3D Office Monitor · Workspace: ${ROOT}]\nถึง คุณ Acker (ประสานงาน ${targetLabel}): ${text}`;
      const payload = {
        title: `Ackermann Office · ${clip(text, 44)}`,
        model: 'pro',
        tags: ['ackermann-office'],
        prompt: [{ text: promptText }],
      };
      if (process.env.ANTIGRAVITY_PROJECT_ID) payload.projectId = process.env.ANTIGRAVITY_PROJECT_ID;
      const resp = await fetch(`http://${process.env.ANTIGRAVITY_LS_ADDRESS}/product.v1.ConversationService/CreateConversation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Connect-Protocol-Version': '1',
          'x-antigravity-csrf-token': process.env.ANTIGRAVITY_CSRF_TOKEN,
        },
        body: JSON.stringify(payload),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data.message || `ConversationService HTTP ${resp.status}`);
      const conversationId = data.conversation?.id || data.conversationId || null;
      const entry = appendCommandHistory({ id: cmdId, at: nowIso, target, targetLabel, text, mode: 'antigravity_live', conversationId, summary: 'ส่งเข้า Antigravity สำเร็จ' });
      setTimeout(broadcast, 150);
      return sendJson(res, 200, { ok: true, mode: 'antigravity_live', conversationId, message: `ส่งคำสั่งถึง ${targetLabel} ใน Antigravity แล้ว!`, entry });
    } catch (e) {
      const entry = appendCommandHistory({ id: cmdId, at: nowIso, target, targetLabel, text, mode: 'bridge_error', summary: clip(e.message, 160) });
      return sendJson(res, 502, { ok: false, mode: 'bridge_error', error: e.message, entry });
    }
  }

  // 2. Standalone mode: execute instant native studio-queue.mjs commands when matched
  if (/^(เช็กคิว|เช็คคิว|สถานะคิว|คิววันนี้|status)/i.test(text)) {
    const r = await runQueueCmd(['status', '--json']);
    const summary = r.ok && r.parsed
      ? `เผยแพร่แล้ว ${r.parsed.publishedCount ?? '?'}/${r.parsed.total ?? 31} · D+1: ${r.parsed.nextD1?.title || r.parsed.nextUnpublished?.title || '—'}`
      : clip(r.stdout || r.error || 'Done', 200);
    const entry = appendCommandHistory({ id: cmdId, at: nowIso, target, targetLabel, text, mode: 'local_queue', summary });
    setTimeout(broadcast, 150);
    return sendJson(res, r.ok ? 200 : 500, { ok: r.ok, mode: 'local_queue', message: 'ดึงสถานะคิวล่าสุดแล้ว', summary, result: r.parsed || r.stdout, entry });
  }

  const shiftMatch = text.match(/(?:เลื่อนแผน|shift)\s*\+?(\d{1,2})\s*(?:วัน|days?)?/i);
  if (shiftMatch) {
    const days = Math.min(14, Math.max(1, Number(shiftMatch[1]) || 1));
    const cal = buildCalendar(Date.now());
    const fromDate = cal.nextUnpublished?.publishDate || cal.tomorrow || cal.today;
    const r = await runQueueCmd(['shift-schedule', fromDate, '--days', String(days), '--reason', 'Owner web command']);
    const summary = r.ok ? `เลื่อนแผนตั้งแต่ ${fromDate} ออกไป +${days} วันเรียบร้อย` : (r.error || 'Shift failed');
    const entry = appendCommandHistory({ id: cmdId, at: nowIso, target, targetLabel, text, mode: 'local_queue', summary });
    setTimeout(broadcast, 150);
    return sendJson(res, r.ok ? 200 : 500, { ok: r.ok, mode: 'local_queue', message: summary, result: r.parsed || r.stdout, entry });
  }

  const swapMatch = text.match(/(?:สลับวัน(?:ที่)?|swap(?:-dates)?)\s+(\d{4}-\d{2}-\d{2})\s+(\d{4}-\d{2}-\d{2})/i);
  if (swapMatch) {
    const r = await runQueueCmd(['swap-dates', swapMatch[1], swapMatch[2]]);
    const summary = r.ok ? `สลับวัน ${swapMatch[1]} ↔ ${swapMatch[2]} เรียบร้อย` : (r.error || 'Swap failed');
    const entry = appendCommandHistory({ id: cmdId, at: nowIso, target, targetLabel, text, mode: 'local_queue', summary });
    setTimeout(broadcast, 150);
    return sendJson(res, r.ok ? 200 : 500, { ok: r.ok, mode: 'local_queue', message: summary, result: r.parsed || r.stdout, entry });
  }

  // 3. Standalone clipboard fallback for full AI tasks
  const copiedText = target === 'acker' ? text : `ถึง ${targetLabel}: ${text}`;
  const entry = appendCommandHistory({ id: cmdId, at: nowIso, target, targetLabel, text, mode: 'clipboard_fallback', summary: 'บันทึกคำสั่งแล้ว (Standalone)' });
  setTimeout(broadcast, 150);
  return sendJson(res, 200, {
    ok: true,
    mode: 'clipboard_fallback',
    copiedText,
    message: 'บันทึกคำสั่งและคัดลอกลงคลิปบอร์ดแล้ว',
    hint: 'เปิดผ่านแถบข้าง Antigravity (Ackermann 3D Garage Studio) เพื่อยิงคำสั่งเข้า AI อัตโนมัติ หรือกด Paste ในแชต Antigravity ได้เลย!',
    entry,
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const p = url.pathname;
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (p === '/healthz') return sendJson(res, 200, { ok: true, service: 'ackermann-office-monitor', port: PORT, time: bkkParts().iso });
      if (p === '/api/state') return sendJson(res, 200, buildState());
      if (p === '/api/commands') return sendJson(res, 200, { ok: true, bridgeConnected: isBridgeConnected(), commands: readCommandHistory() });
      if (p === '/preload.js') { res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache' }); return res.end(getPreload()); }
      if (p === '/api/events') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
        res.write('retry: 3000\n\n');
        try { res.write(`event: state\ndata: ${JSON.stringify(buildState())}\n\n`); } catch { /* next tick */ }
        sseClients.add(res); ensureSseTimer();
        req.on('close', () => { sseClients.delete(res); ensureSseTimer(); });
        return;
      }
      const mediaSub = p.match(/^\/api\/media\/([^/]+)\/([^/]+)\/([^/]+)$/);
      if (mediaSub) return serveMedia(req, res, mediaSub[2], mediaSub[3], mediaSub[1]);
      const media = p.match(/^\/api\/media\/([^/]+)\/([^/]+)$/);
      if (media) return serveMedia(req, res, media[1], media[2], null);
      const previewMatch = p.match(/^\/api\/preview\/([^/]+)(?:\/(.*))?$/);
      if (previewMatch) return servePreview(req, res, previewMatch[1], previewMatch[2] || 'index.html');
      const model = p.match(/^\/api\/models\/([^/]+)$/);
      if (model) return serveModel(req, res, model[1]);
      if (p.startsWith('/api/')) return sendJson(res, 404, { ok: false, error: 'not found' });
      return serveStatic(req, res, p);
    }
    if (req.method === 'POST' && p === '/api/shift-schedule') return handleShift(req, res, url);
    if (req.method === 'POST' && p === '/api/command') return handleCommand(req, res, url);
    if (req.method === 'OPTIONS') { res.writeHead(204, { Allow: 'GET, HEAD, POST' }); return res.end(); }
    return sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
  } catch (e) {
    console.error('[ackermann-office] request error', e);
    if (!res.headersSent) sendJson(res, 500, { ok: false, error: e.message });
    else res.end();
  }
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`[ackermann-office] port ${PORT} is already in use — the Office Monitor is probably already running at http://${HOST}:${PORT}`);
    process.exit(2);
  }
  console.error('[ackermann-office] server error', e);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const port = server.address().port;
  console.log(`[sidecar] listening on ${HOST}:${port}`);
  console.log(`[ackermann-office] Ackermann GARAGE Pixel Office Monitor → http://${HOST}:${port}  (root ${ROOT}, mode ${process.env.ANTIGRAVITY_SIDECAR_WEB_PORT ? 'antigravity-sidecar' : 'standalone'})`);
});

const shutdown = () => { for (const r of sseClients) { try { r.end(); } catch { /* */ } } server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 800).unref(); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
export { buildState };
