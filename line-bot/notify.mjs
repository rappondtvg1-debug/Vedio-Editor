#!/usr/bin/env node
/**
 * Ackermann Thailand — LINE Messaging API Outbound Notifier (line-bot/notify.mjs)
 * Supports clean Thai Flex Message Cards AND playable video messages streamed via ngrok!
 *
 * Usage:
 *   node line-bot/notify.mjs "ข้อความแจ้งเตือน"
 *   node line-bot/notify.mjs --test
 *   node line-bot/notify.mjs --event draft_ready --slug 100d-day09-michael-schumacher \
 *     --title "Michael Schumacher!! Day 9" --track "Track B · 100 Drivers (12:00)" \
 *     --date "2026-12-16" --duration "35.0s" \
 *     --video "hyperframes/100d-day09-michael-schumacher/preview/draft.mp4"
 *   node line-bot/notify.mjs --event uploaded --title "Ferrari 296 GT3" --date "15 ธ.ค. 18:30" --url "https://studio.youtube.com/..."
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDraftReviewFlex, buildUploadedFlex, quickReplyBar } from './flex.mjs';
import { getNgrokPublicUrl, registerVideoForLine } from './media.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV_PATH = path.join(__dirname, '.env');

export function loadLineEnv() {
  const env = { ...process.env };
  if (fs.existsSync(ENV_PATH)) {
    const raw = fs.readFileSync(ENV_PATH, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const k = trimmed.slice(0, eq).trim();
      let v = trimmed.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (!(k in process.env) || !process.env[k]) {
        env[k] = v;
      }
    }
  }
  return env;
}

export async function startLineLoading({ to, seconds = 60 } = {}) {
  const env = loadLineEnv();
  const token = env.LINE_CHANNEL_ACCESS_TOKEN;
  const chatId = to || env.LINE_OWNER_USER_ID;
  if (!token || token.includes('PASTE_YOUR_') || !chatId || chatId.includes('PASTE_YOUR_')) {
    return { ok: false, skipped: true };
  }
  const clamped = Math.max(5, Math.min(60, Math.round(seconds / 5) * 5));
  const res = await fetch('https://api.line.me/v2/bot/chat/loading/start', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ chatId, loadingSeconds: clamped }),
  });
  return { ok: res.ok, status: res.status };
}

async function signalLocalServer(endpoint, chatId) {
  const env = loadLineEnv();
  const port = Number(env.LINE_BOT_PORT || 48310);
  try {
    await fetch(`http://127.0.0.1:${port}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId: chatId || env.LINE_OWNER_USER_ID }),
    });
  } catch {
    // ignore if local server is offline
  }
}

export async function pushLineMessage(messages, { to, keepLoading = false } = {}) {
  const env = loadLineEnv();
  const token = env.LINE_CHANNEL_ACCESS_TOKEN;
  const userId = to || env.LINE_OWNER_USER_ID;

  if (!token || token.includes('PASTE_YOUR_')) {
    return { ok: false, skipped: true, reason: 'LINE_CHANNEL_ACCESS_TOKEN not configured in line-bot/.env' };
  }
  if (!userId || userId.includes('PASTE_YOUR_')) {
    return { ok: false, skipped: true, reason: 'LINE_OWNER_USER_ID not configured in line-bot/.env' };
  }

  const payloadMessages = Array.isArray(messages)
    ? messages
    : [{ type: 'text', text: String(messages), quickReply: quickReplyBar() }];

  const res = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ to: userId, messages: payloadMessages.slice(0, 5) }),
  });

  const bodyText = await res.text();
  if (!res.ok) {
    return { ok: false, status: res.status, error: bodyText };
  }
  if (keepLoading) {
    await startLineLoading({ to: userId, seconds: 60 });
    await signalLocalServer('/loading/start', userId);
  } else {
    await signalLocalServer('/loading/stop', userId);
  }
  return { ok: true, status: res.status };
}

export async function buildVideoMessage(videoPath) {
  const baseUrl = await getNgrokPublicUrl();
  if (!baseUrl) {
    return { ok: false, reason: 'ngrok tunnel not running on 127.0.0.1:4040' };
  }
  const media = registerVideoForLine(videoPath);
  return {
    ok: true,
    sizeMB: media.sizeMB,
    message: {
      type: 'video',
      originalContentUrl: `${baseUrl}/media/${media.token}.mp4`,
      previewImageUrl: `${baseUrl}/media/${media.token}-thumb.jpg`,
    },
  };
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        out[k] = next;
        i++;
      } else {
        out[k] = true;
      }
    } else {
      out._.push(a);
    }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  const args = parseArgs(process.argv.slice(2));
  const messages = [];

  if (args.video) {
    const vid = await buildVideoMessage(args.video);
    if (vid.ok) {
      messages.push(vid.message);
    } else {
      console.warn('[line-bot] video skipped:', vid.reason);
    }
  }

  if (args.loading) {
    const lr = await startLineLoading({ seconds: Number(args.seconds || 60) });
    console.log(JSON.stringify(lr, null, 2));
    if (!lr.ok) process.exitCode = 1;
  } else if (args.progress) {
    const result = await pushLineMessage(
      [{ type: 'text', text: String(args.progress), quickReply: quickReplyBar() }],
      { keepLoading: true }
    );
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
  } else if (args.test) {
    messages.push({
      type: 'text',
      text: 'ทดสอบเชื่อมต่อ LINE Ackermann Studio สำเร็จครับ! กดปุ่มลัดด้านล่างเพื่อเช็กสถานะ คิว หรือดูคลิปล่าสุดได้เลย',
      quickReply: quickReplyBar(),
    });
  } else if (args.event === 'draft_ready') {
    messages.push(
      buildDraftReviewFlex({
        slug: args.slug,
        title: args.title || 'คลิปใหม่พร้อมตรวจ',
        trackLabel: args.track,
        publishDate: args.date,
        duration: args.duration,
        detail: args.detail,
      })
    );
  } else if (args.event === 'uploaded') {
    messages.push(
      buildUploadedFlex({
        title: args.title || 'อัปโหลด YouTube เรียบร้อย',
        publishDate: args.date,
        detail: args.detail,
        url: args.url,
      })
    );
  } else if (args.event === 'blocker') {
    messages.push({
      type: 'text',
      text: `แจ้งเตือนติดปัญหา: ${args.title || ''}\n${args.detail || ''}`.trim(),
      quickReply: quickReplyBar(),
    });
  } else if (args._.length > 0) {
    messages.push({ type: 'text', text: args._.join(' '), quickReply: quickReplyBar() });
  } else if (messages.length === 0) {
    console.error('Usage: node line-bot/notify.mjs "<message>" | --test | --event <draft_ready|uploaded|blocker> --title "..." [--video "<mp4>"]');
    process.exitCode = 1;
  }

  if (messages.length > 0) {
    const result = await pushLineMessage(messages);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
  }
}
