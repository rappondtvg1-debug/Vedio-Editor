# คู่มือตั้งค่าระบบแจ้งเตือนและสั่งงานผ่าน LINE (ใช้เวลา 3 นาที)

ระบบนี้ใช้ **LINE Messaging API** อย่างเป็นทางการ (ฟรี 200 ข้อความแจ้งเตือน/เดือน + ตอบกลับคำสั่งไม่จำกัด) และเชื่อมต่อกับเครื่อง PC ของคุณผ่าน **`ngrok`** โดยไม่ต้องเช่าเซิร์ฟเวอร์ครับ

---

## ขั้นตอนที่ 1 — สร้างบอทใน LINE Developers (1 นาที)
1. เข้าเว็บ [https://developers.line.biz/console/](https://developers.line.biz/console/) แล้วล็อกอินด้วยบัญชี LINE ของคุณ
2. กด **Create a new provider** ตั้งชื่อว่า `Ackermann Studio`
3. กด **Create a Messaging API channel** ตั้งชื่อบอทว่า **`คุณ Acker (Ackermann)`** (หรือชื่อที่ชอบ) แล้วกด Create
4. เข้าไปที่แท็บ **Basic settings** → คัดลอก **`Channel secret`** เก็บไว้
5. เข้าไปที่แท็บ **Messaging API**:
   - เลื่อนลงล่างสุดที่หัวข้อ **Channel access token (long-lived)** → กด **Issue** แล้วคัดลอก Token เก็บไว้
   - สแกน **QR Code** เพื่อแอดบอทเป็นเพื่อนในแอป LINE มือถือของคุณ
   - ที่หัวข้อ **Auto-reply messages** → กด Edit แล้ว **ปิด (Disable)** ข้อความตอบกลับอัตโนมัติของ LINE (เพื่อให้บอทเราตอบเอง)

---

## ขั้นตอนที่ 2 — วางกุญแจใน `line-bot/.env` (30 วินาที)
1. คัดลอกไฟล์ `line-bot/.env.example` เป็น **`line-bot/.env`** (ไฟล์นี้ถูกซ่อนจาก Git ใน `.gitignore` แล้ว ปลอดภัย 100%)
2. วาง `LINE_CHANNEL_SECRET` และ `LINE_CHANNEL_ACCESS_TOKEN` ลงไป (ช่อง `LINE_OWNER_USER_ID` เว้นไว้ก่อนได้ครับ)

---

## ขั้นตอนที่ 3 — เปิดบอท + เชื่อม Webhook ผ่าน `ngrok` (1 นาที)
1. ดับเบิลคลิกไฟล์ **`Start-Ackermann-LINE.bat`** ที่หน้าโฟลเดอร์โปรเจกต์
   - หน้าต่างที่ 1 จะรัน `line-bot/server.mjs` ที่พอร์ต `48310`
   - หน้าต่างที่ 2 จะรัน `ngrok http 48310` และโชว์ลิงก์ `Forwarding  https://xxxx-xx-xx.ngrok-free.app`
2. นำลิงก์นั้นมาเติม `/webhook` ต่อท้าย (เช่น `https://xxxx-xx-xx.ngrok-free.app/webhook`)
3. กลับไปที่ **LINE Developers Console → แท็บ Messaging API → Webhook URL**:
   - วางลิงก์ `https://.../webhook` → กด **Update** → กด **Verify** (ต้องขึ้น `Success`)
   - เปิดสวิตช์ **Use webhook** ให้เป็นสีเขียว

---

## ขั้นตอนที่ 4 — ล็อกเฉพาะ LINE ของคุณ & ทดสอบแจ้งเตือน (30 วินาที)
1. เปิดแชท LINE ของบอท **`คุณ Acker`** แล้วพิมพ์ส่งคำว่า:
   ```text
   whoami
   ```
2. บอทจะตอบกลับมาเป็นรหัส `Uxxxxxxxx...` → นำรหัสนั้นไปวางใน `line-bot/.env` ช่อง **`LINE_OWNER_USER_ID=`** (เพื่อความปลอดภัย ห้ามคนอื่นมาสั่งงานบอทของคุณได้)
3. ทดสอบส่งแจ้งเตือนจากเครื่อง PC เข้า LINE ด้วยคำสั่ง:
   ```powershell
   node line-bot/notify.mjs --test
   ```
   ถ้ามีข้อความเด้งเข้า LINE แปลว่า **พร้อมใช้งาน 100%!**

---

## คำสั่งที่ใช้พิมพ์ใน LINE ได้ทันที
| คำสั่งที่พิมพ์ใน LINE | สิ่งที่ระบบทำ |
|---|---|
| `สถานะ` หรือ `status` | ตอบกลับทันที: สรุปยอดคลิปที่ลงแล้ว + คลิปถัดไปของ Track A & Track B |
| `คิว` หรือ `queue` | ตอบกลับทันที: แสดงแผน 5 วันถัดไปทั้ง 2 Track |
| `ตัด 16` | บันทึกคำสั่งเข้าคิวคุณ Acker (`Memory/line-inbox.jsonl`) เพื่อเริ่มตัด Draft |
| `ยืนยัน` | บันทึกการอนุมัติเพื่อเรนเดอร์ 60fps + อัปโหลด YouTube Shorts |
| `แก้ <รายละเอียด>` | ส่งฟีดแบ็กแก้คลิปเข้าคิวคุณ Acker ทันที |
| `ช่วย` หรือ `help` | แสดงรายการคำสั่งทั้งหมด |
