import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(r"F:\AI\ackermann-creator")
RAW_VID = ROOT / "Raw Footages" / "wall-kisses-ranking" / "video"
QKTHR = ROOT / "References" / "Song" / "Aphex Twin - QKThr (Perfect Loop 30 minutes).mp4"
PROJ = ROOT / "hyperframes" / "wall-kisses-ranking"
QA_DIR = PROJ / "qa" / "safezone_v2"
PREVIEW_DIR = PROJ / "preview"

CLIPS = [
    ("v2_5_drift.mp4",      "w5_drift.mp4",        12.0,  9.0, 0.36),
    ("v2_4_gasly.mp4",      "w3_gasly_monaco.mp4",  8.0,  8.5, 0.16),
    ("v2_3_ricciardo.mp4",  "w4_ricciardo.mp4",     8.5,  8.0, 0.25),
    ("v2_2_verstappen.mp4", "w2_verstappen.mp4",    5.0, 10.0, 0.50),
    ("v2_1_perez.mp4",      "w1_perez_monaco.mp4",  1.5,  9.0, 0.42),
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
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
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
    tmp_dir = PROJ / "assets" / "audio" / "tmp_v2"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    wavs = []
    for idx, (out_name, src_file, start, dur, _) in enumerate(CLIPS):
        src = RAW_VID / src_file
        wav = tmp_dir / f"seg_{idx}.wav"
        af = (
            f"aformat=sample_rates=48000:channel_layouts=stereo,"
            f"highpass=f=80,"
            f"loudnorm=I=-16:TP=-2.0:LRA=11,"
            f"afade=t=in:st=0:d=0.12,"
            f"afade=t=out:st={dur - 0.15:.3f}:d=0.15,"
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
    sfx_wav = tmp_dir / "sfx_concat.wav"
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-c", "copy", str(sfx_wav)])

    # Extract 44.5s of Aphex Twin - QKThr and layer cleanly beneath the 1:1 exterior track audio
    bgm_wav = tmp_dir / "qkthr.wav"
    run([
        "ffmpeg", "-y",
        "-ss", "0.000", "-t", "44.500",
        "-i", str(QKTHR),
        "-vn",
        "-af", "aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-17:TP=-2.0:LRA=11,afade=t=in:st=0:d=0.35,afade=t=out:st=43.50:d=1.00",
        "-c:a", "pcm_s24le", "-ar", "48000", "-ac", "2",
        str(bgm_wav)
    ])

    mixed_wav = tmp_dir / "mixed.wav"
    run([
        "ffmpeg", "-y",
        "-i", str(sfx_wav),
        "-i", str(bgm_wav),
        "-filter_complex", "[0:a]volume=0.85[a0];[1:a]volume=0.72[a1];[a0][a1]amix=inputs=2:duration=first:normalize=0[m]",
        "-map", "[m]",
        "-c:a", "pcm_s24le", "-ar", "48000", "-ac", "2",
        str(mixed_wav)
    ])

    res = subprocess.run(
        ["ffmpeg", "-i", str(mixed_wav), "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True
    )
    m_i = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", res.stderr)
    measured_i = float(m_i[-1]) if m_i else -14.0
    gain_db = -14.0 - measured_i
    print(f"Mixed v2 (1:1 SFX + QKThr) I={measured_i:.2f} LUFS -> gain {gain_db:+.2f} dB + alimiter")

    final_mp3 = PROJ / "assets" / "audio" / "master-44.5s-v2.mp3"
    run([
        "ffmpeg", "-y",
        "-i", str(mixed_wav),
        "-af", f"volume={gain_db:.2f}dB,alimiter=limit=0.82:level=false",
        "-t", "44.500",
        "-c:a", "libmp3lame", "-b:a", "256k", "-ar", "48000", "-ac", "2",
        str(final_mp3)
    ])
    res2 = subprocess.run(
        ["ffmpeg", "-i", str(final_mp3), "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True
    )
    m_i2 = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", res2.stderr)
    m_tp2 = re.findall(r"Peak:\s+(-?\d+\.\d+)\s+dBFS", res2.stderr)
    print(f"Final master-44.5s-v2.mp3 -> I={m_i2[-1] if m_i2 else '?'} LUFS, Peak={m_tp2[-1] if m_tp2 else '?'} dBFS")
    shutil.rmtree(tmp_dir, ignore_errors=True)

if __name__ == "__main__":
    encode_clips()
    master_audio()
    print("WALL KISSES V2 MEDIA + QKTHR AUDIO READY!")
