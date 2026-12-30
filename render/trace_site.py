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
for l in levels:
    if len(list((SRC / f'b-{l}').glob('*.png'))) >= 1176: pic(f'sk-b-{l}.png', f'home-{l}')  # the still is the first moment of the new loop, so they change together
home = shapes('id-b', True, [r['id'] for r in ROOMS])
for r in ROOMS:
    for l in levels: n = f"{r['id']}-{l}"; pic(f'close-b-{n}.png', n, (2500, 1330)); rooms[n] = shapes(f'id-{n}', False, [p['id'] for p in r['parts'] if p['level'] <= l])
N, FADE = 1152, 24
def soft(w, h, k=10):  # the edge of a moving crop melts into the picture around it
    m = np.ones((h, w), np.float32); r = np.linspace(0, 1, k + 2)[1:-1]
    m[:, :k] *= r; m[:, -k:] *= r[::-1]; m[:k] *= r[:, None]; m[-k:] *= r[::-1][:, None]; return m[..., None]
def film(name, frames, w, h, crf, fps=15):
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(fps), '-i', '-', '-vf', f'crop={w // 2 * 2}:{h // 2 * 2}:0:0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv', '-g', '999', '-c:v', 'libx264', '-crf', str(crf), '-preset', 'slow', '-movflags', '+faststart', str(OUT / f'{name}.mp4')], stdin=subprocess.PIPE)
    for f in frames: p.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
    p.stdin.close(); assert p.wait() == 0, name
def png(d, f): return cv2.imread(str(SRC / d / f'{f:04d}.png')).astype(np.float32)
def lay(base, part, box): x, y, w, h = box; a = soft(w, h); base = base.copy(); base[y:y + h, x:x + w] = base[y:y + h, x:x + w] * (1 - a) + part * a; return base
def sky(f): q = f / 3; a, k = int(q), q % 1; return png('sky', a) if k == 0 else png('sky', a) * (1 - k) + png('sky', a + 1) * k
def home_frame(l, f):  # sky and plant meet in rows 490 to 510
    top, low = sky(f), png(f'b-{l}', f); k = np.linspace(0, 1, 20, dtype=np.float32)[:, None, None]; return np.vstack([top[:490], top[490:510] * (1 - k) + low[:20] * k, low[20:]])
def home_film(l):  # people come round by themselves; only the smoke needs the fade
    for f in range(N): k = (f + 1) / (FADE + 1); yield home_frame(l, f) if f >= FADE else home_frame(l, f) * k + home_frame(l, N + f) * (1 - k)
def ready(d, n): return len(list((SRC / d).glob('*.png'))) >= n
if '--still' not in sys.argv:
    for l in levels:
        if ready('sky', 393) and ready(f'b-{l}', N + FADE): film(f'home-{l}', home_film(l), 1632, 918, 24, 12)
        else: print(f'no new home loop for level {l}')
    for n in rooms:
        r, l = n.rsplit('-', 1); d = f'r-{n}'
        if not ready(d, 300): print('no loop yet:', n); continue
        base = cv2.resize(cv2.imread(str(SRC / f'close-b-{n}.png')), (1500, 798), interpolation=cv2.INTER_AREA).astype(np.float32); box = json.load(open(SRC / d / 'crop.json')); film(n, (lay(base, png(d, f), box) for f in range(300)), 1500, 798, 23)
json.dump({'w': 1920, 'h': 1080, 'rw': 2500, 'rh': 1330, 'home': home, 'rooms': rooms, 'loops': [l for l in levels if (OUT / f'home-{l}.mp4').exists()], 'roomLoops': [n for n in rooms if (OUT / f'{n}.mp4').exists()]}, open(R.parent / 'lib/scenes.json', 'w'), separators=(',', ':'))
print('\n'.join(fail) or 'every station and machine outlined'); sys.exit(bool(fail))
