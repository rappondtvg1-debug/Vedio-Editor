#!/usr/bin/env node
/**
 * Ackermann GARAGE 3-Agent Studio — Queue, Calendar & Taste Memory CLI
 * Pure Node.js (zero external dependencies). Used by Agent 1 (Secretary),
 * Agent 2 (Strategist), Agent 3 (Editor), 19:30 Daily Automation, and Phase-2 LINE/Telegram bots.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const BRIEFS_DIR = path.join(ROOT_DIR, 'Briefs');
const EXPORTS_DIR = path.join(ROOT_DIR, 'Exports');
const MEMORY_DIR = path.join(ROOT_DIR, 'Memory');
const PREFS_MD = path.join(MEMORY_DIR, 'creator-preferences.md');
const FEEDBACK_JSONL = path.join(MEMORY_DIR, 'feedback-log.jsonl');
const SERIES_100D_FILE = path.join(BRIEFS_DIR, 'series-100-drivers.json');

const VALID_STYLES = new Set([
  'storytelling_tribute',
  '3d_pillar_comparison',
  'survival_micro_doc',
  'motorsport_ranking_facts',
  'world_champions',
  'champions_zoom_highlight',
  'rivalry_1v1',
  'banned_secret_tech',
  'thai_pride_story',
  'technical_breakdown',
  'year_end_story',
]);

const VALID_STATUSES = new Set([
  'planned',
  'calendar_approved',
  'scripted',
  'producing',
  'in_production',
  'ready_for_review',
  'revision_requested',
  'approved_to_publish',
  'published',
  'blocked_needs_owner',
]);

const STYLE_LABELS = {
  storytelling_tribute: 'Storytelling / Tribute',
  '3d_pillar_comparison': '3D Pillar Comparison',
  survival_micro_doc: 'Survival / Micro-Doc',
  motorsport_ranking_facts: 'Ranking / Motorsport Facts',
  world_champions: 'World Champions Zoom-In',
  champions_zoom_highlight: 'World Champions Zoom-In',
  rivalry_1v1: 'Rivalry 1v1',
  banned_secret_tech: 'Banned / Secret Tech',
  thai_pride_story: 'Thai Pride Story',
  technical_breakdown: 'Technical Breakdown',
  year_end_story: 'Year-End Story',
};

const STATUS_LABELS = {
  planned: 'Planned (รออนุมัติแผน)',
  calendar_approved: 'Approved (รอเขียนสคริปต์)',
  scripted: 'Scripted (พร้อมตัดต่อ)',
  producing: 'Producing (กำลังตัดต่อ)',
  in_production: 'Producing (กำลังตัดต่อ)',
  ready_for_review: 'Ready for Review (รอคุณตรวจ)',
  revision_requested: 'Revision Requested (รอแก้ vX)',
  approved_to_publish: 'Approved to Publish (กำลังอัปโหลด)',
  published: 'Published (ลง/ตั้งเวลาแล้ว)',
  blocked_needs_owner: 'Blocked (รอข้อมูลเพิ่ม)',
};

// Non-global regex for safe repeated .test() calls; preserves all Thai letters & combining marks (\p{M})
const EMOJI_TEST_RE = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]/u;

function hasEmoji(text) {
  return EMOJI_TEST_RE.test(String(text || ''));
}

function getBangkokDateString(offsetDays = 0) {
  const now = new Date();
  // Shift to Asia/Bangkok (UTC+7 fixed offset — Thailand does not observe DST)
  const bkkMs = now.getTime() + 7 * 60 * 60 * 1000 + offsetDays * 24 * 60 * 60 * 1000;
  const d = new Date(bkkMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getBangkokIsoTimestamp() {
  const now = new Date();
  const bkkMs = now.getTime() + 7 * 60 * 60 * 1000;
  const d = new Date(bkkMs);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}+07:00`;
}

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i += 1;
      }
    } else {
      positionals.push(token);
    }
  }
  return { command: positionals[0] || 'status', args: positionals.slice(1), flags };
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function loadAllCalendars() {
  if (!fs.existsSync(BRIEFS_DIR)) return [];
  const files = fs
    .readdirSync(BRIEFS_DIR)
    .filter((f) => /^calendar-.+\.json$/i.test(f))
    .sort();
  return files.map((file) => {
    const filePath = path.join(BRIEFS_DIR, file);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return { file, filePath, track: 'main', data };
  });
}

function load100DriversSeries() {
  if (!fs.existsSync(SERIES_100D_FILE)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(SERIES_100D_FILE, 'utf8'));
    if (!data || !Array.isArray(data.items)) return null;
    return { file: 'series-100-drivers.json', filePath: SERIES_100D_FILE, track: '100drivers', data };
  } catch {
    return null;
  }
}

function normalizeTrackFlag(raw) {
  const v = String(raw || 'all').toLowerCase();
  if (v === 'main' || v === 'a' || v === 'track-a') return 'main';
  if (v === '100drivers' || v === '100d' || v === 'b' || v === 'track-b') return '100drivers';
  return 'all';
}

function loadCalendarsByTrack(track = 'all') {
  const t = normalizeTrackFlag(track);
  const out = [];
  if (t === 'all' || t === 'main') out.push(...loadAllCalendars());
  if (t === 'all' || t === '100drivers') {
    const s = load100DriversSeries();
    if (s) out.push(s);
  }
  return out;
}

function getCalendarPath(calendarId) {
  const cleanId = calendarId.replace(/^calendar-/, '').replace(/\.json$/i, '');
  return path.join(BRIEFS_DIR, `calendar-${cleanId}.json`);
}

function getExistingExportSlugs() {
  if (!fs.existsSync(EXPORTS_DIR)) return new Map();
  const map = new Map();
  for (const entry of fs.readdirSync(EXPORTS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const m = entry.name.match(/^\d{4}-\d{2}-\d{2}_(.+)$/);
    if (m) {
      map.set(m[1], entry.name);
    }
  }
  return map;
}

function renderCalendarMarkdown(cal) {
  const lines = [];
  const counts = {};
  for (const item of cal.items || []) {
    counts[item.style] = (counts[item.style] || 0) + 1;
  }

  lines.push(`# Ackermann GARAGE — แผนคอนเทนต์รายเดือน (${cal.calendarId} · ${cal.items?.length || 0} วัน)`);
  lines.push('');
  lines.push(`> **สถานะแผน**: \`${cal.status}\` | **เวลาปล่อยคลิป YouTube ประจำวัน**: \`${cal.defaultPublishTime || '18:30:00+07:00'}\` (Thailand Prime Time) | **รันตัดต่อ Rolling D-1 อัตโนมัติ**: ทุกเย็น \`${cal.dailyEditTriggerTime || '19:30 / 21:30'}\` น. (Asia/Bangkok)`);
  lines.push(`> **อัปเดตล่าสุด**: \`${cal.updatedAt || getBangkokIsoTimestamp()}\``);
  lines.push('');
  lines.push(`## สัดส่วนสไตล์คลิปในแผน (${cal.items?.length || 0} วัน)`);
  lines.push('');
  for (const [styleKey, label] of Object.entries(STYLE_LABELS)) {
    const n = counts[styleKey] || 0;
    const pct = cal.items?.length ? Math.round((n / cal.items.length) * 100) : 0;
    lines.push(`- **${label}** (\`${styleKey}\`): **${n} คลิป** (${pct}%)`);
  }
  lines.push('');
  lines.push(`## ตารางแผนรายวัน (Day 1 – Day ${cal.items?.length || 0})`);
  lines.push('');
  lines.push('| Day | วันที่ลง (18:30 น.) | สไตล์ | ซีรีส์ | ชื่อคลิป (No-Emoji, ≤70 ตัวอักษร) | Hook เปิดเรื่อง | โครงเรื่อง 3-Act (ย่อ) | สถานะ |');
  lines.push('| :---: | :---: | :--- | :---: | :--- | :--- | :--- | :--- |');

  for (const item of cal.items || []) {
    const esc = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    const act = item.threeActSummary || {};
    const arc = `**A1:** ${esc(act.act1)} / **A2:** ${esc(act.act2)} / **A3:** ${esc(act.act3)}`;
    const statusText = STATUS_LABELS[item.status] || item.status;
    lines.push(
      `| ${item.day} | \`${item.publishDate}\` | ${STYLE_LABELS[item.style] || item.style} | ${esc(item.series)} | **${esc(item.title)}** | ${esc(item.hook)} | ${arc} | ${statusText} |`
    );
  }

  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('### วิธีสั่งงานเลขาส่วนตัวหลังอ่านแผนนี้');
  lines.push('- **อนุมัติทั้งหมด**: พิมพ์ `"เลขา อนุมัติแผน 30 วันนี้เลย"` → เลขาจะล็อกคิวและให้ Agent คิดคอนเทนต์แตกสคริปต์ละเอียด 7 วันแรกทันที');
  lines.push('- **ขอสลับหรือเปลี่ยนบางวัน**: พิมพ์เช่น `"เลขา เปลี่ยนวันที่ 4 เป็นเรื่อง MotoGP แทน"` → เลขาจะจดจำรสนิยมคุณลง `Memory/` และให้ Agent คิดคอนเทนต์ปรับแผนให้');
  lines.push('');

  const mdPath = path.join(BRIEFS_DIR, `calendar-${cal.calendarId}.md`);
  fs.writeFileSync(mdPath, lines.join('\n'), 'utf8');
  return mdPath;
}

function validateCalendarObject(cal) {
  const errors = [];
  const warnings = [];
  const existingExports = getExistingExportSlugs();

  if (!cal.calendarId) errors.push('Missing top-level calendarId');
  if (!Array.isArray(cal.items) || cal.items.length === 0) {
    errors.push('Calendar items must be a non-empty array');
    return { ok: false, errors, warnings };
  }
  if (cal.items.length < 28 || cal.items.length > 31) {
    warnings.push(`Expected 28-31 items for a full monthly calendar, found ${cal.items.length}`);
  }

  const seenDates = new Set();
  const seenSlugs = new Set();

  for (const item of cal.items) {
    const prefix = `Day ${item.day ?? '?'}`;
    if (!item.publishDate || !/^\d{4}-\d{2}-\d{2}$/.test(item.publishDate)) {
      errors.push(`${prefix}: invalid publishDate "${item.publishDate}"`);
    } else if (seenDates.has(item.publishDate)) {
      errors.push(`${prefix}: duplicate publishDate "${item.publishDate}"`);
    } else {
      seenDates.add(item.publishDate);
    }

    if (!item.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug)) {
      errors.push(`${prefix}: invalid kebab-case slug "${item.slug}"`);
    } else {
      if (seenSlugs.has(item.slug)) {
        errors.push(`${prefix}: duplicate slug "${item.slug}"`);
      }
      seenSlugs.add(item.slug);
      if (existingExports.has(item.slug) && item.status === 'planned') {
        errors.push(`${prefix}: slug "${item.slug}" already exists in Exports/${existingExports.get(item.slug)}`);
      }
    }

    const expectedFolder = `${item.publishDate}_${item.slug}`;
    if (item.folderName !== expectedFolder) {
      errors.push(`${prefix}: folderName "${item.folderName}" must equal "${expectedFolder}"`);
    }

    if (!VALID_STYLES.has(item.style)) {
      errors.push(`${prefix}: invalid style "${item.style}"`);
    }
    if (!VALID_STATUSES.has(item.status)) {
      errors.push(`${prefix}: invalid status "${item.status}"`);
    }
    if (!item.title || !String(item.title).trim()) {
      errors.push(`${prefix}: missing title`);
    } else {
      if (hasEmoji(item.title)) {
        errors.push(`${prefix}: title violates No-Emoji rule -> "${item.title}"`);
      }
      if ([...String(item.title)].length > 70) {
        warnings.push(`${prefix}: title length (${[...String(item.title)].length}) exceeds 70-char YouTube Shorts sweet spot -> "${item.title}"`);
      }
    }
    if (!item.hook || !String(item.hook).trim()) {
      errors.push(`${prefix}: missing hook`);
    }
    if (!item.threeActSummary?.act1 || !item.threeActSummary?.act2 || !item.threeActSummary?.act3) {
      errors.push(`${prefix}: threeActSummary must contain act1, act2, and act3`);
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

function cmdStatus(flags) {
  const today = getBangkokDateString(0);
  const tomorrow = getBangkokDateString(1);
  const trackFilter = normalizeTrackFlag(flags.track);
  const calendars = loadCalendarsByTrack(trackFilter);

  const summary = {
    timezone: 'Asia/Bangkok',
    track: trackFilter,
    today,
    tomorrow,
    calendars: [],
    tracks: {
      main: { todaySlot: null, tomorrowSlot: null },
      '100drivers': { todaySlot: null, tomorrowSlot: null },
    },
    todaySlot: null,
    tomorrowSlot: null,
    awaitingReview: [],
    blocked: [],
  };

  for (const { data, track } of calendars) {
    const calId = data.calendarId || data.seriesId || (track === '100drivers' ? '100-days-100-drivers' : 'unknown');
    const statusCounts = {};
    for (const item of data.items || []) {
      statusCounts[item.status] = (statusCounts[item.status] || 0) + 1;
      const enriched = { calendarId: calId, track, ...item };
      if (item.publishDate === today) {
        if (summary.tracks[track]) summary.tracks[track].todaySlot = enriched;
        if (track === 'main' || !summary.todaySlot) summary.todaySlot = enriched;
      }
      if (item.publishDate === tomorrow) {
        if (summary.tracks[track]) summary.tracks[track].tomorrowSlot = enriched;
        if (track === 'main' || !summary.tomorrowSlot) summary.tomorrowSlot = enriched;
      }
      if (item.status === 'ready_for_review') summary.awaitingReview.push({ calendarId: calId, track, folderName: item.folderName, title: item.title, version: item.currentVersion });
      if (item.status === 'blocked_needs_owner') summary.blocked.push({ calendarId: calId, track, folderName: item.folderName, title: item.title, notes: item.notes });
    }
    summary.calendars.push({
      calendarId: calId,
      track,
      publishTime: track === '100drivers' ? (data.defaultPublishTime || '12:00:00+07:00') : (data.defaultPublishTime || '18:30:00+07:00'),
      status: data.status || 'approved',
      totalDays: data.items?.length || 0,
      dateRange: data.items?.length ? `${data.items[0].publishDate} .. ${data.items[data.items.length - 1].publishDate}` : 'empty',
      statusCounts,
    });
  }

  if (flags.json) {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  console.log(`=== Ackermann GARAGE Studio Queue (${today} · Asia/Bangkok · track=${trackFilter}) ===`);
  if (summary.calendars.length === 0) {
    console.log('No calendars found in Briefs/. Run ackermann-30day-planner first.');
    return;
  }
  for (const c of summary.calendars) {
    const tag = c.track === '100drivers' ? 'Track B · 12:00' : 'Track A · 18:30';
    console.log(`\n[${tag}] ${c.calendarId} (${c.dateRange}) — Status: ${c.status}`);
    for (const [st, count] of Object.entries(c.statusCounts)) {
      console.log(`  - ${st}: ${count}`);
    }
  }
  console.log(`\nToday (D = ${today}):`);
  console.log(`  Track A (18:30): ${summary.tracks.main.todaySlot ? `${summary.tracks.main.todaySlot.folderName} [${summary.tracks.main.todaySlot.status}]` : 'No slot'}`);
  if (summary.calendars.some((c) => c.track === '100drivers')) {
    console.log(`  Track B (12:00): ${summary.tracks['100drivers'].todaySlot ? `${summary.tracks['100drivers'].todaySlot.folderName} [${summary.tracks['100drivers'].todaySlot.status}]` : 'No slot'}`);
  }
  console.log(`Tomorrow (D+1 = ${tomorrow}):`);
  console.log(`  Track A (18:30): ${summary.tracks.main.tomorrowSlot ? `${summary.tracks.main.tomorrowSlot.folderName} [${summary.tracks.main.tomorrowSlot.status}]` : 'No slot'}`);
  if (summary.calendars.some((c) => c.track === '100drivers')) {
    console.log(`  Track B (12:00): ${summary.tracks['100drivers'].tomorrowSlot ? `${summary.tracks['100drivers'].tomorrowSlot.folderName} [${summary.tracks['100drivers'].tomorrowSlot.status}]` : 'No slot'}`);
  }
  if (summary.awaitingReview.length > 0) {
    console.log('\nAwaiting Owner Review:');
    for (const r of summary.awaitingReview) {
      const tag = r.track === '100drivers' ? '[100D 12:00]' : '[MAIN 18:30]';
      console.log(`  * ${tag} ${r.folderName} (${r.version || 'v1'}) — ${r.title}`);
    }
  }
  if (summary.blocked.length > 0) {
    console.log('\nBlocked (Needs Owner Input):');
    for (const b of summary.blocked) {
      console.log(`  ! ${b.folderName} — ${b.notes}`);
    }
  }
}

function inspectSlotForDate(calendars, targetDate, trackHint = 'main') {
  let match = null;

  for (const { data, filePath, track } of calendars) {
    const found = (data.items || []).find((i) => i.publishDate === targetDate);
    if (found) {
      match = { calendar: data, calendarPath: filePath, track: track || trackHint, item: found };
      break;
    }
  }

  if (!match) {
    // Check if an existing dated Export already exists on disk (Track A only so Track B doesn't falsely match Track A)
    if (trackHint !== '100drivers' && fs.existsSync(EXPORTS_DIR)) {
      const existingFolder = fs
        .readdirSync(EXPORTS_DIR, { withFileTypes: true })
        .find((d) => d.isDirectory() && d.name.startsWith(`${targetDate}_`) && !d.name.includes('_100d-'));
      if (existingFolder) {
        return {
          ok: true,
          track: trackHint,
          targetDate,
          action: 'already_done',
          folderName: existingFolder.name,
          exportDir: path.join(EXPORTS_DIR, existingFolder.name),
          reason: `Standalone export folder Exports/${existingFolder.name} already exists for ${targetDate}. Skipping duplicate production.`,
        };
      }
    }
    return {
      ok: true,
      track: trackHint,
      targetDate,
      action: 'needs_calendar_approval',
      reason: `No ${trackHint === '100drivers' ? '100 Days 100 Drivers' : '30-day calendar'} entry covers ${targetDate}.`,
    };
  }

  const { calendar, item, track } = match;
  const calId = calendar.calendarId || calendar.seriesId || (track === '100drivers' ? '100-days-100-drivers' : 'unknown');
  const defaultTime = track === '100drivers' ? '12:00:00+07:00' : '18:30:00+07:00';
  const scriptPath = path.join(BRIEFS_DIR, item.folderName, 'script.md');
  const exportDir = track === '100drivers'
    ? path.join(EXPORTS_DIR, '100-days-100-drivers', item.folderName)
    : path.join(EXPORTS_DIR, 'Short', item.folderName);
  const hasScript = fs.existsSync(scriptPath);
  const hasExportDir = fs.existsSync(exportDir);

  if (item.status === 'producing' || item.status === 'in_production') {
    return {
      ok: true,
      track,
      targetDate,
      action: 'already_in_progress',
      calendarId: calId,
      folderName: item.folderName,
      status: item.status,
      reason: `Slot ${item.folderName} is currently "${item.status}" (active render in progress). Backup cron skipping to prevent RTX 3070 Ti GPU collision.`,
    };
  }

  if (['ready_for_review', 'approved_to_publish', 'published'].includes(item.status)) {
    return {
      ok: true,
      track,
      targetDate,
      action: 'already_done',
      calendarId: calId,
      folderName: item.folderName,
      status: item.status,
      currentVersion: item.currentVersion,
      exportDir,
      reason: `Slot ${item.folderName} is already "${item.status}". Skipping duplicate render.`,
    };
  }

  if ((calendar.status && calendar.status !== 'approved') || item.status === 'planned') {
    return {
      ok: true,
      track,
      targetDate,
      action: 'needs_calendar_approval',
      calendarId: calId,
      calendarStatus: calendar.status,
      folderName: item.folderName,
      itemStatus: item.status,
      title: item.title,
      reason: `Calendar "${calId}" or Day ${item.day ?? item.driverDay} (${item.folderName}) is not approved yet.`,
    };
  }

  return {
    ok: true,
    track,
    targetDate,
    action: 'produce',
    calendarId: calId,
    day: item.day ?? item.driverDay,
    driverDay: item.driverDay ?? null,
    publishDate: item.publishDate,
    publishAt: item.publishAt || `${item.publishDate}T${defaultTime}`,
    slug: item.slug,
    folderName: item.folderName,
    style: item.style || (track === '100drivers' ? '100_days_100_drivers' : null),
    series: item.series || null,
    title: item.title,
    hook: item.hook || null,
    threeActSummary: item.threeActSummary || null,
    status: item.status,
    hasScript,
    scriptPath,
    hasExportDir,
    exportDir,
  };
}

function cmdNextBuffer(flags, defaultAhead = 2) {
  const ahead = flags.ahead === undefined || flags.ahead === true ? defaultAhead : Number(flags.ahead);
  if (!Number.isInteger(ahead) || ahead < 1 || ahead > 7) {
    console.error(`Invalid --ahead "${flags.ahead}". Must be an integer between 1 and 7.`);
    process.exit(1);
  }
  const trackFilter = normalizeTrackFlag(flags.track);
  const baseDate = typeof flags.from === 'string' && isValidDateString(flags.from) ? flags.from : getBangkokDateString(0);
  const mainCals = (trackFilter === 'all' || trackFilter === 'main') ? loadAllCalendars() : [];
  const d100Cal = (trackFilter === 'all' || trackFilter === '100drivers') ? load100DriversSeries() : null;
  const checked = [];

  for (let offset = 1; offset <= ahead; offset += 1) {
    const targetDate = addDaysToDateString(baseDate, offset);
    if (trackFilter === 'all' || trackFilter === 'main') {
      const res = inspectSlotForDate(mainCals, targetDate, 'main');
      checked.push({ offsetDays: offset, targetDate, track: 'main', res });
    }
    if (d100Cal && (trackFilter === 'all' || trackFilter === '100drivers')) {
      const res = inspectSlotForDate([d100Cal], targetDate, '100drivers');
      checked.push({ offsetDays: offset, targetDate, track: '100drivers', res });
    }
  }

  const bufferSummary = checked.map(({ offsetDays, targetDate, track, res }) => ({
    offset: `D+${offsetDays}`,
    track,
    targetDate,
    folderName: res.folderName || null,
    status: res.status || res.itemStatus || null,
    action: res.action,
  }));

  // 1. Protect RTX 3070 Ti GPU if ANY slot in the buffer is actively rendering
  const active = checked.find((c) => c.res.action === 'already_in_progress');
  if (active) {
    console.log(JSON.stringify({ ...active.res, offsetDays: active.offsetDays, bufferAhead: ahead, trackFilter, bufferSummary }, null, 2));
    return;
  }

  // 2. Return the FIRST slot in D+1..D+ahead that needs production
  const toProduce = checked.find((c) => c.res.action === 'produce');
  if (toProduce) {
    console.log(JSON.stringify({ ...toProduce.res, offsetDays: toProduce.offsetDays, bufferAhead: ahead, trackFilter, bufferSummary }, null, 2));
    return;
  }

  // 3. Otherwise report if any slot in the buffer needs calendar approval
  const needsApproval = checked.find((c) => c.res.action === 'needs_calendar_approval');
  if (needsApproval) {
    console.log(JSON.stringify({ ...needsApproval.res, offsetDays: needsApproval.offsetDays, bufferAhead: ahead, trackFilter, bufferSummary }, null, 2));
    return;
  }

  // 4. Entire Rolling D-2 (or D-N) buffer is already ready_for_review / approved_to_publish / published!
  console.log(
    JSON.stringify(
      {
        ok: true,
        action: 'already_done',
        trackFilter,
        bufferAhead: ahead,
        baseDate,
        bufferSummary,
        reason: `All ${ahead} upcoming buffer days (D+1..D+${ahead}) for track=${trackFilter} are already ready_for_review, approved_to_publish, or published. Nothing to render.`,
      },
      null,
      2
    )
  );
}

function cmdNextD1(flags) {
  if (flags.ahead !== undefined) {
    cmdNextBuffer(flags, 1);
    return;
  }
  const targetDate = typeof flags.date === 'string' ? flags.date : getBangkokDateString(1);
  const calendars = loadAllCalendars();
  console.log(JSON.stringify(inspectSlotForDate(calendars, targetDate), null, 2));
}

function cmdValidateCalendar(args, flags) {
  const calendarId = args[0];
  if (!calendarId) {
    console.error('Usage: node scripts/studio-queue.mjs validate-calendar <calendarId>');
    process.exit(1);
  }
  const calPath = getCalendarPath(calendarId);
  if (!fs.existsSync(calPath)) {
    console.error(`Calendar file not found: ${calPath}`);
    process.exit(1);
  }
  const cal = JSON.parse(fs.readFileSync(calPath, 'utf8'));
  const result = validateCalendarObject(cal);
  if (result.ok && flags['render-md']) {
    const mdPath = renderCalendarMarkdown(cal);
    result.renderedMarkdown = mdPath;
  }
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exit(1);
}

function cmdRenderMd(args) {
  const calendarId = args[0];
  if (!calendarId) {
    console.error('Usage: node scripts/studio-queue.mjs render-md <calendarId>');
    process.exit(1);
  }
  const calPath = getCalendarPath(calendarId);
  const cal = JSON.parse(fs.readFileSync(calPath, 'utf8'));
  const mdPath = renderCalendarMarkdown(cal);
  console.log(JSON.stringify({ ok: true, renderedMarkdown: mdPath }, null, 2));
}

function cmdApproveCalendar(args) {
  const calendarId = args[0];
  if (!calendarId) {
    console.error('Usage: node scripts/studio-queue.mjs approve-calendar <calendarId>');
    process.exit(1);
  }
  const calPath = getCalendarPath(calendarId);
  const cal = JSON.parse(fs.readFileSync(calPath, 'utf8'));
  const validation = validateCalendarObject(cal);
  if (!validation.ok) {
    console.error(JSON.stringify({ ok: false, error: 'Calendar failed validation before approval', ...validation }, null, 2));
    process.exit(1);
  }

  cal.status = 'approved';
  cal.updatedAt = getBangkokIsoTimestamp();
  let approvedCount = 0;
  for (const item of cal.items) {
    if (item.status === 'planned') {
      item.status = 'calendar_approved';
      approvedCount += 1;
    }
  }
  fs.writeFileSync(calPath, JSON.stringify(cal, null, 2) + '\n', 'utf8');
  const mdPath = renderCalendarMarkdown(cal);
  console.log(JSON.stringify({ ok: true, calendarId: cal.calendarId, approvedCount, calendarPath: calPath, markdownPath: mdPath }, null, 2));
}

function cmdSetStatus(args, flags) {
  const [folderName, newStatus] = args;
  if (!folderName || !newStatus) {
    console.error('Usage: node scripts/studio-queue.mjs set-status <folderName> <status> [--version v1] [--youtube-id ...] [--tiktok-id ...] [--notes "..."]');
    process.exit(1);
  }
  if (!VALID_STATUSES.has(newStatus)) {
    console.error(`Invalid status "${newStatus}". Valid: ${[...VALID_STATUSES].join(', ')}`);
    process.exit(1);
  }

  const calendars = loadCalendarsByTrack('all');
  let updated = null;

  for (const { filePath, data, track } of calendars) {
    const item = (data.items || []).find((i) => i.folderName === folderName);
    if (!item) continue;
    item.status = newStatus;
    if (typeof flags.version === 'string') item.currentVersion = flags.version;
    if (typeof flags['youtube-id'] === 'string') item.youtubeVideoId = flags['youtube-id'];
    if (typeof flags['tiktok-id'] === 'string') item.tiktokPublishId = flags['tiktok-id'];
    if (typeof flags.notes === 'string') item.notes = flags.notes;
    data.updatedAt = getBangkokIsoTimestamp();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
    if (track !== '100drivers') {
      renderCalendarMarkdown(data);
    }

    // Mirror status cleanly into Briefs/<folderName>/job.json
    const itemDir = path.join(BRIEFS_DIR, folderName);
    ensureDir(itemDir);
    const jobPath = path.join(itemDir, 'job.json');
    const existingJob = fs.existsSync(jobPath) ? JSON.parse(fs.readFileSync(jobPath, 'utf8')) : {};
    const defaultTime = track === '100drivers' ? '12:00:00+07:00' : '18:30:00+07:00';
    const mergedJob = {
      ...existingJob,
      track: track || 'main',
      calendarId: data.calendarId || data.seriesId || (track === '100drivers' ? '100-days-100-drivers' : null),
      day: item.day ?? item.driverDay ?? null,
      driverDay: item.driverDay ?? null,
      publishDate: item.publishDate,
      publishAt: item.publishAt || `${item.publishDate}T${defaultTime}`,
      slug: item.slug,
      folderName: item.folderName,
      style: item.style || (track === '100drivers' ? '100_days_100_drivers' : null),
      title: item.title,
      status: item.status,
      currentVersion: item.currentVersion || null,
      youtubeVideoId: item.youtubeVideoId || null,
      tiktokPublishId: item.tiktokPublishId || null,
      notes: item.notes || '',
      updatedAt: data.updatedAt,
    };
    fs.writeFileSync(jobPath, JSON.stringify(mergedJob, null, 2) + '\n', 'utf8');
    updated = { track: track || 'main', calendarPath: filePath, jobPath, item: mergedJob };
    break;
  }

  if (!updated) {
    console.error(`Slot "${folderName}" not found in any Briefs/calendar-*.json or Briefs/series-100-drivers.json`);
    process.exit(1);
  }
  console.log(JSON.stringify({ ok: true, ...updated }, null, 2));
}

function cmdLogFeedback(flags) {
  const slug = flags.slug;
  const stage = flags.stage || 'general';
  const action = flags.action || 'note';
  const feedback = flags.feedback;
  const preference = typeof flags.preference === 'string' ? flags.preference.trim() : '';

  if (!slug || !feedback) {
    console.error('Usage: node scripts/studio-queue.mjs log-feedback --slug <slug> --stage <calendar|script|video|cover|publish> --action <approved|revised|swapped|rejected> --feedback "<text>" [--preference "<reusable rule>"]');
    process.exit(1);
  }

  ensureDir(MEMORY_DIR);
  const entry = {
    timestamp: getBangkokIsoTimestamp(),
    date: getBangkokDateString(0),
    slug,
    stage,
    action,
    feedback,
    extractedPreference: preference || null,
  };
  fs.appendFileSync(FEEDBACK_JSONL, JSON.stringify(entry) + '\n', 'utf8');

  if (preference && fs.existsSync(PREFS_MD)) {
    const bullet = `- [${entry.date} · \`${slug}\` · ${stage}/${action}] ${preference}\n`;
    const current = fs.readFileSync(PREFS_MD, 'utf8');
    const marker = '## Learned Preferences (Auto-Updated)';
    if (current.includes(marker)) {
      fs.writeFileSync(PREFS_MD, current.trimEnd() + '\n' + bullet, 'utf8');
    } else {
      fs.writeFileSync(PREFS_MD, current.trimEnd() + `\n\n${marker}\n\n` + bullet, 'utf8');
    }
  }

  console.log(JSON.stringify({ ok: true, logged: entry, feedbackFile: FEEDBACK_JSONL }, null, 2));
}

function cmdSwapDates(args, flags) {
  const [dateA, dateB] = args;
  if (!dateA || !dateB) {
    console.error('Usage: node scripts/studio-queue.mjs swap-dates <YYYY-MM-DD> <YYYY-MM-DD> [--reason "..."]');
    process.exit(1);
  }
  const calendars = loadAllCalendars();
  for (const { filePath, data } of calendars) {
    const idxA = (data.items || []).findIndex((i) => i.publishDate === dateA);
    const idxB = (data.items || []).findIndex((i) => i.publishDate === dateB);
    if (idxA === -1 || idxB === -1) continue;

    const itemA = data.items[idxA];
    const itemB = data.items[idxB];
    const oldFolderA = itemA.folderName;
    const oldFolderB = itemB.folderName;

    // Swap schedule metadata (day, publishDate, publishAt) and recompute folderName
    [itemA.day, itemB.day] = [itemB.day, itemA.day];
    [itemA.publishDate, itemB.publishDate] = [itemB.publishDate, itemA.publishDate];
    [itemA.publishAt, itemB.publishAt] = [itemB.publishAt, itemA.publishAt];
    itemA.folderName = `${itemA.publishDate}_${itemA.slug}`;
    itemB.folderName = `${itemB.publishDate}_${itemB.slug}`;

    const reason = typeof flags.reason === 'string' ? flags.reason : 'Auto-swapped due to asset/footage blocker';
    itemA.notes = itemA.notes ? `${itemA.notes} | Swapped with ${dateB}: ${reason}` : `Swapped with ${dateB}: ${reason}`;
    itemB.notes = itemB.notes ? `${itemB.notes} | Auto-promoted to ${dateA}: ${reason}` : `Auto-promoted to ${dateA}: ${reason}`;

    // Rename existing Briefs/<folderName> directories if present so script.md stays attached to its topic
    const dirOldA = path.join(BRIEFS_DIR, oldFolderA);
    const dirOldB = path.join(BRIEFS_DIR, oldFolderB);
    const dirTmp = path.join(BRIEFS_DIR, `_swap_tmp_${Date.now()}`);
    if (fs.existsSync(dirOldA)) fs.renameSync(dirOldA, dirTmp);
    if (fs.existsSync(dirOldB)) fs.renameSync(dirOldB, path.join(BRIEFS_DIR, itemB.folderName));
    if (fs.existsSync(dirTmp)) fs.renameSync(dirTmp, path.join(BRIEFS_DIR, itemA.folderName));

    // Keep items ordered by day ascending
    data.items.sort((x, y) => x.day - y.day);
    data.updatedAt = getBangkokIsoTimestamp();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
    const mdPath = renderCalendarMarkdown(data);
    console.log(
      JSON.stringify(
        {
          ok: true,
          swapped: {
            nowOnDateA: { publishDate: itemB.publishDate, folderName: itemB.folderName, title: itemB.title },
            movedToDateB: { publishDate: itemA.publishDate, folderName: itemA.folderName, title: itemA.title },
          },
          calendarPath: filePath,
          markdownPath: mdPath,
        },
        null,
        2
      )
    );
    return;
  }
  console.error(`Could not find both dates (${dateA} and ${dateB}) in the same calendar.`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// shift-schedule — Quota-Safe Plan Deferral (Owner rule 2026-11-30)
// Defers every non-published slot with publishDate >= fromDate forward by N days
// across ALL Briefs/calendar-*.json files. Published slots never move. Dates that
// stay occupied (published / earlier slots / standalone Exports) are skipped so
// no two slots ever share a date. Briefs/ and Exports/ dated folders are renamed
// via two-phase temp staging with rollback, so consecutive dates never collide.
// ---------------------------------------------------------------------------

function addDaysToDateString(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  return addDaysToDateString(dateStr, 0) === dateStr;
}

function rebasePublishAt(publishAt, newDate) {
  if (typeof publishAt === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(publishAt)) {
    return `${newDate}${publishAt.slice(10)}`;
  }
  return `${newDate}T18:30:00+07:00`;
}

function renameDirsAtomically(ops) {
  // Phase 1: move every source to a unique temp name; Phase 2: temp -> final.
  // Any failure rolls back everything already moved, leaving disk untouched.
  const staged = [];
  try {
    ops.forEach((op, i) => {
      const tmp = path.join(path.dirname(op.from), `_shift_tmp_${process.pid}_${i}`);
      fs.renameSync(op.from, tmp);
      staged.push({ ...op, tmp, done: false });
    });
    for (const s of staged) {
      fs.renameSync(s.tmp, s.to);
      s.done = true;
    }
  } catch (err) {
    for (const s of [...staged].reverse()) {
      try {
        if (s.done) fs.renameSync(s.to, s.tmp);
        fs.renameSync(s.tmp, s.from);
      } catch {
        // best-effort rollback; reported below
      }
    }
    throw new Error(`Folder rename failed (${err.code || err.message}). All renames rolled back — close any running render/preview using these folders and retry.`);
  }
}

function cmdShiftSchedule(args, flags) {
  const fromDate = args[0];
  if (!isValidDateString(fromDate)) {
    console.error('Usage: node scripts/studio-queue.mjs shift-schedule <fromDate YYYY-MM-DD> [--days 1] [--reason "..."] [--dry-run]');
    process.exit(1);
  }
  const days = flags.days === undefined || flags.days === true ? 1 : Number(flags.days);
  if (!Number.isInteger(days) || days < 1 || days > 60) {
    console.error(`Invalid --days "${flags.days}". Must be an integer between 1 and 60.`);
    process.exit(1);
  }
  const reason = typeof flags.reason === 'string' && flags.reason.trim() ? flags.reason.trim() : 'AI quota limit reached';
  const dryRun = Boolean(flags['dry-run']);
  const calendars = loadAllCalendars();
  if (calendars.length === 0) {
    console.error('No Briefs/calendar-*.json files found.');
    process.exit(1);
  }

  // 1. Collect shift targets (non-published, publishDate >= fromDate) across ALL calendars.
  const targets = [];
  const frozenDates = new Set();
  const calendarFolderNames = new Set();
  for (const cal of calendars) {
    for (const item of cal.data.items || []) {
      calendarFolderNames.add(item.folderName);
      if (item.status !== 'published' && item.publishDate >= fromDate) {
        targets.push({ cal, item });
      } else {
        frozenDates.add(item.publishDate);
      }
    }
  }
  // Standalone Exports/<date>_<slug> folders not owned by any calendar slot also block their date.
  if (fs.existsSync(EXPORTS_DIR)) {
    for (const entry of fs.readdirSync(EXPORTS_DIR, { withFileTypes: true })) {
      const m = entry.isDirectory() && entry.name.match(/^(\d{4}-\d{2}-\d{2})_/);
      if (m && !calendarFolderNames.has(entry.name)) frozenDates.add(m[1]);
    }
  }

  if (targets.length === 0) {
    console.log(JSON.stringify({ ok: true, dryRun, fromDate, days, shiftedCount: 0, shiftedItems: [], reason: `No unpublished slots on or after ${fromDate}. Nothing to shift.` }, null, 2));
    return;
  }

  // 2. Assign new dates in ascending order: >= old+N, strictly after the previous shifted slot,
  //    and never on a frozen date. In the normal case this is exactly +N for every slot.
  targets.sort((a, b) => a.item.publishDate.localeCompare(b.item.publishDate));
  let prevNewDate = null;
  const plan = targets.map(({ cal, item }) => {
    let candidate = addDaysToDateString(item.publishDate, days);
    if (prevNewDate && candidate <= prevNewDate) candidate = addDaysToDateString(prevNewDate, 1);
    while (frozenDates.has(candidate)) candidate = addDaysToDateString(candidate, 1);
    prevNewDate = candidate;
    const newFolderName = `${candidate}_${item.slug}`;
    const oldBriefDir = path.join(BRIEFS_DIR, item.folderName);
    const oldExportDir = path.join(EXPORTS_DIR, item.folderName);
    const hasScript = fs.existsSync(path.join(oldBriefDir, 'script.md'));
    // A slot stuck in "producing" would make next-d1 skip it forever; reset it so the next run retries.
    const newStatus = item.status === 'producing' ? (hasScript ? 'scripted' : 'calendar_approved') : item.status;
    return {
      cal,
      item,
      oldDate: item.publishDate,
      newDate: candidate,
      oldFolderName: item.folderName,
      newFolderName,
      oldStatus: item.status,
      newStatus,
      briefDir: fs.existsSync(oldBriefDir) ? { from: oldBriefDir, to: path.join(BRIEFS_DIR, newFolderName) } : null,
      exportDir: fs.existsSync(oldExportDir) ? { from: oldExportDir, to: path.join(EXPORTS_DIR, newFolderName) } : null,
    };
  });

  // 3. Pre-flight: a rename target may only exist if it is itself one of the folders being moved.
  const renameOps = plan.flatMap((p) => [p.briefDir, p.exportDir].filter(Boolean));
  const movingSources = new Set(renameOps.map((op) => path.resolve(op.from)));
  const conflicts = renameOps
    .filter((op) => fs.existsSync(op.to) && !movingSources.has(path.resolve(op.to)))
    .map((op) => path.relative(ROOT_DIR, op.to));

  const summaryItems = plan.map((p) => ({
    day: p.item.day,
    slug: p.item.slug,
    calendarId: p.cal.data.calendarId,
    from: p.oldDate,
    to: p.newDate,
    folderName: p.newFolderName,
    status: p.oldStatus === p.newStatus ? p.newStatus : `${p.oldStatus} -> ${p.newStatus}`,
    renames: [p.briefDir && 'Briefs', p.exportDir && 'Exports'].filter(Boolean),
  }));
  const extraSkips = plan.filter((p) => p.newDate !== addDaysToDateString(p.oldDate, days)).length;

  if (conflicts.length > 0) {
    console.error(JSON.stringify({ ok: false, dryRun, error: 'Rename target folders already exist and are not part of this shift. Nothing was changed.', conflicts }, null, 2));
    process.exit(1);
  }

  if (!dryRun) {
    try {
      renameDirsAtomically(renameOps);
    } catch (err) {
      console.error(JSON.stringify({ ok: false, dryRun, error: err.message }, null, 2));
      process.exit(1);
    }

    const updatedAt = getBangkokIsoTimestamp();
    for (const p of plan) {
      const { item } = p;
      item.publishDate = p.newDate;
      item.publishAt = rebasePublishAt(item.publishAt, p.newDate);
      item.folderName = p.newFolderName;
      item.status = p.newStatus;
      const note = `Deferred ${p.oldDate} -> ${p.newDate} (${reason})${p.oldStatus !== p.newStatus ? ` [reset ${p.oldStatus} -> ${p.newStatus}]` : ''}`;
      item.notes = item.notes ? `${item.notes} | ${note}` : note;

      const jobPath = path.join(BRIEFS_DIR, p.newFolderName, 'job.json');
      if (fs.existsSync(jobPath)) {
        const job = JSON.parse(fs.readFileSync(jobPath, 'utf8'));
        Object.assign(job, {
          publishDate: item.publishDate,
          publishAt: item.publishAt,
          folderName: item.folderName,
          status: item.status,
          notes: item.notes,
          updatedAt,
        });
        fs.writeFileSync(jobPath, JSON.stringify(job, null, 2) + '\n', 'utf8');
      }
    }

    for (const cal of new Set(plan.map((p) => p.cal))) {
      cal.data.items.sort((a, b) => a.publishDate.localeCompare(b.publishDate));
      cal.data.updatedAt = updatedAt;
      fs.writeFileSync(cal.filePath, JSON.stringify(cal.data, null, 2) + '\n', 'utf8');
      renderCalendarMarkdown(cal.data);
    }
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        dryRun,
        fromDate,
        days,
        reason,
        shiftedCount: plan.length,
        extraDaysSkippedForOccupiedDates: extraSkips,
        renamedFolders: renameOps.length,
        shiftedItems: summaryItems,
      },
      null,
      2
    )
  );
}

const { command, args, flags } = parseArgs(process.argv.slice(2));

switch (command) {
  case 'status':
    cmdStatus(flags);
    break;
  case 'next-d1':
    cmdNextD1(flags);
    break;
  case 'next-buffer':
    cmdNextBuffer(flags, 2);
    break;
  case 'validate-calendar':
    cmdValidateCalendar(args, flags);
    break;
  case 'render-md':
    cmdRenderMd(args);
    break;
  case 'approve-calendar':
    cmdApproveCalendar(args);
    break;
  case 'set-status':
    cmdSetStatus(args, flags);
    break;
  case 'swap-dates':
    cmdSwapDates(args, flags);
    break;
  case 'log-feedback':
    cmdLogFeedback(flags);
    break;
  case 'shift-schedule':
    cmdShiftSchedule(args, flags);
    break;
  default:
    console.error(`Unknown command: ${command}`);
    console.error('Available commands: status, next-d1, next-buffer, validate-calendar, render-md, approve-calendar, set-status, swap-dates, shift-schedule, log-feedback');
    process.exit(1);
}
