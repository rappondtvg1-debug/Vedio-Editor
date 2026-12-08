import os
import re
import shutil
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter

ROOT = Path(r"F:\AI\ackermann-creator")
RAW_VID = ROOT / "Raw Footages" / "ranking-fastest-pit-stops" / "video"
PROJ = ROOT / "hyperframes" / "ranking-fastest-pit-stops"
EXPORT_DIR = ROOT / "Exports" / "Short" / "2026-12-09_ranking-fastest-pit-stops-motorsport"
QA_DIR = PROJ / "qa" / "safezone_v1"

SRC_TEMPLATE = ROOT / "hyperframes" / "top-5-coldest-f1-radios"

CLIPS = [
    # (out_name, src_file, start, dur, x_frac)
    ("p5_gt3.mp4",     "p5_gt3.mp4",        42.0, 7.5, 0.50),
    ("p4_motogp.mp4",  "p4_motogp.mp4",     15.5, 7.0, 0.50),
    ("p3_nascar.mp4",  "p3_nascar.mp4",      1.0, 8.5, 0.50),
    ("p2_indycar.mp4", "p2_indycar_hd.mp4", 65.0, 7.0, 0.50),
    ("p1_f1.mp4",      "p1_f1_mclaren.mp4", 24.5, 7.0, 0.50),
]

def run(cmd):
    print(">>", " ".join(str(c) for c in cmd))
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(res.stdout)
        print(res.stderr)
        raise RuntimeError(f"Command failed: {cmd}")
    return res

def setup_assets():
    # Clean unused IndyCar rejects
    for unused in ["p2_indycar.mp4", "p2_indycar_real.mp4"]:
        p = RAW_VID / unused
        if p.exists():
            p.unlink()
            print(f"Removed unused {unused}")

    for sub in ["assets/fonts", "assets/logos", "assets/clips", "assets/audio", "lib", "qa/safezone_v1"]:
        (PROJ / sub).mkdir(parents=True, exist_ok=True)
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)

    # Copy fonts, gsap, watermark
    for f in ["Kanit-SemiBold.ttf", "Kanit-Bold.ttf", "Kanit-Black.ttf", "Montserrat-Variable.ttf"]:
        shutil.copy2(SRC_TEMPLATE / "assets" / "fonts" / f, PROJ / "assets" / "fonts" / f)
    shutil.copy2(SRC_TEMPLATE / "lib" / "gsap.min.js", PROJ / "lib" / "gsap.min.js")
    shutil.copy2(ROOT / "Raw Footages" / "logos" / "watermark-white.png", PROJ / "assets" / "logos" / "watermark-white.png")

