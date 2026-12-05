import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

export function getWorkspaceRoot() {
  return path.resolve(process.env.ACKERMANN_WORKSPACE || path.resolve(import.meta.dirname, '..', '..'));
}

export function getExportsDir() {
  return path.join(getWorkspaceRoot(), 'Exports');
}

export function getTokensDir() {
  const dir = path.resolve(import.meta.dirname, '..', 'tokens');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/**
 * Probe video stream specs via ffprobe to enforce Ackermann <=60s & 9:16 compliance.
 */
export function probeVideo(videoPath) {
  const raw = execFileSync(
    'ffprobe',
    [
      '-v', 'error',
      '-show_entries', 'format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels',
      '-of', 'json',
      videoPath,
    ],
    { encoding: 'utf8' }
  );
  const data = JSON.parse(raw);
  const v = (data.streams || []).find((s) => s.codec_type === 'video') || {};
  const a = (data.streams || []).find((s) => s.codec_type === 'audio') || {};
  const duration = Number(data.format?.duration || 0);
  const sizeBytes = Number(data.format?.size || 0);
  const width = Number(v.width || 0);
  const height = Number(v.height || 0);

  const violations = [];
  if (duration <= 0) violations.push('Could not read valid video duration.');
  if (duration > 60.0) violations.push(`Duration ${duration.toFixed(2)}s exceeds strict <=60.0s Shorts/Reels cap.`);
  if (width !== 1080 || height !== 1920) {
    violations.push(`Resolution is ${width}x${height}; expected vertical 1080x1920 (9:16).`);
  }
  if (!a.codec_name) violations.push('Missing audio stream.');

  return {
    durationSeconds: Number(duration.toFixed(3)),
    sizeBytes,
    sizeMB: Number((sizeBytes / (1024 * 1024)).toFixed(2)),
    width,
    height,
    videoCodec: v.codec_name || 'unknown',
    audioCodec: a.codec_name || 'none',
    fps: v.r_frame_rate || 'unknown',
    isShortCompliant: violations.length === 0,
    violations,
  };
}

/**
 * Parse Ackermann Exports/YYYY-MM-DD_<slug>/<slug>-vX-caption.md cleanly.
 */
export function parseCaptionMarkdown(mdText) {
  const getSection = (headingPattern) => {
    const regex = new RegExp(`##\\s+[^\\n]*${headingPattern}[^\\n]*\\r?\\n([\\s\\S]*?)(?=\\r?\\n---\\r?\\n|\\r?\\n##\\s|$)`, 'i');
    const match = mdText.match(regex);
    return match ? match[1].trim() : '';
  };

  const ytTitle = getSection('YouTube Shorts Title').replace(/^>\s*/gm, '').trim();
  const captionBlock = getSection('TikTok / IG Reels').trim();
  const pinnedComment = getSection('Pinned Comment').trim();

  // Include Unicode Marks (\p{M}) so Thai vowels/tone marks (ี, ์, ่, ื, etc.) never truncate hashtags
  const hashtags = Array.from(new Set((captionBlock.match(/#[\p{L}\p{M}\p{N}_]+/gu) || [])));
  const tagsClean = hashtags
    .map((h) => h.replace(/^#/, ''))
    .filter((t) => !/^\d+$/.test(t));

  return {
    youtubeTitle: ytTitle,
    caption: captionBlock,
    hashtags,
    tags: tagsClean,
    pinnedComment,
  };
}

/**
 * Extract version number from filename like slug-v2.mp4 -> 2
 */
function parseVersion(filename) {
  const m = filename.match(/-v(\d+)\.mp4$/i);
  return m ? Number(m[1]) : 0;
}

function listProjectSubdirs(exportsDir) {
  if (!fs.existsSync(exportsDir)) return [];
  return fs.readdirSync(exportsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^[\w.-]+$/.test(d.name) && !d.name.startsWith('.') && !/^\d{4}-\d{2}-\d{2}_/.test(d.name))
    .map((d) => d.name)
    .sort();
}

function isInsideDir(childPath, parentPath) {
  const c = path.resolve(childPath);
  const p = path.resolve(parentPath);
  return c === p || c.startsWith(p.endsWith(path.sep) ? p : p + path.sep);
}

/**
 * List all dated publish kit folders in Exports/YYYY-MM-DD_<slug>/
 * AND all project subfolders like Exports/Short/YYYY-MM-DD_<slug>/
 * and Exports/100-days-100-drivers/YYYY-MM-DD_<slug>/.
 */
export function listPublishKits() {
  const exportsDir = getExportsDir();
  if (!fs.existsSync(exportsDir)) return [];

  const kits = [];
  const scanDir = (baseDir, projectSubdir = null) => {
    const entries = fs.readdirSync(baseDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^\d{4}-\d{2}-\d{2}_/.test(d.name))
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const d of entries) {
      const folderPath = path.join(baseDir, d.name);
      const files = fs.readdirSync(folderPath);
      const mp4s = files
        .filter((f) => f.toLowerCase().endsWith('.mp4'))
        .sort((a, b) => parseVersion(b) - parseVersion(a));

      const latestMp4 = mp4s[0] || null;
      const stem = latestMp4 ? latestMp4.replace(/\.mp4$/i, '') : null;
      const coverFile = stem && files.includes(`${stem}-cover.png`) ? `${stem}-cover.png` : null;
      const captionFile = stem && files.includes(`${stem}-caption.md`) ? `${stem}-caption.md` : null;

      let videoInfo = null;
      if (latestMp4) {
        try {
          videoInfo = probeVideo(path.join(folderPath, latestMp4));
        } catch (e) {
          videoInfo = { error: e.message };
        }
      }

      let youtubeTitle = null;
      if (captionFile) {
        const parsed = parseCaptionMarkdown(fs.readFileSync(path.join(folderPath, captionFile), 'utf8'));
        youtubeTitle = parsed.youtubeTitle;
      }

      kits.push({
        folderName: d.name,
        relativeFolder: projectSubdir ? `${projectSubdir}/${d.name}` : d.name,
        project: projectSubdir || 'Short',
        projectSubdir,
        track: projectSubdir === '100-days-100-drivers' ? '100drivers' : 'main',
        publishDate: d.name.slice(0, 10),
        slug: d.name.slice(11),
        latestVideo: latestMp4,
        availableVersions: mp4s,
        hasCover: Boolean(coverFile),
        hasCaption: Boolean(captionFile),
        youtubeTitle,
        durationSeconds: videoInfo?.durationSeconds ?? null,
        isShortCompliant: videoInfo?.isShortCompliant ?? false,
        violations: videoInfo?.violations ?? [],
      });
    }
  };

  scanDir(exportsDir, null);
  for (const sub of listProjectSubdirs(exportsDir)) {
    scanDir(path.join(exportsDir, sub), sub);
  }

  return kits.sort((a, b) => a.publishDate.localeCompare(b.publishDate) || a.folderName.localeCompare(b.folderName));
}

/**
 * Resolve and inspect a specific dated folder (optionally a specific version like "v2").
 * Supports "Short/YYYY-MM-DD_<slug>", "100-days-100-drivers/YYYY-MM-DD_<slug>",
 * OR short "YYYY-MM-DD_<slug>" (auto-resolved across Exports/ and all project subdirs).
 */
export function loadPublishKit(folderName, version = null) {
  // Prevent path traversal strictly
  const raw = String(folderName || '').trim();
  if (!raw || raw.includes('..') || raw.includes('\\') || raw.startsWith('/')) {
    throw new Error('Invalid folder_name. Pass a dated folder name under Exports/ (e.g. "2026-12-08_100d-day01-max-verstappen", "Short/...", or "100-days-100-drivers/...").');
  }

  const exportsDir = getExportsDir();
  const projectSubdirs = listProjectSubdirs(exportsDir);
  const parts = raw.split('/').filter(Boolean);
  let folderPath = null;
  let baseFolderName = null;
  let projectSubdir = null;

  if (parts.length === 2) {
    if (!/^[\w.-]+$/.test(parts[0]) || parts[0].startsWith('.') || !/^\d{4}-\d{2}-\d{2}_[\w.-]+$/.test(parts[1])) {
      throw new Error(`Invalid nested folder_name "${raw}".`);
    }
    projectSubdir = parts[0];
    baseFolderName = parts[1];
    folderPath = path.join(exportsDir, projectSubdir, baseFolderName);
  } else if (parts.length === 1) {
    baseFolderName = parts[0];
    const direct = path.join(exportsDir, baseFolderName);
    if (fs.existsSync(direct) && fs.statSync(direct).isDirectory()) {
      folderPath = direct;
    } else {
      for (const sub of projectSubdirs) {
        const nested = path.join(exportsDir, sub, baseFolderName);
        if (fs.existsSync(nested) && fs.statSync(nested).isDirectory()) {
          projectSubdir = sub;
          folderPath = nested;
          break;
        }
      }
    }
  } else {
    throw new Error('Invalid folder_name depth. Stay within Exports/<folder> or Exports/<project>/<folder>.');
  }

  if (!folderPath || !fs.existsSync(folderPath) || !fs.statSync(folderPath).isDirectory()) {
    throw new Error(`Publish folder not found in Exports/ or project subfolders (${projectSubdirs.join(', ') || 'none'}): ${raw}`);
  }

  const realExports = fs.realpathSync(exportsDir);
  const realFolder = fs.realpathSync(folderPath);
  if (!isInsideDir(realFolder, realExports)) {
    throw new Error('Path traversal blocked: resolved path escapes Exports/.');
  }

  const files = fs.readdirSync(folderPath);
  const mp4s = files
    .filter((f) => f.toLowerCase().endsWith('.mp4'))
    .sort((a, b) => parseVersion(b) - parseVersion(a));

  if (mp4s.length === 0) {
    throw new Error(`No .mp4 files found in ${folderPath}`);
  }

  let selectedMp4 = mp4s[0];
  if (version) {
    const cleanVer = version.toLowerCase().startsWith('v') ? version.toLowerCase() : `v${version}`;
    const match = mp4s.find((f) => f.toLowerCase().endsWith(`-${cleanVer}.mp4`));
    if (!match) {
      throw new Error(`Version ${cleanVer} not found in ${baseFolderName}. Available: ${mp4s.join(', ')}`);
    }
    selectedMp4 = match;
  }

  const stem = selectedMp4.replace(/\.mp4$/i, '');
  const videoPath = path.join(folderPath, selectedMp4);
  const coverPath = path.join(folderPath, `${stem}-cover.png`);
  const captionPath = path.join(folderPath, `${stem}-caption.md`);

  const videoInfo = probeVideo(videoPath);
  const parsedCaption = fs.existsSync(captionPath)
    ? parseCaptionMarkdown(fs.readFileSync(captionPath, 'utf8'))
    : { youtubeTitle: '', caption: '', hashtags: [], tags: [], pinnedComment: '' };

  return {
    folderName: baseFolderName,
    relativeFolder: projectSubdir ? `${projectSubdir}/${baseFolderName}` : baseFolderName,
    projectSubdir,
    publishDate: baseFolderName.slice(0, 10),
    folderPath,
    stem,
    videoPath,
    coverPath: fs.existsSync(coverPath) ? coverPath : null,
    captionPath: fs.existsSync(captionPath) ? captionPath : null,
    videoInfo,
    metadata: parsedCaption,
  };
}

/**
 * Enforce Ackermann workspace rule: Video titles MUST NOT contain any emojis.
 */
const EMOJI_TEST_REGEX = /[\p{Extended_Pictographic}\uFE0F\u200D]/u;
const EMOJI_STRIP_REGEX = /[\p{Extended_Pictographic}\uFE0F\u200D]/gu;

export function hasEmoji(text) {
  return Boolean(text && EMOJI_TEST_REGEX.test(text));
}

export function stripEmojis(text) {
  return String(text || '')
    .replace(EMOJI_STRIP_REGEX, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Deterministic short-lived confirmation token bound to exact publish parameters
 * so an AI Agent CANNOT fire a real upload without first previewing and getting user approval.
 */
export function computeConfirmToken(payload) {
  const daySalt = new Date().toISOString().slice(0, 10);
  const canonical = JSON.stringify({ ...payload, daySalt });
  return crypto.createHash('sha256').update(canonical).digest('hex').slice(0, 12).toUpperCase();
}

/**
 * Local daily quota tracker to stay well inside YouTube (10,000 units/day) & TikTok (5 inbox shares/24h) limits.
 */
export function readQuotaLog() {
  const file = path.join(getTokensDir(), 'quota-log.json');
  if (!fs.existsSync(file)) return { youtube: [], tiktok: [] };
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return { youtube: [], tiktok: [] };
  }
}

export function recordUploadQuota(platform, entry) {
  const file = path.join(getTokensDir(), 'quota-log.json');
  const log = readQuotaLog();
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  log[platform] = (log[platform] || []).filter((x) => x.ts > cutoff);
  log[platform].push({ ts: Date.now(), ...entry });
  fs.writeFileSync(file, JSON.stringify(log, null, 2), 'utf8');
  return log[platform].length;
}

export function getRecentUploadCount(platform) {
  const log = readQuotaLog();
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  return (log[platform] || []).filter((x) => x.ts > cutoff).length;
}
