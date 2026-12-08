import re
import shutil
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter

ROOT = Path(r"F:\AI\ackermann-creator")
RAW_VID = ROOT / "Raw Footages" / "ranking-fastest-pit-stops" / "video"
RAW_POV = ROOT / "Raw Footages" / "ranking-fastest-pit-stops" / "video_pov"
PROJ = ROOT / "hyperframes" / "ranking-fastest-pit-stops"
EXPORT_DIR = ROOT / "Exports" / "Short" / "2026-12-09_ranking-fastest-pit-stops-motorsport"
QA_DIR = PROJ / "qa" / "safezone_v3"

CLIPS = [
    # (out_name, src_path, start, dur, x_frac)
    ("pov5_gt3.mp4",     RAW_POV / "pov5_gt3.mp4",      15.0, 12.0, 0.50),
    ("pov4_motogp.mp4",  RAW_VID / "p4_motogp.mp4",     11.0, 11.5, 0.50),
    ("pov3_nascar.mp4",  RAW_POV / "pov3_nascar.mp4",   18.5, 12.0, 0.50),
    ("pov2_indycar.mp4", RAW_POV / "pov2_indycar.mp4",   6.0, 11.5, 0.50),
    ("pov1_f1.mp4",      RAW_POV / "pov1_f1.mp4",      178.0, 11.0, 0.50),
]

def run(cmd):
    print(">>", " ".join(str(c) for c in cmd))
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(res.stdout)
        print(res.stderr)
        raise RuntimeError(f"Command failed: {cmd}")
    return res

def encode_clips():
    QA_DIR.mkdir(parents=True, exist_ok=True)
    for out_name, src, start, dur, x_frac in CLIPS:
        dst = PROJ / "assets" / "clips" / out_name
        vf = (
            f"crop=ih*9/16:ih:(iw-ih*9/16)*{x_frac}:0,"
            f"scale=1080:1920:flags=lanczos,"
            f"unsharp=5:5:0.45:3:3:0.0,fps=60"
        )
        run([
            "ffmpeg", "-y",
            "-ss", f"{start:.3f}", "-t", f"{dur:.3f}",
            "-i", str(src),
            "-vf", vf,
            "-an",
            "-c:v", "libx264", "-preset", "medium", "-crf", "14",
            "-pix_fmt", "yuv420p",
            "-g", "30", "-keyint_min", "30",
            "-movflags", "+faststart",
            str(dst)
        ])

