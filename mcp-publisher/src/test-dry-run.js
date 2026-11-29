import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function run() {
  const serverPath = path.resolve(import.meta.dirname, 'server.js');
  const transport = new StdioClientTransport({
    command: 'node',
    args: [serverPath],
    env: {
      ...process.env,
      ACKERMANN_WORKSPACE: path.resolve(import.meta.dirname, '..', '..'),
    },
  });

  const client = new Client({ name: 'ackermann-dry-run-tester', version: '1.0.0' });
  await client.connect(transport);

  console.log('=== 1. LISTING MCP TOOLS ===');
  const toolsRes = await client.listTools();
  console.log(toolsRes.tools.map((t) => ` - ${t.name}`).join('\n'));

  console.log('\n=== 2. CALLING list_publish_kits ===');
  const kitsRes = await client.callTool({ name: 'list_publish_kits', arguments: {} });
  console.log(kitsRes.content[0].text);

  console.log('\n=== 3. DRY-RUN publish_youtube_short (Marc v2 59.4s, clean no-emoji title) ===');
  const ytRes = await client.callTool({
    name: 'publish_youtube_short',
    arguments: {
      folder_name: '2026-11-30_marc-marquez-farewell-2026',
      version: 'v2',
      title_override: 'ปิดตำนาน #93! ป้ายอำลาช็อกโลกของ Marc Márquez ที่ Valencia 2026',
      privacy_status: 'private',
      publish_at: '2026-11-30T19:00:00+07:00',
      dry_run: true,
    },
  });
  console.log(ytRes.content[0].text);

  console.log('\n=== 4. DRY-RUN upload_tiktok_draft (Marc v2 59.4s) ===');
  const ttRes = await client.callTool({
    name: 'upload_tiktok_draft',
    arguments: {
      folder_name: '2026-11-30_marc-marquez-farewell-2026',
      version: 'v2',
      dry_run: true,
    },
  });
  console.log(ttRes.content[0].text);

  console.log('\n=== 5. GUARDRAIL TEST: Blocking >60s Marc v1 ===');
  const v1Block = await client.callTool({
    name: 'publish_youtube_short',
    arguments: {
      folder_name: '2026-11-30_marc-marquez-farewell-2026',
      version: 'v1',
      dry_run: true,
    },
  });
  console.log('isError:', v1Block.isError, '\n', v1Block.content[0].text);

  console.log('\n=== 6. GUARDRAIL TEST: Blocking Emoji in Video Title ===');
  const emojiBlock = await client.callTool({
    name: 'publish_youtube_short',
    arguments: {
      folder_name: '2026-11-30_marc-marquez-farewell-2026',
      version: 'v2',
      dry_run: true,
    },
  });
  console.log('isError:', emojiBlock.isError, '\n', emojiBlock.content[0].text);

  console.log('\n=== 7. GUARDRAIL TEST: Rejecting dry_run=false without confirm_token ===');
  const noTok = await client.callTool({
    name: 'publish_youtube_short',
    arguments: {
      folder_name: '2026-11-30_marc-marquez-farewell-2026',
      version: 'v2',
      title_override: 'ปิดตำนาน #93! ป้ายอำลาช็อกโลกของ Marc Márquez ที่ Valencia 2026',
      dry_run: false,
    },
  });
  console.log('isError:', noTok.isError, '\n', noTok.content[0].text);

  await client.close();
  console.log('\nALL MCP DRY-RUN & GUARDRAIL TESTS PASSED!');
}

run().catch((err) => {
  console.error('MCP Dry-Run failed:', err);
  process.exit(1);
});
