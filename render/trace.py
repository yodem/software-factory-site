"""Turns the renders into web pictures and the colour maps into outlines. Writes public/scene/* and lib/scenes.json."""
import cv2, json, numpy as np, pathlib, sys
from PIL import Image, ImageEnhance
R = pathlib.Path(__file__).parent; OUT = R.parent / 'public/scene'; OUT.mkdir(parents=True, exist_ok=True); TILE = 1950; res = {}; fail = []
rooms = json.load(open(R / 'rooms.json'))
for lay in ('train', 'floor'):
    res[lay] = {}
    for lv in (1, 2, 3):
        n = f'{lay}-{lv}'
        if not (R / 'out' / f'{n}.json').exists(): fail.append(f'{n} not rendered'); continue
        meta = json.load(open(R / 'out' / f'{n}.json')); im = Image.open(R / 'out' / f'{n}.png').convert('RGB'); ids = np.array(Image.open(R / 'out' / f'{n}-id.png').convert('RGB')).astype(int); w, h = im.size
        if lay == 'train': im = ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(1.12)).enhance(1.12)
        tiles = []
        for i, x in enumerate(range(0, w, TILE if lay == 'train' else w)):
            x1 = min(w, x + (TILE if lay == 'train' else w) + 2); t = im.crop((x, 0, x1, h)); f = f'{n}-{i}'; t.save(OUT / f'{f}.webp', quality=80, method=6); t.resize((t.width // 2, t.height // 2), Image.LANCZOS).save(OUT / f'{f}-s.webp', quality=76, method=6); tiles.append([x, x1 - x, f])
        parts = {}
        for cid, col in meta['colors'].items():
            m = (np.abs(ids - np.array(col)).max(axis=2) < 9).astype(np.uint8)
            if m.sum() < 400: fail.append(f'{n} {cid}: only {m.sum()} px visible'); continue
            k = 15 if lay == 'train' else 11; m = cv2.copyMakeBorder(m, k, k, k, k, cv2.BORDER_CONSTANT); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))); m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
            cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); big = max(cv2.contourArea(c) for c in cs); d = ''; pts = []
            for c in cs:
                if cv2.contourArea(c) < max(90, big * .012): continue
                c = cv2.approxPolyDP(c, 1.3, True).reshape(-1, 2) - k
                if len(c) < 3: continue
                pts.append(c); d += 'M' + 'L'.join(f'{x} {y}' for x, y in c.tolist()) + 'Z'
            a = np.vstack(pts); x0, y0 = a.min(0).tolist(); x1, y1 = a.max(0).tolist(); parts[cid] = {'d': d, 'b': [x0, y0, x1 - x0, y1 - y0]}
        want = {p['id'] for r in rooms for p in r['parts'] if p['level'] <= lv}
        if set(parts) != want: fail.append(f'{n} missing {want - set(parts)}')
        res[lay][lv] = {'w': w, 'h': h, 'tiles': tiles, 'edge': '#%02x%02x%02x' % tuple(int(v) for v in np.array(im)[h // 3:, :6].reshape(-1, 3).mean(0)), 'parts': parts}
json.dump(res, open(R.parent / 'lib/scenes.json', 'w'), separators=(',', ':'))
print('\n'.join(fail) or 'all machines outlined'); sys.exit(bool(fail))
