#!/usr/bin/env node
/**
 * Ackermann Thailand — Performance Analytics Tracker (scripts/analytics-tracker.mjs)
 *
 * Records REAL YouTube Shorts & TikTok analytics at 24h, 72h, and 7d checkpoints
 * into Memory/analytics-log.json and diagnoses Hook / Storytelling / Retention /
 * Payoff / Shareability / Audience Match issues from actual data.
 *
 * Usage:
 *   node scripts/analytics-tracker.mjs record \
 *     --slug 2026-12-15_nurburgring-24h-2023-ferrari-296-gt3-champions \
 *     --platform youtube_shorts --window 24h --format world_champions \
 *     --shown 1200 --views 840 --viewed-pct 70.0 --avd 34.5 --apv 72.0 \
 *     --likes 42 --shares 8 --comments 6 --subs 5 --privacy public
 *
 *   node scripts/analytics-tracker.mjs report
 */

import fs from 'fs';
import path from 'path';

const LOG_PATH = path.resolve(process.cwd(), 'Memory', 'analytics-log.json');

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    } else {
      args._.push(a);
    }
  }
  return args;
}

function num(v) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function diagnose(m) {
  const issues = [];
  if (m.privacy && m.privacy.toLowerCase() !== 'public') {
    issues.push('Distribution / Privacy Check (video is not Public)');
  }
  if (m.shownInFeed !== null && m.shownInFeed < 500) {
    issues.push('Distribution / Privacy Check (Shown in Feed < 500)');
  }
  if (m.viewedVsSwipedAwayPct !== null && m.viewedVsSwipedAwayPct < 60) {
    issues.push('Hook (Viewed vs Swiped Away < 60%)');
  }
  if (m.avgPctViewed !== null && m.avgPctViewed < 65) {
    issues.push(
      m.viewedVsSwipedAwayPct !== null && m.viewedVsSwipedAwayPct >= 60
        ? 'Storytelling / Retention (Hook passed but APV < 65%)'
        : 'Retention (APV < 65%)'
    );
  }
  if (m.avgPctViewed !== null && m.avgPctViewed >= 75) {
    if (m.likesPerViewsPct !== null && m.likesPerViewsPct < 3.0) {
      issues.push('Payoff / Audience Match (High APV but Likes/Views < 3%)');
    }
    if (m.sharesPerViewsPct !== null && m.sharesPerViewsPct < 0.4) {
      issues.push('Shareability (Shares/Views < 0.4%)');
    }
    if (m.commentsPerViewsPct !== null && m.commentsPerViewsPct < 0.2) {
      issues.push('Discussion / Payoff (Comments/Views < 0.2%)');
    }
  }
  if (issues.length === 0) {
    issues.push('Healthy / Scale Candidate');
  }
  return issues;
}

function loadLog() {
  return JSON.parse(fs.readFileSync(LOG_PATH, 'utf8'));
}

function saveLog(data) {
  fs.writeFileSync(LOG_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

const args = parseArgs(process.argv.slice(2));
const cmd = args._[0];

if (cmd === 'record') {
  const slug = args.slug;
  const platform = args.platform;
  const windowLabel = args.window;
  if (!slug || !['youtube_shorts', 'tiktok'].includes(platform) || !['24h', '72h', '7d'].includes(windowLabel)) {
    console.error('Usage: node scripts/analytics-tracker.mjs record --slug <slug> --platform <youtube_shorts|tiktok> --window <24h|72h|7d> [--shown N] [--views N] [--viewed-pct N] [--avd N] [--apv N] [--likes N] [--shares N] [--comments N] [--subs N] [--format <fmt>] [--privacy <public|private|scheduled>]');
    process.exit(1);
  }

  const views = num(args.views);
  const likes = num(args.likes);
  const shares = num(args.shares);
  const comments = num(args.comments);
  const pct = (part, total) => (part !== null && total !== null && total > 0 ? Number(((part / total) * 100).toFixed(2)) : null);

  const metrics = {
    shownInFeed: num(args.shown),
    views,
    viewedVsSwipedAwayPct: num(args['viewed-pct']),
    avgViewDurationSec: num(args.avd),
    avgPctViewed: num(args.apv),
    likes,
    likesPerViewsPct: pct(likes, views),
    shares,
    sharesPerViewsPct: pct(shares, views),
    comments,
    commentsPerViewsPct: pct(comments, views),
    subscribersGained: num(args.subs),
    privacy: args.privacy || 'public',
  };

  const entry = {
    recordedAt: new Date().toISOString(),
    slug,
    format: args.format || null,
    platform,
    checkpoint: windowLabel,
    metrics,
    diagnosis: diagnose(metrics),
    notes: args.notes || null,
  };

  const log = loadLog();
  log.entries = log.entries.filter(
    (e) => !(e.slug === slug && e.platform === platform && e.checkpoint === windowLabel)
  );
  log.entries.push(entry);
  saveLog(log);
  console.log(JSON.stringify({ ok: true, entry }, null, 2));
} else if (cmd === 'report') {
  const log = loadLog();
  if (log.entries.length === 0) {
    console.log(JSON.stringify({ ok: true, totalEntries: 0, message: 'No real analytics recorded yet. Use `record` after collecting YouTube Studio / TikTok Analytics.' }, null, 2));
  } else {
    console.log(JSON.stringify({ ok: true, totalEntries: log.entries.length, entries: log.entries }, null, 2));
  }
} else {
  console.log('Commands:\n  record --slug <slug> --platform <youtube_shorts|tiktok> --window <24h|72h|7d> ...\n  report');
}
