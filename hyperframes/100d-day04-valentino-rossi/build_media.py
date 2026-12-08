import re
import shutil
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter

ROOT = Path(r"F:\AI\ackermann-creator")
RAW_VID = ROOT / "Raw Footages" / "100d-day04-valentino-rossi" / "video"
SONG = ROOT / "References" / "Song" / "waitress - never ever getting rid of me (slowed + reverb).mp4"
PROJ = ROOT / "hyperframes" / "100d-day04-valentino-rossi"
EXPORT_DIR = ROOT / "Exports" / "100-days-100-drivers" / "2026-12-11_100d-day04-valentino-rossi"
QA_DIR = PROJ / "qa" / "safezone_v1"
SRC_TEMPLATE = ROOT / "hyperframes" / "top-5-coldest-f1-radios"

CLIPS = [
    ("d04_01_intro.mp4",        "rossi_comebacks.mp4", 165.0, 4.5, 0.30),
    ("d04_02_start.mp4",        "rossi_comebacks.mp4", 256.0, 5.0, 0.50),
    ("d04_03_speed.mp4",        "rossi_comebacks.mp4", 237.0, 5.0, 0.55),
    ("d04_04_overtaking.mp4",   "rossi_comebacks.mp4",  75.0, 5.0, 0.55),
    ("d04_05_defending.mp4",    "rossi_comebacks.mp4",  39.0, 5.0, 0.50),
    ("d04_06_wet_clutch.mp4",   "rossi_comebacks.mp4", 327.0, 5.5, 0.52),
    ("d04_07_achievements.mp4", "rossi_comebacks.mp4", 399.0, 5.5, 0.45),
    ("d04_08_overall.mp4",      "rossi_comebacks.mp4", 435.0, 5.5, 0.50),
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
    for sub in ["assets/fonts", "assets/logos", "assets/clips", "assets/audio", "lib", "qa/safezone_v1"]:
        (PROJ / sub).mkdir(parents=True, exist_ok=True)
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)

    for f in ["Kanit-SemiBold.ttf", "Kanit-Bold.ttf", "Kanit-Black.ttf", "Montserrat-Variable.ttf"]:
        shutil.copy2(SRC_TEMPLATE / "assets" / "fonts" / f, PROJ / "assets" / "fonts" / f)
    shutil.copy2(SRC_TEMPLATE / "lib" / "gsap.min.js", PROJ / "lib" / "gsap.min.js")
    shutil.copy2(ROOT / "Raw Footages" / "logos" / "watermark-white.png", PROJ / "assets" / "logos" / "watermark-white.png")

