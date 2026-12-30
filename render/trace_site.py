"""The dusk plant for the site: web pictures, loops, and the outlines of stations and machines. Writes public/scene/* and lib/scenes.json."""
import cv2, json, numpy as np, pathlib, subprocess, sys, threading
from PIL import Image
R = pathlib.Path(__file__).parent; SRC = R / 'out'; OUT = R.parent / 'public/scene'; fail = []
ROOMS = json.load(open(R / 'rooms.json'))
def pic(src, name, size):
    im = Image.open(SRC / src).convert('RGB'); assert im.size == size, (src, im.size); im.save(OUT / f'{name}.webp', quality=84, method=6); im.resize((1400, round(1400 * size[1] / size[0])), Image.LANCZOS).save(OUT / f'{name}-s.webp', quality=80, method=6)
def shapes(name, solid, need):
    ids = np.array(Image.open(SRC / f'{name}.png').convert('RGB')).astype(int); tab = json.load(open(SRC / f'{name}.json')); res = {}
    for u in need:
        m = (np.abs(ids - np.array(tab[u])).max(axis=2) < 12).astype(np.uint8)
        if solid and u == 'groundwork': m[:, :300] = 0; m[:, 620:] = 0  # its own deck, not the pipe bridge that runs behind every station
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
home = shapes('id-b', True, [r['id'] for r in ROOMS])
for r in ROOMS:
    for l in levels: n = f"{r['id']}-{l}"; rooms[n] = shapes(f'id-{n}', False, [p['id'] for p in r['parts'] if p['level'] <= l])
def who(n):
    """Where people stand for a good part of the loop, as one shape: machine outlines pass behind it."""
    f = [cv2.imread(str(p), 0) > 127 for p in sorted(SRC.glob(f'who-{n}-*.png'))]; assert len(f) == 12, (n, len(f))
    m = cv2.resize((np.mean(f, 0) >= .25).astype(np.uint8) * 255, (2500, 1330), interpolation=cv2.INTER_LINEAR); m = cv2.dilate((m > 127).astype(np.uint8), np.ones((3, 3))); d = ''
    for q in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        if cv2.contourArea(q) > 60: d += 'M' + 'L'.join(f'{a} {b}' for a, b in cv2.approxPolyDP(q, 1.2, True).reshape(-1, 2).tolist()) + 'Z'
    if not d: fail.append(f'{n}: nobody in the room')
    return d
def ready(d, n): return len(list((SRC / d).glob('*.png'))) >= n
def png(d, f): return cv2.imread(str(SRC / d / f'{f:04d}.png')).astype(np.float32)
def enc(w, h, fps, crf, name, before=''):
    small = OUT / f'{name}-s.mp4'; tag = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv', '-g', '999', '-c:v', 'libx264', '-preset', 'slow', '-movflags', '+faststart']
    f = f"[0]{before}crop=trunc(iw/2)*2:trunc(ih/2)*2:0:0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,split[a][b];[b]scale=1400:-2[c]"
    return subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(fps), '-i', '-', '-filter_complex', f, '-map', '[a]', '-crf', str(crf), *tag, str(OUT / f'{name}.mp4'), '-map', '[c]', '-crf', str(crf), *tag, str(small)], stdin=subprocess.PIPE)
def between(frames, w, h, k):
    """k pictures for every one, the steps between computed. The frames are a closed loop."""
    n = len(frames); p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', '10', '-i', '-', '-vf', f'minterpolate=fps={10 * k}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,trim=start_frame={3 * k}:end_frame={(3 + n) * k},format=bgr24', '-f', 'rawvideo', '-'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    def feed():
        for i in range(-3, n + 4): p.stdin.write(frames[i % n]().tobytes())
        p.stdin.close()
    threading.Thread(target=feed, daemon=True).start(); size = w * h * 3
    for _ in range(n * k): b = p.stdout.read(size); assert len(b) == size, 'short'; yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
    p.wait()
def flowing(frames, w, h, k):
    """Like between, for people who walk: optical flow keeps them whole where block matching leaves ghosts."""
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); n = len(frames); X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); a = frames[0](); A = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY)
    for i in range(n):
        b = frames[(i + 1) % n](); B = cv2.cvtColor(b, cv2.COLOR_BGR2GRAY); yield a; f, g = flow.calc(A, B, None), flow.calc(B, A, None)
        for j in range(1, k): t = j / k; p = cv2.remap(a, X - f[..., 0] * t, Y - f[..., 1] * t, 1); q = cv2.remap(b, X - g[..., 0] * (1 - t), Y - g[..., 1] * (1 - t), 1); yield (p * (1 - t) + q * t).astype(np.uint8)
        a, A = b, B
def settle(plate, f, onto=None):
    """Where nothing moves, keep the clean still: no shimmer, small files. Where somebody moves, take the film."""
    d = cv2.GaussianBlur(np.abs(f.astype(np.float32) - plate).max(2), (0, 0), 2.5); m = np.clip((d - 5) / 9, 0, 1); m = cv2.GaussianBlur(cv2.dilate(m, np.ones((7, 7))), (0, 0), 2)[..., None]; return (plate if onto is None else onto) * (1 - m) + f * m
