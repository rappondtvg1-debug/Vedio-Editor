import subprocess
import os
import re
from PIL import Image, ImageDraw

fl = r'F:\AI\ackermann-creator\Raw Footages\f1-2021-verstappen-champions-zoom\video\f1_abudhabi_final_lap.mp4'
cd = r'F:\AI\ackermann-creator\Raw Footages\f1-2021-verstappen-champions-zoom\video\f1_max_cooldown_radio.mp4'
sky = r'F:\AI\ackermann-creator\References\Song\Adele - Skyfall (Official Lyric Video).mp4'

base = r'F:\AI\ackermann-creator\hyperframes\f1-2021-verstappen-champions-zoom'
clips_dir = os.path.join(base, 'assets', 'clips')
audio_dir = os.path.join(base, 'assets', 'audio')
qa_dir = os.path.join(base, 'qa', 'clip_qa_v1')
os.makedirs(clips_dir, exist_ok=True)
os.makedirs(audio_dir, exist_ok=True)
os.makedirs(qa_dir, exist_ok=True)

# Exact 1:1 timeline segments (total = 48.0s; 0.0-5.2s is 4K Hall of Champions Poster Zoom-In)
# (fname, src, ss, dur, tl_start, x_frac)
specs = [
    ('c01_restart.mp4',      fl,   9.5,  6.0,  5.2, 0.50),
    ('c02_turn5_pass.mp4',   fl,  36.5,  9.0, 11.2, 0.50),
    ('c03_defense.mp4',      fl,  76.0,  6.0, 20.2, 0.50),
    ('c04_checkered.mp4',    fl, 103.0, 10.0, 26.2, 0.50),
    ('c05_radio_yes.mp4',    cd,  10.0,  5.0, 36.2, 0.50),
    ('c06_radio_champ.mp4',  cd,  24.8,  6.8, 41.2, 0.50),
]

# 1. Encode 6 vertical 60fps clips (lanczos + unsharp, CRF 14, muted -an)
for fname, src, ss, dur, tl_start, xf in specs:
    out_p = os.path.join(clips_dir, fname)
    vf = f'crop=ih*9/16:ih:(iw-ih*9/16)*{xf}:0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.45:3:3:0.0,setsar=1'
    r = subprocess.run([
        'ffmpeg', '-y', '-ss', f'{ss}', '-t', f'{dur}', '-i', src,
        '-vf', vf, '-r', '60', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast',
        '-g', '30', '-keyint_min', '30', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', out_p
    ], capture_output=True, text=True)
    print('CLIP_OK' if r.returncode == 0 else 'CLIP_ERR', fname, os.path.getsize(out_p) if os.path.exists(out_p) else 0)

# 2. Mix 1:1 synced real audio stems with unbroken 48.0s Skyfall (smooth ducking ramp, ZERO sidechaincompress!)
cmd = ['ffmpeg', '-y', '-ss', '124.0', '-t', '48.0', '-i', sky]
for _, src, ss, dur, _, _ in specs:
    cmd += ['-ss', f'{ss}', '-t', f'{dur}', '-i', src]

fc = []
music_vol = "if(lt(t,4.8),0.85,if(lt(t,5.3),0.85-0.51*(t-4.8)/0.5,0.34))"
fc.append(f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume='{music_vol}':eval=frame,afade=t=in:st=0:d=0.25,afade=t=out:st=46.4:d=1.6[bgm]")

mix_inputs = ['[bgm]']
for i, (_, _, _, dur, tl_start, _) in enumerate(specs, start=1):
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
    print('MASTER_48S_OK', master_mp3, f'I={I} LUFS', f'TP={TP} dBTP')

# 3. Build 3x2 clip QA contact sheet
cols, rows, tw, th = 3, 2, 270, 480
sh = Image.new('RGB', (cols*tw, rows*th), (10, 10, 14))
dr = ImageDraw.Draw(sh)
for idx, (fname, _, _, dur, _, _) in enumerate(specs):
    mp4 = os.path.join(clips_dir, fname)
    tmp = os.path.join(qa_dir, f'c_{idx}.jpg')
    subprocess.run(['ffmpeg', '-y', '-ss', f'{dur*0.5:.2f}', '-i', mp4, '-frames:v', '1', '-vf', f'scale={tw}:{th}', '-q:v', '3', tmp], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if os.path.exists(tmp):
        im = Image.open(tmp)
        x, y = (idx % cols)*tw, (idx // cols)*th
        sh.paste(im, (x, y))
        dr.rectangle([x+6, y+6, x+220, y+30], fill=(0, 0, 0))
        dr.text((x+12, y+11), fname, fill=(255, 230, 100))
        os.remove(tmp)
sheet_p = os.path.join(qa_dir, 'all_clips_v1.jpg')
sh.save(sheet_p, 'JPEG', quality=88)
print('SHEET_OK', sheet_p)
