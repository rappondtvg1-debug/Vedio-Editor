/**
 * Ackermann Thailand — Secure Local Video Registry & Auto-Thumbnail Generator for LINE
 * Registers local MP4s under random unguessable tokens and serves them via ngrok HTTPS.
 */

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const REGISTRY_PATH = path.join(__dirname, '.media-registry.json');
const THUMBS_DIR = path.join(__dirname, '.thumbs');

export function loadMediaRegistry() {
  try {
    return JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function saveMediaRegistry(reg) {
  fs.writeFileSync(REGISTRY_PATH, JSON.stringify(reg, null, 2) + '\n', 'utf8');
}

export async function getNgrokPublicUrl() {
  try {
    const res = await fetch('http://127.0.0.1:4040/api/tunnels');
    if (!res.ok) return null;
    const data = await res.json();
    const httpsTunnel = (data.tunnels || []).find((t) => typeof t.public_url === 'string' && t.public_url.startsWith('https://'));
    return httpsTunnel ? httpsTunnel.public_url.replace(/\/$/, '') : null;
  } catch {
    return null;
  }
}

export function registerVideoForLine(mp4Path) {
  const absMp4 = path.resolve(mp4Path);
  if (!fs.existsSync(absMp4)) {
    throw new Error(`Video file not found: ${absMp4}`);
  }

  const reg = loadMediaRegistry();
  // Reuse token if exact same file path already registered
  for (const [tok, info] of Object.entries(reg)) {
    if (info.mp4Path === absMp4 && fs.existsSync(info.thumbPath)) {
      return { token: tok, ...info };
    }
  }

  const token = crypto.randomBytes(12).toString('hex');
  fs.mkdirSync(THUMBS_DIR, { recursive: true });
  const thumbPath = path.join(THUMBS_DIR, `${token}.jpg`);

  try {
    execFileSync(
      'ffmpeg',
      ['-y', '-v', 'error', '-ss', '1.5', '-i', absMp4, '-vframes', '1', '-q:v', '3', thumbPath],
      { stdio: 'ignore' }
    );
  } catch {
    execFileSync(
      'ffmpeg',
      ['-y', '-v', 'error', '-i', absMp4, '-vframes', '1', '-q:v', '3', thumbPath],
      { stdio: 'ignore' }
    );
  }

  const sizeMB = Number((fs.statSync(absMp4).size / (1024 * 1024)).toFixed(2));
  const record = {
    mp4Path: absMp4,
    thumbPath,
    sizeMB,
    createdAt: new Date().toISOString(),
  };
  reg[token] = record;
  saveMediaRegistry(reg);
  return { token, ...record };
}

export function findLatestDraftVideo() {
  const hfDir = path.join(ROOT_DIR, 'hyperframes');
  if (!fs.existsSync(hfDir)) return null;
  const candidates = [];
  for (const entry of fs.readdirSync(hfDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const draftPath = path.join(hfDir, entry.name, 'preview', 'draft.mp4');
    if (fs.existsSync(draftPath)) {
      const stat = fs.statSync(draftPath);
      candidates.push({ slug: entry.name, path: draftPath, mtimeMs: stat.mtimeMs, sizeMB: Number((stat.size / (1024 * 1024)).toFixed(2)) });
    }
  }
  candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return candidates[0] || null;
}
