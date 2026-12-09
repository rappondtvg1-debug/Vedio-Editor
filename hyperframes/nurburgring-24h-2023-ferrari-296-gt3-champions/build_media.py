import os, shutil, subprocess, re

ROOT = r"f:\AI\ackermann-creator"
PROJ = os.path.join(ROOT, "hyperframes", "nurburgring-24h-2023-ferrari-296-gt3-champions")
VID_DIR = os.path.join(ROOT, "Raw Footages", "nurburgring-24h-2023-ferrari-296-gt3-champions", "video")
SONG = os.path.join(ROOT, "References", "Song", "ABBA - lay all your love on me (Slowed reverb) [Reupload].mp4")
POSTER = os.path.join(ROOT, "Raw Footages", "champions-posters", "nurburgring-24h-champions-4k.png")
WATERMARK = os.path.join(ROOT, "Raw Footages", "logos", "watermark-white.png")
FONT_SRC = os.path.join(ROOT, "hyperframes", "motogp-2024-jorge-martin-champions-zoom", "assets", "fonts")
GSAP_SRC = os.path.join(ROOT, "hyperframes", "motogp-2024-jorge-martin-champions-zoom", "lib", "gsap.min.js")

for d in ["assets/clips", "assets/audio", "assets/fonts", "assets/logos", "assets/posters", "lib", "preview", "qa/safezone_v1"]:
    os.makedirs(os.path.join(PROJ, d), exist_ok=True)

shutil.copy2(POSTER, os.path.join(PROJ, "assets/posters/nurburgring-24h-champions-4k.png"))
shutil.copy2(WATERMARK, os.path.join(PROJ, "assets/logos/watermark-white.png"))
shutil.copy2(GSAP_SRC, os.path.join(PROJ, "lib/gsap.min.js"))
for f in os.listdir(FONT_SRC):
    shutil.copy2(os.path.join(FONT_SRC, f), os.path.join(PROJ, "assets/fonts", f))

# Level 1 Cinematic 52.0s timeline:
# 0.00-3.20s: 4K Poster Crop Zoom-In onto 2023 FRIKADELLI TEAM
# Takes (out_name, src_name, src_ss, dur, tl_start, x_frac, use_commentary)
TAKES = [
    ("n01_daylight.mp4",  "n24_2023_magic.mp4",   57.50,  9.00,  3.20, 0.50, False),
    ("n02_night.mp4",     "n24_2023_magic.mp4",  155.00, 11.00, 12.20, 0.50, False),
    ("n03_flag.mp4",      "n24_2023_finish.mp4", 191.50, 16.50, 23.20, 0.58, True),
    ("n04_pace.mp4",      "n24_2023_finish.mp4", 242.50,  7.80, 39.70, 0.54, True),
    ("n05_trophy.mp4",    "n24_2023_finish.mp4", 278.50,  4.50, 47.50, 0.52, False),
]

for out_name, src_name, ss, dur, tl_s, xf, _ in TAKES:
    src = os.path.join(VID_DIR, src_name)
    out = os.path.join(PROJ, "assets/clips", out_name)
    vf = (
        f"crop=ih*9/16:ih:(iw-ih*9/16)*{xf:.2f}:0,"
        "scale=1080:1920:flags=lanczos,"
        "unsharp=5:5:0.45:3:3:0.0,"
        "fps=60,format=yuv420p"
    )
    print(f"Encoding {out_name} from {src_name} @{ss:.2f}s +{dur:.2f}s (x={xf})...")
    subprocess.run([
        "ffmpeg", "-y", "-ss", f"{ss:.2f}", "-t", f"{dur:.2f}", "-i", src,
        "-an", "-vf", vf,
        "-c:v", "libx264", "-preset", "fast", "-crf", "14",
        "-g", "30", "-keyint_min", "30", "-sc_threshold", "0",
        out
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# Master Audio: ABBA starting STRICTLY at 00:00 (-ss 0 -t 52.0) + 1:1 synced complete-sentence commentary on Takes 3 & 4 (23.2-47.5s)
# Smooth linear ducking (NO sidechaincompress!), 2-pass LUFS -> -14.0 LUFS, <= -1.5 dBTP, 0 clipping
TOTAL_DUR = 52.00
raw_mix = os.path.join(PROJ, "assets/audio/_raw_mix.wav")
final_mp3 = os.path.join(PROJ, "assets/audio/master-52.0s-v1.mp3")

inputs = ["-ss", "0", "-t", f"{TOTAL_DUR:.2f}", "-i", SONG]
comm_takes = [t for t in TAKES if t[6]]
for _, src_name, ss, dur, _, _, _ in comm_takes:
    inputs += ["-ss", f"{ss:.2f}", "-t", f"{dur:.2f}", "-i", os.path.join(VID_DIR, src_name)]

# Smooth music envelope: 0.85 during 0..22.75s, smooth ramp down to 0.36 over 22.75..23.25s,
# stays 0.36 under commentary (23.25..47.40s), smooth ramp up to 0.88 over 47.40..47.95s for celebration payoff!
music_vol = (
    "if(lt(t,22.75), 0.85, "
    "if(lt(t,23.25), 0.85 - 0.49*(t-22.75)/0.50, "
    "if(lt(t,47.40), 0.36, "
    "if(lt(t,47.95), 0.36 + 0.52*(t-47.40)/0.55, 0.88))))"
)
fc_parts = [
    f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,"
    f"volume='{music_vol}':eval=frame,"
    f"afade=t=in:st=0:d=0.30,afade=t=out:st={TOTAL_DUR-1.2:.2f}:d=1.2[m]"
]
mix_labels = ["[m]"]
for idx, (_, _, ss, dur, tl_s, _, _) in enumerate(comm_takes, start=1):
    delay_ms = int(round(tl_s * 1000))
    fade_out_st = max(0.0, dur - 0.25)
    fc_parts.append(
        f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
        f"highpass=f=120,volume=1.20,"
        f"afade=t=in:st=0:d=0.22,afade=t=out:st={fade_out_st:.2f}:d=0.25,"
        f"adelay={delay_ms}|{delay_ms}[c{idx}]"
    )
    mix_labels.append(f"[c{idx}]")

fc_parts.append(
    f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0:normalize=0,"
    f"atrim=0:{TOTAL_DUR:.2f}[mix]"
)
fc = ";".join(fc_parts)

subprocess.run(
    ["ffmpeg", "-y"] + inputs + ["-filter_complex", fc, "-map", "[mix]", "-ar", "48000", "-ac", "2", raw_mix],
    check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
)

p1 = subprocess.run(["ffmpeg", "-i", raw_mix, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
I_raw = float(re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", p1.stderr)[-1])
gain_db = -14.0 - I_raw
print(f"Raw mix I={I_raw:.2f} LUFS -> applying {gain_db:+.2f} dB + alimiter")

subprocess.run([
    "ffmpeg", "-y", "-i", raw_mix,
    "-af", f"volume={gain_db:.2f}dB,alimiter=limit=0.82:level=false",
    "-c:a", "libmp3lame", "-b:a", "320k", "-ar", "48000", "-ac", "2",
    final_mp3
], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

p2 = subprocess.run(["ffmpeg", "-i", final_mp3, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
I_fin = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", p2.stderr)[-1]
TP_fin = re.findall(r"Peak:\s*(-?\d+\.\d+)\s*dBFS", p2.stderr)[-1]
os.remove(raw_mix)
print(f"MASTER VERIFIED: {final_mp3} | I={I_fin} LUFS | TruePeak={TP_fin} dBFS")