def home_film(l):  # 768 pictures become 2304, at 15 a second: two and a half minutes
    big = cv2.imread(str(SRC / f'sk-b-{l}.png')).astype(np.float32); H, W = big.shape[:2]; cut = H * 490 // 918; low = big[cut:]; own = l if ready(f'b-{l}', 768) else 1; seen = low if own == l else cv2.imread(str(SRC / f'sk-b-{own}.png')).astype(np.float32)[cut:]  # until a level has its own film, the people of level 1 walk through its picture
    h = H - cut; first = cv2.GaussianBlur(png('sky', 0), (0, 0), .8); seam = np.linspace(1, 0, 40, dtype=np.float32)[:, None, None]
    def smoke(q):  # what the smoke changes, laid over the sharp still
        def at(i): return png('sky', i) if i >= 9 else png('sky', i) * ((i + 1) / 10) + png('sky', 384 + i) * (1 - (i + 1) / 10)
        i = int(q); a = at(i) * (1 - q % 1) + at((i + 1) % 384) * (q % 1); d = cv2.GaussianBlur(a, (0, 0), .8) - first; d *= np.clip((np.abs(cv2.GaussianBlur(d, (0, 0), 4)).max(2) - .8) / 2, 0, 1)[..., None]
        return cv2.resize(d, (W, d.shape[0] * W // d.shape[1]), interpolation=cv2.INTER_LINEAR)
    N = 768; frames = [lambda f=f: cv2.imread(str(SRC / f'b-{own}/{f:04d}.png'))[-h:] for f in range(N)]; p = enc(W, H, 15, 24, f'home-{l}')
    for i, f in enumerate(flowing(frames, W, h, 3)):
        o = big.copy(); o[cut:] = settle(seen, f, low); d = smoke(i / 6); e = d.shape[0]; d[e - 40:] *= seam; o[:e] += d; p.stdin.write(np.clip(o, 0, 255).astype(np.uint8).tobytes())
    p.stdin.close(); assert p.wait() == 0
def whole(n):
    """Nobody may be cut off by the edge of the filmed part, except at the edge of the picture itself."""
    big = cv2.resize(cv2.imread(str(SRC / f'close-b-{n}.png')), (3000, 1596), interpolation=cv2.INTER_AREA).astype(np.float32); x, y, w, h = json.load(open(SRC / f'r-{n}/crop.json')); part = big[y:y + h, x:x + w]; m = np.zeros(part.shape[:2], bool)
    for i in range(0, 300, 6): f = cv2.imread(str(SRC / f'r-{n}/{i:04d}.png')).astype(np.float32); m |= cv2.GaussianBlur(np.abs(f - part).max(2), (0, 0), 1.5) > 25
    cut = {'top': y > 0 and m[:16].sum(), 'bottom': y + h < 1596 and m[-16:].sum(), 'left': x > 0 and m[:, :16].sum(), 'right': x + w < 3000 and m[:, -16:].sum()}; return {k: int(v) for k, v in cut.items() if v > 40}
def room_film(n):  # 300 pictures become 600, at 21 a second: a little slower than recorded
    big = cv2.resize(cv2.imread(str(SRC / f'close-b-{n}.png')), (3000, 1596), interpolation=cv2.INTER_AREA).astype(np.float32); x, y, w, h = json.load(open(SRC / f'r-{n}/crop.json')); w -= w % 2; h -= h % 2; k = 14
    a = np.ones((h, w), np.float32); r = np.linspace(0, 1, k + 2)[1:-1]
    if x: a[:, :k] *= r
    a[:, -k:] *= r[::-1]; a[:k] *= r[:, None]; a[-k:] *= r[::-1][:, None]; a = a[..., None]; part = big[y:y + h, x:x + w].copy(); p = enc(3000, 1596, 21, 23, n)
    for f in between([lambda f=f: cv2.imread(str(SRC / f'r-{n}/{f:04d}.png'))[:h, :w] for f in range(300)], w, h, 2): o = big; o[y:y + h, x:x + w] = part * (1 - a) + settle(part, f) * a; p.stdin.write(np.clip(o, 0, 255).astype(np.uint8).tobytes())
    p.stdin.close(); assert p.wait() == 0
done = json.load(open(R / 'out/made.json')) if (R / 'out/made.json').exists() else []
for n in [f"{r['id']}-{l}" for l in levels for r in ROOMS] + [f'home-{l}' for l in levels]:
    l = n[-1]; home_ = n.startswith('home')
    if not home_ and n not in done and f'{n} still' not in done and l != '1' and (SRC / f'close-b-{n}.png').exists(): pic(f'close-b-{n}.png', n, (3500, 1862)); done.append(f'{n} still'); json.dump(done, open(R / 'out/made.json', 'w')); print('still', n, flush=True)
    if n in done or not (ready('sky', 393) and (ready(f'b-{l}', 768) or ready('b-1', 768)) if home_ else ready(f'r-{n}', 300)): continue
    if home_: pic(f'sk-b-{l}.png', n, (2880, 1620)); home_film(int(l))
    elif whole(n): fail.append(f'{n}: people cut off at {whole(n)}'); continue
    else: pic(f'close-b-{n}.png', n, (3500, 1862)); room_film(n)
    done.append(n); json.dump(done, open(R / 'out/made.json', 'w')); print('made', n, flush=True)
json.dump({'w': 1920, 'h': 1080, 'rw': 2500, 'rh': 1330, 'home': home, 'rooms': rooms, 'who': {n: who(n) for n in rooms}, 'loops': [l for l in levels if (OUT / f'home-{l}.mp4').exists()], 'roomLoops': [n for n in rooms if (OUT / f'{n}.mp4').exists()]}, open(R.parent / 'lib/scenes.json', 'w'), separators=(',', ':'))
print('\n'.join(fail) or 'every station and machine outlined'); sys.exit(bool(fail))
