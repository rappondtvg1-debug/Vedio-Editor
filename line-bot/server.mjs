#!/usr/bin/env node
/**
 * Ackermann Thailand — LINE Messaging API Two-Way Webhook, Flex UI & Video Streamer (line-bot/server.mjs)
 * Pure Node.js (zero external dependencies).
 *
 * Endpoints:
 *   GET  /health              -> server & config status
 *   GET  /inbox               -> recent LINE commands from Memory/line-inbox.jsonl
 *   GET  /media/:token.mp4    -> HTTP Range-capable MP4 stream for LINE mobile video player
 *   GET  /media/:token-thumb.jpg -> Preview JPEG thumbnail for LINE video card
 *   POST /webhook             -> LINE Messaging API webhook receiver (text + postback buttons)
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDraftReviewFlex,
  buildHelpFlex,
  buildQueueFlex,
  buildStatusFlex,
  quickReplyBar,
} from './flex.mjs';
import { findLatestDraftVideo, loadMediaRegistry } from './media.mjs';
import { buildVideoMessage, loadLineEnv, startLineLoading } from './notify.mjs';

const activeLoadingTimers = new Map();

function beginLoadingLoop(chatId, maxMs = 10 * 60 * 1000) {
  stopLoadingLoop(chatId);
  const startedAt = Date.now();
  startLineLoading({ to: chatId, seconds: 60 }).catch(() => {});
  const timer = setInterval(() => {
    if (Date.now() - startedAt >= maxMs) {
      stopLoadingLoop(chatId);
      return;
    }
    startLineLoading({ to: chatId, seconds: 60 }).catch(() => {});
  }, 50_000);
  activeLoadingTimers.set(chatId, timer);
}

function stopLoadingLoop(chatId) {
  const existing = activeLoadingTimers.get(chatId);
  if (existing) {
    clearInterval(existing);
    activeLoadingTimers.delete(chatId);
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const BRIEFS_DIR = path.join(ROOT_DIR, 'Briefs');
const MEMORY_DIR = path.join(ROOT_DIR, 'Memory');
const INBOX_FILE = path.join(MEMORY_DIR, 'line-inbox.jsonl');

function verifySignature(rawBody, signature, secret) {
  if (!secret || secret.includes('PASTE_YOUR_')) return false;
  if (!signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('base64');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function replyLine(replyToken, messages, accessToken) {
  if (!replyToken || !accessToken || accessToken.includes('PASTE_YOUR_')) return { ok: false, skipped: true };
  const payloadMessages = Array.isArray(messages)
    ? messages
    : [{ type: 'text', text: String(messages).slice(0, 4900), quickReply: quickReplyBar() }];

  const res = await fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ replyToken, messages: payloadMessages.slice(0, 5) }),
  });
  return { ok: res.ok, status: res.status };
}

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function classifyCommand(text) {
  const t = text.trim();
  const lower = t.toLowerCase();
  if (lower === 'whoami' || lower === 'id') return 'whoami';
  if (lower === 'status' || t === 'สถานะ' || t === 'สถานะล่าสุด') return 'status';
  if (lower === 'queue' || t === 'คิว' || t === 'คิว 5 วัน') return 'queue';
  if (lower === 'latest' || t === 'ดูคลิปล่าสุด' || t === 'ส่งคลิป') return 'latest';
  if (lower === 'help' || t === 'ช่วย' || t === 'คำสั่ง' || t === 'คำสั่งทั้งหมด') return 'help';
  if (t.startsWith('ยืนยัน') || lower.startsWith('approve')) return 'approve';
  if (t.startsWith('ตัด') || lower.startsWith('cut')) return 'cut';
  if (t.startsWith('แก้') || t.startsWith('ขอแก้') || lower.startsWith('revise')) return 'revise';
  return 'instruction';
}

function appendInbox(entry) {
  fs.mkdirSync(MEMORY_DIR, { recursive: true });
  fs.appendFileSync(INBOX_FILE, JSON.stringify(entry) + '\n', 'utf8');
}

async function forwardToAntigravity(entry, env) {
  const addr = env.ANTIGRAVITY_LS_ADDRESS;
  const csrf = env.ANTIGRAVITY_CSRF_TOKEN;
  if (!addr || !csrf) return { forwarded: false, reason: 'ANTIGRAVITY_LS_ADDRESS not set' };
  try {
    const body = {
      title: `[LINE] ${entry.text.slice(0, 48)}`,
      tags: ['line-bot', entry.commandType],
      prompt: [
        {
          text: [
            `เจ้าของช่อง Ackermann Thailand ส่งคำสั่งเข้ามาทาง LINE (${entry.timestamp}):`,
            `"${entry.text}"`,
            '',
            'คำสั่งสำหรับคุณ Acker (Agent 1):',
            '1. ตอบคำถามหรือดำเนินการตามคำสั่งใน workspace F:\\AI\\ackermann-creator โดยยึดกฎใน AGENTS.md อย่างเคร่งครัด (ห้าม Publish โดยไม่ได้รับคำยืนยัน, ใช้ Pre-Render Draft ก่อนเรนเดอร์ 60fps)',
            '2. หากเป็นงานที่ใช้เวลานาน (เช่น ตัดต่อ/เรนเดอร์) ให้ส่งอัปเดตสั้นๆ ทีละขั้นด้วยคำสั่ง: node line-bot/notify.mjs --progress "กำลังตัดต่อ..." (จุด ... จะยังขยับต่อ)',
            '3. เมื่อได้คำตอบหรือดำเนินการเสร็จแล้ว ให้ส่งคำตอบภาษาไทยที่อ่านง่าย สั้น กระชับ กลับเข้าแชท LINE ทันทีด้วยคำสั่ง:',
            '   node line-bot/notify.mjs "<คำตอบของคุณ>"',
            '   (หากมีไฟล์วิดีโอ Pre-Render Draft ให้ส่งด้วย --event draft_ready --video "<path>" --title "..." --slug "..." ซึ่งจะหยุดจุด ... อัตโนมัติ)',
          ].join('\n'),
        },
      ],
    };
    if (env.ANTIGRAVITY_PROJECT_ID) body.projectId = env.ANTIGRAVITY_PROJECT_ID;
    const res = await fetch(`http://${addr}/product.v1.ConversationService/CreateConversation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Connect-Protocol-Version': '1',
        'x-antigravity-csrf-token': csrf,
      },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error('[line-bot] Antigravity bridge error:', res.status, text);
      return { forwarded: false, status: res.status };
    }
    return { forwarded: true, status: res.status };
  } catch (err) {
    console.error('[line-bot] Antigravity bridge exception:', err.message);
    return { forwarded: false, reason: err.message };
  }
}

function findCalendarMetaBySlug(slug) {
  const trackA = readJsonSafe(path.join(BRIEFS_DIR, 'calendar-2026-12.json'));
  const trackB = readJsonSafe(path.join(BRIEFS_DIR, 'series-100-drivers.json'));
  const hitA = (trackA?.items || []).find((i) => i.slug === slug);
  if (hitA) return { title: hitA.title, publishDate: hitA.publishDate, trackLabel: 'Track A · คลิปหลัก (18:30)' };
  const hitB = (trackB?.items || []).find((i) => i.slug === slug);
  if (hitB) return { title: hitB.title, publishDate: hitB.publishDate, trackLabel: 'Track B · 100 Drivers (12:00)' };
  return { title: slug, publishDate: null, trackLabel: 'Pre-Render Draft' };
}

async function handleLineEvent(event, env) {
  const userId = event.source?.userId || 'unknown';
  const token = env.LINE_CHANNEL_ACCESS_TOKEN;
  const allowedOwner = (env.LINE_OWNER_USER_ID || '').trim();
  const ownerConfigured = allowedOwner && !allowedOwner.includes('PASTE_YOUR_');

  // Handle 1-Tap Postback buttons on Flex Cards
  if (event.type === 'postback') {
    if (ownerConfigured && userId !== allowedOwner) return;
    const params = new URLSearchParams(event.postback?.data || '');
    const action = params.get('action') || 'instruction';
    const slug = params.get('slug') || 'latest';
    const entry = {
      id: `line-${Date.now()}`,
      timestamp: new Date().toISOString(),
      userId,
      commandType: action,
      slug,
      text: action === 'approve' ? `ยืนยัน ${slug}` : `ขอแก้ ${slug}`,
      status: 'pending',
    };
    appendInbox(entry);
    if (action === 'approve') {
      const fwd = await forwardToAntigravity(entry, env);
      const ack = fwd.forwarded
        ? `รับการยืนยันคลิป "${slug}" แล้วครับ กำลังดำเนินการให้...`
        : `รับการยืนยันคลิป "${slug}" เรียบร้อยครับ! บันทึกเข้าคิวให้คุณ Acker แล้ว`;
      await replyLine(event.replyToken, ack, token);
      if (fwd.forwarded) beginLoadingLoop(userId);
    } else {
      await replyLine(
        event.replyToken,
        `รับทราบครับว่าจะขอแก้คลิป "${slug}" — พิมพ์จุดที่อยากแก้ส่งต่อมาได้เลย (เช่น "แก้ ปรับช่วงเปิดให้ไวขึ้น") เดี๋ยวคุณ Acker ทำให้ทันทีครับ`,
        token
      );
    }
    return;
  }

  if (event.type !== 'message' || event.message?.type !== 'text') return;
  const text = (event.message.text || '').trim();
  const cmd = classifyCommand(text);

  if (cmd === 'whoami') {
    await replyLine(event.replyToken, `LINE User ID ของคุณคือ:\n${userId}`, token);
    return;
  }

  if (ownerConfigured && userId !== allowedOwner) {
    console.warn(`[line-bot] Ignored unauthorized userId=${userId}`);
    return;
  }

  const trackA = readJsonSafe(path.join(BRIEFS_DIR, 'calendar-2026-12.json'));
  const trackB = readJsonSafe(path.join(BRIEFS_DIR, 'series-100-drivers.json'));

  if (cmd === 'status') {
    await replyLine(event.replyToken, [buildStatusFlex({ trackA, trackB })], token);
    return;
  }
  if (cmd === 'queue') {
    await replyLine(event.replyToken, [buildQueueFlex({ trackA, trackB })], token);
    return;
  }
  if (cmd === 'help') {
    await replyLine(event.replyToken, [buildHelpFlex()], token);
    return;
  }
  if (cmd === 'latest') {
    const latest = findLatestDraftVideo();
    if (!latest) {
      await replyLine(event.replyToken, 'ตอนนี้ยังไม่มีไฟล์ Pre-Render Draft ในโฟลเดอร์ hyperframes/ ครับ', token);
      return;
    }
    const vid = await buildVideoMessage(latest.path);
    const meta = findCalendarMetaBySlug(latest.slug);
    const msgs = [];
    if (vid.ok) msgs.push(vid.message);
    msgs.push(
      buildDraftReviewFlex({
        slug: latest.slug,
        title: meta.title,
        trackLabel: meta.trackLabel,
        publishDate: meta.publishDate,
        detail: `ขนาดไฟล์ Draft: ${latest.sizeMB} MB`,
      })
    );
    await replyLine(event.replyToken, msgs, token);
    return;
  }

  const entry = {
    id: `line-${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId,
    commandType: cmd,
    text,
    status: 'pending',
  };
  appendInbox(entry);
  const fwd = await forwardToAntigravity(entry, env);
  const ack = fwd.forwarded
    ? 'รับทราบครับ กำลังทำให้...'
    : `รับคำสั่งเรียบร้อยครับ!\n"${text}"\n\nบันทึกเข้าคิวคุณ Acker แล้วครับ`;
  await replyLine(event.replyToken, ack, token);
  if (fwd.forwarded) beginLoadingLoop(userId);
}

function serveVideoFile(req, res, mp4Path) {
  const stat = fs.statSync(mp4Path);
  const total = stat.size;
  const range = req.headers.range;

  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    const start = match ? Number(match[1]) : 0;
    const end = match && match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'video/mp4',
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(mp4Path, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': total,
      'Accept-Ranges': 'bytes',
      'Content-Type': 'video/mp4',
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(mp4Path).pipe(res);
  }
}

const env = loadLineEnv();
const PORT = Number(env.LINE_BOT_PORT || 48310);

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/health') {
    const freshEnv = loadLineEnv();
    const hasSecret = Boolean(freshEnv.LINE_CHANNEL_SECRET && !freshEnv.LINE_CHANNEL_SECRET.includes('PASTE_YOUR_'));
    const hasToken = Boolean(freshEnv.LINE_CHANNEL_ACCESS_TOKEN && !freshEnv.LINE_CHANNEL_ACCESS_TOKEN.includes('PASTE_YOUR_'));
    const hasOwner = Boolean(freshEnv.LINE_OWNER_USER_ID && !freshEnv.LINE_OWNER_USER_ID.includes('PASTE_YOUR_'));
    const antigravityBridge = Boolean(freshEnv.ANTIGRAVITY_LS_ADDRESS && freshEnv.ANTIGRAVITY_CSRF_TOKEN);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, service: 'ackermann-line-bot', version: '2.1-antigravity-bridge', port: PORT, configured: { hasSecret, hasToken, hasOwner, antigravityBridge } }));
    return;
  }

  if (req.method === 'POST' && (url.pathname === '/loading/start' || url.pathname === '/loading/stop')) {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        const cid = body.chatId || loadLineEnv().LINE_OWNER_USER_ID;
        if (url.pathname === '/loading/start') beginLoadingLoop(cid);
        else stopLoadingLoop(cid);
      } catch {}
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/inbox') {
    const items = fs.existsSync(INBOX_FILE)
      ? fs.readFileSync(INBOX_FILE, 'utf8').trim().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)).slice(-30)
      : [];
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, count: items.length, items }));
    return;
  }

  // Serve registered video & thumbnail for LINE player
  const mediaMatch = /^\/media\/([a-f0-9]{24})(\.mp4|-thumb\.jpg)$/.exec(url.pathname);
  if ((req.method === 'GET' || req.method === 'HEAD') && mediaMatch) {
    const [, token, ext] = mediaMatch;
    const reg = loadMediaRegistry();
    const rec = reg[token];
    if (!rec) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const target = ext === '.mp4' ? rec.mp4Path : rec.thumbPath;
    if (!fs.existsSync(target)) {
      res.writeHead(404);
      res.end('File Missing');
      return;
    }
    if (ext === '.mp4') {
      if (req.method === 'HEAD') {
        const stat = fs.statSync(target);
        res.writeHead(200, { 'Content-Length': stat.size, 'Accept-Ranges': 'bytes', 'Content-Type': 'video/mp4' });
        res.end();
      } else {
        serveVideoFile(req, res, target);
      }
    } else {
      const stat = fs.statSync(target);
      res.writeHead(200, { 'Content-Length': stat.size, 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600' });
      if (req.method === 'HEAD') res.end();
      else fs.createReadStream(target).pipe(res);
    }
    return;
  }

  if (req.method === 'POST' && url.pathname === '/webhook') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      const rawBody = Buffer.concat(chunks);
      const freshEnv = loadLineEnv();
      const sig = req.headers['x-line-signature'];

      if (!verifySignature(rawBody, sig, freshEnv.LINE_CHANNEL_SECRET)) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'Invalid X-Line-Signature' }));
        return;
      }

      let payload;
      try {
        payload = JSON.parse(rawBody.toString('utf8'));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'Invalid JSON' }));
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));

      for (const ev of payload.events || []) {
        try {
          await handleLineEvent(ev, freshEnv);
        } catch (err) {
          console.error('[line-bot] event error:', err);
        }
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: false, error: 'Not Found' }));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[ackermann-line-bot v2] listening on http://127.0.0.1:${PORT} (Flex UI + Video Streamer)`);
});
