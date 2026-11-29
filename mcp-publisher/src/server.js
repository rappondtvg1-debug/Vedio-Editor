import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  listPublishKits,
  loadPublishKit,
  computeConfirmToken,
  getExportsDir,
  hasEmoji,
  stripEmojis,
} from './publish-kit.js';
import { getYouTubeAuthStatus, uploadYouTubeShort } from './youtube.js';
import { getTikTokAuthStatus, uploadTikTokInboxDraft } from './tiktok.js';

// Load mcp-publisher/.env quietly (never pollute stdout on a Stdio MCP server)
dotenv.config({ path: path.resolve(import.meta.dirname, '..', '.env') });

const server = new McpServer({
  name: 'ackermann-publisher',
  version: '1.0.0',
});

function jsonResult(obj, isError = false) {
  return {
    content: [{ type: 'text', text: JSON.stringify(obj, null, 2) }],
    isError,
  };
}

// ------------------------------------------------------------------
// Tool 1: list_publish_kits
// ------------------------------------------------------------------
server.tool(
  'list_publish_kits',
  'List all dated publish folders inside Exports/YYYY-MM-DD_<slug>/ along with duration (<=60s compliance), cover/caption status, and YouTube/TikTok OAuth readiness.',
  {},
  async () => {
    const kits = listPublishKits();
    return jsonResult({
      exportsDir: getExportsDir(),
      authStatus: {
        youtube: getYouTubeAuthStatus(),
        tiktok: getTikTokAuthStatus(),
      },
      publishKits: kits,
    });
  }
);

// ------------------------------------------------------------------
// Tool 2: inspect_publish_kit
// ------------------------------------------------------------------
server.tool(
  'inspect_publish_kit',
  'Inspect one dated Exports folder in detail: probes MP4 specs (duration <= 60s, 1080x1920 9:16), parses Title, Caption, Hashtags, and checks upload readiness.',
  {
    folder_name: z
      .string()
      .describe('Exact dated folder name under Exports/, e.g. "2026-11-30_marc-marquez-farewell-2026"'),
    version: z
      .string()
      .optional()
      .describe('Optional version override like "v2". Defaults to highest version in the folder.'),
  },
  async ({ folder_name, version }) => {
    try {
      const kit = loadPublishKit(folder_name, version || null);
      return jsonResult({
        ok: true,
        kit: {
          folderName: kit.folderName,
          publishDate: kit.publishDate,
          videoFile: path.basename(kit.videoPath),
          coverFile: kit.coverPath ? path.basename(kit.coverPath) : null,
          captionFile: kit.captionPath ? path.basename(kit.captionPath) : null,
          videoSpecs: kit.videoInfo,
          metadata: kit.metadata,
        },
        authStatus: {
          youtube: getYouTubeAuthStatus(),
          tiktok: getTikTokAuthStatus(),
        },
      });
    } catch (err) {
      return jsonResult({ ok: false, error: err.message }, true);
    }
  }
);

// ------------------------------------------------------------------
// Tool 3: publish_youtube_short (Official Data API v3 + Human-in-the-Loop)
// ------------------------------------------------------------------
server.tool(
  'publish_youtube_short',
  'Upload a <=60s 9:16 video to YouTube Shorts via official YouTube Data API v3. ALWAYS call first with dry_run=true to show the user a preview and obtain confirm_token. Never set dry_run=false until the human explicitly approves.',
  {
    folder_name: z.string().describe('Dated folder name inside Exports/'),
    version: z.string().optional().describe('Optional version like "v2" (defaults to latest)'),
    title_override: z.string().max(100).optional().describe('Optional override for YouTube Shorts Title'),
    privacy_status: z
      .enum(['private', 'unlisted', 'public'])
      .default('private')
      .describe('Target privacy status. Unaudited Google Cloud apps are locked to private by YouTube policy.'),
    publish_at: z
      .string()
      .optional()
      .describe('Optional RFC 3339 scheduled publish timestamp, e.g. "2026-11-30T11:00:00+07:00" (requires privacy_status=private)'),
    contains_synthetic_media: z
      .boolean()
      .default(false)
      .describe('YouTube official AI disclosure flag: set true if clip includes realistic AI-generated/altered scenes or cloned voices.'),
    dry_run: z
      .boolean()
      .default(true)
      .describe('Safety default true: validates specs and returns preview + confirm_token without uploading.'),
    confirm_token: z
      .string()
      .optional()
      .describe('Required ONLY when dry_run=false after showing the dry-run preview to the user and receiving approval.'),
  },
  async ({
    folder_name,
    version,
    title_override,
    privacy_status,
    publish_at,
    contains_synthetic_media,
    dry_run,
    confirm_token,
  }) => {
    try {
      const kit = loadPublishKit(folder_name, version || null);
      if (!kit.videoInfo.isShortCompliant) {
        return jsonResult(
          {
            ok: false,
            blockedReason: 'Video failed Ackermann <=60s / 9:16 Shorts compliance gate.',
            violations: kit.videoInfo.violations,
            videoSpecs: kit.videoInfo,
          },
          true
        );
      }

      const finalTitle = (title_override || kit.metadata.youtubeTitle || kit.stem).trim();
      if (hasEmoji(finalTitle)) {
        return jsonResult(
          {
            ok: false,
            blockedReason: 'Video title failed Ackermann No-Emoji Title rule (AGENTS.md Section 1.5).',
            rejectedTitle: finalTitle,
            suggestedCleanTitle: stripEmojis(finalTitle),
            hint: 'Remove all emojis from the title or pass title_override with the clean text.',
          },
          true
        );
      }
      const finalDescription = kit.metadata.caption || finalTitle;
      const expectedToken = computeConfirmToken({
        platform: 'youtube',
        folderName: kit.folderName,
        stem: kit.stem,
        title: finalTitle,
        privacyStatus: privacy_status,
        publishAt: publish_at || null,
        containsSyntheticMedia: contains_synthetic_media,
      });

      const authStatus = getYouTubeAuthStatus();

      if (dry_run) {
        return jsonResult({
          ok: true,
          mode: 'DRY_RUN_PREVIEW',
          platform: 'youtube',
          compliancePassed: true,
          authStatus,
          previewPayload: {
            videoFile: path.basename(kit.videoPath),
            durationSeconds: kit.videoInfo.durationSeconds,
            sizeMB: kit.videoInfo.sizeMB,
            title: finalTitle,
            descriptionPreview: finalDescription.slice(0, 400),
            tags: kit.metadata.tags,
            privacyStatus: publish_at ? 'private (scheduled)' : (!authStatus.audited ? 'private (unaudited app lock)' : privacy_status),
            publishAt: publish_at || null,
            containsSyntheticMedia: contains_synthetic_media,
            categoryId: '2 (Autos & Vehicles)',
          },
          confirm_token: expectedToken,
          humanApprovalInstruction:
            'Present this preview to the user. ONLY AFTER explicit user approval, re-call publish_youtube_short with dry_run=false and confirm_token="' +
            expectedToken +
            '".',
        });
      }

      if (confirm_token !== expectedToken) {
        return jsonResult(
          {
            ok: false,
            error:
              'Human-in-the-Loop guardrail: Invalid or missing confirm_token. Run with dry_run=true first, show the preview to the user, and pass the exact confirm_token after approval.',
          },
          true
        );
      }

      const result = await uploadYouTubeShort({
        videoPath: kit.videoPath,
        title: finalTitle,
        description: finalDescription,
        tags: kit.metadata.tags,
        privacyStatus: privacy_status,
        publishAt: publish_at || null,
        containsSyntheticMedia: contains_synthetic_media,
      });

      return jsonResult(result);
    } catch (err) {
      return jsonResult({ ok: false, error: err.message }, true);
    }
  }
);

