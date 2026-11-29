# คู่มือเชื่อม API & Local MCP อัปโหลดคลิปอัตโนมัติ (YouTube Shorts & TikTok) — แบบถูกกฎ 100%

คู่มือฉบับจับมือทำสำหรับช่อง **Ackermann GARAGE** (`F:\AI\ackermann-creator`) เพื่อเชื่อม **AI Agent (Antigravity)** ผ่าน **Local MCP Server (`mcp-publisher/`)** ยิงตรงเข้า **Official API ของ YouTube และ TikTok** โดยไม่เสี่ยง Shadowban หรือผิดเงื่อนไข ToS

---

## 1. สถาปัตยกรรมและหลักการ “ไม่โดนกฎ TikTok & YouTube”

| กฎเสี่ยงที่คนทั่วไปพลาด | วิธีที่ `ackermann-publisher` MCP ป้องกันไว้ในโค้ด |
| :--- | :--- |
| ใช้บอต Playwright/Selenium ล็อกอินคุกกี้ → เสี่ยง Shadowban / แบนช่อง | ใช้ **Official OAuth 2.0 API 100%** (`YouTube Data API v3` + `TikTok Content Posting API v2`) |
| บอตโพสต์ TikTok แบบไม่มีมนุษย์กดยืนยัน → ไม่ผ่าน TikTok UX Guidelines | ใช้โหมด **TikTok Inbox Drafts (`video.upload`)** ส่งไฟล์ MP4 เข้าไปรอในแอป TikTok ให้เราแตะดู+ใส่เพลง/ปก+กด Post เองใน 10 วิ |
| AI เผลอสั่งโพสต์เองโดยไม่ถามก่อน | บังคับระบบ **2-Step Human-in-the-Loop (`dry_run: true` + `confirm_token`)** — AI ต้องโชว์ Preview ให้เรายืนยันก่อนทุกครั้ง |
| เผลออัปโหลดคลิปยาว > 60 วิ จนไม่ติด YouTube Shorts | ตรวจ `ffprobe` อัตโนมัติก่อนยิง API **บล็อกทันที** ถ้าคลิป > `60.0s` หรือไม่ใช่ `1080×1920` |
| ยิงถี่เกินโควตาจนโดนแบนคีย์ | มี Local Daily Quota Guard (จำกัด YouTube ≤ 5 คลิป/24 ชม. จากโควตาฟรี ~6 คลิป, TikTok ≤ 5 inbox shares/24 ชม.) |
| กฎเปิดเผยสื่อ AI (AIGC Disclosure) | มีพารามิเตอร์ `contains_synthetic_media` ของ YouTube ตรงตามสเปก (เปิด `true` เมื่อคลิปมีฉาก AI เสมือนจริงหรือเสียง AI Clone; ฟุตเทจแข่งจริง/กราฟ 3D ตั้ง `false`) |
| Token/Secret หลุดขึ้น GitHub | `.gitignore` บล็อก `.env`, `mcp-publisher/tokens/`, `*client_secret*.json` ถาวร |

---

## 2. ขั้นตอนขอ API YouTube Data API v3 (ฟรี 100%)

### 2.1 สร้างโปรเจกต์และเปิด API บน Google Cloud Console
1. ไปที่ https://console.cloud.google.com/ → กด **New Project** ตั้งชื่อเช่น `Ackermann-Creator-Studio`
2. เมนูซ้ายไปที่ **APIs & Services → Library** → ค้นหา **`YouTube Data API v3`** → กด **Enable**
3. ไปที่ **Google Auth Platform / OAuth consent screen**:
   - เลือก **External** → ใส่ชื่อแอป `Ackermann GARAGE Publisher` และอีเมลช่องของคุณ
   - ในส่วน **Scopes** กด Add Scopes เลือกแค่ 2 ตัวที่จำเป็น:
     - `https://www.googleapis.com/auth/youtube.upload`
     - `https://www.googleapis.com/auth/youtube.readonly`
   - ในส่วน **Test users** กด **Add Users** → ใส่ Gmail ที่เป็นเจ้าของช่อง YouTube ของคุณ
