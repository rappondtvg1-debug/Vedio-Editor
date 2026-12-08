import os, shutil, subprocess, re

ROOT = r"f:\AI\ackermann-creator"
PROJ = os.path.join(ROOT, "hyperframes", "100d-day06-ayrton-senna")
VID_DIR = os.path.join(ROOT, "Raw Footages", "100d-day06-ayrton-senna", "video")
SONG = os.path.join(ROOT, "References", "Song", "waitress - never ever getting rid of me (slowed + reverb).mp4")
WATERMARK = os.path.join(ROOT, "Raw Footages", "logos", "watermark-white.png")
FONT_SRC = os.path.join(ROOT, "hyperframes", "100d-day05-charles-leclerc", "assets", "fonts")
GSAP_SRC = os.path.join(ROOT, "hyperframes", "100d-day05-charles-leclerc", "lib", "gsap.min.js")

for d in ["assets/clips", "assets/audio", "assets/fonts", "assets/logos", "lib", "preview", "qa/safezone_v1"]:
    os.makedirs(os.path.join(PROJ, d), exist_ok=True)

shutil.copy2(WATERMARK, os.path.join(PROJ, "assets/logos/watermark-white.png"))
shutil.copy2(GSAP_SRC, os.path.join(PROJ, "lib/gsap.min.js"))
for f in os.listdir(FONT_SRC):
    shutil.copy2(os.path.join(FONT_SRC, f), os.path.join(PROJ, "assets/fonts", f))

# 8 sharp vertical 60fps Senna clips (4.5 + 5 + 5 + 5 + 5 + 5.5 + 5.5 + 5.5 = 41.0s, muted -an)
CLIPS = [
    ("d06_01_intro.mp4",        "senna_monaco_1990.mp4",    32.0, 4.5, 0.35),
    ("d06_02_start.mp4",        "senna_donington_1993.mp4", 14.5, 5.0, 0.40),
    ("d06_03_speed.mp4",        "senna_monaco_1990.mp4",    45.5, 5.0, 0.45),
    ("d06_04_overtaking.mp4",   "senna_donington_1993.mp4", 83.5, 5.0, 0.35),
    ("d06_05_defending.mp4",    "senna_monaco_1990.mp4",    77.0, 5.0, 0.45),
    ("d06_06_wet_clutch.mp4",   "senna_donington_1993.mp4", 25.0, 5.5, 0.35),
    ("d06_07_achievements.mp4", "senna_brazil_1991.mp4",   518.0, 5.5, 0.50),
    ("d06_08_overall.mp4",      "senna_brazil_1991.mp4",   493.0, 5.5, 0.50),
]

for out_name, src_name, ss, dur, xf in CLIPS:
    src = os.path.join(VID_DIR, src_name)
    out = os.path.join(PROJ, "assets/clips", out_name)
    vf = (
        f"crop=ih*9/16:ih:(iw-ih*9/16)*{xf:.2f}:0,"
        "scale=1080:1920:flags=lanczos,"
        "unsharp=5:5:0.45:3:3:0.0,"
        "fps=60,format=yuv420p"
    )
    cmd = [
        "ffmpeg", "-y", "-ss", f"{ss:.2f}", "-t", f"{dur:.2f}", "-i", src,
        "-an", "-vf", vf,
        "-c:v", "libx264", "-preset", "fast", "-crf", "14",
        "-g", "30", "-keyint_min", "30", "-sc_threshold", "0",
        out
    ]
    print(f"Encoding {out_name} from {src_name} @{ss}s +{dur}s (x={xf})...")
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# Master Audio: LOCKED 100D theme starting STRICTLY at 01:45 (-ss 105.0 -t 41.0), 2-pass LUFS -> -14.0 LUFS
raw_wav = os.path.join(PROJ, "assets/audio/_raw.wav")
final_mp3 = os.path.join(PROJ, "assets/audio/master-41s-v1.mp3")

subprocess.run([
    "ffmpeg", "-y", "-ss", "105.0", "-t", "41.0", "-i", SONG,
    "-af", "aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:st=0:d=0.35,afade=t=out:st=39.7:d=1.3",
    raw_wav
], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

p1 = subprocess.run(["ffmpeg", "-i", raw_wav, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
I_raw = float(re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", p1.stderr)[-1])
gain_db = -14.0 - I_raw
print(f"Raw 100D theme I={I_raw:.2f} LUFS -> applying {gain_db:+.2f} dB + alimiter")

subprocess.run([
    "ffmpeg", "-y", "-i", raw_wav,
    "-af", f"volume={gain_db:.2f}dB,alimiter=limit=0.82:level=false",
    "-c:a", "libmp3lame", "-b:a", "320k", "-ar", "48000", "-ac", "2",
    final_mp3
], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

p2 = subprocess.run(["ffmpeg", "-i", final_mp3, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
I_fin = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", p2.stderr)[-1]
TP_fin = re.findall(r"Peak:\s*(-?\d+\.\d+)\s*dBFS", p2.stderr)[-1]
os.remove(raw_wav)
print(f"MASTER VERIFIED: {final_mp3} | I={I_fin} LUFS | TruePeak={TP_fin} dBFS")