// ------------------------------------------------------------------
// Tool 4: upload_tiktok_draft (Official Content Posting API v2 Inbox Drafts)
// ------------------------------------------------------------------
server.tool(
  'upload_tiktok_draft',
  'Upload a <=60s 9:16 video cleanly into the creator TikTok App Inbox/Drafts via official Content Posting API v2 (`video.upload` scope). Never auto-posts publicly without human review in the TikTok app. ALWAYS call dry_run=true first.',
  {
    folder_name: z.string().describe('Dated folder name inside Exports/'),
    version: z.string().optional().describe('Optional version like "v2" (defaults to latest)'),
    dry_run: z
      .boolean()
      .default(true)
      .describe('Safety default true: validates specs and returns preview + confirm_token without uploading.'),
    confirm_token: z
      .string()
      .optional()
      .describe('Required ONLY when dry_run=false after showing the dry-run preview to the user and receiving approval.'),
  },
  async ({ folder_name, version, dry_run, confirm_token }) => {
    try {
      const kit = loadPublishKit(folder_name, version || null);
      if (!kit.videoInfo.isShortCompliant) {
        return jsonResult(
          {
            ok: false,
            blockedReason: 'Video failed Ackermann <=60s / 9:16 compliance gate.',
            violations: kit.videoInfo.violations,
            videoSpecs: kit.videoInfo,
          },
          true
        );
      }

      const expectedToken = computeConfirmToken({
        platform: 'tiktok_inbox',
        folderName: kit.folderName,
        stem: kit.stem,
      });

      const authStatus = getTikTokAuthStatus();

      if (dry_run) {
        return jsonResult({
          ok: true,
          mode: 'DRY_RUN_PREVIEW',
          platform: 'tiktok',
          endpoint: 'POST /v2/post/publish/inbox/video/init/ (Inbox Drafts — 100% policy-safe)',
          compliancePassed: true,
          authStatus,
          previewPayload: {
            videoFile: path.basename(kit.videoPath),
            durationSeconds: kit.videoInfo.durationSeconds,
            sizeMB: kit.videoInfo.sizeMB,
            readyToPasteCaption: kit.metadata.caption,
            coverFile: kit.coverPath ? path.basename(kit.coverPath) : null,
          },
          uxNotice:
            'Per TikTok UX Guidelines, this uploads to your TikTok App Inbox as a DRAFT (will NOT go live automatically). Open TikTok mobile app notification to attach sound/caption/AIGC toggle and tap Post.',
          confirm_token: expectedToken,
          humanApprovalInstruction:
            'Present this preview to the user. ONLY AFTER explicit user approval, re-call upload_tiktok_draft with dry_run=false and confirm_token="' +
            expectedToken +
            '".',
        });
      }

      if (confirm_token !== expectedToken) {
        return jsonResult(
          {
            ok: false,
            error:
              'Human-in-the-Loop guardrail: Invalid or missing confirm_token. Run with dry_run=true first, show the preview to the user, and pass the exact confirm_token after approval.',
          },
          true
        );
      }

      const result = await uploadTikTokInboxDraft({ videoPath: kit.videoPath });
      return jsonResult({
        ...result,
        readyToPasteCaption: kit.metadata.caption,
        pinnedCommentIdea: kit.metadata.pinnedComment,
      });
    } catch (err) {
      return jsonResult({ ok: false, error: err.message }, true);
    }
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[ackermann-publisher] MCP stdio server ready.');
}

main().catch((err) => {
  console.error('[ackermann-publisher] Fatal startup error:', err);
  process.exit(1);
});
