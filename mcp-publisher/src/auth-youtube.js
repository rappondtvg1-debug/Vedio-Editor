import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import { createYouTubeOAuthClient, getYouTubeRedirectUri, saveYouTubeTokens } from './youtube.js';

dotenv.config({ path: path.resolve(import.meta.dirname, '..', '.env') });

const PORT = Number(process.env.OAUTH_CALLBACK_PORT || 48291);
const oauth2Client = createYouTubeOAuthClient();
const state = crypto.randomBytes(16).toString('hex');

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  prompt: 'consent', // Ensures Google issues a long-lived refresh_token
  scope: [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube.readonly',
  ],
  state,
});

console.log('\n=== Ackermann GARAGE — YouTube OAuth 2.0 Setup ===');
console.log('Redirect URI:', getYouTubeRedirectUri());
console.log('\n1. Open this URL in your browser and authorize your YouTube channel:\n');
console.log(authUrl);
console.log('\nWaiting for Google OAuth callback on http://127.0.0.1:' + PORT + ' ...\n');

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    if (url.pathname !== '/oauth2callback/youtube') {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const returnedState = url.searchParams.get('state');
    const code = url.searchParams.get('code');
    const error = url.searchParams.get('error');

    if (error) {
      res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<h2>YouTube OAuth Error</h2><p>${error}</p>`);
      console.error('OAuth rejected:', error);
      server.close();
      process.exit(1);
    }

    if (returnedState !== state || !code) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('State mismatch or missing authorization code.');
      return;
    }

    const { tokens } = await oauth2Client.getToken(code);
    saveYouTubeTokens(tokens);

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h2>YouTube OAuth Connected!</h2><p>Refresh token saved locally to <code>mcp-publisher/tokens/youtube-token.json</code>. You can close this tab.</p>');
    console.log('SUCCESS! Saved YouTube OAuth tokens to mcp-publisher/tokens/youtube-token.json');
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
