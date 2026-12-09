# คู่มือย้ายเซิร์ฟเวอร์ Ackermann Studio ไปเปิด 24/7 บน Notebook

ชุดไฟล์นี้ออกแบบให้ **รันได้จากทุกไดรฟ์ (`C:\`, `D:\`, `F:\`)**, **รีสตาร์ตตัวเองอัตโนมัติถ้าโปรแกรมเด้ง**, และ **ลิงก์ Webhook LINE ไม่ต้องเปลี่ยนใหม่ทุกครั้งที่เปิดเครื่อง**

---

## สิ่งที่ต้องลงใน Notebook (ครั้งเดียว)
1. **Node.js (v20+)** — สำหรับรัน Dashboard + LINE Bot + MCP Publisher
2. **FFmpeg** (ใส่ใน PATH) — สำหรับสร้าง Thumbnail ส่งวิดีโอเข้า LINE (และตัดต่อถ้าจะตัดบน Notebook)
3. **ngrok** — ลงแล้วรัน `ngrok config add-authtoken <TOKEN>` 1 ครั้ง
4. **Antigravity IDE** *(จำเป็นถ้าต้องการให้พิมพ์คำสั่งอิสระใน LINE แล้วคุณ Acker ตื่นขึ้นมาตอบ/ทำงานได้ 24 ชม. — ถ้าไม่ได้เปิด Antigravity ไว้ คำสั่งลัด `สถานะ / คิว / ดูคลิปล่าสุด / ช่วย` และระบบแจ้งเตือนยังคงทำงานได้ตลอด 24 ชม. ครับ)*

---

## ขั้นตอนที่ 1 — ล็อกลิงก์ Webhook ถาวรฟรี (ไม่ต้องแก้ Webhook ใน LINE อีกเลย!)
1. เข้า [https://dashboard.ngrok.com/domains](https://dashboard.ngrok.com/domains) → กด **Create Domain** (บัญชีฟรีได้ **1 โดเมนถาวรฟรี**)
2. จะได้ชื่อโดเมนถาวร เช่น `your-name.ngrok-free.app`
3. นำไปใส่ใน `line-bot/.env`:
   ```env
   NGROK_STATIC_DOMAIN=your-name.ngrok-free.app
   ```
4. นำ `https://your-name.ngrok-free.app/webhook` ไปวางใน **LINE Developers Console → Webhook URL** แค่ครั้งเดียวจบ — รีสตาร์ต Notebook กี่รอบลิงก์ก็เหมือนเดิมตลอดไป!

---

## ขั้นตอนที่ 2 — ก๊อปไฟล์จาก PC ไปลง Notebook
1. Clone โค้ดจาก GitHub ลง Notebook:
   ```powershell
   git clone https://github.com/rappondtvg1-debug/Vedio-Editor.git ackermann-creator
   cd ackermann-creator
   npm --prefix mcp-publisher install
   ```
2. **ก๊อปไฟล์ลับ 3 จุดนี้จาก PC ไปวางตำแหน่งเดิมใน Notebook** *(ไฟล์พวกนี้ถูกซ่อนจาก Git เพื่อความปลอดภัย)*:
   - `line-bot/.env` *(กุญแจ LINE Bot + `NGROK_STATIC_DOMAIN`)*
   - `mcp-publisher/.env` *(กุญแจ YouTube OAuth)*
   - `mcp-publisher/tokens/` *(Token ล็อกอิน YouTube)*

---

## ขั้นตอนที่ 3 — เปิดทำงาน 24/7 (1 คลิก)
1. ดับเบิลคลิก **`Start-Ackermann-24x7.bat`**
   - ระบบ Watchdog ([scripts/run-24x7.ps1](../scripts/run-24x7.ps1)) จะเปิดพร้อมกัน 3 ตัวและคอยปลุกอัตโนมัติถ้าหลุด:
     - **3D Office Dashboard** (`http://127.0.0.1:48300`)
     - **LINE Bot Server v2.2** (`http://127.0.0.1:48310`)
     - **ngrok Static HTTPS Tunnel**
2. **ตั้งค่า Windows Notebook ไม่ให้หลับ**:
   - Control Panel → Power Options → ตั้ง **Turn off display / Put the computer to sleep = Never** (และ **When I close the lid = Do nothing** ถ้าอยากพับฝาไว้)
3. *(เสริม)* ถ้าอยากให้เปิดเองอัตโนมัติทันทีที่เปิดเครื่อง Notebook:
   - กด `Win + R` พิมพ์ `shell:startup` → ลาก **Shortcut** ของ `Start-Ackermann-24x7.bat` ไปวางในโฟลเดอร์นั้นได้เลยครับ
