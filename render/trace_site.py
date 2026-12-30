"""The dusk plant for the site: web pictures, loops, and the outlines of stations and machines. Writes public/scene/* and lib/scenes.json."""
import cv2, json, numpy as np, pathlib, subprocess, sys
from PIL import Image
R = pathlib.Path(__file__).parent; SRC = R / 'out'; OUT = R.parent / 'public/scene'; fail = []
ROOMS = json.load(open(R / 'rooms.json'))
def pic(src, name, size=(1920, 1080)):
    im = Image.open(SRC / src).convert('RGB'); assert im.size == size, (src, im.size); im.save(OUT / f'{name}.webp', quality=84, method=6); im.resize((1120, round(1120 * size[1] / size[0])), Image.LANCZOS).save(OUT / f'{name}-s.webp', quality=80, method=6)
def shapes(name, solid, need):
    ids = np.array(Image.open(SRC / f'{name}.png').convert('RGB')).astype(int); tab = json.load(open(SRC / f'{name}.json')); res = {}
    for u in need:
        m = (np.abs(ids - np.array(tab[u])).max(axis=2) < 12).astype(np.uint8)
        if m.sum() < 1500: fail.append(f'{name} {u}: {m.sum()} px'); continue
        k = 5 if solid else 13; e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)); p = 20; c = cv2.copyMakeBorder(m, p, p, p, p, cv2.BORDER_CONSTANT); c = cv2.dilate(cv2.morphologyEx(c, cv2.MORPH_CLOSE, e), np.ones((5, 5)))
        cs, _ = cv2.findContours(c, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); big = max(cv2.contourArea(q) for q in cs); d = ''; pts = []
        for q in cs:
            if cv2.contourArea(q) < max(150, big * .02): continue
            q = cv2.approxPolyDP(q, 1.4, True).reshape(-1, 2) - p
            if len(q) > 2: d += 'M' + 'L'.join(f'{a} {b}' for a, b in q.tolist()) + 'Z'; pts.append(q)
        if solid and u != 'groundwork':  # a station is found by its work bay, not by the towers behind it
            n, _, st, _ = cv2.connectedComponentsWithStats(cv2.erode(m, np.ones((21, 21)))); b = [int(v) for v in st[1 + int(np.argmax(st[1:, 4] * (st[1:, 1] + st[1:, 3] > 690)))][:4]]
        else: a = np.vstack(pts); x0, y0 = a.min(0).tolist(); x1, y1 = a.max(0).tolist(); b = [x0, y0, x1 - x0, y1 - y0]
        res[u] = {'d': d, 'b': b}
    return res
levels = [l for l in (1, 2, 3)]; rooms = {}
for l in levels: pic(f'sk-b-{l}.png', f'home-{l}')
home = shapes('id-b', True, [r['id'] for r in ROOMS])
for r in ROOMS:
    for l in levels: n = f"{r['id']}-{l}"; pic(f'close-b-{n}.png', n, (2500, 1330)); rooms[n] = shapes(f'id-{n}', False, [p['id'] for p in r['parts'] if p['level'] <= l])
for l in levels:
    d = SRC / f'v-b{l}'
    if len(list(d.glob('*.png'))) < 108: print(f'no loop yet for level {l}'); continue
    # the last 8 frames fade into the first 8, so the loop has no jump
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '20', '-i', str(d / '%04d.png'), '-filter_complex', "[0]split=3[x][y][z];[x]trim=start_frame=8:end_frame=100,setpts=PTS-STARTPTS[m];[y]trim=start_frame=100:end_frame=108,setpts=PTS-STARTPTS[e];[z]trim=start_frame=0:end_frame=8,setpts=PTS-STARTPTS[s];[e][s]blend=all_expr='A*(1-(N+1)/9)+B*((N+1)/9)'[f];[f][m]concat=n=2,fps=20,format=yuv420p[o]", '-map', '[o]', '-c:v', 'libx264', '-crf', '22', '-preset', 'slow', '-movflags', '+faststart', str(OUT / f'home-{l}.mp4')], check=True)
json.dump({'w': 1920, 'h': 1080, 'rw': 2500, 'rh': 1330, 'home': home, 'rooms': rooms, 'loops': [l for l in levels if (OUT / f'home-{l}.mp4').exists()]}, open(R.parent / 'lib/scenes.json', 'w'), separators=(',', ':'))
print('\n'.join(fail) or 'every station and machine outlined'); sys.exit(bool(fail))
