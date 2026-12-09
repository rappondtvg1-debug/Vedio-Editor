import os, shutil, subprocess, re

ROOT = r"f:\AI\ackermann-creator"
PROJ = os.path.join(ROOT, "hyperframes", "top-5-wildest-motorsport-saves-ranking")
VID_DIR = os.path.join(ROOT, "Raw Footages", "wildest-saves", "video")
WATERMARK = os.path.join(ROOT, "Raw Footages", "logos", "watermark-white.png")
FONT_SRC = os.path.join(ROOT, "hyperframes", "wall-kisses-ranking", "assets", "fonts")
GSAP_SRC = os.path.join(ROOT, "hyperframes", "wall-kisses-ranking", "lib", "gsap.min.js")

for d in ["assets/clips", "assets/audio", "assets/fonts", "assets/logos", "lib", "preview", "qa/safezone_v2"]:
    os.makedirs(os.path.join(PROJ, d), exist_ok=True)

shutil.copy2(WATERMARK, os.path.join(PROJ, "assets/logos/watermark-white.png"))
shutil.copy2(GSAP_SRC, os.path.join(PROJ, "lib/gsap.min.js"))
for f in os.listdir(FONT_SRC):
    shutil.copy2(os.path.join(FONT_SRC, f), os.path.join(PROJ, "assets/fonts", f))

# 5 -> 1 100% EXTERIOR TV-BROADCAST Wildest Motorsport Saves (ZERO onboard T-cams, ZERO burned-in source text!)
# Total = 12.0 + 9.0 + 12.5 + 7.5 + 13.0 = 54.0s (strictly <= 59.5s)
CLIPS = [
    ("v2_r5_pastrana_nascar.mp4", "ext_nascar_pastrana.mp4",  15.0, 12.0,  0.0, 0.50),
    ("v2_r4_mansell_imola.mp4",   "s04_f1_top10_saves.mp4",  171.5,  9.0, 12.0, 0.50),
    ("v2_r3_hansen_worldrx.mp4",  "s03_worldrx_360_save.mp4", 26.5, 12.5, 21.0, 0.50),
    ("v2_r2_verstappen_360.mp4",  "ext_ver_hungary_360.mp4",  24.8,  7.5, 33.5, 0.50),
    ("v2_r1_marquez_elbow.mp4",   "s01_marquez_saves.mp4",     5.0, 13.0, 41.0, 0.50),
]

audio_parts = []
for idx, (out_name, src_name, ss, dur, tl_s, xf) in enumerate(CLIPS, start=1):
    src = os.path.join(VID_DIR, src_name)
    out = os.path.join(PROJ, "assets/clips", out_name)
    vf = (
        f"crop=ih*9/16:ih:(iw-ih*9/16)*{xf:.2f}:0,"
        "scale=1080:1920:flags=lanczos,"
        "unsharp=5:5:0.45:3:3:0.0,"
        "fps=60,format=yuv420p"
    )
    print(f"Encoding {out_name} from {src_name} @{ss}s +{dur}s...")
    subprocess.run([
        "ffmpeg", "-y", "-ss", f"{ss:.2f}", "-t", f"{dur:.2f}", "-i", src,
        "-an", "-vf", vf,
        "-c:v", "libx264", "-preset", "fast", "-crf", "14",
        "-g", "30", "-keyint_min", "30", "-sc_threshold", "0",
        out
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    a_tmp = os.path.join(PROJ, f"assets/audio/_part_{idx}.wav")
    subprocess.run([
        "ffmpeg", "-y", "-ss", f"{ss:.2f}", "-t", f"{dur:.2f}", "-i", src,
        "-vn", "-af", f"aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:st=0:d=0.18,afade=t=out:st={dur-0.20:.2f}:d=0.20",
        "-ar", "48000", "-ac", "2", a_tmp
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    p_m = subprocess.run(["ffmpeg", "-i", a_tmp, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    m_i = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", p_m.stderr)
    i_val = float(m_i[-1]) if m_i else -18.0
    g_db = max(-12.0, min(14.0, -14.0 - i_val))
    a_norm = os.path.join(PROJ, f"assets/audio/_norm_{idx}.wav")
    subprocess.run([
        "ffmpeg", "-y", "-i", a_tmp,
        "-af", f"volume={g_db:.2f}dB,alimiter=limit=0.85:level=false",
        "-ar", "48000", "-ac", "2", a_norm
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.remove(a_tmp)
    audio_parts.append(a_norm)

concat_wav = os.path.join(PROJ, "assets/audio/_concat.wav")
final_mp3 = os.path.join(PROJ, "assets/audio/master-54.0s-v2.mp3")
ins = []
for p in audio_parts:
    ins += ["-i", p]
fc = "".join(f"[{i}:a]" for i in range(len(audio_parts))) + f"concat=n={len(audio_parts)}:v=0:a=1[out]"
subprocess.run(["ffmpeg", "-y"] + ins + ["-filter_complex", fc, "-map", "[out]", "-ar", "48000", "-ac", "2", concat_wav], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

p1 = subprocess.run(["ffmpeg", "-i", concat_wav, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
I_raw = float(re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", p1.stderr)[-1])
gain_db = -14.0 - I_raw
print(f"Concat real audio I={I_raw:.2f} LUFS -> applying {gain_db:+.2f} dB + alimiter")

subprocess.run([
    "ffmpeg", "-y", "-i", concat_wav,
    "-af", f"volume={gain_db:.2f}dB,alimiter=limit=0.82:level=false",
    "-c:a", "libmp3lame", "-b:a", "320k", "-ar", "48000", "-ac", "2",
    final_mp3
], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

p2 = subprocess.run(["ffmpeg", "-i", final_mp3, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
I_fin = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", p2.stderr)[-1]
TP_fin = re.findall(r"Peak:\s*(-?\d+\.\d+)\s*dBFS", p2.stderr)[-1]
os.remove(concat_wav)
for p in audio_parts:
    os.remove(p)
print(f"MASTER VERIFIED: {final_mp3} | I={I_fin} LUFS | TruePeak={TP_fin} dBFS")
