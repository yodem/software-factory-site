"""Pictures, outlines and label positions of the four sketches for the review page."""
import cv2, json, numpy as np, pathlib, sys
from PIL import Image
R = pathlib.Path(__file__).parent; OUT = pathlib.Path(sys.argv[1]); tab = json.load(open(R / 'out/id.json')); res = {}
for v in 'abcd':
    im = Image.open(R / f'out/sk-{v}.png').convert('RGB'); im.save(OUT / f'{v}.webp', quality=86, method=6); w, h = im.size; Image.open(R / f'out/close-{v}.png').convert('RGB').save(OUT / f'close-{v}.webp', quality=86, method=6)
    ids = np.array(Image.open(R / f'out/id-{v}.png').convert('RGB')).astype(int); assert ids.shape[:2] == (h, w); res[v] = {}
    for u, col in tab.items():
        m = (np.abs(ids - np.array(col)).max(axis=2) < 12).astype(np.uint8)
        solid = cv2.erode(m, np.ones((21, 21))) if u != 'groundwork' else m; n, _, st, _ = cv2.connectedComponentsWithStats(solid)
        k = 1 + int(np.argmax(st[1:, 4] * (st[1:, 1] + st[1:, 3] > h * .5) if u != 'groundwork' else st[1:, 4])); x, y, bw, bh = [int(q) for q in st[k][:4]]
        e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)); c = cv2.dilate(cv2.morphologyEx(m, cv2.MORPH_CLOSE, e), np.ones((3, 3))); cs, _ = cv2.findContours(c, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); d = ''
        for q in cs:
            if cv2.contourArea(q) < 260: continue
            q = cv2.approxPolyDP(q, 1.2, True).reshape(-1, 2); d += 'M' + 'L'.join(f'{a} {b}' for a, b in q.tolist()) + 'Z' if len(q) > 2 else ''
        res[v][u] = {'d': d, 'b': [x, y, bw, bh]}; print(v, u, [x, y, bw, bh], len(d))
json.dump(res, open(OUT / 'scenes.json', 'w'), separators=(',', ':'))
