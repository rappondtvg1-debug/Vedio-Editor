from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter

ROOT = Path(r"F:\AI\ackermann-creator")
PROJ = ROOT / "hyperframes" / "top-speed-3d"
QA_DIR = PROJ / "qa" / "safezone_v1"
EXPORT_DIR = ROOT / "Exports" / "Short" / "2026-12-12_top-speed-motorsport-classes-3d"
FONT_DIR = ROOT / "hyperframes" / "wall-kisses-ranking" / "assets" / "fonts"

hero = Image.open(QA_DIR / "frame-05-at-43.2s.png").convert("RGB")
hero = ImageEnhance.Contrast(hero).enhance(1.12)
hero = ImageEnhance.Color(hero).enhance(1.12)
canvas = hero.convert("RGBA")

# Smooth top charcoal gradient to cleanly cover y=258..365 so we place watermark+eyebrow strictly inside 4:5 safe zone (y>=320)
grad = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
gdraw = ImageDraw.Draw(grad)
for y in range(0, 460):
    a = 255 if y < 370 else int(255 * (1 - (y - 370) / 90))
    gdraw.line([(0, y), (1080, y)], fill=(38, 41, 48, a))
for y in range(1180, 1920):
    t = (y - 1180) / (1920 - 1180)
    a = int(235 * (t ** 1.15))
    gdraw.line([(0, y), (1080, y)], fill=(8, 10, 14, a))
canvas = Image.alpha_composite(canvas, grad)

# Official Ackermann GARAGE watermark at y=322px (strictly inside 4:5 safe zone y=285..1635)
wm = Image.open(ROOT / "Raw Footages" / "logos" / "watermark-white.png").convert("RGBA")
wm_h = 44
wm_w = int(wm.width * (wm_h / wm.height))
wm = wm.resize((wm_w, wm_h), Image.Resampling.LANCZOS)
wm_x = (1080 - wm_w) // 2
canvas.alpha_composite(wm, (wm_x, 322))

draw = ImageDraw.Draw(canvas)
f_eyebrow = ImageFont.truetype(str(FONT_DIR / "Kanit-Bold.ttf"), 32)
f_h1 = ImageFont.truetype(str(FONT_DIR / "Kanit-Black.ttf"), 98)
f_h2 = ImageFont.truetype(str(FONT_DIR / "Kanit-Black.ttf"), 92)
f_sub = ImageFont.truetype(str(FONT_DIR / "Kanit-Bold.ttf"), 30)

def draw_centered(text, y, font, fill, shadow_offset=5):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    x = (1080 - tw) // 2
    for dx, dy in [(-2, shadow_offset), (2, shadow_offset), (0, shadow_offset + 2)]:
        draw.text((x + dx, y + dy), text, font=font, fill=(0, 0, 0, 230))
    draw.text((x, y), text, font=font, fill=fill)

draw_centered("MOTORSPORT TOP SPEED 3D", 390, f_eyebrow, (255, 212, 82, 255), shadow_offset=3)
draw_centered("เทียบท็อปสปีด", 1280, f_h1, (255, 216, 102, 255), shadow_offset=6)
draw_centered("ทะลุ 540 กม./ชม.", 1396, f_h2, (255, 255, 255, 255), shadow_offset=6)
draw_centered("GO-KART TO TOP FUEL DRAGSTER 3D", 1546, f_sub, (203, 213, 225, 255), shadow_offset=3)

cover_path = EXPORT_DIR / "top-speed-motorsport-classes-3d-v1-cover.png"
canvas.convert("RGB").save(cover_path, "PNG")
crop_4x5 = canvas.convert("RGB").crop((0, 285, 1080, 1635))
crop_4x5.save(QA_DIR / "cover_v1_4x5_crop.jpg", "JPEG", quality=92)
print(f"Refreshed 3D Top Speed cover -> {cover_path}")
