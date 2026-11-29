import fs from 'node:fs';
import path from 'node:path';
import { google } from 'googleapis';
import { getTokensDir, getRecentUploadCount, recordUploadQuota } from './publish-kit.js';

const TOKEN_FILE = () => path.join(getTokensDir(), 'youtube-token.json');

export function getYouTubeRedirectUri() {
  const port = process.env.OAUTH_CALLBACK_PORT || '48291';
  return `http://127.0.0.1:${port}/oauth2callback/youtube`;
}

export function createYouTubeOAuthClient() {
  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error(
      'Missing YOUTUBE_CLIENT_ID or YOUTUBE_CLIENT_SECRET in mcp-publisher/.env. See docs/MCP-AUTO-UPLOAD-GUIDE.md.'
    );
  }
  return new google.auth.OAuth2(clientId, clientSecret, getYouTubeRedirectUri());
}

export function loadYouTubeTokens() {
  const f = TOKEN_FILE();
  if (!fs.existsSync(f)) return null;
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}

export function saveYouTubeTokens(tokens) {
  fs.writeFileSync(TOKEN_FILE(), JSON.stringify(tokens, null, 2), 'utf8');
}

export function getYouTubeAuthStatus() {
  const configured = Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET);
  const hasToken = fs.existsSync(TOKEN_FILE());
  const audited = String(process.env.YOUTUBE_APP_AUDITED || 'false').toLowerCase() === 'true';
  return {
    configured,
    authenticated: hasToken,
    audited,
    recentUploads24h: getRecentUploadCount('youtube'),
    recommendedDailyCap: 5,
  };
}

/**
 * Upload a YouTube Short via official YouTube Data API v3 (`videos.insert`).
 * Enforces official compliance flags: selfDeclaredMadeForKids, containsSyntheticMedia,
 * and unaudited private-lock transparency.
 */
export async function uploadYouTubeShort({
  videoPath,
  title,
  description,
  tags = [],
  privacyStatus = 'private',
  publishAt = null,
  containsSyntheticMedia = false,
  categoryId = '2', // 2 = Autos & Vehicles (ideal for Motorsport / Ackermann GARAGE!)
}) {
  const recent = getRecentUploadCount('youtube');
  if (recent >= 5) {
    throw new Error(
      `Local safety guardrail triggered: ${recent} YouTube uploads already sent in the last 24h (default API quota is 10,000 units/day ≈ 6 uploads). Wait 24h or request quota extension.`
    );
  }

  const tokens = loadYouTubeTokens();
  if (!tokens) {
    throw new Error('YouTube is not authenticated yet. Run `npm run auth:youtube` inside mcp-publisher/ first.');
  }

  const oauth2Client = createYouTubeOAuthClient();
  oauth2Client.setCredentials(tokens);

  // Persist refreshed tokens cleanly if Google issues new access/refresh tokens
  oauth2Client.on('tokens', (newTokens) => {
    const merged = { ...loadYouTubeTokens(), ...newTokens };
    saveYouTubeTokens(merged);
  });

  const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

  const audited = String(process.env.YOUTUBE_APP_AUDITED || 'false').toLowerCase() === 'true';
  const effectivePrivacy = publishAt ? 'private' : (!audited ? 'private' : privacyStatus);

  // Ensure #Shorts tag is present in description for clean Shorts classification alongside 9:16 <=60s
  const finalDescription = /#shorts\b/i.test(description)
    ? description
    : `${description}\n\n#Shorts`;

  const statusObj = {
    privacyStatus: effectivePrivacy,
    selfDeclaredMadeForKids: false,
    containsSyntheticMedia: Boolean(containsSyntheticMedia),
  };
  if (publishAt) {
    statusObj.publishAt = publishAt;
  }

  const res = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {
        title: title.slice(0, 100),
        description: finalDescription.slice(0, 5000),
        tags: tags.slice(0, 20),
        categoryId,
        defaultLanguage: 'th',
      },
      status: statusObj,
    },
    media: {
      mimeType: 'video/mp4',
      body: fs.createReadStream(videoPath),
    },
  });

  const videoId = res.data?.id;
  recordUploadQuota('youtube', { videoId, title, privacyStatus: effectivePrivacy });

  return {
    ok: true,
    platform: 'youtube',
    videoId,
    studioUrl: `https://studio.youtube.com/video/${videoId}/edit`,
    shortsUrl: `https://youtube.com/shorts/${videoId}`,
    effectivePrivacy,
    publishAt: publishAt || null,
    containsSyntheticMedia: Boolean(containsSyntheticMedia),
    auditNote: audited
      ? 'App marked as Google-audited.'
      : 'YOUTUBE_APP_AUDITED=false: uploaded as private. Until Google Cloud YouTube API Compliance Audit is approved, API uploads stay locked to private by YouTube policy.',
  };
}
