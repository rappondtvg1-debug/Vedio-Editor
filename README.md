# Ackermann Creator Workspace

Workspace สำหรับงานผลิตวิดีโอแบบอัตโนมัติและสั่งงานผ่าน AI Agent (Remotion, HyperFrames, Whisper CUDA, FFmpeg NVENC, และ yt-dlp)

## โครงสร้างโฟลเดอร์

```text
F:\AI\ackermann-creator\
├── Raw Footages/      # ฟุตเทจดิบ / เสียงต้นฉบับ
├── References/        # คลิปอ้างอิง / สไตล์ / สื่อประกอบ
├── Exports/           # ไฟล์วิดีโอที่เรนเดอร์เสร็จแล้ว
├── remotion/          # โปรเจกต์ Remotion (React + TS + Tailwind + Captions/Transitions)
├── hyperframes/       # โปรเจกต์ HyperFrames (HTML/CSS/GSAP + Tailwind)
├── .gitignore
└── README.md
```

---

## เครื่องมือที่ติดตั้งและคำสั่งที่ใช้บ่อย

### 1. Remotion (`remotion/`)
โปรเจกต์ Creator-ready จัดการด้วย `pnpm` (TypeScript + Tailwind CSS v4 + `@remotion/captions`, `@remotion/transitions`, `@remotion/media-utils`)

```powershell
cd remotion

# เปิด Remotion Studio เพื่อพรีวิวแบบสด
pnpm dev

# เรนเดอร์วิดีโอออกไปที่ Exports/
pnpm exec remotion render MyComp "..\Exports\output.mp4"

# ตรวจสอบ TypeScript + ESLint
pnpm lint
```

### 2. HyperFrames (`hyperframes/` + Global CLI)
ติดตั้ง `hyperframes` CLI แบบ Global และสร้างโปรเจกต์เริ่มต้นไว้ใน `hyperframes/`

```powershell
cd hyperframes

# เปิด Preview Studio ในเบราว์เซอร์
hyperframes preview

# ตรวจสอบ lint / runtime / layout
hyperframes check

# เรนเดอร์เป็น MP4 ออกไปที่ Exports/
hyperframes render -o "..\Exports\hyperframes-out.mp4"

# สร้างโปรเจกต์ใหม่เพิ่ม
hyperframes init my-new-video --tailwind
```

### 3. Whisper GPU (`whisper-ctranslate2` บน RTX 3070 Ti)
ติดตั้งผ่าน `uv tool` ด้วย Python 3.12 แยก env (ไม่กระทบ Python 3.14 หลัก) พร้อม CUDA 12/cuDNN 9 และดาวน์โหลดโมเดล `large-v3-turbo` ไว้ล่วงหน้าแล้ว

```powershell
# ถอดเสียงภาษาไทยเป็น SRT + JSON พร้อม word-level timestamps บน GPU
whisper-ctranslate2 "Raw Footages\clip.mp4" `
  --model large-v3-turbo `
  --device cuda `
  --compute_type float16 `
  --language th `
  --word_timestamps True `
  --output_dir "Exports"

# ถอดเสียงภาษาอังกฤษ (หรือปล่อย auto-detect โดยไม่ต้องใส่ --language)
whisper-ctranslate2 "Raw Footages\clip.mp4" `
  --model large-v3-turbo `
  --device cuda `
  --compute_type float16 `
  --word_timestamps True `
  --output_dir "Exports"
```

### 4. FFmpeg (8.1 Full Build + NVENC)
รองรับการเข้ารหัสผ่านการ์ดจอ NVIDIA (`h264_nvenc`, `hevc_nvenc`, `av1_nvenc`)

```powershell
# แปลง/บีบอัดวิดีโอด้วย GPU (H.264 NVENC)
ffmpeg -i "Raw Footages\input.mov" -c:v h264_nvenc -cq 20 -c:a aac -b:a 192k "Exports\output.mp4"

# แยกเสียง WAV 16kHz โมโน (สำหรับงานเสียง/ถอดเสียง)
ffmpeg -i "Raw Footages\input.mp4" -vn -acodec pcm_s16le -ar 16000 -ac 1 "Raw Footages\audio.wav"
```

### 5. yt-dlp (`2026.11.23` + `yt-dlp-ejs`)

```powershell
# โหลดคลิปอ้างอิงความละเอียดสูงสุดเป็น MP4 ลง References/
yt-dlp -f "bv*+ba/b" --merge-output-format mp4 -P "References" "<URL>"

# โหลดเฉพาะเสียง MP3
yt-dlp -x --audio-format mp3 -P "References" "<URL>"

# อัปเดต yt-dlp ในอนาคต
pip install -U "yt-dlp[default]"
```

---

## AI Agent Skills ที่ติดตั้งไว้ (Global)

ติดตั้งแบบ Global สำหรับ **Antigravity, Claude Code, Codex, และ Gemini CLI** แล้ว:
- **Remotion** (`remotion-dev/skills` — 14 skills: `remotion-best-practices`, `remotion-captions`, `remotion-render`, ฯลฯ)
- **HyperFrames** (`heygen-com/hyperframes` — 9 skills: `hyperframes`, `hyperframes-cli`, `remotion-to-hyperframes`, ฯลฯ)
