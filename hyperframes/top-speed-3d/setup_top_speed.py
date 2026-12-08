import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(r"F:\AI\ackermann-creator")
SRC = ROOT / "hyperframes" / "zero-to-100-3d"
DST = ROOT / "hyperframes" / "top-speed-3d"
MODELS_SRC = ROOT / "Raw Footages" / "3d-models"
LOGOS_SRC = ROOT / "Raw Footages" / "logos"
SONG = ROOT / "References" / "Song" / "LUNA BALA (Slowed).mp4"
EXPORT_DIR = ROOT / "Exports" / "Short" / "2026-12-12_top-speed-motorsport-classes-3d"

def run(cmd):
    print(">>", " ".join(str(c) for c in cmd))
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(res.stdout)
        print(res.stderr)
        raise RuntimeError(f"Command failed: {cmd}")
    return res

def setup():
    for sub in ["assets/models", "assets/logos", "assets/audio", "assets/fonts", "qa/safezone_v1"]:
        (DST / sub).mkdir(parents=True, exist_ok=True)
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)

    # Copy lib/ (three.js + gsap) and fonts
    if not (DST / "lib").exists():
        shutil.copytree(SRC / "lib", DST / "lib")
    for f in (SRC / "assets" / "fonts").glob("*"):
        shutil.copy2(f, DST / "assets" / "fonts" / f.name)

    # Copy watermarks
    shutil.copy2(LOGOS_SRC / "watermark-white.png", DST / "assets" / "logos" / "watermark-white.png")
    shutil.copy2(LOGOS_SRC / "watermark-dark.png", DST / "assets" / "logos" / "watermark-dark.png")

    # Copy 7 real 3D .glb models
    model_map = {
        "01-kart.glb":    MODELS_SRC / "modular_go-kart.glb",
        "02-wrc.glb":     MODELS_SRC / "wrc_modern_c1f8bb74.glb",
        "03-gt3.glb":     MODELS_SRC / "lamborghini_huracan_gt3.glb",
        "04-f2.glb":      MODELS_SRC / "f2_2024.glb",
        "05-f1.glb":      MODELS_SRC / "2026_redbull_rb22.glb",
        "06-indycar.glb": MODELS_SRC / "2012_dallara_dw12.glb",
        "07-topfuel.glb": MODELS_SRC / "top_fuel_dragster_86guy.glb",
    }
    for name, src in model_map.items():
        shutil.copy2(src, DST / "assets" / "models" / name)

    # Copy 7 real official transparent PNG logos
    logo_map = {
        "01-kart.png":    LOGOS_SRC / "01-kart.png",
        "02-wrc.png":     LOGOS_SRC / "09-wrc.png",
        "03-gt3.png":     LOGOS_SRC / "08-gt3.png",
        "04-f2.png":      LOGOS_SRC / "04-f2.png",
        "05-f1.png":      LOGOS_SRC / "07-f1.png",
        "06-indycar.png": LOGOS_SRC / "06-indycar.png",
        "07-nhra.png":    LOGOS_SRC / "10-nhra.png",
    }
    for name, src in logo_map.items():
        shutil.copy2(src, DST / "assets" / "logos" / name)

    # Master ONE continuous unbroken 44.0s window from LUNA BALA (Slowed).mp4 (-14.0 LUFS, 0 clips)
    tmp_wav = DST / "assets" / "audio" / "tmp_raw.wav"
    run([
        "ffmpeg", "-y",
        "-ss", "12.000", "-t", "44.000",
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
    print(f"LUNA BALA raw I={measured_i:.2f} LUFS -> gain {gain_db:+.2f} dB + alimiter")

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
    print(f"Final hype-bgm-44s.mp3 -> I={m_i2[-1] if m_i2 else '?'} LUFS, Peak={m_tp2[-1] if m_tp2 else '?'} dBFS")
    tmp_wav.unlink(missing_ok=True)

    # Transform zero-to-100-3d/index.html -> top-speed-3d/index.html cleanly
    html = (SRC / "index.html").read_text(encoding="utf-8")
    html = html.replace(
        "<title>0–100 km/h Motorsport Acceleration 3D (Formula E vs F1) — Ackermann GARAGE</title>",
        "<title>Top Speed Motorsport Classes 3D (Go-Kart to Top Fuel 540 km/h) — Ackermann GARAGE</title>"
    )
    html = html.replace(
        '<div id="metric-header" data-layout-ignore>0–100 KM/H</div>',
        '<div id="metric-header" data-layout-ignore>TOP SPEED</div>'
    )

    # Replace ITEMS array (lines between const ITEMS = [ and ];)
    new_items = '''const ITEMS = [
        {
          id: "kart",
          accel: 130,
          startAccel: 90,
          pillarColor: "#232730",
          reflectTint: "#3a4254",
          metalness: 0.36,
          roughness: 0.14,
          clearcoat: 1.0,
          targetHeight: 2.8,
          startHeight: 1.4,
          modelUrl: "assets/models/01-kart.glb",
          logoUrl: "assets/logos/01-kart.png",
          logoWidth: 2.15,
          logoMaxH: 1.30,
          logoY: -0.86,
          targetLength: 3.65,
          maxWidth: 2.30,
          yawOffset: 0,
          extrudeColor: "#8a8f9b",
          riseStart: 0.0,
          riseEnd: 3.20,
          focusTime: 2.00,
          finaleLabel: { scale: 1.08, x: -1.60, y: 2.40, z: 2.45, revealAt: 0.56 },
        },
        {
          id: "wrc",
          accel: 200,
          startAccel: 130,
          pillarColor: "#193b78",
          reflectTint: "#2d5eb5",
          metalness: 0.38,
          roughness: 0.14,
          clearcoat: 1.0,
          targetHeight: 6.2,
          startHeight: 2.0,
          modelUrl: "assets/models/02-wrc.glb",
          logoUrl: "assets/logos/02-wrc.png",
          logoWidth: 2.32,
          logoMaxH: 0.96,
          logoY: -0.84,
          targetLength: 4.45,
          maxWidth: 2.42,
          yawOffset: 0,
          extrudeColor: "#8a96ad",
          riseStart: 3.60,
          riseEnd: 8.60,
          focusTime: 7.20,
          finaleLabel: { scale: 1.12, x: -1.60, y: 2.50, z: 2.45, revealAt: 0.58 },
        },
        {
          id: "gt3",
          accel: 290,
          startAccel: 200,
          pillarColor: "#1c1e22",
          reflectTint: "#323740",
          metalness: 0.48,
          roughness: 0.15,
          clearcoat: 1.0,
          targetHeight: 10.2,
          startHeight: 4.5,
          modelUrl: "assets/models/03-gt3.glb",
          logoUrl: "assets/logos/03-gt3.png",
          logoWidth: 2.38,
          logoMaxH: 1.05,
          logoY: -0.82,
          targetLength: 4.62,
          maxWidth: 2.46,
          yawOffset: 0,
          extrudeColor: "#8d929c",
          riseStart: 8.90,
          riseEnd: 14.00,
          focusTime: 12.60,
          finaleLabel: { scale: 1.16, x: -1.60, y: 2.65, z: 2.45, revealAt: 0.60 },
        },
        {
          id: "f2",
          accel: 335,
          startAccel: 290,
          pillarColor: "#8c1d18",
          reflectTint: "#c43831",
          metalness: 0.36,
          roughness: 0.14,
          clearcoat: 1.0,
          targetHeight: 14.4,
          startHeight: 7.5,
          modelUrl: "assets/models/04-f2.glb",
          logoUrl: "assets/logos/04-f2.png",
          logoWidth: 2.28,
          logoMaxH: 1.08,
          logoY: -0.78,
          targetLength: 4.76,
          maxWidth: 2.48,
          yawOffset: 0,
          extrudeColor: "#b87a6e",
          riseStart: 14.30,
          riseEnd: 19.50,
          focusTime: 18.00,
          finaleLabel: { scale: 1.24, x: -1.60, y: 2.90, z: 2.45, revealAt: 0.62 },
        },
        {
          id: "f1",
          accel: 372,
          startAccel: 335,
          pillarColor: "#f4f6fa",
          reflectTint: "#d5d8e0",
          metalness: 0.08,
          roughness: 0.10,
          clearcoat: 1.0,
          targetHeight: 19.6,
          startHeight: 11.2,
          modelUrl: "assets/models/05-f1.glb",
          logoUrl: "assets/logos/05-f1.png",
          logoWidth: 2.22,
          logoMaxH: 1.05,
          logoY: -0.74,
          targetLength: 4.92,
          maxWidth: 2.56,
          yawOffset: 0,
          extrudeColor: "#8f94a0",
          riseStart: 19.70,
          riseEnd: 24.90,
          focusTime: 23.50,
          finaleLabel: { scale: 1.32, x: -1.65, y: 3.10, z: 2.45, revealAt: 0.64 },
        },
        {
          id: "indycar",
          accel: 385,
          startAccel: 372,
          pillarColor: "#0066e6",
          reflectTint: "#38a6ff",
          metalness: 0.36,
          roughness: 0.12,
          clearcoat: 1.0,
          targetHeight: 25.4,
          startHeight: 15.8,
          modelUrl: "assets/models/06-indycar.glb",
          logoUrl: "assets/logos/06-indycar.png",
          logoWidth: 2.42,
          logoMaxH: 1.10,
          logoY: -0.78,
          targetLength: 4.82,
          maxWidth: 2.48,
          yawOffset: 0,
          extrudeColor: "#57c2ff",
          riseStart: 25.10,
          riseEnd: 30.60,
          focusTime: 29.20,
          finaleLabel: { scale: 1.44, x: -1.75, y: 3.30, z: 2.45, revealAt: 0.66 },
        },
        {
          id: "topfuel",
          accel: 540,
          startAccel: 385,
          pillarColor: "#0e1015",
          reflectTint: "#2d2518",
          metalness: 0.42,
          roughness: 0.13,
          clearcoat: 1.0,
          targetHeight: 42.0,
          startHeight: 19.8,
          modelUrl: "assets/models/07-topfuel.glb",
          logoUrl: "assets/logos/07-nhra.png",
          logoWidth: 2.25,
          logoMaxH: 1.32,
          logoY: -0.92,
          targetLength: 5.25,
          maxWidth: 2.45,
          yawOffset: 0,
          extrudeColor: "#d9b15f",
          riseStart: 29.00,
          riseEnd: 39.60,
          focusTime: 35.00,
          finaleLabel: { scale: 1.76, x: -1.50, y: 3.35, z: 0.90, revealAt: 0.0 },
        },
      ];'''

    html = re.sub(r"const ITEMS = \[[\s\S]*?\n      \];", new_items, html, count=1)
    # Replace formatAccel to display KM/H integer (e.g. "540 KM/H")
    html = re.sub(
        r"function formatAccel\(val\)\s*\{[^}]*\}",
        'function formatAccel(val) {\n        return Math.round(val) + " KM/H";\n      }',
        html,
        count=1
    )
    # Slightly reduce extruded font size from 216 -> 176 so "540 KM/H" fits cleanly in 1200px width
    html = html.replace("const fontSize = 216;", "const fontSize = 176;")

    (DST / "index.html").write_text(html, encoding="utf-8")
    print("TOP SPEED 3D PROJECT READY!")

if __name__ == "__main__":
    setup()
