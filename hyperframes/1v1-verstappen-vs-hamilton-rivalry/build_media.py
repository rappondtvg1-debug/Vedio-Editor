import os, shutil, subprocess, re

ROOT = r"f:\AI\ackermann-creator"
PROJ = os.path.join(ROOT, "hyperframes", "1v1-verstappen-vs-hamilton-rivalry")
SONG = os.path.join(ROOT, "References", "Song", "NUNCA MUDA - Scythermane.mp3")
WATERMARK = os.path.join(ROOT, "Raw Footages", "logos", "watermark-white.png")
FONT_SRC = os.path.join(ROOT, "hyperframes", "100d-day08-fernando-alonso", "assets", "fonts")
GSAP_SRC = os.path.join(ROOT, "hyperframes", "100d-day08-fernando-alonso", "lib", "gsap.min.js")

MAX_DIR = os.path.join(ROOT, "hyperframes", "100d-day01-max-verstappen", "assets", "clips")
HAM_DIR = os.path.join(ROOT, "hyperframes", "100d-day03-lewis-hamilton", "assets", "clips")
F21_DIR = os.path.join(ROOT, "hyperframes", "f1-2021-verstappen-champions-zoom", "assets", "clips_v3")

for d in ["assets/clips", "assets/audio", "assets/fonts", "assets/logos", "lib", "preview", "qa/safezone_v1"]:
    os.makedirs(os.path.join(PROJ, d), exist_ok=True)

shutil.copy2(WATERMARK, os.path.join(PROJ, "assets/logos/watermark-white.png"))
shutil.copy2(GSAP_SRC, os.path.join(PROJ, "lib/gsap.min.js"))
for f in os.listdir(FONT_SRC):
    shutil.copy2(os.path.join(FONT_SRC, f), os.path.join(PROJ, "assets/fonts", f))

def encode_ramped_clip(src_path, out_path, ss, out_dur, use_ramp=True, height=1920):
    """True Fast-Slow-Fast speed ramp (1.8x entry -> 0.32x dramatic apex -> 2.4x exit) built cleanly with FFmpeg."""
    if not use_ramp:
        vf = f"scale=1080:{height}:force_original_aspect_ratio=increase,crop=1080:{height},fps=60,format=yuv420p"
        subprocess.run([
            "ffmpeg", "-y", "-ss", f"{ss:.2f}", "-t", f"{out_dur:.2f}", "-i", src_path,
            "-an", "-vf", vf,
            "-c:v", "libx264", "-preset", "fast", "-crf", "14",
            "-g", "30", "-keyint_min", "30", "-sc_threshold", "0",
            out_path
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return

    # 3-segment true speed-ramp: fast entry (0.85s out @ 1.8x), slow-mo apex (out_dur - 1.55s out @ 0.35x), fast exit (0.70s out @ 2.2x)
    d1_out = 0.85
    d3_out = 0.70
    d2_out = max(0.8, out_dur - d1_out - d3_out)
    s1_in = d1_out * 1.8
    s2_in = d2_out * 0.35
    s3_in = d3_out * 2.2
    t1 = ss
    t2 = ss + s1_in
    t3 = t2 + s2_in
    fc = (
        f"[0:v]trim=start={t1:.2f}:duration={s1_in:.2f},setpts=(PTS-STARTPTS)/1.8[v1];"
        f"[0:v]trim=start={t2:.2f}:duration={s2_in:.2f},setpts=(PTS-STARTPTS)/0.35[v2];"
        f"[0:v]trim=start={t3:.2f}:duration={s3_in:.2f},setpts=(PTS-STARTPTS)/2.2[v3];"
        f"[v1][v2][v3]concat=n=3:v=1:a=0,"
        f"scale=1080:{height}:force_original_aspect_ratio=increase,crop=1080:{height},"
        f"unsharp=5:5:0.45:3:3:0.0,fps=60,format=yuv420p[out]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-i", src_path,
        "-an", "-filter_complex", fc, "-map", "[out]", "-t", f"{out_dur:.2f}",
        "-c:v", "libx264", "-preset", "fast", "-crf", "14",
        "-g", "30", "-keyint_min", "30", "-sc_threshold", "0",
        out_path
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# Split-screen clips (1080x960) + Full-screen 1v1 round clips with true Fast-Slow-Fast speed ramps!
PLAN = [
    ("open_max_top.mp4",  os.path.join(MAX_DIR, "d01_01_intro.mp4"),        0.5, 2.78, False, 960),
    ("open_ham_bot.mp4",  os.path.join(HAM_DIR, "d03_01_intro.mp4"),        0.5, 2.78, False, 960),
    ("r1_max_quali.mp4",  os.path.join(MAX_DIR, "d01_03_raw_pace.mp4"),     0.2, 4.61, True,  1920),
    ("r2_ham_pace.mp4",   os.path.join(HAM_DIR, "d03_03_raw_pace.mp4"),     0.2, 4.62, True,  1920),
    ("r3_max_pass.mp4",   os.path.join(F21_DIR, "v3_02_turn5_pass.mp4"),    4.0, 4.61, True,  1920),
    ("r4_ham_calm.mp4",   os.path.join(HAM_DIR, "d03_05_defending.mp4"),    0.2, 4.60, True,  1920),
    ("r5_max_wet.mp4",    os.path.join(MAX_DIR, "d01_06_clutch_wet.mp4"),   0.2, 3.71, True,  1920),
    ("r6_ham_titles.mp4", os.path.join(HAM_DIR, "d03_07_achievements.mp4"), 0.2, 3.69, False, 1920),
    ("end_max_top.mp4",   os.path.join(MAX_DIR, "d01_07_achievements.mp4"), 0.5, 3.38, False, 960),
    ("end_ham_bot.mp4",   os.path.join(HAM_DIR, "d03_08_overall_card.mp4"), 0.5, 3.38, False, 960),
]

for name, src, ss, dur, ramp, h in PLAN:
    out = os.path.join(PROJ, "assets/clips", name)
    print(f"Encoding {name} (dur={dur:.2f}s, ramp={ramp}, h={h})...")
    encode_ramped_clip(src, out, ss, dur, use_ramp=ramp, height=h)

# Master Audio: NUNCA MUDA (-ss 12.0 -t 32.0) — ONE unbroken high-energy segment, 2-pass LUFS -> -14.0 LUFS, 0 clipping
raw_wav = os.path.join(PROJ, "assets/audio/_raw.wav")
final_mp3 = os.path.join(PROJ, "assets/audio/master-32s-v1.mp3")

subprocess.run([
    "ffmpeg", "-y", "-ss", "12.0", "-t", "32.0", "-i", SONG,
    "-af", "aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:st=0:d=0.15,afade=t=out:st=30.9:d=1.1",
    raw_wav
], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

p1 = subprocess.run(["ffmpeg", "-i", raw_wav, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
I_raw = float(re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", p1.stderr)[-1])
gain_db = -14.0 - I_raw
print(f"Raw NUNCA MUDA I={I_raw:.2f} LUFS -> applying {gain_db:+.2f} dB + alimiter")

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
