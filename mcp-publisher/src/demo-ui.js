import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { listPublishKits, loadPublishKit } from './publish-kit.js';
import { getTikTokRedirectUri, loadTikTokTokens, saveTikTokTokens, uploadTikTokInboxDraft } from './tiktok.js';

dotenv.config({ path: path.resolve(import.meta.dirname, '..', '.env') });

const PORT = Number(process.env.OAUTH_CALLBACK_PORT || 48291);
let pendingOAuth = null;

async function fetchTikTokUser() {
  const tokens = loadTikTokTokens();
  if (!tokens?.access_token) return null;
  try {
    const r = await fetch('https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const j = await r.json();
    if (j.error?.code === 'ok' && j.data?.user) return j.data.user;
  } catch {}
  return null;
}

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Ackermann Garage Draft Sync — Desktop Studio</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; background: #0c0d12; color: #f3f5fa; }
  .wrap { max-width: 820px; margin: 36px auto; padding: 0 20px; }
  .header { display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 1px solid #242736; padding-bottom: 18px; margin-bottom: 24px; }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand img { width: 52px; height: 52px; border-radius: 12px; border: 1px solid #ff3b52; }
  .brand h1 { font-size: 22px; margin: 0; }
  .brand p { font-size: 13px; color: #9ea6bc; margin: 3px 0 0; }
  .badge { font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 999px; background: #1d2130; color: #ffd866; border: 1px solid #393f56; }
  .card { background: #151722; border: 1px solid #262a3b; border-radius: 14px; padding: 22px; margin-bottom: 18px; }
  .card h2 { font-size: 16px; margin: 0 0 14px; color: #ffffff; display: flex; align-items: center; gap: 8px; }
  .step-num { display: inline-flex; width: 24px; height: 24px; border-radius: 50%; background: #ff3b52; color: #fff; font-size: 13px; align-items: center; justify-content: center; font-weight: 800; }
  .user-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .user-info { display: flex; align-items: center; gap: 12px; }
  .user-info img { width: 44px; height: 44px; border-radius: 50%; border: 2px solid #29d884; object-fit: cover; }
  .btn { cursor: pointer; border: none; border-radius: 10px; font-weight: 700; font-size: 14px; padding: 11px 20px; transition: opacity .15s; }
  .btn:disabled { opacity: .45; cursor: not-allowed; }
  .btn-tiktok { background: #fe2c55; color: #fff; }
  .btn-secondary { background: #262b3d; color: #e8ecf5; }
  select { width: 100%; padding: 11px 14px; border-radius: 10px; background: #0f1119; color: #fff; border: 1px solid #32374d; font-size: 14px; }
  .preview-grid { display: grid; grid-template-columns: 140px 1fr; gap: 18px; margin-top: 16px; align-items: start; }
  .cover-box { width: 140px; height: 248px; border-radius: 10px; overflow: hidden; background: #0a0b10; border: 1px solid #2c3145; }
  .cover-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .meta-item { font-size: 13px; color: #cfd6e8; margin-bottom: 8px; line-height: 1.5; }
  .meta-item strong { color: #ffd866; }
  .notice { margin-top: 14px; padding: 14px 16px; border-radius: 10px; background: rgba(255, 216, 102, 0.08); border: 1px solid rgba(255, 216, 102, 0.35); font-size: 13px; color: #f6e7b4; line-height: 1.5; }
  .consent { display: flex; align-items: flex-start; gap: 10px; margin: 14px 0 16px; font-size: 13px; color: #e8edf8; cursor: pointer; }
  .consent input { margin-top: 3px; width: 16px; height: 16px; accent-color: #fe2c55; }
  .status-box { margin-top: 14px; padding: 14px 16px; border-radius: 10px; background: #0e1017; border: 1px solid #2c3145; font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; white-space: pre-wrap; display: none; }
  .status-ok { border-color: #29d884; color: #a7f5cc; }
  .status-err { border-color: #ff4a60; color: #ffb3be; }
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <div class="brand">
      <img src="/icon.png" alt="Ackermann Garage" />
      <div>
        <h1>Ackermann Garage Draft Sync</h1>
        <p>Desktop Motorsport Creator Studio · Official TikTok Login Kit &amp; Content Posting API (Inbox Drafts)</p>
      </div>
    </div>
    <div class="badge">Desktop · Drafts Mode</div>
  </div>

  <!-- Step 1: Login Kit -->
  <div class="card">
    <h2><span class="step-num">1</span> TikTok Account Authorization (Login Kit · <code>user.info.basic</code> &amp; <code>video.upload</code>)</h2>
    <div class="user-row">
      <div class="user-info" id="user-box">
        <span style="color:#9ea6bc;font-size:14px;">Checking connected TikTok account...</span>
      </div>
      <div style="display:flex;gap:10px;">
        <button class="btn btn-tiktok" id="btn-login" onclick="window.location.href='/auth/start'">Connect / Re-authorize TikTok</button>
      </div>
    </div>
  </div>

  <!-- Step 2: Select Video & Explicit User Consent -->
  <div class="card">
    <h2><span class="step-num">2</span> Select Rendered Video &amp; Send to TikTok Drafts Inbox (<code>video.upload</code>)</h2>
    <select id="kit-select"></select>

    <div class="preview-grid" id="kit-preview"></div>

    <div class="notice">
      <strong>TikTok Drafts Disclosure:</strong> Clicking <em>Send to TikTok Drafts</em> uploads this MP4 file directly into your TikTok mobile app <strong>Inbox / Drafts</strong> via <code>/v2/post/publish/inbox/video/init/</code>. <strong>Videos are NOT auto-published publicly</strong> — open the notification inside the TikTok mobile app to review, select music/caption, and manually tap Post.
    </div>

    <label class="consent">
      <input type="checkbox" id="chk-consent" />
      <span>I have reviewed this video (&le; 60s, 9:16 vertical) and explicitly consent to transfer it to my TikTok App Inbox as a draft for manual editing and publishing.</span>
    </label>

    <button class="btn btn-tiktok" id="btn-upload" disabled>Send to TikTok Drafts</button>
    <div class="status-box" id="status-box"></div>
  </div>
</div>

<script>
let kits = [];
let currentUser = null;

async function init() {
  const r = await fetch('/api/state');
  const data = await r.json();
  currentUser = data.user;
  kits = data.kits || [];

  const ubox = document.getElementById('user-box');
  if (currentUser) {
    ubox.innerHTML =
      (currentUser.avatar_url ? '<img src="' + currentUser.avatar_url + '" />' : '') +
      '<div><div style="font-weight:700;font-size:15px;color:#29d884;">Connected: @' + currentUser.display_name + '</div>' +
      '<div style="font-size:12px;color:#9ea6bc;">Scopes granted: user.info.basic, video.upload (Sandbox)</div></div>';
  } else {
    ubox.innerHTML = '<div style="color:#ffd866;font-size:14px;">Not connected yet — click <strong>Connect / Re-authorize TikTok</strong> to log in via TikTok Login Kit.</div>';
  }

  const sel = document.getElementById('kit-select');
  sel.innerHTML = kits.map((k, idx) =>
    '<option value="' + idx + '">' + k.folderName + ' — ' + k.latestVideo + ' (' + k.durationSeconds + 's)</option>'
  ).join('');
  sel.onchange = renderPreview;
  renderPreview();
  updateBtn();
}

function renderPreview() {
  const k = kits[Number(document.getElementById('kit-select').value || 0)];
  if (!k) return;
  document.getElementById('kit-preview').innerHTML =
    '<div class="cover-box"><img src="/cover?folder=' + encodeURIComponent(k.folderName) + '" /></div>' +
    '<div>' +
      '<div class="meta-item"><strong>Video File:</strong> ' + k.latestVideo + '</div>' +
      '<div class="meta-item"><strong>Specs:</strong> 1080&times;1920 (9:16) &middot; ' + k.durationSeconds + 's &middot; ' + (k.isShortCompliant ? 'Compliant (&le;60s)' : 'Non-compliant') + '</div>' +
      '<div class="meta-item"><strong>Suggested Title:</strong> ' + (k.youtubeTitle || '-') + '</div>' +
      '<div class="meta-item"><strong>Endpoint:</strong> <code>POST /v2/post/publish/inbox/video/init/</code> (FILE_UPLOAD)</div>' +
    '</div>';
}

function updateBtn() {
  const ok = Boolean(currentUser) && document.getElementById('chk-consent').checked;
  document.getElementById('btn-upload').disabled = !ok;
}
document.getElementById('chk-consent').onchange = updateBtn;

document.getElementById('btn-upload').onclick = async () => {
  const k = kits[Number(document.getElementById('kit-select').value || 0)];
  const btn = document.getElementById('btn-upload');
  const box = document.getElementById('status-box');
  btn.disabled = true;
  box.style.display = 'block';
  box.className = 'status-box';
  box.textContent =
    '1/3 Initializing TikTok Inbox upload (/v2/post/publish/inbox/video/init/)...\\n' +
    '2/3 Streaming MP4 video chunks to TikTok...\\n' +
    '3/3 Polling publish status... (please wait ~20-30s)';

  try {
    const r = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folderName: k.folderName })
    });
    const res = await r.json();
    if (!res.ok) throw new Error(res.error || 'Upload failed');
    box.className = 'status-box status-ok';
    box.textContent =
      'SUCCESS — Video transferred to TikTok Drafts Inbox!\\n' +
      'Publish ID : ' + res.publishId + '\\n' +
      'API Status : ' + res.status + '\\n' +
      'Next Step  : Open TikTok mobile app notification to edit and manually publish.';
  } catch (e) {
    box.className = 'status-box status-err';
    box.textContent = 'ERROR: ' + e.message;
  } finally {
    updateBtn();
  }
};

init();
</script>
</body>
</html>`;

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

    if (url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(HTML);
      return;
    }

    if (url.pathname === '/icon.png') {
      const iconPath = path.resolve(import.meta.dirname, '..', '..', 'Raw Footages', 'logos', 'ackermann-app-icon-1024.png');
      res.writeHead(200, { 'Content-Type': 'image/png' });
      fs.createReadStream(iconPath).pipe(res);
      return;
    }

    if (url.pathname === '/cover') {
      const folder = url.searchParams.get('folder');
      const kit = loadPublishKit(folder);
      if (!kit.coverPath) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'image/png' });
      fs.createReadStream(kit.coverPath).pipe(res);
      return;
    }

    if (url.pathname === '/api/state') {
      const [user, kits] = await Promise.all([fetchTikTokUser(), Promise.resolve(listPublishKits())]);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user, kits }));
      return;
    }

    if (url.pathname === '/auth/start') {
      const state = crypto.randomBytes(16).toString('hex');
      const codeVerifier = crypto.randomBytes(32).toString('hex');
      const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('hex');
      pendingOAuth = { state, codeVerifier };
      const params = new URLSearchParams({
        client_key: process.env.TIKTOK_CLIENT_KEY,
        scope: 'user.info.basic,video.upload',
        response_type: 'code',
        redirect_uri: getTikTokRedirectUri(),
        state,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
      });
      res.writeHead(302, { Location: `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}` });
      res.end();
      return;
    }

    if (url.pathname === '/oauth2callback/tiktok') {
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      if (!pendingOAuth || state !== pendingOAuth.state || !code) {
        res.writeHead(400, { 'Content-Type': 'text/plain' });
        res.end('Invalid OAuth state or missing code.');
        return;
      }
      const tokenResp = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_key: process.env.TIKTOK_CLIENT_KEY,
          client_secret: process.env.TIKTOK_CLIENT_SECRET,
          code,
          grant_type: 'authorization_code',
          redirect_uri: getTikTokRedirectUri(),
          code_verifier: pendingOAuth.codeVerifier,
        }),
      });
      const data = await tokenResp.json();
      if (!tokenResp.ok || data.error) throw new Error(data.error_description || data.error);
      saveTikTokTokens({
        ...data,
        expires_at: Date.now() + Number(data.expires_in || 86400) * 1000,
        saved_at: new Date().toISOString(),
      });
      pendingOAuth = null;
      res.writeHead(302, { Location: '/' });
      res.end();
      return;
    }

    if (url.pathname === '/api/upload' && req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      const { folderName } = JSON.parse(body);
      const kit = loadPublishKit(folderName);
      const result = await uploadTikTokInboxDraft({ videoPath: kit.videoPath });
      // Wait up to 30s more if still PROCESSING_UPLOAD so demo video shows SEND_TO_USER_INBOX cleanly!
      let finalStatus = result.status;
      if (result.publishId && finalStatus !== 'SEND_TO_USER_INBOX') {
        const t = loadTikTokTokens();
        for (let i = 0; i < 8; i++) {
          await new Promise((r) => setTimeout(r, 3500));
          const sr = await fetch('https://open.tiktokapis.com/v2/post/publish/status/fetch/', {
            method: 'POST',
            headers: { Authorization: `Bearer ${t.access_token}`, 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({ publish_id: result.publishId }),
          });
          const sj = await sr.json();
          if (sj.data?.status) finalStatus = sj.data.status;
          if (finalStatus === 'SEND_TO_USER_INBOX' || finalStatus === 'FAILED') break;
        }
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ...result, status: finalStatus }));
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: err.message }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n=== Ackermann Garage Draft Sync — Demo UI Ready ===`);
  console.log(`Open in browser: http://127.0.0.1:${PORT}/`);
  console.log(`Press Ctrl+C to stop after recording your TikTok App Review demo video.\n`);
});
