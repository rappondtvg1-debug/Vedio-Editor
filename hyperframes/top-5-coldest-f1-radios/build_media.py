import subprocess, os, re, shutil
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter

base = r'F:\AI\ackermann-creator\hyperframes\top-5-coldest-f1-radios'
clips_dir = os.path.join(base, 'assets', 'clips')
audio_dir = os.path.join(base, 'assets', 'audio')
qa_dir = os.path.join(base, 'qa', 'safezone_v1')
for d in [clips_dir, audio_dir, qa_dir, os.path.join(base, 'assets', 'fonts'), os.path.join(base, 'assets', 'logos'), os.path.join(base, 'lib')]:
    os.makedirs(d, exist_ok=True)

# Copy fonts, GSAP, watermark
for fn in os.listdir(r'F:\AI\ackermann-creator\hyperframes\100d-day01-max-verstappen\assets\fonts'):
    shutil.copy2(os.path.join(r'F:\AI\ackermann-creator\hyperframes\100d-day01-max-verstappen\assets\fonts', fn), os.path.join(base, 'assets', 'fonts', fn))
shutil.copy2(r'F:\AI\ackermann-creator\hyperframes\100d-day01-max-verstappen\lib\gsap.min.js', os.path.join(base, 'lib', 'gsap.min.js'))
shutil.copy2(r'F:\AI\ackermann-creator\Raw Footages\logos\watermark-white.png', os.path.join(base, 'assets', 'logos', 'watermark-white.png'))

vdir = r'F:\AI\ackermann-creator\Raw Footages\top-5-coldest-f1-radios\video'
sainz_src = r'F:\AI\ackermann-creator\Raw Footages\sainz-singapore-2023\video\f1_best_radio_2023.mp4'

# 5 complete-sentence 1:1 synced clips (total = 33.20s)
# (fname, src, ss, dur, tl_start, x_frac)
specs = [
    ('r5_piastri.mp4',    os.path.join(vdir, 'r5_piastri.mp4'),     4.40, 6.20,  0.00, 0.50),
    ('r4_alonso.mp4',     os.path.join(vdir, 'r4_alonso.mp4'),     31.00, 5.20,  6.20, 0.50),
    ('r3_verstappen.mp4', os.path.join(vdir, 'r3_verstappen.mp4'), 10.60, 7.60, 11.40, 0.50),
    ('r2_hamilton.mp4',   os.path.join(vdir, 'r2_hamilton.mp4'),    0.00, 7.80, 19.00, 0.50),
    ('r1_sainz.mp4',      sainz_src,                              289.20, 6.40, 26.80, 0.50),
]

for fname, src, ss, dur, _, xf in specs:
    out_p = os.path.join(clips_dir, fname)
    vf = f'crop=ih*9/16:ih:(iw-ih*9/16)*{xf}:0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.45:3:3:0.0,setsar=1'
    r = subprocess.run([
        'ffmpeg', '-y', '-ss', f'{ss:.2f}', '-t', f'{dur:.2f}', '-i', src,
        '-vf', vf, '-r', '60', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast',
        '-g', '30', '-keyint_min', '30', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', out_p
    ], capture_output=True, text=True)
    print('CLIP_OK' if r.returncode == 0 else 'CLIP_ERR', fname, os.path.getsize(out_p) if os.path.exists(out_p) else 0)

