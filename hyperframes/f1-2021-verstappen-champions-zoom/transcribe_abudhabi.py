import subprocess, os
vid = r'F:\AI\ackermann-creator\Raw Footages\f1-2021-verstappen-champions-zoom\video\f1_abudhabi_final_lap.mp4'
out_wav = r'F:\AI\ackermann-creator\hyperframes\f1-2021-verstappen-champions-zoom\qa\fl_audio.wav'
os.makedirs(os.path.dirname(out_wav), exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-i', vid, '-ar', '16000', '-ac', '1', out_wav], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

try:
    from faster_whisper import WhisperModel
    model = WhisperModel('large-v3-turbo', device='cuda', compute_type='float16')
    segs, _ = model.transcribe(out_wav, language='en', vad_filter=True)
    for s in segs:
        print(f'{s.start:6.2f} -> {s.end:6.2f} | {s.text.strip()}')
except Exception as e:
    print('FASTER_WHISPER_ERR', e)
    import whisper
    m = whisper.load_model('base')
    r = m.transcribe(out_wav, language='en')
    for s in r['segments']:
        st, en, tx = s['start'], s['end'], s['text'].strip()
        print(f'{st:6.2f} -> {en:6.2f} | {tx}')
