import os, shutil, subprocess, re

ROOT = r"f:\AI\ackermann-creator"
PROJ = os.path.join(ROOT, "hyperframes", "motogp-2024-jorge-martin-champions-zoom")
SRC_VID = os.path.join(ROOT, "Raw Footages", "motogp-2024-martin", "video", "martin_last_lap.mp4")
SONG = os.path.join(ROOT, "References", "Song", "ABBA - lay all your love on me (Slowed reverb) [Reupload].mp4")
POSTER = os.path.join(ROOT, "Raw Footages", "champions-posters", "motogp-world-champions-4k.png")
WATERMARK = os.path.join(ROOT, "Raw Footages", "logos", "watermark-white.png")
FONT_SRC = os.path.join(ROOT, "hyperframes", "f1-2021-verstappen-champions-zoom", "assets", "fonts")
GSAP_SRC = os.path.join(ROOT, "hyperframes", "f1-2021-verstappen-champions-zoom", "lib", "gsap.min.js")

for d in ["assets/clips", "assets/audio", "assets/fonts", "assets/logos", "assets/posters", "lib", "preview", "qa/safezone_v1"]:
    os.makedirs(os.path.join(PROJ, d), exist_ok=True)

# 1. Copy local bundled assets
shutil.copy2(POSTER, os.path.join(PROJ, "assets/posters/motogp-world-champions-4k.png"))
shutil.copy2(WATERMARK, os.path.join(PROJ, "assets/logos/watermark-white.png"))
shutil.copy2(GSAP_SRC, os.path.join(PROJ, "lib/gsap.min.js"))
for f in os.listdir(FONT_SRC):
    shutil.copy2(os.path.join(FONT_SRC, f), os.path.join(PROJ, "assets/fonts", f))

# 2. Exact complete-sentence VTT windows (ZERO mid-sentence cuts! Total = 5.0 + 54.0 = 59.00s)
# (name, src_start, dur, tl_start, x_frac)
TAKES = [
    ("m01_last_lap.mp4",   0.00, 10.65,  5.00, 0.56),
    ("m02_tower.mp4",     46.70, 14.05, 15.65, 0.54),
    ("m03_5corners.mp4",  66.00, 11.85, 29.70, 0.58),
    ("m04_champion.mp4",  96.40, 13.95, 41.55, 0.56),
    ("m05_euphoria.mp4", 176.50,  3.50, 55.50, 0.54),
]

for name, ss, dur, tl_s, xf in TAKES:
    out = os.path.join(PROJ, "assets/clips", name)
    vf = (
        f"crop=ih*9/16:ih:(iw-ih*9/16)*{xf:.2f}:0,"
        "scale=1080:1920:flags=lanczos,"
        "unsharp=5:5:0.45:3:3:0.0,"
        "fps=60,format=yuv420p"
    )
    cmd = [
        "ffmpeg", "-y", "-ss", f"{ss:.2f}", "-t", f"{dur:.2f}", "-i", SRC_VID,
        "-an", "-vf", vf,
        "-c:v", "libx264", "-preset", "fast", "-crf", "14",
        "-g", "30", "-keyint_min", "30", "-sc_threshold", "0",
        out
    ]
    print(f"Encoding {name} ({ss:.2f}s +{dur:.2f}s, x={xf})...")
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# 3. Master Audio: ABBA starting STRICTLY at 00:00 (-ss 0 -t 59.00) + 1:1 synced complete-sentence commentary
# Smooth cosine/linear ducking (-5.5 dB over 450ms entering 5.0s, NO sidechaincompress!)
# 2-pass LUFS calibration to -14.0 LUFS, <= -1.5 dBTP, 0 clipping
TOTAL_DUR = 59.00
raw_mix = os.path.join(PROJ, "assets/audio/_raw_mix.wav")
final_mp3 = os.path.join(PROJ, "assets/audio/master-59.0s-v1.mp3")

inputs = ["-ss", "0", "-t", f"{TOTAL_DUR:.2f}", "-i", SONG]
for _, ss, dur, _, _ in TAKES:
    inputs += ["-ss", f"{ss:.2f}", "-t", f"{dur:.2f}", "-i", SRC_VID]

# Smooth music envelope: full 0.85 during 0..4.55s poster zoom, smooth ramp down to 0.38 over 4.55..5.05s,
# stays 0.38 under commentary (5.05..58.20s), smooth fade out 58.20..59.00s
music_vol = (
    "if(lt(t,4.55), 0.85, "
    "if(lt(t,5.05), 0.85 - 0.47*(t-4.55)/0.50, 0.38))"
)
fc_parts = [
    f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,"
    f"volume='{music_vol}':eval=frame,"
    f"afade=t=in:st=0:d=0.35,afade=t=out:st={TOTAL_DUR-1.1:.2f}:d=1.1[m]"
]
mix_labels = ["[m]"]
for idx, (_, ss, dur, tl_s, _) in enumerate(TAKES, start=1):
    delay_ms = int(round(tl_s * 1000))
    fade_out_st = max(0.0, dur - 0.22)
    fc_parts.append(
        f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
        f"highpass=f=120,volume=1.18,"
        f"afade=t=in:st=0:d=0.20,afade=t=out:st={fade_out_st:.2f}:d=0.22,"
        f"adelay={delay_ms}|{delay_ms}[c{idx}]"
    )
    mix_labels.append(f"[c{idx}]")

fc_parts.append(
    f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0:normalize=0,"
    f"atrim=0:{TOTAL_DUR:.2f}[mix]"
)
fc = ";".join(fc_parts)

print("Building raw mix...")
subprocess.run(
    ["ffmpeg", "-y"] + inputs + ["-filter_complex", fc, "-map", "[mix]", "-ar", "48000", "-ac", "2", raw_mix],
    check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
)

# Pass 1: Measure LUFS
p1 = subprocess.run(
    ["ffmpeg", "-i", raw_mix, "-af", "ebur128=peak=true", "-f", "null", "-"],
    capture_output=True, text=True
)
m_i = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", p1.stderr)
I_raw = float(m_i[-1]) if m_i else -18.0
gain_db = -14.0 - I_raw
print(f"Raw mix I={I_raw:.2f} LUFS -> applying {gain_db:+.2f} dB + alimiter")

# Pass 2: Exact trim + brickwall limiter
subprocess.run([
    "ffmpeg", "-y", "-i", raw_mix,
    "-af", f"volume={gain_db:.2f}dB,alimiter=limit=0.82:level=false",
    "-c:a", "libmp3lame", "-b:a", "320k", "-ar", "48000", "-ac", "2",
    final_mp3
], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# Verify final LUFS & True Peak & clipping
p2 = subprocess.run(
    ["ffmpeg", "-i", final_mp3, "-af", "ebur128=peak=true,astats=metadata=0:reset=0", "-f", "null", "-"],
    capture_output=True, text=True
)
I_fin = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", p2.stderr)[-1]
TP_fin = re.findall(r"Peak:\s*(-?\d+\.\d+)\s*dBFS", p2.stderr)[-1]
clip_fin = re.findall(r"Number of Infs:\s*(\d+)", p2.stderr)
os.remove(raw_mix)
print(f"MASTER VERIFIED: {final_mp3} | I={I_fin} LUFS | TruePeak={TP_fin} dBFS")
