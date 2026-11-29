import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import { getTikTokRedirectUri, saveTikTokTokens } from './tiktok.js';

dotenv.config({ path: path.resolve(import.meta.dirname, '..', '.env') });

const PORT = Number(process.env.OAUTH_CALLBACK_PORT || 48291);
const clientKey = process.env.TIKTOK_CLIENT_KEY;
const clientSecret = process.env.TIKTOK_CLIENT_SECRET;

if (!clientKey || !clientSecret) {
  console.error('Missing TIKTOK_CLIENT_KEY or TIKTOK_CLIENT_SECRET in mcp-publisher/.env');
  process.exit(1);
}

// PKCE (S256) + CSRF state — TikTok Desktop Login Kit v2 strictly requires lowercase HEX code_challenge!
const state = crypto.randomBytes(16).toString('hex');
const codeVerifier = crypto.randomBytes(32).toString('hex');
const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('hex');

const params = new URLSearchParams({
  client_key: clientKey,
  scope: 'user.info.basic,video.upload',
  response_type: 'code',
  redirect_uri: getTikTokRedirectUri(),
  state,
  code_challenge: codeChallenge,
  code_challenge_method: 'S256',
});

const authUrl = `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`;

console.log('\n=== Ackermann GARAGE — TikTok Content Posting API (Inbox Drafts) OAuth 2.0 Setup ===');
console.log('Redirect URI:', getTikTokRedirectUri());
console.log('Scopes: user.info.basic, video.upload (Inbox Drafts — 100% policy-safe!)');
console.log('\n1. Open this URL in your browser and authorize your TikTok account:\n');
console.log(authUrl);
console.log('\nWaiting for TikTok OAuth callback on http://127.0.0.1:' + PORT + ' ...\n');

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    if (url.pathname !== '/oauth2callback/tiktok') {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const returnedState = url.searchParams.get('state');
    const code = url.searchParams.get('code');
    const error = url.searchParams.get('error');

    if (error) {
      res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<h2>TikTok OAuth Error</h2><p>${error}</p>`);
      console.error('TikTok OAuth rejected:', error);
      server.close();
      process.exit(1);
    }

    if (returnedState !== state || !code) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('State mismatch or missing code.');
      return;
    }

    const tokenResp = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: clientKey,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: getTikTokRedirectUri(),
        code_verifier: codeVerifier,
      }),
    });

    const data = await tokenResp.json();
    if (!tokenResp.ok || data.error) {
      throw new Error(data.error_description || data.error || JSON.stringify(data));
    }

    saveTikTokTokens({
      ...data,
      expires_at: Date.now() + Number(data.expires_in || 86400) * 1000,
      saved_at: new Date().toISOString(),
    });

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h2>TikTok OAuth Connected!</h2><p>Tokens saved locally to <code>mcp-publisher/tokens/tiktok-token.json</code>. You can close this tab.</p>');
    console.log('SUCCESS! Saved TikTok OAuth tokens to mcp-publisher/tokens/tiktok-token.json');
    server.close();
    process.exit(0);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Token exchange failed: ' + err.message);
    console.error('Token exchange failed:', err);
    server.close();
    process.exit(1);
  }
});

server.listen(PORT, '127.0.0.1');
