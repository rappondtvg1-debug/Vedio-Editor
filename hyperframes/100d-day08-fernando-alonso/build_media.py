import os, shutil, subprocess, re

ROOT = r"f:\AI\ackermann-creator"
PROJ = os.path.join(ROOT, "hyperframes", "100d-day08-fernando-alonso")
VID_DIR = os.path.join(ROOT, "Raw Footages", "100d-day08-fernando-alonso", "video")
SONG = os.path.join(ROOT, "References", "Song", "waitress - never ever getting rid of me (slowed + reverb).mp4")
WATERMARK = os.path.join(ROOT, "Raw Footages", "logos", "watermark-white.png")
FONT_SRC = os.path.join(ROOT, "hyperframes", "100d-day07-kalle-rovanpera", "assets", "fonts")
GSAP_SRC = os.path.join(ROOT, "hyperframes", "100d-day07-kalle-rovanpera", "lib", "gsap.min.js")

for d in ["assets/clips", "assets/audio", "assets/fonts", "assets/logos", "lib", "preview", "qa/safezone_v1"]:
    os.makedirs(os.path.join(PROJ, d), exist_ok=True)

shutil.copy2(WATERMARK, os.path.join(PROJ, "assets/logos/watermark-white.png"))
shutil.copy2(GSAP_SRC, os.path.join(PROJ, "lib/gsap.min.js"))
for f in os.listdir(FONT_SRC):
    shutil.copy2(os.path.join(FONT_SRC, f), os.path.join(PROJ, "assets/fonts", f))

# Level 2 Dynamic beat-sync assisted clip plan (Total = 35.00s, muted -an)
# (out_name, src_name, ss, dur, x_frac, speed_ramp)
CLIPS = [
    ("d08_01a_coldopen.mp4",    "alo_brazil_2023.mp4",  17.5, 1.93, 0.50, False),
    ("d08_01b_battle.mp4",      "alo_brazil_2023.mp4", 273.5, 2.37, 0.50, False),
    ("d08_02a_start1.mp4",      "alo_starts.mp4",       29.0, 2.38, 0.50, False),
    ("d08_02b_start2.mp4",      "alo_starts.mp4",       65.0, 2.34, 0.50, False),
    ("d08_03a_speed1.mp4",      "alo_brazil_2023.mp4",  54.0, 2.38, 0.50, False),
    ("d08_03b_speed2.mp4",      "alo_brazil_2023.mp4", 159.0, 2.36, 0.55, False),
    ("d08_04_overtake.mp4",     "alo_brazil_2023.mp4", 103.5, 4.71, 0.55, True),   # Selective slow-mo apex ramp
    ("d08_05a_defense1.mp4",    "alo_hungary_2021.mp4", 60.5, 2.00, 0.55, True),   # Selective slow-mo apex ramp
    ("d08_05b_defense2.mp4",    "alo_hungary_2021.mp4",178.5, 2.74, 0.50, False),
    ("d08_06_clutch.mp4",       "alo_brazil_2023.mp4", 208.5, 3.96, 0.50, False),
    ("d08_07_achievements.mp4", "alo_brazil_2023.mp4", 243.5, 3.92, 0.45, False),
    ("d08_08_overall.mp4",      "alo_brazil_2023.mp4", 296.0, 3.91, 0.55, False),
]

for out_name, src_name, ss, dur, xf, ramp in CLIPS:
    src = os.path.join(VID_DIR, src_name)
    out = os.path.join(PROJ, "assets/clips", out_name)
    # Selective subtle 0.72x dramatic slow-motion on peak overtake/defense apex (clean smooth motion, no stutter)
    src_t = dur * 0.72 if ramp else dur
    pts = "setpts=PTS/0.72," if ramp else ""
    vf = (
        f"{pts}"
        f"crop=ih*9/16:ih:(iw-ih*9/16)*{xf:.2f}:0,"
        "scale=1080:1920:flags=lanczos,"
        "unsharp=5:5:0.45:3:3:0.0,"
        "fps=60,format=yuv420p"
    )
    print(f"Encoding {out_name} from {src_name} @{ss}s -> {dur:.2f}s (ramp={ramp})...")
    subprocess.run([
        "ffmpeg", "-y", "-ss", f"{ss:.2f}", "-t", f"{src_t:.2f}", "-i", src,
        "-an", "-vf", vf, "-t", f"{dur:.2f}",
        "-c:v", "libx264", "-preset", "fast", "-crf", "14",
        "-g", "30", "-keyint_min", "30", "-sc_threshold", "0",
        out
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# Master Audio: LOCKED 100D theme starting STRICTLY at 01:45 (-ss 105.0 -t 35.0), 2-pass LUFS -> -14.0 LUFS
raw_wav = os.path.join(PROJ, "assets/audio/_raw.wav")
final_mp3 = os.path.join(PROJ, "assets/audio/master-35s-v1.mp3")

subprocess.run([
    "ffmpeg", "-y", "-ss", "105.0", "-t", "35.0", "-i", SONG,
    "-af", "aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:st=0:d=0.25,afade=t=out:st=33.8:d=1.2",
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
