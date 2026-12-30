"""Finds where people can stand in a room without hiding its machines. Uses the machine outlines of level 3 and a simple figure of each person.
place.py: prints new places for every group, and how much of each machine stays hidden."""
import cv2, itertools, json, numpy as np, re, pathlib
R = pathlib.Path(__file__).parent; W, H = 625, 332
src = (R / 'sketch.py').read_text(); CREW = {}
exec(re.search(r"^CREW = \{.*?\n    'groundwork':.*?\]\}", src, re.S | re.M).group(0), {k: k for k in 'M1 M2 M4 M6 B1 B2 F1'.split()}, ns := {}); CREW = ns['CREW']; exec(re.search(r'^MACH = \{.*?\n    .groundwork.:.*?\}\}', src, re.S | re.M).group(0), ns); MACH = ns['MACH']
def norm(v): return v / np.linalg.norm(v)
C = np.array([.5, -2., 2.]); F = norm(np.array([.1, 3.6, 1.72]) - C); X = norm(np.cross(F, [0, 0, 1])); U = np.cross(X, F)
def px(p): d = np.array(p) - C; z = d @ F; f = 14.6 / 36; return ((.5 + d @ X / z * f - .187) * W, H / 2 - d @ U / z * f * W, z)
def figure(x, y, wide):
    m = np.zeros((H, W), np.uint8)
    for a, b, half in ((0, .85, .2), (.8, 1.5, wide), (1.45, 1.83, .13)):
        q = [px((x + s * half, y, h + .06))[:2] for s, h in ((-1, a), (1, a), (1, b), (-1, b))]; cv2.fillPoly(m, [np.int32(np.round(q))], 1)
    return m > 0
def groups(c):  # people who talk to each other move together
    out, used = [], set()
    for i, p in enumerate(c):
        if i in used: continue
        g = [i]
        for j in range(i + 1, len(c)):
            if j not in used and c[j][0] == p[0] and 'gestic' in p[2] and 'gestic' in c[j][2] and abs(p[3] - c[j][3]) < 1.7: g.append(j)
        used |= set(g); out.append(g)
    return out
if __name__ == '__main__':
    for room, c in CREW.items():
        if room == 'groundwork': continue
        part = next(r for r in json.load(open(R / 'rooms.json')) if r['id'] == room)['parts']; ids = cv2.cvtColor(cv2.resize(cv2.imread(str(R / f'out/id-{room}-3.png')), (W, H), interpolation=cv2.INTER_NEAREST), cv2.COLOR_BGR2RGB).astype(int); tab = json.load(open(R / f'out/id-{room}-3.json'))
        M = {p['id']: np.abs(ids - np.array(tab[p['id']])).max(2) < 12 for p in part}; A = {k: max(1, m.sum()) for k, m in M.items()}
        gs = groups(c); best = None
        def opts(g):
            r = []; cx = np.mean([c[i][3] for i in g]); cy = np.mean([c[i][4] for i in g])
            for x in np.arange(-3.2, 3.3, .2):
                for y in np.arange(1.5, 3.5, .2):
                    m = np.zeros((H, W), bool)
                    for i in g: m |= figure(c[i][3] - cx + x, c[i][4] - cy + y, .36 if 'gestic' in c[i][2] else .28)
                    if m.sum() < 500: continue
                    if any(abs(c[i][3] - cx + x - q[1]) < .75 and c[i][4] - cy + y > q[2] - 1.0 for i in g for q in MACH[room].values()): continue  # not inside a machine
                    if m[:, :6].any() or m[:, 400:].any(): continue
                    r.append((x - cx, y - cy, m, np.array([(m & k).sum() for k in M.values()]) / np.array(list(A.values())), .07 * abs(x - cx) + .02 * abs(y - cy)))
            return sorted(r, key=lambda o: o[3].max() * 2 + o[3].sum() + o[4])[:90]
        O = [opts(g) for g in gs]
        beam = [((), np.zeros((H, W), bool), np.zeros(len(M)), 0.)]
        for o in O: beam = sorted(((s + (q,), a | q[2], hid + q[3], pen + q[4] + (a & q[2]).sum() / q[2].sum() * 1.5) for s, a, hid, pen in beam for q in o), key=lambda t: max(0, t[2].max() - .1) * 4 + t[2].sum() + t[3])[:40]
        s, _, hid, pen = beam[0]
        print(room, 'hidden', {k: round(100 * v) for k, v in zip(M, hid)})
        for g, q in zip(gs, s):
            for i in g: print('   ', c[i][1], c[i][2], (c[i][3], c[i][4]), '->', (round(float(c[i][3] + q[0]), 2), round(float(c[i][4] + q[1]), 2)))