# Master 100% real 1:1 synced F1 radio audio (normalize each clip evenly to -14 LUFS so all 5 voices have consistent punch!)
stems = []
for i, (fname, src, ss, dur, _, _) in enumerate(specs):
    stem = os.path.join(audio_dir, f'stem_{i}.wav')
    fade_out_st = max(0.0, dur - 0.15)
    subprocess.run([
        'ffmpeg', '-y', '-ss', f'{ss:.2f}', '-t', f'{dur:.2f}', '-i', src,
        '-af', f'aresample=48000,aformat=channel_layouts=stereo,highpass=f=100,loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=in:st=0:d=0.12,afade=t=out:st={fade_out_st:.2f}:d=0.15',
        '-ar', '48000', '-ac', '2', stem
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    stems.append(stem)

out_mp3 = os.path.join(audio_dir, 'master-33.2s-v1.mp3')
tmp_mp3 = out_mp3 + '.raw.mp3'
cmd = ['ffmpeg', '-y']
for s in stems:
    cmd += ['-i', s]
fc = ''.join(f'[{i}:a]' for i in range(len(stems))) + f'concat=n={len(stems)}:v=0:a=1[aout]'
cmd += ['-filter_complex', fc, '-map', '[aout]', '-t', '33.20', '-ar', '48000', '-ac', '2', '-b:a', '320k', tmp_mp3]
subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

pe = subprocess.run(['ffmpeg', '-i', tmp_mp3, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
I = float(re.findall(r'I:\s+([-\d.]+)\s+LUFS', pe.stderr)[-1])
delta = -14.0 - I
subprocess.run(['ffmpeg', '-y', '-i', tmp_mp3, '-af', f'volume={delta:.2f}dB,alimiter=limit=-1.2dB', '-ar', '48000', '-ac', '2', '-b:a', '320k', out_mp3], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
os.remove(tmp_mp3)
for s in stems:
    os.remove(s)

pe2 = subprocess.run(['ffmpeg', '-i', out_mp3, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
I2 = re.findall(r'I:\s+([-\d.]+)\s+LUFS', pe2.stderr)[-1]
TP2 = re.findall(r'Peak:\s+([-\d.]+)\s+dBFS', pe2.stderr)[-1]
print(f'MASTER_RADIO_OK I={I2} LUFS | TP={TP2} dBTP')

# Generate Cinematic Magazine Poster Cover from Singapore 2023 night floodlights Ferrari SF-23 hero frame!
hero_p = os.path.join(qa_dir, 'cover_hero_sainz.png')
subprocess.run(['ffmpeg', '-y', '-ss', '293.0', '-i', sainz_src, '-frames:v', '1', '-vf', 'crop=ih*9/16:ih:(iw-ih*9/16)*0.5:0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.5:3:3:0.0', hero_p], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

W, H = 1080, 1920
img = Image.open(hero_p).convert('RGBA')
img = ImageEnhance.Sharpness(ImageEnhance.Color(ImageEnhance.Contrast(img).enhance(1.18)).enhance(1.14)).enhance(1.25)

grad = Image.new('RGBA', (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(grad)
for y in range(0, 560):
    gd.line([(0, y), (W, y)], fill=(4, 8, 18, int(220 * ((1 - y / 560.0) ** 1.5))))
for y in range(1040, H):
    t = (y - 1040) / float(H - 1040)
    gd.line([(0, y), (W, y)], fill=(4, 8, 18, int(248 * (t ** 1.25))))
img = Image.alpha_composite(img, grad)

glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
gdraw = ImageDraw.Draw(glow)
gdraw.ellipse([180, 1300, 900, 1780], fill=(38, 185, 255, 48))
gdraw.ellipse([260, 1400, 820, 1720], fill=(255, 212, 82, 34))
glow = glow.filter(ImageFilter.GaussianBlur(95))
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
f_thai_1   = ImageFont.truetype(font_black, 114)
f_thai_2   = ImageFont.truetype(font_black, 110)
f_sub      = ImageFont.truetype(font_semi, 34)

draw = ImageDraw.Draw(img)
def draw_centered(y, text, font, fill, shadow_offset=5, shadow_alpha=225):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    x = (W - tw) // 2 - bbox[0]
    draw.text((x + shadow_offset, y + shadow_offset), text, font=font, fill=(0, 0, 0, shadow_alpha))
    draw.text((x, y), text, font=font, fill=fill)

badge_text = 'F1 TEAM RADIO RANKING  •  5 → 1'
bb = draw.textbbox((0, 0), badge_text, font=f_badge)
bw, bh = bb[2] - bb[0] + 54, 52
bx, by = (W - bw) // 2, 382
draw.rounded_rectangle([bx, by, bx + bw, by + bh], radius=26, fill=(14, 116, 180, 240), outline=(165, 232, 255, 235), width=2)
draw.text((bx + 27, by + 6), badge_text, font=f_badge, fill=(255, 255, 255, 255))

draw_centered(1135, '5 วิทยุ F1', f_thai_1, (255, 216, 102, 255), shadow_offset=6)
draw_centered(1262, 'สุดเย็นชา', f_thai_2, (255, 255, 255, 255), shadow_offset=6)
draw.rectangle([280, 1404, 800, 1410], fill=(56, 189, 248, 255))
draw.rectangle([540, 1404, 800, 1410], fill=(255, 212, 82, 255))
draw_centered(1428, 'COLDEST QUOTES ON THE GRID', f_sub, (224, 242, 254, 245), shadow_offset=3)

out_dir = r'F:\AI\ackermann-creator\Exports\Short\2026-12-09_top-5-coldest-f1-team-radios-ranking'
os.makedirs(out_dir, exist_ok=True)
out_cover = os.path.join(out_dir, 'top-5-coldest-f1-team-radios-ranking-v1-cover.png')
out_crop = os.path.join(qa_dir, 'cover_v1_4x5_crop.jpg')
img.convert('RGB').save(out_cover, 'PNG', optimize=True)
img.crop((0, 285, 1080, 1635)).convert('RGB').save(out_crop, 'JPEG', quality=92)
print('COVER_OK', out_cover, os.path.getsize(out_cover))
