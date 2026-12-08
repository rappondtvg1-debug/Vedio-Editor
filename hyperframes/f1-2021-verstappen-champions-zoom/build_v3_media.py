import subprocess, os, re

fl = r'F:\AI\ackermann-creator\Raw Footages\f1-2021-verstappen-champions-zoom\video\f1_abudhabi_final_lap.mp4'
rb = r'F:\AI\ackermann-creator\Raw Footages\f1-2021-verstappen-champions-zoom\video\f1_redbull_garage_reaction.mp4'
abba = r'F:\AI\ackermann-creator\References\Song\ABBA - lay all your love on me (Slowed reverb) [Reupload].mp4'

base = r'F:\AI\ackermann-creator\hyperframes\f1-2021-verstappen-champions-zoom'
clips_dir = os.path.join(base, 'assets', 'clips_v3')
audio_dir = os.path.join(base, 'assets', 'audio')
os.makedirs(clips_dir, exist_ok=True)
os.makedirs(audio_dir, exist_ok=True)

# 5 LONG, UNBROKEN, COMPLETE-SENTENCE TAKES (total = 58.70s; 48.90s pure on-track + 4.80s clean celebration)
# Every start/end verified to 0.01s from fl_sub.en.vtt word timestamps — ZERO mid-sentence cuts!
specs = [
    # Take 1: 0.20 -> 7.40s (7.20s): "The safety car is coming in at the end of this lap. We're going to have one lap of racing to decide the championship." (ends 6.80 + 0.60s tail)
    ('v3_01_restart.mp4',    fl,   0.20,  7.20,  5.00, 'crop=ih*9/16:ih:(iw-ih*9/16)*0.50:0'),
    # Take 2: 36.20 -> 54.80s (18.60s UNBROKEN): "First overtaking zone is normally down into Turn 5... He's going to make the lunge down the inside... takes the lead... snatches the championship trophy from Lewis Hamilton, who's trying to fight back." (ends 54.40 + 0.40s tail)
    ('v3_02_turn5_pass.mp4', fl,  36.20, 18.60, 12.20, 'crop=ih*9/16:ih:(iw-ih*9/16)*0.50:0'),
    # Take 3: 73.10 -> 83.90s (10.80s UNBROKEN): "Here comes Lewis Hamilton down the back straight... slipstream... almost make contact into Turn 9. Verstappen stays ahead of Lewis Hamilton." (ends 83.52 + 0.38s tail)
    ('v3_03_defense.mp4',    fl,  73.10, 10.80, 30.80, 'crop=ih*9/16:ih:(iw-ih*9/16)*0.50:0'),
    # Take 4: 104.50 -> 116.80s (12.30s UNBROKEN): "But the championship can only be won by one. And it's going Dutch in 2021. Max Verstappen, for the first time ever, is Champion of the World." (ends 115.92 + 0.88s tail)
    ('v3_04_checkered.mp4',  fl, 104.50, 12.30, 41.60, 'crop=ih*9/16:ih:(iw-ih*9/16)*0.50:0'),
    # Take 5: 101.70 -> 106.50s (4.80s): Clean Official F1 Red Bull pit wall & Christian Horner celebration (ZERO burned-in text!)
    ('v3_05_celeb_clean.mp4', rb, 101.70, 4.80, 53.90, 'crop=ih*9/16:ih:170:0'),
]

for fname, src, ss, dur, _, crop_vf in specs:
    out_p = os.path.join(clips_dir, fname)
    vf = f'{crop_vf},scale=1080:1920:flags=lanczos,unsharp=5:5:0.45:3:3:0.0,setsar=1'
    r = subprocess.run([
        'ffmpeg', '-y', '-ss', f'{ss:.2f}', '-t', f'{dur:.2f}', '-i', src,
        '-vf', vf, '-r', '60', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast',
        '-g', '30', '-keyint_min', '30', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', out_p
    ], capture_output=True, text=True)
    print('CLIP_V3_OK' if r.returncode == 0 else 'CLIP_V3_ERR', fname, os.path.getsize(out_p) if os.path.exists(out_p) else 0)

# Master 58.70s audio: ABBA starting STRICTLY at 00:00 (-ss 0) + 1:1 synced complete-sentence commentary & celebration
cmd = ['ffmpeg', '-y', '-ss', '0', '-t', '58.70', '-i', abba]
for _, src, ss, dur, _, _ in specs:
    cmd += ['-ss', f'{ss:.2f}', '-t', f'{dur:.2f}', '-i', src]

fc = []
music_vol = "if(lt(t,4.6),0.95,if(lt(t,5.1),0.95-0.47*(t-4.6)/0.5,0.48))"
fc.append(f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume='{music_vol}':eval=frame,afade=t=in:st=0:d=0.15,afade=t=out:st=57.2:d=1.5[bgm]")

mix_inputs = ['[bgm]']
for i, (_, _, _, dur, tl_start, _) in enumerate(specs, start=1):
    delay_ms = int(round(tl_start * 1000))
    fade_out_st = max(0.0, dur - 0.25)
    fc.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=120,volume=1.32,afade=t=in:st=0:d=0.22,afade=t=out:st={fade_out_st:.2f}:d=0.25,adelay={delay_ms}|{delay_ms}[s{i}]")
    mix_inputs.append(f'[s{i}]')

out_mp3 = os.path.join(audio_dir, 'master-58.7s-v3.mp3')
tmp_mp3 = out_mp3 + '.raw.mp3'
fc.append(f"{''.join(mix_inputs)}amix=inputs={len(mix_inputs)}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
cmd += ['-filter_complex', ';'.join(fc), '-map', '[aout]', '-t', '58.70', '-ar', '48000', '-ac', '2', '-b:a', '320k', tmp_mp3]
subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

pe = subprocess.run(['ffmpeg', '-i', tmp_mp3, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
I = float(re.findall(r'I:\s+([-\d.]+)\s+LUFS', pe.stderr)[-1])
delta = -14.0 - I
subprocess.run(['ffmpeg', '-y', '-i', tmp_mp3, '-af', f'volume={delta:.2f}dB', '-ar', '48000', '-ac', '2', '-b:a', '320k', out_mp3], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
os.remove(tmp_mp3)

pe2 = subprocess.run(['ffmpeg', '-i', out_mp3, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
I2 = re.findall(r'I:\s+([-\d.]+)\s+LUFS', pe2.stderr)[-1]
TP2 = re.findall(r'Peak:\s+([-\d.]+)\s+dBFS', pe2.stderr)[-1]
print(f'MASTER_V3_OK I={I2} LUFS | TP={TP2} dBTP')
