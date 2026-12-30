"""How much of every machine people hide, in every room and level, from the real figures. audit.py [folder]"""
import cv2, json, numpy as np, pathlib, sys
R = pathlib.Path(__file__).parent; D = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else R / 'out'; bad = 0
for r in json.load(open(R / 'rooms.json')):
    for l in (1, 2, 3):
        n = f"{r['id']}-{l}"; ids = cv2.cvtColor(cv2.resize(cv2.imread(str(D / f'id-{n}.png')), (1500, 798), interpolation=cv2.INTER_NEAREST), cv2.COLOR_BGR2RGB).astype(int); tab = json.load(open(D / f'id-{n}.json')); who = np.mean([cv2.imread(str(D / f'who-{n}-{k:02d}.png'), 0) > 127 for k in range(12)], 0) > .4; o = []
        for p, c in tab.items():
            m = np.abs(ids - np.array(c)).max(2) < 12
            if m.sum() > 300: o.append((round(100 * (m & who).sum() / m.sum()), p))
        cut = bool(who[:, :3].any()); bad += (max(o)[0] > 22) + cut; print(n, max(o), 'cut off by the edge' if cut else '', [q for q in o if q[0] > 14])
print('rooms to look at:', bad); sys.exit(bad > 0)
