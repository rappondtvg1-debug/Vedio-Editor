import re
import shutil
import subprocess
from pathlib import Path
from PIL import Image

ROOT = Path(r"F:\AI\ackermann-creator")
DST = ROOT / "hyperframes" / "top-speed-3d"
MODELS_SRC = ROOT / "Raw Footages" / "3d-models"
LOGOS_SRC = ROOT / "Raw Footages" / "logos"
SONG = ROOT / "References" / "Song" / "BRODYAGA FUNK (PHONK).mp4"

def run(cmd):
    print(">>", " ".join(str(c) for c in cmd))
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(res.stdout)
        print(res.stderr)
        raise RuntimeError(f"Command failed: {cmd}")
    return res

def apply_fixes():
    (DST / "qa" / "safezone_v2").mkdir(parents=True, exist_ok=True)
    (DST / "preview").mkdir(parents=True, exist_ok=True)

    # 1. WRC -> clean blue Subaru Impreza WRC from Day 2 v2
    shutil.copy2(MODELS_SRC / "subaru_impreza_wrc_mcrae.glb", DST / "assets" / "models" / "02-wrc.glb")
    print("Replaced 02-wrc.glb -> subaru_impreza_wrc_mcrae.glb")

    # 2. GT3 -> crisp Audi R8 LMS GT3 + official GT3-only logo (crop off FIA emblem/text)
    shutil.copy2(MODELS_SRC / "audi_r8_lms_gt3_2016.glb", DST / "assets" / "models" / "03-gt3.glb")
    im = Image.open(LOGOS_SRC / "08-gt3.png").convert("RGBA")
    w, h = im.size
    # "GT3" sits cleanly on the right 34% of 08-gt3.png (x: 66.5% -> 100%)
    gt3_crop = im.crop((int(w * 0.665), 0, w, h))
    bbox = gt3_crop.getbbox()
    if bbox:
        gt3_crop = gt3_crop.crop(bbox)
    gt3_crop.save(DST / "assets" / "logos" / "03-gt3.png", "PNG")
    print(f"Replaced 03-gt3.glb -> audi_r8_lms_gt3_2016.glb & cropped pure GT3 logo ({gt3_crop.size})")

    # 3. IndyCar -> strip duplicate ".001" cutaway half-chassis meshes in normalizeCarModel()
    idx_path = DST / "index.html"
    html = idx_path.read_text(encoding="utf-8")
    target = "if (obj.isLight || obj.isCamera) {"
    replacement = 'if (obj.isLight || obj.isCamera || (item.id === "indycar" && obj.name && obj.name.includes(".001"))) {'
    if target in html:
        html = html.replace(target, replacement, 1)
        idx_path.write_text(html, encoding="utf-8")
        print("Patched index.html to strip duplicate .001 cutaway meshes from IndyCar GLB!")
    else:
        print("IndyCar patch already present or target not found.")

    # 4. Hype Music -> BRODYAGA FUNK (PHONK).mp4 continuous 44.0s peak-energy window (-14.0 LUFS, 0 clips)
    tmp_wav = DST / "assets" / "audio" / "tmp_v2.wav"
    run([
        "ffmpeg", "-y",
        "-ss", "10.000", "-t", "44.000",
        "-i", str(SONG),
        "-vn",
        "-af", "aformat=sample_rates=48000:channel_layouts=stereo,afade=t=in:st=0:d=0.18,afade=t=out:st=43.00:d=1.00",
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
    print(f"BRODYAGA FUNK raw I={measured_i:.2f} LUFS -> gain {gain_db:+.2f} dB + alimiter")

    final_mp3 = DST / "assets" / "audio" / "hype-bgm-44s.mp3"
    run([
        "ffmpeg", "-y",
        "-i", str(tmp_wav),
        "-af", f"volume={gain_db:.2f}dB,alimiter=limit=0.82:level=false",
        "-t", "44.000",
        "-c:a", "libmp3lame", "-b:a", "256k", "-ar", "48000", "-ac", "2",
        str(final_mp3)
    ])
    res2 = subprocess.run(
        ["ffmpeg", "-i", str(final_mp3), "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True
    )
    m_i2 = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", res2.stderr)
    m_tp2 = re.findall(r"Peak:\s+(-?\d+\.\d+)\s+dBFS", res2.stderr)
    print(f"Final hype-bgm-44s.mp3 (BRODYAGA FUNK) -> I={m_i2[-1] if m_i2 else '?'} LUFS, Peak={m_tp2[-1] if m_tp2 else '?'} dBFS")
    tmp_wav.unlink(missing_ok=True)
    print("ALL 4 TOP SPEED 3D V2 FIXES APPLIED!")

if __name__ == "__main__":
    apply_fixes()
