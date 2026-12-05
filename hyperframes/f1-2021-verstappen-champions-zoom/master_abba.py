import subprocess, os, re

fl = r'F:\AI\ackermann-creator\Raw Footages\f1-2021-verstappen-champions-zoom\video\f1_abudhabi_final_lap.mp4'
cd = r'F:\AI\ackermann-creator\Raw Footages\f1-2021-verstappen-champions-zoom\video\f1_max_cooldown_radio.mp4'
abba = r'F:\AI\ackermann-creator\References\Song\ABBA - lay all your love on me (Slowed reverb) [Reupload].mp4'
out_mp3 = r'F:\AI\ackermann-creator\hyperframes\f1-2021-verstappen-champions-zoom\assets\audio\master-48s-abba.mp3'

specs = [
    (fl,   9.5,  6.0,  5.2),
    (fl,  36.5,  9.0, 11.2),
    (fl,  76.0,  6.0, 20.2),
    (fl, 103.0, 10.0, 26.2),
    (cd,  10.0,  5.0, 36.2),
    (cd,  24.8,  6.8, 41.2),
]

cmd = ['ffmpeg', '-y', '-ss', '80.0', '-t', '48.0', '-i', abba]
for src, ss, dur, _ in specs:
    cmd += ['-ss', f'{ss}', '-t', f'{dur}', '-i', src]

fc = []
# Smooth gentle ramp: full 0.90 during 0-4.8s poster zoom, smooth 0.5s ramp to 0.44 (-6.2 dB) under 1:1 commentary/radio, smooth 1.6s tail fade
music_vol = "if(lt(t,4.8),0.90,if(lt(t,5.3),0.90-0.46*(t-4.8)/0.5,0.44))"
fc.append(f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume='{music_vol}':eval=frame,afade=t=in:st=0:d=0.20,afade=t=out:st=46.4:d=1.6[bgm]")

mix_inputs = ['[bgm]']
for i, (_, _, dur, tl_start) in enumerate(specs, start=1):
    delay_ms = int(round(tl_start * 1000))
    fade_out_st = max(0.0, dur - 0.25)
    fc.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=120,volume=1.35,afade=t=in:st=0:d=0.25,afade=t=out:st={fade_out_st:.2f}:d=0.25,adelay={delay_ms}|{delay_ms}[s{i}]")
    mix_inputs.append(f'[s{i}]')

tmp_mp3 = out_mp3 + '.raw.mp3'
fc.append(f"{''.join(mix_inputs)}amix=inputs={len(mix_inputs)}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
cmd += ['-filter_complex', ';'.join(fc), '-map', '[aout]', '-t', '48.0', '-ar', '48000', '-ac', '2', '-b:a', '320k', tmp_mp3]
subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# Measure & exact-trim to -14.0 LUFS
pe = subprocess.run(['ffmpeg', '-i', tmp_mp3, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
I = float(re.findall(r'I:\s+([-\d.]+)\s+LUFS', pe.stderr)[-1])
delta = -14.0 - I
subprocess.run(['ffmpeg', '-y', '-i', tmp_mp3, '-af', f'volume={delta:.2f}dB', '-ar', '48000', '-ac', '2', '-b:a', '320k', out_mp3], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
os.remove(tmp_mp3)

pe2 = subprocess.run(['ffmpeg', '-i', out_mp3, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
I2 = re.findall(r'I:\s+([-\d.]+)\s+LUFS', pe2.stderr)[-1]
TP2 = re.findall(r'Peak:\s+([-\d.]+)\s+dBFS', pe2.stderr)[-1]
print(f'ABBA_MASTER_OK I={I2} LUFS | TP={TP2} dBTP')
