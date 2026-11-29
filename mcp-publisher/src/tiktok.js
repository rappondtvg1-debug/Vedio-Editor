import fs from 'node:fs';
import path from 'node:path';
import { getTokensDir, getRecentUploadCount, recordUploadQuota } from './publish-kit.js';

const TOKEN_FILE = () => path.join(getTokensDir(), 'tiktok-token.json');
const TIKTOK_API_BASE = 'https://open.tiktokapis.com';

export function getTikTokRedirectUri() {
  const port = process.env.OAUTH_CALLBACK_PORT || '48291';
  return `http://127.0.0.1:${port}/oauth2callback/tiktok`;
}

export function loadTikTokTokens() {
  const f = TOKEN_FILE();
  if (!fs.existsSync(f)) return null;
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}

export function saveTikTokTokens(tokens) {
  fs.writeFileSync(TOKEN_FILE(), JSON.stringify(tokens, null, 2), 'utf8');
}

export function getTikTokAuthStatus() {
  const configured = Boolean(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET);
  const tokens = loadTikTokTokens();
  return {
    configured,
    authenticated: Boolean(tokens?.access_token),
    expiresAt: tokens?.expires_at || null,
    recentInboxUploads24h: getRecentUploadCount('tiktok'),
    recommendedDailyCap: 5,
  };
}

/**
 * Auto-refresh TikTok access_token (24h lifetime) using 365-day refresh_token.
 * Persists rotated refresh_token safely back to tokens/tiktok-token.json.
 */
async function getValidTikTokAccessToken() {
  const tokens = loadTikTokTokens();
  if (!tokens?.access_token) {
    throw new Error('TikTok is not authenticated yet. Run `npm run auth:tiktok` inside mcp-publisher/ first.');
  }

  const now = Date.now();
  if (tokens.expires_at && now < tokens.expires_at - 120_000) {
    return tokens.access_token;
  }

  if (!tokens.refresh_token) {
    throw new Error('TikTok access token expired and no refresh_token available. Re-run `npm run auth:tiktok`.');
  }

  const clientKey = process.env.TIKTOK_CLIENT_KEY;
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET;
  const body = new URLSearchParams({
    client_key: clientKey,
    client_secret: clientSecret,
    grant_type: 'refresh_token',
    refresh_token: tokens.refresh_token,
  });

  const resp = await fetch(`${TIKTOK_API_BASE}/v2/oauth/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = await resp.json();
  if (!resp.ok || data.error) {
    throw new Error(`TikTok token refresh failed: ${data.error_description || data.error || resp.statusText}`);
  }

  const updated = {
    ...tokens,
    ...data,
    expires_at: Date.now() + Number(data.expires_in || 86400) * 1000,
    updated_at: new Date().toISOString(),
  };
  saveTikTokTokens(updated);
  return updated.access_token;
}

/**
 * Official TikTok Content Posting API v2 — Inbox Drafts Upload (`video.upload` scope).
 * Sends the MP4 cleanly into the creator's TikTok App Inbox/Drafts (NOT auto-published!).
 * 100% policy-compliant with TikTok UX Guidelines (creator reviews sound, cover, caption, AIGC toggle in app and taps Post).
 */
export async function uploadTikTokInboxDraft({ videoPath }) {
  const recent = getRecentUploadCount('tiktok');
  if (recent >= 5) {
    throw new Error(
      `Local safety guardrail triggered: ${recent} TikTok Inbox Draft shares already sent in the last 24h (TikTok limits pending inbox shares to 5 per 24h). Finish or clear drafts in your TikTok app first.`
    );
  }

  const accessToken = await getValidTikTokAccessToken();
  const stat = fs.statSync(videoPath);
  const videoSize = stat.size;

  // TikTok FILE_UPLOAD chunk rules:
  // - Single chunk if <= 64 MB (or 10 MB chunks for larger files, final chunk may hold remainder up to 128 MB)
  const CHUNK_SIZE = videoSize <= 64 * 1024 * 1024 ? videoSize : 10 * 1024 * 1024;
  const totalChunkCount = videoSize <= 64 * 1024 * 1024
    ? 1
    : Math.floor(videoSize / CHUNK_SIZE);

  // Step 1: Initialize Inbox Draft Upload (`/v2/post/publish/inbox/video/init/`)
  const initResp = await fetch(`${TIKTOK_API_BASE}/v2/post/publish/inbox/video/init/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify({
      source_info: {
        source: 'FILE_UPLOAD',
        video_size: videoSize,
        chunk_size: CHUNK_SIZE,
        total_chunk_count: totalChunkCount,
      },
    }),
  });

  const initJson = await initResp.json();
  if (!initResp.ok || (initJson.error && initJson.error.code !== 'ok')) {
    throw new Error(
      `TikTok Inbox init failed (${initJson.error?.code || initResp.status}): ${initJson.error?.message || JSON.stringify(initJson)}`
    );
  }

  const publishId = initJson.data.publish_id;
  const uploadUrl = initJson.data.upload_url;

  // Step 2: Upload MP4 chunks cleanly via PUT with exact Content-Range headers
  const fd = fs.openSync(videoPath, 'r');
  try {
    for (let i = 0; i < totalChunkCount; i++) {
      const start = i * CHUNK_SIZE;
      const endExclusive = i === totalChunkCount - 1 ? videoSize : start + CHUNK_SIZE;
      const chunkLen = endExclusive - start;
      const buf = Buffer.allocUnsafe(chunkLen);
      fs.readSync(fd, buf, 0, chunkLen, start);

      const putResp = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'video/mp4',
          'Content-Length': String(chunkLen),
          'Content-Range': `bytes ${start}-${endExclusive - 1}/${videoSize}`,
        },
        body: buf,
      });

      if (!putResp.ok && putResp.status !== 206) {
        const errText = await putResp.text();
        throw new Error(`TikTok chunk ${i + 1}/${totalChunkCount} upload failed (${putResp.status}): ${errText}`);
      }
    }
  } finally {
    fs.closeSync(fd);
  }

  // Step 3: Poll publish status briefly (respecting TikTok 30 req/min status fetch limit)
  let statusData = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    await new Promise((r) => setTimeout(r, 3000));
    const stResp = await fetch(`${TIKTOK_API_BASE}/v2/post/publish/status/fetch/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify({ publish_id: publishId }),
    });
    const stJson = await stResp.json();
    statusData = stJson.data || stJson;
    if (statusData?.status && !['PROCESSING_UPLOAD', 'PROCESSING_DOWNLOAD'].includes(statusData.status)) {
      break;
    }
  }

  recordUploadQuota('tiktok', { publishId, file: path.basename(videoPath), mode: 'inbox_draft' });

  return {
    ok: true,
    platform: 'tiktok',
    mode: 'inbox_draft',
    publishId,
    status: statusData?.status || 'SEND_TO_USER_INBOX',
    nextStep:
      'คลิปถูกส่งเข้า TikTok App Inbox/Drafts แล้ว! เปิดแอป TikTok → แตะการแจ้งเตือน "Your video is ready" → วาง Caption/Hashtags + ตรวจเพลง/ปก + กด Post ได้เลย (100% ถูกกฎ TikTok)',
  };
}
