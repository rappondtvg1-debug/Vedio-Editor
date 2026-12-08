import subprocess, os, re
from PIL import Image, ImageDraw

fl = r'F:\AI\ackermann-creator\Raw Footages\f1-2021-verstappen-champions-zoom\video\f1_abudhabi_final_lap.mp4'
rb = r'F:\AI\ackermann-creator\Raw Footages\f1-2021-verstappen-champions-zoom\video\f1_redbull_garage_reaction.mp4'
abba = r'F:\AI\ackermann-creator\References\Song\ABBA - lay all your love on me (Slowed reverb) [Reupload].mp4'

base = r'F:\AI\ackermann-creator\hyperframes\f1-2021-verstappen-champions-zoom'
clips_dir = os.path.join(base, 'assets', 'clips_v2')
audio_dir = os.path.join(base, 'assets', 'audio')
os.makedirs(clips_dir, exist_ok=True)
os.makedirs(audio_dir, exist_ok=True)

# (fname, src, ss, dur, tl_start, crop_vf)
specs = [
    ('v2_01_restart.mp4',    fl,   0.5,  6.5,  5.2, 'crop=ih*9/16:ih:(iw-ih*9/16)*0.50:0'),
    ('v2_02_turn5_pass.mp4', fl,  39.5, 13.0, 11.7, 'crop=ih*9/16:ih:(iw-ih*9/16)*0.50:0'),
    ('v2_03_defense.mp4',    fl,  72.0,  9.0, 24.7, 'crop=ih*9/16:ih:(iw-ih*9/16)*0.50:0'),
    ('v2_04_checkered.mp4',  fl, 106.5,  9.3, 33.7, 'crop=ih*9/16:ih:(iw-ih*9/16)*0.50:0'),
    # Left half of split-screen rb_garage (x=0..960, y=0..1080 -> 9:16 crop centered at x=0.18 of full 1920 = Christian Horner & Red Bull Pit Wall celebrating cleanly, ZERO burned-in text!)
    ('v2_05_celeb_clean.mp4', rb, 101.5, 5.0, 43.0, 'crop=ih*9/16:ih:170:0'),
]

for fname, src, ss, dur, _, crop_vf in specs:
    out_p = os.path.join(clips_dir, fname)
    vf = f'{crop_vf},scale=1080:1920:flags=lanczos,unsharp=5:5:0.45:3:3:0.0,setsar=1'
    r = subprocess.run([
        'ffmpeg', '-y', '-ss', f'{ss}', '-t', f'{dur}', '-i', src,
        '-vf', vf, '-r', '60', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast',
        '-g', '30', '-keyint_min', '30', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', out_p
    ], capture_output=True, text=True)
    print('CLIP_V2_OK' if r.returncode == 0 else 'CLIP_V2_ERR', fname, os.path.getsize(out_p) if os.path.exists(out_p) else 0)

# Master 48.0s audio: ABBA starting STRICTLY at 00:00 (-ss 0) + 1:1 synced commentary & clean pit wall celebration!
cmd = ['ffmpeg', '-y', '-ss', '0', '-t', '48.0', '-i', abba]
for _, src, ss, dur, _, _ in specs:
    cmd += ['-ss', f'{ss}', '-t', f'{dur}', '-i', src]

fc = []
# Smooth gentle ramp: full 0.95 during 0-4.8s poster zoom, smooth 0.5s ramp to 0.48 (-5.9 dB) under commentary/celebration, smooth 1.4s tail fade
music_vol = "if(lt(t,4.8),0.95,if(lt(t,5.3),0.95-0.47*(t-4.8)/0.5,0.48))"
fc.append(f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume='{music_vol}':eval=frame,afade=t=in:st=0:d=0.15,afade=t=out:st=46.6:d=1.4[bgm]")

mix_inputs = ['[bgm]']
for i, (_, _, _, dur, tl_start, _) in enumerate(specs, start=1):
    delay_ms = int(round(tl_start * 1000))
    fade_out_st = max(0.0, dur - 0.25)
    fc.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=120,volume=1.32,afade=t=in:st=0:d=0.25,afade=t=out:st={fade_out_st:.2f}:d=0.25,adelay={delay_ms}|{delay_ms}[s{i}]")
    mix_inputs.append(f'[s{i}]')

out_mp3 = os.path.join(audio_dir, 'master-48s-v2.mp3')
tmp_mp3 = out_mp3 + '.raw.mp3'
fc.append(f"{''.join(mix_inputs)}amix=inputs={len(mix_inputs)}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
cmd += ['-filter_complex', ';'.join(fc), '-map', '[aout]', '-t', '48.0', '-ar', '48000', '-ac', '2', '-b:a', '320k', tmp_mp3]
subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

pe = subprocess.run(['ffmpeg', '-i', tmp_mp3, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
I = float(re.findall(r'I:\s+([-\d.]+)\s+LUFS', pe.stderr)[-1])
delta = -14.0 - I
subprocess.run(['ffmpeg', '-y', '-i', tmp_mp3, '-af', f'volume={delta:.2f}dB', '-ar', '48000', '-ac', '2', '-b:a', '320k', out_mp3], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
os.remove(tmp_mp3)

pe2 = subprocess.run(['ffmpeg', '-i', out_mp3, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
I2 = re.findall(r'I:\s+([-\d.]+)\s+LUFS', pe2.stderr)[-1]
TP2 = re.findall(r'Peak:\s+([-\d.]+)\s+dBFS', pe2.stderr)[-1]
print(f'MASTER_V2_OK I={I2} LUFS | TP={TP2} dBTP')
