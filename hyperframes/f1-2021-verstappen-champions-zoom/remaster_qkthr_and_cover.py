import subprocess
import os
import re
from PIL import Image, ImageDraw, ImageFont

fl = r'F:\AI\ackermann-creator\Raw Footages\f1-2021-verstappen-champions-zoom\video\f1_abudhabi_final_lap.mp4'
cd = r'F:\AI\ackermann-creator\Raw Footages\f1-2021-verstappen-champions-zoom\video\f1_max_cooldown_radio.mp4'
qkthr = r'F:\AI\ackermann-creator\References\Song\Aphex Twin - QKThr (Perfect Loop 30 minutes).mp4'

base = r'F:\AI\ackermann-creator\hyperframes\f1-2021-verstappen-champions-zoom'
audio_dir = os.path.join(base, 'assets', 'audio')
qa_dir = os.path.join(base, 'qa', 'safezone_v1')
os.makedirs(audio_dir, exist_ok=True)
os.makedirs(qa_dir, exist_ok=True)

specs = [
    ('c01_restart.mp4',      fl,   9.5,  6.0,  5.2),
    ('c02_turn5_pass.mp4',   fl,  36.5,  9.0, 11.2),
    ('c03_defense.mp4',      fl,  76.0,  6.0, 20.2),
    ('c04_checkered.mp4',    fl, 103.0, 10.0, 26.2),
    ('c05_radio_yes.mp4',    cd,  10.0,  5.0, 36.2),
    ('c06_radio_champ.mp4',  cd,  24.8,  6.8, 41.2),
]

# 1. Master 48.0s audio: ONE unbroken window of Aphex Twin - QKThr + 1:1 synced commentary & championship radio
cmd = ['ffmpeg', '-y', '-ss', '0.0', '-t', '48.0', '-i', qkthr]
for _, src, ss, dur, _ in specs:
    cmd += ['-ss', f'{ss}', '-t', f'{dur}', '-i', src]