def master_audio():
    tmp_dir = PROJ / "assets" / "audio" / "tmp_v3"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    wavs = []
    for idx, (out_name, src, start, dur, _) in enumerate(CLIPS):
        wav = tmp_dir / f"seg_{idx}.wav"
        af = (
            f"aformat=sample_rates=48000:channel_layouts=stereo,"
            f"highpass=f=80,"
            f"loudnorm=I=-14:TP=-1.5:LRA=11,"
            f"afade=t=in:st=0:d=0.10,"
            f"afade=t=out:st={dur - 0.12:.3f}:d=0.12,"
            f"apad,atrim=0:{dur:.3f}"
        )
        run([
            "ffmpeg", "-y",
            "-ss", f"{start:.3f}", "-t", f"{dur:.3f}",
            "-i", str(src),
            "-vn", "-af", af,
            "-c:a", "pcm_s24le", "-ar", "48000", "-ac", "2",
            str(wav)
        ])
        wavs.append(wav)

    concat_list = tmp_dir / "concat.txt"
    concat_list.write_text("\n".join(f"file '{w.as_posix()}'" for w in wavs), encoding="utf-8")
    raw_concat = tmp_dir / "raw_concat.wav"
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-c", "copy", str(raw_concat)])

    res = subprocess.run(
        ["ffmpeg", "-i", str(raw_concat), "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True
    )
    m_i = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", res.stderr)
    measured_i = float(m_i[-1]) if m_i else -14.0
    gain_db = -14.0 - measured_i
    print(f"Raw v3 concat I={measured_i:.2f} LUFS -> applying gain {gain_db:+.2f} dB + alimiter")

    final_mp3 = PROJ / "assets" / "audio" / "master-58.0s-v3.mp3"
    run([
        "ffmpeg", "-y",
        "-i", str(raw_concat),
        "-af", f"volume={gain_db:.2f}dB,alimiter=limit=0.82:level=false",
        "-t", "58.000",
        "-c:a", "libmp3lame", "-b:a", "256k", "-ar", "48000", "-ac", "2",
        str(final_mp3)
    ])
    res2 = subprocess.run(
        ["ffmpeg", "-i", str(final_mp3), "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True
    )
    m_i2 = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", res2.stderr)
    m_tp2 = re.findall(r"Peak:\s+(-?\d+\.\d+)\s+dBFS", res2.stderr)
    print(f"Final master-58.0s-v3.mp3 -> I={m_i2[-1] if m_i2 else '?'} LUFS, Peak={m_tp2[-1] if m_tp2 else '?'} dBFS")
    shutil.rmtree(tmp_dir, ignore_errors=True)

def build_cover():
    # True 4K F1 Driver's Eye Visor-Cam pit box action frame (pov1_f1.mp4 t=183.5s)
    hero_png = QA_DIR / "hero_raw.png"
    run([
        "ffmpeg", "-y",
        "-ss", "183.5",
        "-i", str(RAW_POV / "pov1_f1.mp4"),
        "-frames:v", "1",
        str(hero_png)
    ])
    img = Image.open(hero_png).convert("RGB")
    w, h = img.size
    target_w = int(h * 9 / 16)
    left = (w - target_w) // 2
    crop = img.crop((left, 0, left + target_w, h)).resize((1080, 1920), Image.Resampling.LANCZOS)

    crop = ImageEnhance.Contrast(crop).enhance(1.18)
    crop = ImageEnhance.Color(crop).enhance(1.16)
    crop = ImageEnhance.Sharpness(crop).enhance(1.35)
    canvas = crop.convert("RGBA")

    grad = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(grad)
    for y in range(0, 620):
        a = int(205 * ((1 - y / 620) ** 1.45))
        gdraw.line([(0, y), (1080, y)], fill=(4, 8, 16, a))
    for y in range(1060, 1920):
        t = (y - 1060) / (1920 - 1060)
        a = int(242 * (t ** 1.15))
        gdraw.line([(0, y), (1080, y)], fill=(4, 8, 16, a))
    canvas = Image.alpha_composite(canvas, grad)

    wm = Image.open(ROOT / "Raw Footages" / "logos" / "watermark-white.png").convert("RGBA")
    wm_h = 44
    wm_w = int(wm.width * (wm_h / wm.height))
    wm = wm.resize((wm_w, wm_h), Image.Resampling.LANCZOS)
    wm_x = (1080 - wm_w) // 2
    wm_shadow = Image.new("RGBA", wm.size, (0, 0, 0, 200))
    wm_shadow.putalpha(wm.split()[3])
    wm_shadow = wm_shadow.filter(ImageFilter.GaussianBlur(4))
    canvas.alpha_composite(wm_shadow, (wm_x, 330))
    canvas.alpha_composite(wm, (wm_x, 326))

    draw = ImageDraw.Draw(canvas)
    f_eyebrow = ImageFont.truetype(str(PROJ / "assets" / "fonts" / "Kanit-Bold.ttf"), 32)
    f_h1 = ImageFont.truetype(str(PROJ / "assets" / "fonts" / "Kanit-Black.ttf"), 98)
    f_h2 = ImageFont.truetype(str(PROJ / "assets" / "fonts" / "Kanit-Black.ttf"), 102)
    f_sub = ImageFont.truetype(str(PROJ / "assets" / "fonts" / "Kanit-Bold.ttf"), 30)

    def draw_centered(text, y, font, fill, shadow_offset=5):
        bbox = draw.textbbox((0, 0), text, font=font)
        tw = bbox[2] - bbox[0]
        x = (1080 - tw) // 2
        for dx, dy in [(-2, shadow_offset), (2, shadow_offset), (0, shadow_offset + 2)]:
            draw.text((x + dx, y + dy), text, font=font, fill=(0, 0, 0, 225))
        draw.text((x, y), text, font=font, fill=fill)

    draw_centered("TOP 5 MOTORSPORT PIT STOPS", 394, f_eyebrow, (255, 212, 82, 255), shadow_offset=3)
    draw_centered("5 อันดับเข้าพิต", 1280, f_h1, (255, 216, 102, 255), shadow_offset=6)
    draw_centered("ไวสุด 1.80 วิ!", 1396, f_h2, (255, 255, 255, 255), shadow_offset=6)
    draw_centered("GT3 TO FORMULA 1 · REAL HELMET CAM", 1546, f_sub, (226, 232, 240, 255), shadow_offset=3)

    cover_path = EXPORT_DIR / "ranking-fastest-pit-stops-motorsport-v3-cover.png"
    canvas.convert("RGB").save(cover_path, "PNG")
    crop_4x5 = canvas.convert("RGB").crop((0, 285, 1080, 1635))
    crop_4x5.save(QA_DIR / "cover_v3_4x5_crop.jpg", "JPEG", quality=92)
    hero_png.unlink(missing_ok=True)
    print(f"Saved v3 cover + 4:5 QA crop -> {cover_path}")

if __name__ == "__main__":
    encode_clips()
    master_audio()
    build_cover()
    print("PIT STOPS V3 (REAL POV 58.0s) MEDIA + COVER READY!")
