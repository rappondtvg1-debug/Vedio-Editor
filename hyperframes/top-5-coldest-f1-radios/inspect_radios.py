import glob, re, subprocess, os

vdir = r'F:\AI\ackermann-creator\Raw Footages\top-5-coldest-f1-radios\video'
for mp4 in sorted(glob.glob(os.path.join(vdir, '*.mp4'))):
    p = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate,duration', '-of', 'default=noprint_wrappers=1:nokey=1', mp4], capture_output=True, text=True)
    print('=== VIDEO:', os.path.basename(mp4), [l.strip() for l in p.stdout.splitlines() if l.strip()])
    vtt = mp4.replace('.mp4', '.en.vtt')
    if os.path.exists(vtt):
        txt = open(vtt, encoding='utf-8').read()
        blocks = re.findall(r'(\d\d:\d\d:\d\d\.\d\d\d) --> (\d\d:\d\d:\d\d\.\d\d\d)[^\n]*\n((?:[^\n]+\n)+)', txt)
        def to_s(ts):
            h,m,s = ts.split(':')
            return int(h)*3600 + int(m)*60 + float(s)
        for st, en, body in blocks:
            lines = [re.sub(r'<[^>]+>', '', l).strip() for l in body.strip().splitlines()]
            lines = [l for l in lines if l]
            if len(lines) == 1:
                print(f'  {to_s(st):6.2f} -> {to_s(en):6.2f} | {lines[0]}')
