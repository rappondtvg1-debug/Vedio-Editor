import subprocess, os
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter

src_dir = r'F:\AI\ackermann-creator\Raw Footages\hamilton-silverstone-2024'
trib = os.path.join(src_dir, '09-mercedes-thank-you-lewis.mp4')
hl   = os.path.join(src_dir, '01-f1-race-highlights.mp4')
mean = os.path.join(src_dir, '04-f1-it-means-a-lot.mp4')
pod  = os.path.join(src_dir, '06-podium-trophy.mp4')

base = r'F:\AI\ackermann-creator\hyperframes\100d-day03-lewis-hamilton'
clips_dir = os.path.join(base, 'assets', 'clips')
qa_dir = os.path.join(base, 'qa', 'safezone_v1')
os.makedirs(clips_dir, exist_ok=True)
os.makedirs(qa_dir, exist_ok=True)

specs = [
    ('d03_01_intro.mp4',        trib,  57.0, 5.2, 0.50),
    ('d03_02_race_start.mp4',   hl,    15.0, 5.5, 0.58),
    ('d03_03_raw_pace.mp4',     mean,   5.0, 5.5, 0.50),
    ('d03_04_overtaking.mp4',   hl,   142.0, 5.5, 0.68),
    ('d03_05_defending.mp4',    hl,   232.0, 5.5, 0.62),
    ('d03_06_clutch_wet.mp4',   mean,  87.0, 6.0, 0.50),
    ('d03_07_achievements.mp4', pod,    9.5, 6.0, 0.62),
    ('d03_08_overall_card.mp4', mean, 107.0, 5.8, 0.50),
]

for fname, src, ss, dur, xf in specs:
    out_p = os.path.join(clips_dir, fname)
    vf = f'crop=ih*9/16:ih:(iw-ih*9/16)*{xf}:0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.45:3:3:0.0,setsar=1'
    r = subprocess.run([
        'ffmpeg', '-y', '-ss', f'{ss}', '-t', f'{dur}', '-i', src,
        '-vf', vf, '-r', '60', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast',
        '-g', '30', '-keyint_min', '30', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', out_p
    ], capture_output=True, text=True)
    print('CLIP_OK' if r.returncode == 0 else 'CLIP_ERR', fname, os.path.getsize(out_p) if os.path.exists(out_p) else 0)

# Generate Cover Poster from iconic Lewis Hamilton Petronas helmet close-up (trib 59.6s)
hero_p = os.path.join(qa_dir, 'cover_hero_lh44.png')
subprocess.run(['ffmpeg', '-y', '-ss', '59.6', '-i', trib, '-frames:v', '1', '-vf', 'crop=ih*9/16:ih:(iw-ih*9/16)*0.5:0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.5:3:3:0.0', hero_p], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

W, H = 1080, 1920
img = Image.open(hero_p).convert('RGBA')
img = ImageEnhance.Sharpness(ImageEnhance.Contrast(img).enhance(1.22)).enhance(1.25)

grad = Image.new('RGBA', (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(grad)
for y in range(0, 560):
    gd.line([(0, y), (W, y)], fill=(4, 10, 14, int(210 * ((1 - y / 560.0) ** 1.5))))
for y in range(1060, H):
    t = (y - 1060) / float(H - 1060)
    gd.line([(0, y), (W, y)], fill=(4, 10, 14, int(248 * (t ** 1.28))))
img = Image.alpha_composite(img, grad)

# Petronas Teal + Championship Gold rim glow
glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
gdraw = ImageDraw.Draw(glow)
gdraw.ellipse([180, 1320, 900, 1780], fill=(0, 210, 190, 56))
gdraw.ellipse([280, 1420, 800, 1720], fill=(255, 208, 60, 32))
glow = glow.filter(ImageFilter.GaussianBlur(90))
img = Image.alpha_composite(img, glow)

wm = Image.open(r'F:\AI\ackermann-creator\Raw Footages\logos\watermark-white.png').convert('RGBA')
wm_h = 46
wm_w = int(wm.width * (wm_h / wm.height))
wm = wm.resize((wm_w, wm_h), Image.LANCZOS)
wm_s = Image.new('RGBA', (W, H), (0, 0, 0, 0))
wm_s.paste(wm, ((W - wm_w) // 2, 316), wm)
img = Image.alpha_composite(img, wm_s)

font_black = os.path.join(base, 'assets', 'fonts', 'Kanit-Black.ttf')
font_bold  = os.path.join(base, 'assets', 'fonts', 'Kanit-Bold.ttf')
font_semi  = os.path.join(base, 'assets', 'fonts', 'Kanit-SemiBold.ttf')
f_badge    = ImageFont.truetype(font_black, 30)
f_first    = ImageFont.truetype(font_bold, 54)
f_big      = ImageFont.truetype(font_black, 124)
f_thai     = ImageFont.truetype(font_bold, 44)
f_sub      = ImageFont.truetype(font_semi, 34)

draw = ImageDraw.Draw(img)
def draw_centered(y, text, font, fill, shadow_offset=4, shadow_alpha=220):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    x = (W - tw) // 2 - bbox[0]
    draw.text((x + shadow_offset, y + shadow_offset), text, font=font, fill=(0, 0, 0, shadow_alpha))
    draw.text((x, y), text, font=font, fill=fill)

badge_text = 'DAY 03 / 100  •  100 DAYS 100 DRIVERS'
bb = draw.textbbox((0, 0), badge_text, font=f_badge)
bw, bh = bb[2] - bb[0] + 54, 52
bx, by = (W - bw) // 2, 382
draw.rounded_rectangle([bx, by, bx + bw, by + bh], radius=26, fill=(0, 168, 152, 240), outline=(255, 226, 138, 228), width=2)
draw.text((bx + 27, by + 6), badge_text, font=f_badge, fill=(255, 255, 255, 255))

draw_centered(1170, 'LEWIS', f_first, (255, 226, 138, 255), shadow_offset=4)
draw_centered(1222, 'HAMILTON', f_big, (255, 255, 255, 255), shadow_offset=6)
draw.rectangle([280, 1378, 800, 1384], fill=(0, 210, 190, 255))
draw.rectangle([540, 1378, 800, 1384], fill=(255, 212, 82, 255))
draw_centered(1400, 'แชมป์โลก F1 7 สมัย · RANK S+', f_thai, (255, 230, 148, 255), shadow_offset=4)
draw_centered(1476, 'OVERALL 9.5/10  ·  F1 LEGEND #44', f_sub, (230, 248, 245, 240), shadow_offset=3)

out_dir = r'F:\AI\ackermann-creator\Exports\100-days-100-drivers\2026-12-10_100d-day03-lewis-hamilton'
os.makedirs(out_dir, exist_ok=True)
out_cover = os.path.join(out_dir, '100d-day03-lewis-hamilton-v1-cover.png')
out_crop = os.path.join(qa_dir, 'cover_v1_4x5_crop.jpg')
img.convert('RGB').save(out_cover, 'PNG', optimize=True)
img.crop((0, 285, 1080, 1635)).convert('RGB').save(out_crop, 'JPEG', quality=92)
print('LH44_COVER_OK', out_cover, os.path.getsize(out_cover))