fc = []
# QKThr full 0.90 during 0-4.8s poster zoom, smooth 0.5s ramp down to 0.45 (-6.0 dB) under 1:1 commentary/radio, smooth fade-out at 46.4-48.0s
music_vol = "if(lt(t,4.8),0.90,if(lt(t,5.3),0.90-0.45*(t-4.8)/0.5,0.45))"
fc.append(f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume='{music_vol}':eval=frame,afade=t=in:st=0:d=0.20,afade=t=out:st=46.4:d=1.6[bgm]")

mix_inputs = ['[bgm]']
for i, (_, _, _, dur, tl_start) in enumerate(specs, start=1):
    delay_ms = int(round(tl_start * 1000))
    fade_out_st = max(0.0, dur - 0.25)
    fc.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=120,volume=1.35,afade=t=in:st=0:d=0.25,afade=t=out:st={fade_out_st:.2f}:d=0.25,adelay={delay_ms}|{delay_ms}[s{i}]")
    mix_inputs.append(f'[s{i}]')

fc.append(f"{''.join(mix_inputs)}amix=inputs={len(mix_inputs)}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
master_mp3 = os.path.join(audio_dir, 'master-48s-v1.mp3')
cmd += ['-filter_complex', ';'.join(fc), '-map', '[aout]', '-t', '48.0', '-ar', '48000', '-ac', '2', '-b:a', '320k', master_mp3]
ra = subprocess.run(cmd, capture_output=True, text=True)
if ra.returncode != 0:
    print('AUDIO_ERR', ra.stderr[-500:])
else:
    pe = subprocess.run(['ffmpeg', '-i', master_mp3, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
    I = re.findall(r'I:\s+([-\d.]+)\s+LUFS', pe.stderr)[-1]
    TP = re.findall(r'Peak:\s+([-\d.]+)\s+dBFS', pe.stderr)[-1]
    print('QKTHR_MASTER_OK', master_mp3, f'I={I} LUFS', f'TP={TP} dBTP')

# 2. Regenerate Cover Poster from NEW APPROVED 24/24 Driver-Portrait f1-world-champions-4k.png
poster = Image.open(r'F:\AI\ackermann-creator\Raw Footages\champions-posters\f1-world-champions-4k.png').convert('RGBA')
W, H = 1080, 1920
bg = Image.new('RGBA', (W, H), (6, 8, 14, 255))
sc = 1.05
pw, ph = int(poster.width * sc), int(poster.height * sc)
ps = poster.resize((pw, ph), Image.LANCZOS)
ox = int(540 - 1021 * sc)
oy = int(835 - 2082 * sc)
bg.paste(ps, (ox, oy), ps)

tx0, ty0 = int(ox + 738 * sc), int(oy + 1840 * sc)
tx1, ty1 = int(ox + 1304 * sc), int(oy + 2324 * sc)

mask = Image.new('RGBA', (W, H), (4, 6, 12, 185))
ImageDraw.Draw(mask).rectangle([tx0, ty0, tx1, ty1], fill=(0, 0, 0, 0))
img = Image.alpha_composite(bg, mask)

draw = ImageDraw.Draw(img)
draw.rectangle([tx0, ty0, tx1, ty1], outline=(255, 255, 255, 248), width=4)
for k in (1, 2):
    gx = tx0 + (tx1 - tx0) * k // 3
    gy = ty0 + (ty1 - ty0) * k // 3
    draw.line([(gx, ty0), (gx, ty1)], fill=(255, 255, 255, 55), width=1)
    draw.line([(tx0, gy), (tx1, gy)], fill=(255, 255, 255, 55), width=1)
cl, cw = 34, 8
for (cx, cy, dx, dy) in [(tx0, ty0, 1, 1), (tx1, ty0, -1, 1), (tx0, ty1, 1, -1), (tx1, ty1, -1, -1)]:
    draw.line([(cx, cy), (cx + dx*cl, cy)], fill=(255, 255, 255, 255), width=cw)
    draw.line([(cx, cy), (cx, cy + dy*cl)], fill=(255, 255, 255, 255), width=cw)

grad = Image.new('RGBA', (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(grad)
for y in range(1090, H):
    t = (y - 1090) / float(H - 1090)
    gd.line([(0, y), (W, y)], fill=(5, 7, 14, int(238 * (t ** 1.1))))
img = Image.alpha_composite(img, grad)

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
f_thai_big = ImageFont.truetype(font_black, 76)
f_thai_sub = ImageFont.truetype(font_bold, 44)
f_en_sub   = ImageFont.truetype(font_semi, 32)

draw = ImageDraw.Draw(img)
def draw_centered(y, text, font, fill, shadow_offset=4, shadow_alpha=220):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    x = (W - tw) // 2 - bbox[0]
    draw.text((x + shadow_offset, y + shadow_offset), text, font=font, fill=(0, 0, 0, shadow_alpha))
    draw.text((x, y), text, font=font, fill=fill)

badge_text = 'F1 WORLD CHAMPIONS  •  2021'
bb = draw.textbbox((0, 0), badge_text, font=f_badge)
bw, bh = bb[2] - bb[0] + 54, 52
bx, by = (W - bw) // 2, 382
draw.rounded_rectangle([bx, by, bx + bw, by + bh], radius=26, fill=(218, 168, 28, 245), outline=(255, 245, 200, 235), width=2)
draw.text((bx + 27, by + 6), badge_text, font=f_badge, fill=(14, 10, 6, 255))

draw_centered(1178, 'ทำเนียบแชมป์โลก F1 2021', f_thai_big, (255, 255, 255, 255), shadow_offset=5)
draw.rectangle([260, 1286, 820, 1292], fill=(220, 24, 48, 255))
draw.rectangle([540, 1286, 820, 1292], fill=(255, 212, 82, 255))
draw_centered(1312, 'รอบสุดท้ายตัดสินแชมป์ MAX VERSTAPPEN', f_thai_sub, (255, 232, 152, 255), shadow_offset=4)
draw_centered(1392, 'ABU DHABI GP  ·  FINAL LAP 58/58', f_en_sub, (235, 240, 255, 238), shadow_offset=3)

out_cover = r'F:\AI\ackermann-creator\Exports\Short\2026-12-08_f1-2021-verstappen-champions-zoom\f1-2021-verstappen-champions-zoom-v1-cover.png'
out_crop = os.path.join(qa_dir, 'cover_v1_4x5_crop.jpg')
img.convert('RGB').save(out_cover, 'PNG', optimize=True)
img.crop((0, 285, 1080, 1635)).convert('RGB').save(out_crop, 'JPEG', quality=92)
print('COVER_24x24_OK', out_cover, os.path.getsize(out_cover))
