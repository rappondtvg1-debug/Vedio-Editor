import os, shutil, subprocess, re

ROOT = r"f:\AI\ackermann-creator"
PROJ = os.path.join(ROOT, "hyperframes", "100d-day09-michael-schumacher")
VID_DIR = os.path.join(ROOT, "Raw Footages", "100d-day09-michael-schumacher", "video")
SONG = os.path.join(ROOT, "References", "Song", "waitress - never ever getting rid of me (slowed + reverb).mp4")
WATERMARK = os.path.join(ROOT, "Raw Footages", "logos", "watermark-white.png")
FONT_SRC = os.path.join(ROOT, "hyperframes", "100d-day08-fernando-alonso", "assets", "fonts")
GSAP_SRC = os.path.join(ROOT, "hyperframes", "100d-day08-fernando-alonso", "lib", "gsap.min.js")
BEATS_SRC = os.path.join(ROOT, "hyperframes", "100d-day08-fernando-alonso", "beats.json")

for d in ["assets/clips", "assets/audio", "assets/fonts", "assets/logos", "lib", "preview", "qa/safezone_v1"]:
    os.makedirs(os.path.join(PROJ, d), exist_ok=True)

shutil.copy2(WATERMARK, os.path.join(PROJ, "assets/logos/watermark-white.png"))
shutil.copy2(GSAP_SRC, os.path.join(PROJ, "lib/gsap.min.js"))
shutil.copy2(BEATS_SRC, os.path.join(PROJ, "beats.json"))
for f in os.listdir(FONT_SRC):
    shutil.copy2(os.path.join(FONT_SRC, f), os.path.join(PROJ, "assets/fonts", f))

def encode_clip(src_name, out_name, ss, out_dur, xf=0.50, ramp=False):
    src = os.path.join(VID_DIR, src_name)
    out = os.path.join(PROJ, "assets/clips", out_name)
    if not ramp:
        vf = (
            f"crop=ih*9/16:ih:(iw-ih*9/16)*{xf:.2f}:0,"
            "scale=1080:1920:flags=lanczos,"
            "unsharp=5:5:0.45:3:3:0.0,"
            "fps=60,format=yuv420p"
        )
        subprocess.run([
            "ffmpeg", "-y", "-ss", f"{ss:.2f}", "-t", f"{out_dur:.2f}", "-i", src,
            "-an", "-vf", vf,
            "-c:v", "libx264", "-preset", "fast", "-crf", "14",
            "-g", "30", "-keyint_min", "30", "-sc_threshold", "0",
            out
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return

    # True Fast-Slow-Fast Speed-Ramp (1.8x -> 0.32x -> 2.4x)
    d1_out = 0.85
    d3_out = 0.70
    d2_out = max(0.8, out_dur - d1_out - d3_out)
    s1_in = d1_out * 1.8
    s2_in = d2_out * 0.32
    s3_in = d3_out * 2.4
    t1 = ss
    t2 = ss + s1_in
    t3 = t2 + s2_in
    fc = (
        f"[0:v]trim=start={t1:.2f}:duration={s1_in:.2f},setpts=(PTS-STARTPTS)/1.8[v1];"
        f"[0:v]trim=start={t2:.2f}:duration={s2_in:.2f},setpts=(PTS-STARTPTS)/0.32[v2];"
        f"[0:v]trim=start={t3:.2f}:duration={s3_in:.2f},setpts=(PTS-STARTPTS)/2.4[v3];"
        f"[v1][v2][v3]concat=n=3:v=1:a=0,"
        f"crop=ih*9/16:ih:(iw-ih*9/16)*{xf:.2f}:0,"
        "scale=1080:1920:flags=lanczos,"
        "unsharp=5:5:0.45:3:3:0.0,"
        "fps=60,format=yuv420p[out]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-i", src,
        "-an", "-filter_complex", fc, "-map", "[out]", "-t", f"{out_dur:.2f}",
        "-c:v", "libx264", "-preset", "fast", "-crf", "14",
        "-g", "30", "-keyint_min", "30", "-sc_threshold", "0",
        out
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# 10 beat-aligned 1080p Ferrari Schumacher clips (Total = 35.00s, muted -an)
CLIPS = [
    ("d09_01a_coldopen.mp4",    "msc_tribute_hd.mp4",  32.2, 1.93, 0.56, False),  # Ferrari V10 roaring head-on!
    ("d09_01b_garage.mp4",      "msc_tribute_hd.mp4",  14.2, 2.37, 0.42, False),  # Schumacher red helmet in Ferrari garage
    ("d09_02_start.mp4",        "msc_spain96_hd.mp4",  50.0, 4.72, 0.50, False),  # Rain grid launch
    ("d09_03_speed.mp4",        "msc_brazil06_hd.mp4", 84.5, 4.74, 0.50, True),   # Speed-ramped Ferrari pit/track blast
    ("d09_04_overtake.mp4",     "msc_brazil06_hd.mp4", 59.5, 4.71, 0.50, True),   # Speed-ramped Ferrari overtake on Renault
    ("d09_05_defense.mp4",      "msc_spain96_hd.mp4",  68.5, 4.74, 0.50, False),  # Wet corner defense
    ("d09_06_rainmaster.mp4",   "msc_spain96_hd.mp4", 107.0, 3.96, 0.50, True),   # Speed-ramped Regenmeister Spain 1996 rain!
    ("d09_07_achievements.mp4", "msc_tribute_hd.mp4",  56.2, 3.92, 0.48, False),  # Checkered flag victory!
    ("d09_08_overall.mp4",      "msc_spain96_hd.mp4",  10.2, 3.91, 0.45, False),  # Iconic #1 Ferrari on grid
]

for out_name, src_name, ss, dur, xf, ramp in CLIPS:
    print(f"Encoding {out_name} from {src_name} @{ss}s -> {dur:.2f}s (ramp={ramp})...")
    encode_clip(src_name, out_name, ss, dur, xf=xf, ramp=ramp)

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