4. ไปที่ **Clients / Credentials → Create Credentials → OAuth client ID**:
   - Application type: เลือก **Web application** *(แนะนำให้ใส่ Redirect URI ตรงเป๊ะ)*
   - Authorized redirect URIs: เพิ่มลิงก์นี้เป๊ะๆ:
     ```text
     http://127.0.0.1:48291/oauth2callback/youtube
     ```
   - กด **Create** แล้วก๊อป **`Client ID`** และ **`Client Secret`** เก็บไว้

### 2.2 ด่านสำคัญของ YouTube: การปลดล็อก “Private-Only” (Compliance Audit ฟรี)
> [!IMPORTANT]
> **กฎของ Google ตั้งแต่ปี 2020 เป็นต้นมา**: โปรเจกต์ Google Cloud ที่เพิ่งสร้างใหม่และยังไม่ผ่าน **YouTube API Services Compliance Audit** เวลาอัปโหลดผ่าน API คลิปจะถูก **ล็อกเป็น Private ถาวร** (แก้เป็น Public เองทีหลังก็ไม่ได้)
> - ระหว่างยังไม่ได้ยื่น Audit: คุณสามารถตั้ง `YOUTUBE_APP_AUDITED=false` ใน `.env` เพื่อทดสอบอัปโหลดแบบ Private ได้ก่อน
> - **วิธีปลดล็อกให้โพสต์ Public / ตั้งเวลา `publishAt` ได้ (ฟรี)**:
>   1. กรอกแบบฟอร์ม [YouTube API Services - Audit and Quota Extension Form](https://support.google.com/youtube/contact/yt_api_form)
>   2. อธิบายลักษณะการใช้งานตามจริง: *"Internal creator publishing workflow for my own motorsport channel (Ackermann GARAGE) with mandatory human preview & confirmation before uploading Shorts"*
>   3. อัดคลิปหน้าจอสั้นๆ (~1 นาที) แสดงหน้า OAuth Login + หน้า Preview/Confirm ก่อนอัปโหลด
>   4. เมื่อ Google อนุมัติแล้ว ค่อยเปลี่ยน `YOUTUBE_APP_AUDITED=true` ใน `.env` — จากนั้นจะสั่งอัปโหลด Public หรือตั้งเวลา `publish_at` ได้ทันที!

---

## 3. ขั้นตอนขอ API TikTok Content Posting API v2 (โหมด Inbox Drafts ฟรี 100%)

1. สมัครและเข้าไปที่ https://developers.tiktok.com/ → กด **Manage apps → Connect an app**
2. ตั้งชื่อแอปเช่น `Ackermann GARAGE Draft Sync` (ประเภท Web/Desktop)
3. กด **Add products** เพิ่มแค่ 2 ตัวนี้:
   - **Login Kit**
   - **Content Posting API** (เลือกใช้สิทธิ์ **`video.upload`** สำหรับส่งเข้า **Drafts / Inbox** — ไม่ต้องขอ Direct Post `video.publish` ที่ตรวจ UX เข้มงวดกว่ามาก!)
4. ในหน้าตั้งค่า **Login Kit → Redirect URI** ใส่ลิงก์นี้เป๊ะๆ:
   ```text
   http://127.0.0.1:48291/oauth2callback/tiktok
   ```
5. ไปที่ **Sandbox** (สำหรับใช้ส่วนตัวกับบัญชีตัวเองได้ทันที!) เพิ่มบัญชี TikTok ของช่องคุณเป็น **Target User** ใน Sandbox
6. ก๊อป **`Client Key`** และ **`Client Secret`** เก็บไว้

> [!TIP]
> **ข้อดีสุดๆ ของ TikTok Inbox Drafts (`video.upload`) สำหรับสาย Motorsport Edit**:
> คลิปที่ใช้เพลงดังเชิงพาณิชย์ (เช่น Coldplay – *Fix You*) ถ้ายิง Direct Post ตรงๆ อาจโดน TikTok ปิดเสียงลิขสิทธิ์ — แต่เมื่อส่งเข้า **Inbox Drafts** คุณสามารถเปิดแอป TikTok แตะเลือกเพลง Official จากคลังเสียง TikTok ซ้อนหรือปรับสมดุล เลือกปก และกด Post ได้ใน 10 วินาที ไม่มีปัญหาโดนปิดเสียงและไม่ผิดกฎ!

---

## 4. ตั้งค่า `.env` และ Login เชื่อมบัญชีบนเครื่อง (ทำครั้งเดียว)

1. คัดลอกไฟล์ตัวอย่างเป็น `.env` (ไฟล์นี้อยู่ใน `.gitignore` ไม่มีทางหลุดขึ้น GitHub):
   ```powershell
   cd F:\AI\ackermann-creator\mcp-publisher
   Copy-Item .env.example .env
   ```
2. เปิด `mcp-publisher\.env` แล้วกรอก `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`
3. รันสคริปต์ล็อกอิน OAuth ทีละแพลตฟอร์ม (เปิดลิงก์ในเบราว์เซอร์แล้วกด Allow — ระบบจะบันทึก Refresh Token ลง `mcp-publisher\tokens\` ให้อัตโนมัติ):
   ```powershell
   # เชื่อม YouTube
   npm run auth:youtube

   # เชื่อม TikTok (ใช้ PKCE S256 ตามสเปก TikTok v2)
   npm run auth:tiktok
   ```
4. ทดสอบระบบแบบยังไม่ยิงอัปโหลดจริง (Dry-Run):
   ```powershell
   npm run test:dry-run
   ```

---

## 5. ผูก Local MCP Server เข้า Antigravity (`mcp_config.json`)

เปิดไฟล์คอนฟิก Global MCP ของ Antigravity ที่:
`C:\Users\thana\.gemini\config\mcp_config.json` *(หรือดูตัวอย่างใน `mcp-publisher/mcp_config.example.json`)*

เพิ่มบล็อก `"ackermann-publisher"` เข้าไปใน `"mcpServers"`:

```json
{
  "mcpServers": {
    "ackermann-publisher": {
      "command": "node",
      "args": [
        "F:/AI/ackermann-creator/mcp-publisher/src/server.js"
      ],
      "env": {
        "ACKERMANN_WORKSPACE": "F:\\AI\\ackermann-creator"
      }
    }
  }
}
```

> หลังบันทึกไฟล์ ให้รีโหลดหรือเช็กในเมนู **Additional Options (`...`) → MCP Servers** จะเห็น **`ackermann-publisher`** พร้อม 4 เครื่องมือ:
> 1. `list_publish_kits` — ดูคิวโฟลเดอร์วันที่ทั้งหมดใน `Exports/`
> 2. `inspect_publish_kit` — ตรวจความยาว (`≤ 60s`), สัดส่วน `9:16`, ชื่อคลิป, แคปชัน และแฮชแท็ก
> 3. `publish_youtube_short` — อัปโหลด YouTube Shorts (บังคับ `dry_run: true` ก่อนเสมอ)
> 4. `upload_tiktok_draft` — ส่ง MP4 เข้า TikTok App Inbox/Drafts (บังคับ `dry_run: true` ก่อนเสมอ)

---

## 6. วิธีสั่ง AI Agent อัปโหลดในชีวิตจริง (2 จังหวะปลอดภัย 100%)

**จังหวะที่ 1 — สั่ง AI ตรวจและแสดง Preview (ยังไม่อัปโหลดจริง)**:
> *"เช็กคิวคลิปวันที่ `2026-11-30_marc-marquez-farewell-2026` แล้วทำ Dry-Run เตรียมส่งเข้า TikTok Drafts กับตั้งเวลาลง YouTube Shorts วันที่ 30 พ.ย. เวลา 19:00 น. ให้หน่อย"*

AI Agent จะเรียก `publish_youtube_short(dry_run: true)` และ `upload_tiktok_draft(dry_run: true)` เพื่อตรวจว่าคลิป ≤ 60 วิ, 9:16 ครบ แล้วแสดงชื่อคลิป แคปชัน วันเวลา และ `confirm_token` ให้คุณตรวจ

**จังหวะที่ 2 — คุณตอบยืนยัน**:
> *"โอเค ตรงหมด อัปโหลดได้เลย"*

AI Agent ถึงจะส่ง `dry_run: false` พร้อม `confirm_token` เข้ายิง Official API จริง:
- **YouTube**: ได้ลิงก์ YouTube Studio กลับมาทันที
- **TikTok**: เด้งแจ้งเตือนเข้าแอป TikTok ในมือถือ → แตะเข้าไปวางแคปชัน + เช็กเพลง/ปก → กด **Post** จบใน 10 วินาที!