def encode_clips():
    for out_name, src_file, start, dur, x_frac in CLIPS:
        src = RAW_VID / src_file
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
    # LOCKED EXCLUSIVE 100D THEME: waitress @ 01:45 (105.0s) for 41.0s
    tmp_wav = PROJ / "assets" / "audio" / "tmp_raw.wav"
    run([
        "ffmpeg", "-y",
        "-ss", "105.000", "-t", "41.000",
        "-i", str(SONG),
        "-vn",
        "-af", "aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:st=0:d=0.18,afade=t=out:st=40.10:d=0.90",
        "-c:a", "pcm_s24le", "-ar", "48000", "-ac", "2",
        str(tmp_wav)
    ])
    res = subprocess.run(
        ["ffmpeg", "-i", str(tmp_wav), "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True
    )
    m_i = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", res.stderr)
    measured_i = float(m_i[-1]) if m_i else -14.0
    gain_db = -14.0 - measured_i
    print(f"waitress @ 01:45 raw I={measured_i:.2f} LUFS -> gain {gain_db:+.2f} dB + alimiter")

    final_mp3 = PROJ / "assets" / "audio" / "master-41s-v1.mp3"
    run([
        "ffmpeg", "-y",
        "-i", str(tmp_wav),
        "-af", f"volume={gain_db:.2f}dB,alimiter=limit=0.82:level=false",
        "-t", "41.000",
        "-c:a", "libmp3lame", "-b:a", "256k", "-ar", "48000", "-ac", "2",
        str(final_mp3)
    ])
    res2 = subprocess.run(
        ["ffmpeg", "-i", str(final_mp3), "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True
    )
    m_i2 = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", res2.stderr)
    m_tp2 = re.findall(r"Peak:\s+(-?\d+\.\d+)\s+dBFS", res2.stderr)
    print(f"Final master-41s-v1.mp3 -> I={m_i2[-1] if m_i2 else '?'} LUFS, Peak={m_tp2[-1] if m_tp2 else '?'} dBFS")
    tmp_wav.unlink(missing_ok=True)

def build_cover():
    # Razor-sharp 1080p Valentino Rossi #46 standing on bike celebrating (rossi_comebacks.mp4 t=167.0s)
    hero_png = QA_DIR / "hero_raw.png"
    run([
        "ffmpeg", "-y",
        "-ss", "167.0",
        "-i", str(RAW_VID / "rossi_comebacks.mp4"),
        "-frames:v", "1",
        str(hero_png)
    ])
    img = Image.open(hero_png).convert("RGB")
    w, h = img.size
    target_w = int(h * 9 / 16)
    left = int((w - target_w) * 0.16)
    crop = img.crop((left, 0, left + target_w, h)).resize((1080, 1920), Image.Resampling.LANCZOS)

    crop = ImageEnhance.Contrast(crop).enhance(1.18)
    crop = ImageEnhance.Color(crop).enhance(1.16)
    crop = ImageEnhance.Sharpness(crop).enhance(1.35)
    canvas = crop.convert("RGBA")

    grad = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(grad)
    for y in range(0, 620):
        a = int(205 * ((1 - y / 620) ** 1.4))
        gdraw.line([(0, y), (1080, y)], fill=(4, 10, 22, a))
    for y in range(1060, 1920):
        t = (y - 1060) / (1920 - 1060)
        a = int(242 * (t ** 1.15))
        gdraw.line([(0, y), (1080, y)], fill=(4, 10, 22, a))
    canvas = Image.alpha_composite(canvas, grad)

    wm = Image.open(ROOT / "Raw Footages" / "logos" / "watermark-white.png").convert("RGBA")
    wm_h = 44
    wm_w = int(wm.width * (wm_h / wm.height))
    wm = wm.resize((wm_w, wm_h), Image.Resampling.LANCZOS)
    wm_x = (1080 - wm_w) // 2
    wm_shadow = Image.new("RGBA", wm.size, (0, 0, 0, 210))
    wm_shadow.putalpha(wm.split()[3])
    wm_shadow = wm_shadow.filter(ImageFilter.GaussianBlur(4))
    canvas.alpha_composite(wm_shadow, (wm_x, 330))
    canvas.alpha_composite(wm, (wm_x, 326))

    draw = ImageDraw.Draw(canvas)
    f_eyebrow = ImageFont.truetype(str(PROJ / "assets" / "fonts" / "Kanit-Bold.ttf"), 32)
    f_h1 = ImageFont.truetype(str(PROJ / "assets" / "fonts" / "Kanit-Black.ttf"), 92)
    f_h2 = ImageFont.truetype(str(PROJ / "assets" / "fonts" / "Kanit-Black.ttf"), 98)
    f_sub = ImageFont.truetype(str(PROJ / "assets" / "fonts" / "Kanit-Bold.ttf"), 30)

    def draw_centered(text, y, font, fill, shadow_offset=5):
        bbox = draw.textbbox((0, 0), text, font=font)
        tw = bbox[2] - bbox[0]
        x = (1080 - tw) // 2
        for dx, dy in [(-2, shadow_offset), (2, shadow_offset), (0, shadow_offset + 2)]:
            draw.text((x + dx, y + dy), text, font=font, fill=(0, 0, 0, 225))
        draw.text((x, y), text, font=font, fill=fill)

    draw_centered("100 DAYS 100 DRIVERS · DAY 04", 394, f_eyebrow, (226, 255, 26, 255), shadow_offset=3)
    draw_centered("VALENTINO ROSSI", 1272, f_h1, (226, 255, 26, 255), shadow_offset=6)
    draw_centered("THE DOCTOR #46", 1392, f_h2, (255, 255, 255, 255), shadow_offset=6)
    draw_centered("9x WORLD CHAMPION · RANK S+", 1546, f_sub, (186, 230, 253, 255), shadow_offset=3)

    cover_path = EXPORT_DIR / "100d-day04-valentino-rossi-v1-cover.png"
    canvas.convert("RGB").save(cover_path, "PNG")
    crop_4x5 = canvas.convert("RGB").crop((0, 285, 1080, 1635))
    crop_4x5.save(QA_DIR / "cover_v1_4x5_crop.jpg", "JPEG", quality=92)
    hero_png.unlink(missing_ok=True)
    print(f"Saved Rossi cover + 4:5 QA crop -> {cover_path}")

if __name__ == "__main__":
    setup_assets()
    encode_clips()
    master_audio()
    build_cover()
    print("ROSSI DAY 4 MEDIA + COVER READY!")