def encode_clips():
    for out_name, src_file, start, dur, x_frac in CLIPS:
        src = RAW_VID / src_file
        dst = PROJ / "assets" / "clips" / out_name
        # Crop 16:9 -> 9:16 centered around x_frac, scale lanczos to 1080x1920 + crisp unsharp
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
    tmp_dir = PROJ / "assets" / "audio" / "tmp"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    wavs = []
    for idx, (out_name, src_file, start, dur, _) in enumerate(CLIPS):
        src = RAW_VID / src_file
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

    # Measure integrated LUFS of raw_concat
    res = subprocess.run(
        ["ffmpeg", "-i", str(raw_concat), "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True
    )
    m_i = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", res.stderr)
    measured_i = float(m_i[-1]) if m_i else -14.0
    gain_db = -14.0 - measured_i
    print(f"Raw concat measured I={measured_i:.2f} LUFS -> applying gain {gain_db:+.2f} dB + alimiter")

    final_mp3 = PROJ / "assets" / "audio" / "master-37.0s-v1.mp3"
    run([
        "ffmpeg", "-y",
        "-i", str(raw_concat),
        "-af", f"volume={gain_db:.2f}dB,alimiter=limit=0.82:level=false",
        "-t", "37.000",
        "-c:a", "libmp3lame", "-b:a", "256k", "-ar", "48000", "-ac", "2",
        str(final_mp3)
    ])

    # Verify final_mp3
    res2 = subprocess.run(
        ["ffmpeg", "-i", str(final_mp3), "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True
    )
    m_i2 = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", res2.stderr)
    m_tp2 = re.findall(r"Peak:\s+(-?\d+\.\d+)\s+dBFS", res2.stderr)
    print(f"Final master-37.0s-v1.mp3 -> I={m_i2[-1] if m_i2 else '?'} LUFS, Peak={m_tp2[-1] if m_tp2 else '?'} dBFS")

    shutil.rmtree(tmp_dir, ignore_errors=True)

def build_cover():
    # Extract razor-sharp hero frame from McLaren F1 1.80s pit stop (sharp papaya car + crew, zero broadcast text)
    hero_png = QA_DIR / "hero_raw.png"
    run([
        "ffmpeg", "-y",
        "-ss", "28.0",
        "-i", str(RAW_VID / "p1_f1_mclaren.mp4"),
        "-frames:v", "1",
        str(hero_png)
    ])

    img = Image.open(hero_png).convert("RGB")
    w, h = img.size
    # Crop 9:16 centered
    target_w = int(h * 9 / 16)
    left = (w - target_w) // 2
    crop = img.crop((left, 0, left + target_w, h)).resize((1080, 1920), Image.Resampling.LANCZOS)

    # Rich cinematic magazine poster color grade
    crop = ImageEnhance.Contrast(crop).enhance(1.18)
    crop = ImageEnhance.Color(crop).enhance(1.15)
    crop = ImageEnhance.Sharpness(crop).enhance(1.35)
    canvas = crop.convert("RGBA")

    # Top & bottom smooth cinema gradient scrims
    grad = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(grad)
    for y in range(0, 620):
        a = int(205 * ((1 - y / 620) ** 1.45))
        gdraw.line([(0, y), (1080, y)], fill=(4, 8, 16, a))
    for y in range(1060, 1920):
        t = (y - 1060) / (1920 - 1060)
        a = int(238 * (t ** 1.15))
        gdraw.line([(0, y), (1080, y)], fill=(4, 8, 16, a))
    canvas = Image.alpha_composite(canvas, grad)

    # Watermark at y=326px (inside 4:5 IG Grid Safe Zone y=285..1635)
    wm = Image.open(ROOT / "Raw Footages" / "logos" / "watermark-white.png").convert("RGBA")
    wm_h = 44
    wm_w = int(wm.width * (wm_h / wm.height))
    wm = wm.resize((wm_w, wm_h), Image.Resampling.LANCZOS)
    wm_x = (1080 - wm_w) // 2
    # Shadow for watermark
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
        # Soft multi-pass shadow
        for dx, dy in [(-2, shadow_offset), (2, shadow_offset), (0, shadow_offset + 2)]:
            draw.text((x + dx, y + dy), text, font=font, fill=(0, 0, 0, 220))
        draw.text((x, y), text, font=font, fill=fill)

    draw_centered("TOP 5 MOTORSPORT PIT STOPS", 394, f_eyebrow, (255, 212, 82, 255), shadow_offset=3)
    draw_centered("5 อันดับเข้าพิต", 1280, f_h1, (255, 216, 102, 255), shadow_offset=6)
    draw_centered("ไวสุด 1.80 วิ!", 1396, f_h2, (255, 255, 255, 255), shadow_offset=6)
    draw_centered("GT3 TO FORMULA 1 WORLD RECORD", 1546, f_sub, (226, 232, 240, 255), shadow_offset=3)

    cover_path = EXPORT_DIR / "ranking-fastest-pit-stops-motorsport-v1-cover.png"
    canvas.convert("RGB").save(cover_path, "PNG")
    print(f"Saved cover: {cover_path}")

    # Save simulated 4:5 IG Grid crop (y: 285..1635) for visual QA
    crop_4x5 = canvas.convert("RGB").crop((0, 285, 1080, 1635))
    crop_4x5_path = QA_DIR / "cover_v1_4x5_crop.jpg"
    crop_4x5.save(crop_4x5_path, "JPEG", quality=92)
    print(f"Saved 4:5 QA crop: {crop_4x5_path}")
    hero_png.unlink(missing_ok=True)

if __name__ == "__main__":
    setup_assets()
    encode_clips()
    master_audio()
    build_cover()
    print("ALL MEDIA + COVER READY!")
