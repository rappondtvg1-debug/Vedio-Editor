import json
for path in [
    r'F:\AI\ackermann-creator\Raw Footages\sainz-singapore-2023\transcripts\f1_best_radio_2023.json',
    r'F:\AI\ackermann-creator\Raw Footages\sainz-singapore-2023\transcripts\f1_sainz_masterclass_2023.json',
    r'F:\AI\ackermann-creator\Raw Footages\sainz-singapore-2023\radio_raw\radio1_on_purpose.json',
]:
    print('=== ' + path.split('\\')[-1] + ' ===')
    d = json.load(open(path, encoding='utf-8'))
    segs = d.get('segments', d if isinstance(d, list) else [])
    for s in segs:
        tx = s.get('text', '').strip()
        tl = tx.lower()
        if any(k in tl for k in ['purpose', 'bye', 'lovely', 'norris', '0.8', 'eight', 'haha', 'yes boys']):
            st, en = s.get('start', 0), s.get('end', 0)
            print(f'{st:6.2f} -> {en:6.2f} | {tx}')
