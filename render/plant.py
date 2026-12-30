"""The plant: weathered materials and the big equipment, built in metres. Everything made between unit(...) calls belongs to that unit."""
import bpy, math, random
from mathutils import Vector
import kit
U = [None]; OWN = {}; _g = {}; _mt = {}; STEAM = []; LAMPS = []
rnd = random.Random(7)
def reset(): U[0] = None; OWN.clear(); _g.clear(); _mt.clear(); STEAM.clear(); LAMPS.clear(); rnd.seed(7)
def unit(u): U[0] = u
# ---- materials: paint and metal that has stood outside for years
def wx(name, col, rough=.5, metal=0., streak=.5, rust=0., seam=0., bump=.15, wet=0.):
    if name in _mt: return name
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; tc = n.new('ShaderNodeTexCoord').outputs['Object']
    def noise(sc, det=6, k=1.0):
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = sc; l.new(tc, mp.inputs[0]); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = k; t.inputs['Detail'].default_value = det; t.inputs['Roughness'].default_value = .62; l.new(mp.outputs[0], t.inputs['Vector']); return t.outputs[0]
    def rng(v, a, z, lo, hi):
        r = n.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'
        for i, q in zip((1, 2, 3, 4), (a, z, lo, hi)): r.inputs[i].default_value = q
        l.new(v, r.inputs[0]); return r.outputs[0]
    def mix(f, a, c, mode='MIX'):
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode; l.new(f, x.inputs[0]); 
        for i, q in ((6, a), (7, c)):
            if isinstance(q, tuple): x.inputs[i].default_value = (*q, 1)
            else: l.new(q, x.inputs[i])
        return x.outputs[2]
    st = noise((2.2, 2.2, .16)); bl = noise((.5, .5, .5)); fine = noise((9, 9, 9), 4)
    c = mix(rng(bl, .35, .7, 0, 1), tuple(q * .82 for q in col), tuple(min(1, q * 1.12) for q in col))
    c = mix(rng(st, .48, .72, 0, streak), c, tuple(q * .28 + .012 for q in col))
    ro = rng(st, .4, .7, rough, min(1, rough + .25)); me = None
    if rust:
        k = noise((1.3, 1.3, .5), 9); rf = rng(k, .66 - rust * .3, .74 - rust * .3, 0, 1); c = mix(rf, c, mix(fine, (.10, .035, .015), (.30, .115, .04)))
        mm = n.new('ShaderNodeMath'); mm.operation = 'SUBTRACT'; mm.inputs[0].default_value = metal; l.new(rf, mm.inputs[1]); mm.use_clamp = True; me = mm.outputs[0]
    if wet: p = noise((.13, .2, .1), 5); wf = rng(p, .44, .66, 0, 1); ro = rng(p, .44, .66, rough, .09); c = mix(wf, c, tuple(q * .55 for q in col))
    l.new(c, b.inputs['Base Color']); l.new(ro, b.inputs['Roughness']); b.inputs['Metallic'].default_value = metal
    if me: l.new(me, b.inputs['Metallic'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .03; h = fine
    if seam:
        sx = n.new('ShaderNodeSeparateXYZ'); l.new(tc, sx.inputs[0]); md = n.new('ShaderNodeMath'); md.operation = 'PINGPONG'; md.inputs[1].default_value = seam / 2; l.new(sx.outputs[2], md.inputs[0]); sm = rng(md.outputs[0], 0, .035, 0, 1); ad = n.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; l.new(sm, ad.inputs[0]); ad.inputs[1].default_value = 2.5; l.new(fine, ad.inputs[2]); h = ad.outputs[0]
        inv = rng(sm, 0, 1, .55, 0); c2 = mix(inv, c, tuple(q * .3 for q in col)); l.new(c2, b.inputs['Base Color'])
    l.new(h, bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal']); _mt[name] = m; return name
def glow(name, col, k):
    if name not in _mt: m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = k; _mt[name] = m
    return name
def mats():
    wx('clad', (.60, .61, .61), .36, .9, .55, 0, 1.1); wx('clad2', (.50, .52, .53), .42, .85, .7, .12, .9); wx('vessel', (.60, .60, .57), .5, 0, .6, .12, 2.4); wx('cream', (.55, .47, .34), .55, 0, .7, .1, 2.2)
    wx('dark', (.045, .055, .06), .5, .3, .5, .1, 0, .2); wx('rusty', (.16, .06, .035), .7, .3, .5, .45, 1.8); wx('steel', (.10, .15, .155), .55, .2, .5, .16); wx('grey', (.30, .32, .33), .5, .3, .5, .12); wx('pipe', (.55, .56, .55), .35, .85, .4, .05); wx('pipe2', (.34, .33, .30), .5, .4, .5, .25)
    wx('yellow', (.72, .40, .02), .45, 0, .4, .06); wx('green', (.03, .20, .13), .45, 0, .4, .06); wx('blue', (.03, .12, .28), .45, 0, .4, .06); wx('red', (.45, .035, .02), .5, 0, .4, .08); wx('white', (.68, .68, .65), .5, 0, .6, .05); wx('plaster', (.50, .43, .34), .8, 0, .4, .04, 0, .2); wx('slate', (.17, .23, .28), .75, 0, .45, .05, 0, .2); wx('tile', (.52, .55, .54), .5, 0, .35, .03, 1.2, .12); wx('umber', (.25, .15, .07), .75, 0, .5, .06, 0, .2); wx('board', (.80, .80, .78), .35, 0, .06); wx('brick', (.24, .075, .05), .85, 0, .5, 0, 0, .3)
    wx('concrete', (.33, .32, .30), .85, 0, .6, 0, 0, .3); wx('ground', (.115, .112, .105), .8, 0, .2, 0, 0, .35, 1); wx('soil', (.06, .065, .055), .95, 0, .1, 0, 0, .6); wx('grate', (.17, .18, .18), .6, .5, .3, .1); wx('rubber', (.02, .02, .02), .85); wx('wall', (.36, .37, .35), .8, 0, .5, .06, 0, .2); wx('sheet', (.13, .19, .18), .6, .2, .6, .14); wx('sheet2', (.27, .28, .27), .6, .3, .6, .12); wx('ochre', (.36, .22, .06), .6, 0, .6, .16); wx('navy', (.045, .085, .13), .6, .1, .6, .1)
    glow('lamp', (1, .72, .40), 60); glow('lampw', (1, .93, .82), 9); glow('red1', (1, .05, .02), 40)
# ---- geometry, gathered per unit and material into one mesh
def add(m, vs, fs, smooth):
    g = _g.setdefault((U[0], m), ([], [], [])); k = len(g[0]); g[0].extend(vs); g[1].extend([tuple(i + k for i in f) for f in fs]); g[2].extend(smooth)
def box(c, s, m, rz=0):
    x, y, z = (q / 2 for q in s); co, si = math.cos(rz), math.sin(rz); vs = []
    for a in (-x, x):
        for b in (-y, y):
            for d in (-z, z): vs.append((c[0] + a * co - b * si, c[1] + a * si + b * co, c[2] + d))
    add(m, vs, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], [False] * 6)
def beam(a, b, w, m, h=None):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); s = d.cross(Vector((0, 0, 1)));  s = Vector((1, 0, 0)) if s.length < .01 else s.normalized(); t = s.cross(d); h = h or w; vs = [tuple(p + s * i * w / 2 + t * j * h / 2) for p in (a, b) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    add(m, vs, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], [False] * 6)
def loft(rings, m, n, caps=(1, 1)):
    vs = [v for r in rings for v in r]; fs = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rings) - 1) for j in range(n)]; sm = [True] * len(fs); k = len(vs)
    for on, r, rev in ((caps[0], rings[0], 1), (caps[1], rings[-1], 0)):
        if on: vs = vs + list(r); f = tuple(range(k, k + n)); fs.append(f[::-1] if rev else f); sm.append(False); k += n
    add(m, vs, fs, sm)
def circ(p, d, r, n):
    d = Vector(d).normalized(); s = d.orthogonal().normalized() if abs(d.z) < .999 else Vector((1, 0, 0)); t = d.cross(s); return [tuple(Vector(p) + s * r * math.cos(2 * math.pi * i / n) + t * r * math.sin(2 * math.pi * i / n)) for i in range(n)]
def tube(a, b, r, m, r2=None, n=None): d = Vector(b) - Vector(a); n = n or (8 if r < .06 else 14 if r < .2 else 24 if r < .7 else 48); loft([circ(a, d, r, n), circ(b, d, r if r2 is None else r2, n)], m, n)
def lathe(x, y, prof, m, n=48): loft([[(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n), z) for i in range(n)] for z, r in prof], m, n)
def pipe(pts, r, m, bend=None):
    pts = [Vector(p) for p in pts]; n = 8 if r < .06 else 14 if r < .25 else 28; R = bend or r * 2.6; path = [pts[0]]
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        u, v = (b - a), (c - b); k = min(R, u.length * .49, v.length * .49); p0, p2 = b - u.normalized() * k, b + v.normalized() * k
        for i in range(7): t = i / 6; path.append(p0 * (1 - t) ** 2 + b * 2 * t * (1 - t) + p2 * t * t)
    path.append(pts[-1]); rings = []; nrm = None
    for i, p in enumerate(path):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized(); nrm = d.orthogonal().normalized() if nrm is None else (nrm - d * nrm.dot(d)).normalized(); t = d.cross(nrm); rings.append([tuple(p + nrm * r * math.cos(2 * math.pi * j / n) + t * r * math.sin(2 * math.pi * j / n)) for j in range(n)])
    loft(rings, m, n)
    for p, q in ((pts[0], pts[1]), (pts[-1], pts[-2])): d = (q - p).normalized(); tube(p, p + d * min(.09, r), r * 1.4, m)
def build():
    r = []
    for (u, m), (v, f, s) in _g.items():
        me = bpy.data.meshes.new(m); me.from_pydata(v, [], f); me.polygons.foreach_set('use_smooth', s); me.materials.append(_mt[m]); o = bpy.data.objects.new(f'{u}-{m}', me); bpy.context.scene.collection.objects.link(o); OWN[o] = u; r.append(o)
    _g.clear(); return r
# ---- parts every plant has
def rail(pts, z, m='yellow', closed=False):
    pts = [Vector((p[0], p[1], z)) for p in pts]; seg = list(zip(pts, pts[1:] + pts[:1] if closed else pts[1:]))
    for a, b in seg:
        for h in (.55, 1.08): tube(a + Vector((0, 0, h)), b + Vector((0, 0, h)), .024, m, n=6)
        k = max(1, round((b - a).length / 1.3))
        for i in range(k): p = a.lerp(b, i / k); tube(p, p + Vector((0, 0, 1.08)), .024, m, n=6)
def lamp(p, pole=0, real=0):
    x, y, z = p
    if pole: tube((x, y, z - pole), (x, y, z), .05, 'grey'); 
    box((x, y - .12, z), (.26, .2, .09), 'lamp'); box((x, y - .1, z + .07), (.32, .3, .05), 'dark')
    if real: LAMPS.append((p, real))
def ladder(x, y, z0, z1, a, m='grey'):
    c, s = math.cos(a), math.sin(a); t = (-s * .22, c * .22)
    for k in (-1, 1): tube((x + k * t[0], y + k * t[1], z0), (x + k * t[0], y + k * t[1], z1 + 1), .022, m, n=6)
    for i in range(int((z1 - z0) / .32)): z = z0 + i * .32; tube((x - t[0], y - t[1], z), (x + t[0], y + t[1], z), .013, m, n=5)
    if z1 - z0 > 3:
        for z in [z0 + 2.3 + .9 * i for i in range(int((z1 + 1 - z0 - 2.3) / .9) + 1)]:
            q = [(x + .36 * c + .38 * math.cos(a + b), y + .36 * s + .38 * math.sin(a + b), z) for b in (-2, -1.2, -.4, .4, 1.2, 2)]
            for u, v in zip(q, q[1:]): tube(u, v, .014, m, n=5)
        for b in (-1.2, 0, 1.2): tube((x + .36 * c + .38 * math.cos(a + b), y + .36 * s + .38 * math.sin(a + b), z0 + 2.3), (x + .36 * c + .38 * math.cos(a + b), y + .36 * s + .38 * math.sin(a + b), z1 + 1), .013, m, n=5)
def ringdeck(x, y, r, z, w=.95, a0=0, a1=2 * math.pi, m='yellow', lit=True):
    n = 20; an = [a0 + (a1 - a0) * i / n for i in range(n + 1)]; P = lambda q, a, h: (x + q * math.cos(a), y + q * math.sin(a), h)
    for a, b in zip(an, an[1:]): vs = [P(r + .04, a, z), P(r + w, a, z), P(r + w, b, z), P(r + .04, b, z)]; add('grate', vs + [(p[0], p[1], z - .07) for p in vs], [(0, 1, 2, 3), (7, 6, 5, 4), (1, 5, 6, 2)], [False] * 3)
    rail([P(r + w - .03, a, 0) for a in an[::2]], z, m)
    for a in an[::4]: beam(P(r, a, z - .8), P(r + w * .9, a, z - .06), .08, 'grey')
    if lit: a = rnd.uniform(-2.4, -.7); lamp(P(r + w, a, z + 2.1), 2.1)
def column(x, y, r, h, m='clad', decks=3, side=1, z0=0, pm='pipe'):
    lathe(x, y, [(z0, r * 1.12), (z0 + 1.6, r * 1.12), (z0 + 1.6, r), (z0 + h, r)] + [(z0 + h + r * .55 * math.sin(t * math.pi / 12), r * math.cos(t * math.pi / 12)) for t in range(1, 7)], m)
    for z in [z0 + 1.6] + [z0 + h * q for q in (.33, .62, .97)]: lathe(x, y, [(z - .07, r + .01), (z - .07, r + .08), (z + .07, r + .08), (z + .07, r + .01)], m)
    for i in range(decks): z = z0 + h * (i + 1) / decks - (.4 if i == decks - 1 else .8); a = rnd.uniform(-.6, .6) + (0 if side > 0 else math.pi); ringdeck(x, y, r, z, .95, a - 2.9 if i % 2 else 0, a + 1.9 if i % 2 else 2 * math.pi)
    a = -math.pi / 2 + side * .75; ladder(x + (r + .28) * math.cos(a), y + (r + .28) * math.sin(a), z0, z0 + h - .5, a)
    pr = max(.13, r * .22); top = z0 + h + r * .5; pipe([(x, y, top - .1), (x, y, top + pr * 4), (x + side * (r + .5), y - .2, top + pr * 4), (x + side * (r + .5), y - .2, z0 + 6.2), (x + side * (r + .5), y + 4, z0 + 6.2)], pr, pm)
    for q in (.2, .45, .7): z = z0 + h * q; b = rnd.uniform(-2.6, -.5); d = Vector((math.cos(b), math.sin(b), 0)); p = Vector((x, y, z)) + d * r; tube(p, p + d * .35, .11, m); tube(p + d * .3, p + d * .38, .2, 'grey')
    for q in (-.3, .35): pipe([(x + r * .9 * q * 2, y - r * .95, z0 + h * .62), (x + r * .9 * q * 2, y - r - .28, z0 + h * .62), (x + r * .9 * q * 2, y - r - .28, z0 + 5.5)], .06, 'pipe2')
    beam((x, y, top), (x, y, top + 1.6), .07, 'grey'); beam((x, y, top + 1.6), (x - side * r, y, top + 1.6), .06, 'grey')
def stack(x, y, r, h, m='grey', steam=0, bands=False, z0=0):
    lathe(x, y, [(z0, r * 1.7), (z0 + h * .18, r * 1.25), (z0 + h * .5, r * 1.08), (z0 + h, r)], m, 40); lathe(x, y, [(z0 + h - .5, r + .02), (z0 + h - .5, r + .1), (z0 + h + .06, r + .1), (z0 + h + .06, r * .82), (z0 + h - .8, r * .8)], 'dark', 40)
    for i in range(1, int(h / 3.2)): q = r * 1.08; z = z0 + h * .5 + (i - 1) * 1.7; 
    for q in (.55, .9): ringdeck(x, y, r * 1.06, z0 + h * q, .8)
    ladder(x + r * 1.1 + .25, y - .1, z0 + h * .1, z0 + h * .9, 0)
    if bands:
        for q in (.70, .78): lathe(x, y, [(z0 + h * q, r * 1.075), (z0 + h * q, r * 1.09), (z0 + h * (q + .04), r * 1.08), (z0 + h * (q + .04), r * 1.06)], 'red', 40)
    box((x, y - r - .1, z0 + h - .2), (.14, .14, .2), 'red1')
    if steam: STEAM.append(((x, y, z0 + h), r, steam))
def tank(x, y, r, h, m='white', z0=0):
    lathe(x, y, [(z0, r + .15), (z0 + .25, r + .15), (z0 + .25, r), (z0 + h, r), (z0 + h, r + .06), (z0 + h + .06, r + .06), (z0 + h + r * .13, 0.02)], m, 72); rail([(x + (r - .05) * math.cos(a * math.pi / 12), y + (r - .05) * math.sin(a * math.pi / 12)) for a in range(24)], z0 + h, closed=True)
    n = int(h / .24); a0 = -2.7
    for i in range(n): a = a0 + i * .28 / r; c, s = math.cos(a), math.sin(a); box((x + (r + .4) * c, y + (r + .4) * s, z0 + (i + 1) * h / n), (.72, .28, .04), 'grate', a)
    pts = [(x + (r + .76) * math.cos(a0 + i * .28 / r), y + (r + .76) * math.sin(a0 + i * .28 / r), z0 + (i + 1) * h / n) for i in range(0, n, 3)]
    for a, b in zip(pts, pts[1:]):
        for k in (.55, 1.05): tube((a[0], a[1], a[2] + k), (b[0], b[1], b[2] + k), .022, 'yellow', n=6)
        tube(a, (a[0], a[1], a[2] + 1.05), .022, 'yellow', n=6)
def sphere(x, y, r, z, m='white'):
    lathe(x, y, [(z - r * math.cos(t * math.pi / 24), max(.01, r * math.sin(t * math.pi / 24))) for t in range(25)], m, 64)
    for i in range(8): a = i * math.pi / 4 + .2; p = (x + r * .98 * math.cos(a), y + r * .98 * math.sin(a)); tube((*p, 0), (*p, z), .16, m); q = (x + r * .98 * math.cos(a + math.pi / 4), y + r * .98 * math.sin(a + math.pi / 4)); beam((*p, .4), (*q, z - .6), .05, 'grey'); beam((*q, .4), (*p, z - .6), .05, 'grey')
    ringdeck(x, y, .2, z + r + .05, 1.0); ladder(x + r + .3, y, 0, z, 0)
def drum(x, y, z, r, L, m='clad', ax=0):
    d = Vector((math.cos(ax), math.sin(ax), 0)); c = Vector((x, y, z)); rs = [circ(c + d * (s * (L / 2) + s * r * .45 * math.sin(t * math.pi / 12)), d, max(.01, r * math.cos(t * math.pi / 12)), 36) for s, ts in ((-1, range(6, -1, -1)), (1, range(0, 7))) for t in ts]; loft(rs, m, 36)
    for k in (-.3, .3): p = c + d * L * k; box((p.x, p.y, z - r - .1), (.3 if not ax else r * 1.5, r * 1.5 if not ax else .3, r * 1.1), 'concrete'); 
    for k in (-.25, 0, .3): p = c + d * L * k; tube(p, p + Vector((0, 0, r + .35)), .1, m); tube(p + Vector((0, 0, r + .3)), p + Vector((0, 0, r + .38)), .18, 'grey')
def frame(x0, y0, w, d, h, floors, m='steel', stair=1, nx=2, brace=True, z0=0, deck=True):
    xs = [x0 + w * i / nx for i in range(nx + 1)]; ys = (y0, y0 + d); fh = h / floors
    for x in xs:
        for y in ys: beam((x, y, z0), (x, y, z0 + h), .26, m); box((x, y, z0 + .15), (.6, .6, .3), 'concrete')
    for f in range(1, floors + 1):
        z = z0 + f * fh
        for y in ys: beam((x0, y, z), (x0 + w, y, z), .2, m, .3)
        for x in xs: beam((x, y0, z), (x, y0 + d, z), .2, m, .3)
        if deck: box((x0 + w / 2, y0 + d / 2, z + .17), (w + .5, d + .5, .05), 'grate'); rail([(x0 - .22, y0 - .22), (x0 + w + .22, y0 - .22), (x0 + w + .22, y0 + d + .22), (x0 - .22, y0 + d + .22)], z + .2, closed=True); lamp((x0 + rnd.uniform(.2, .9) * w, y0 - .2, z - .35))
        if brace:
            i = f % nx; a, b = xs[i], xs[i + 1]
            for u, v in ((a, b), (b, a)): beam((u, y0, z - fh), (v, y0, z), .1, m)
            beam((x0 + w, y0, z - fh), (x0 + w, y0 + d, z), .1, m)
    if stair:
        sx = x0 + (w + .9 if stair > 0 else -.9); L = min(d, 4.2)
        for f in range(floors):
            z = z0 + f * fh; up = f % 2 == 0; a, b = (y0, y0 + L) if up else (y0 + L, y0); n = int(fh / .22)
            for k in (-.42, .42): beam((sx + k, a, z + .1), (sx + k, b, z + fh + .1), .05, m, .24); tube((sx + k, a, z + 1.1), (sx + k, b, z + fh + 1.1), .022, 'yellow', n=6)
            for i in range(n): box((sx, a + (b - a) * (i + .5) / n, z + fh * (i + 1) / n), (.8, .25, .03), 'grate')
            box((sx, b + (.5 if up else -.5), z + fh + .15), (1.1, 1.0, .05), 'grate'); rail([(sx - .5, b + (1 if up else -1)), (sx + .5, b + (1 if up else -1))], z + fh + .15)
        for k in (-.5, .5):
            for y in (y0 - .9, y0 + L + .9): beam((sx + k, y, z0), (sx + k, y, z0 + h), .1, m)
def rack(x0, x1, y, z=6.2, w=2.6, walk=True, m='steel', cols=('pipe', 'clad', 'pipe2', 'green', 'pipe', 'yellow', 'clad', 'pipe')):
    n = max(1, round((x1 - x0) / 5))
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        for s in (0, w): beam((x, y + s, 0), (x, y + s, z + 1.5), .26, m)
        for q in (0, 1.3): beam((x, y - .3, z + q), (x, y + w + .3, z + q), .2, m, .28)
        if i < n and i % 3 == 0:
            for s in (0, w): beam((x, y + s, z), (x + (x1 - x0) / n, y + s, z + 1.3), .08, m)
    for s in (0, w): beam((x0, y + s, z), (x1, y + s, z), .14, m, .2); beam((x0, y + s, z + 1.3), (x1, y + s, z + 1.3), .14, m, .2)
    for lv in (0, 1):
        p = y + .1
        for i, c in enumerate(cols):
            r = rnd.choice((.08, .11, .15, .2, .24)); p += r + .05
            if p + r > y + w - .05: break
            zz = z + lv * 1.3 + .15 + r; tube((x0 - .6, p, zz), (x1 + .6, p, zz), r, c if lv == 0 else rnd.choice(cols)); p += r
    if walk: zz = z + 2.55; [beam((x0 + (x1 - x0) * i / n, y + s, z + 1.4), (x0 + (x1 - x0) * i / n, y + s, zz), .14, m) for i in range(n + 1) for s in (0, w)]; box(((x0 + x1) / 2, y + w / 2, zz), (x1 - x0, w + .3, .07), 'grate'); rail([(x0, y - .1), (x1, y - .1)], zz + .04); rail([(x0, y + w + .1), (x1, y + w + .1)], zz + .04)
    return z + 2.6
def furnace(x, y, w=6, d=5, h=9, m='dark'):
    box((x, y, h * .3 + .8), (w, d, h * .6), m); vs = []
    for z, k in ((h * .6 + .8, 1), (h * .82, .62), (h, .62)): vs.append([(x + a * w / 2 * k, y + b * d / 2 * k, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    loft_flat(vs, m)
    for i in range(9): q = x - w / 2 + w * i / 8; box((q, y - d / 2 - .06, h * .3 + .8), (.12, .14, h * .6), 'grey')
    for z in (1.4, h * .33, h * .6 + .7): box((x, y - d / 2 - .08, z), (w + .2, .2, .16), 'grey')
    for q in (-.3, 0, .3): tube((x + q * w, y - d / 2 - .1, 2.4), (x + q * w, y - d / 2 - .35, 2.4), .36, 'rusty'); tube((x + q * w, y - d / 2 - .3, 2.4), (x + q * w, y - d / 2 - .37, 2.4), .16, 'lamp')
    box((x, y - d / 2 - .7, h * .6 + .8), (w + 1, 1.3, .06), 'grate'); rail([(x - w / 2 - .5, y - d / 2 - 1.3), (x + w / 2 + .5, y - d / 2 - 1.3)], h * .6 + .85)
def loft_flat(rs, m):
    n = len(rs[0])
    for a, b in zip(rs, rs[1:]):
        for i in range(n): add(m, [a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]], [(0, 1, 2, 3)], [False])
    add(m, rs[-1], [tuple(range(n))], [False])
def pumps(x, y, n=3):
    for i in range(n): q = x + i * 1.5; box((q, y, .12), (1.1, .7, .24), 'concrete'); tube((q - .45, y, .55), (q + .1, y, .55), .24, rnd.choice(('green', 'blue'))); tube((q + .1, y, .55), (q + .42, y, .55), .17, 'grey'); pipe([(q + .3, y, .6), (q + .3, y, 1.7), (q + .3, y + 1.6, 1.7)], .07, 'pipe'); tube((q + .3, y - .02, 1.2), (q + .3, y - .3, 1.2), .02, 'red'); tube((q + .3, y - .28, 1.2), (q + .3, y - .32, 1.2), .15, 'red')
def house(x, y, w=8.4, d=5, h=4.2, m='wall', trim='steel', top=True):
    """An open-fronted work bay: you look straight in from the road. Front edge at y."""
    t = .18; box((x, y + d, h / 2), (w, t, h), m)
    for s in (-1, 1): box((x + s * w / 2, y + d / 2, h / 2), (t, d, h), m); beam((x + s * w / 2, y - .05, 0), (x + s * w / 2, y - .05, h + .5), .3, trim)
    box((x, y + d / 2 - .3, h + .15), (w + .5, d + 1.4, .3), trim); box((x, y - .95, h + .28), (w + .54, .12, .7), trim); box((x, y + d / 2, .03), (w, d, .06), 'concrete'); rail([(x - w / 2 - .2, y - .9), (x + w / 2 + .2, y - .9)], h + .3)
    for i in (-1, 0, 1): box((x + i * w * .3, y + d * .4, h - .08), (w * .22, .16, .06), 'lampw')
    LAMPS.append(((x, y + d * .4, h - .3), 'bay'))
    if top and rnd.random() < .7: box((x + rnd.uniform(-2, 2), y + 3, h + .85), (1.8, 1.4, 1.1), 'grey'); tube((x + 2.6, y + 3.4, h), (x + 2.6, y + 3.4, h + 1.7), .2, 'clad')
class lifted:
    """with lifted(z): everything built inside goes up by z."""
    def __init__(s, z): s.z = z
    def __enter__(s): s.n = {k: len(v[0]) for k, v in _g.items()}; s.l = len(LAMPS)
    def __exit__(s, *a):
        for k, v in _g.items():
            for i in range(s.n.get(k, 0), len(v[0])): p = v[0][i]; v[0][i] = (p[0], p[1], p[2] + s.z)
        for i in range(s.l, len(LAMPS)): p, e = LAMPS[i]; LAMPS[i] = ((p[0], p[1], p[2] + s.z), e)
def ribs(x, y, w, h, m):
    for i in range(int(w / .3)): box((x - w / 2 + .15 + i * .3, y, h / 2), (.12, .05, h), m)
def dense(x0, x1, y0, y1, n, hi=1):
    """The tangle between the big pieces: risers, drums, small towers, pipe runs."""
    for i in range(n):
        x, y, k = rnd.uniform(x0, x1), rnd.uniform(y0, y1), rnd.random(); c = rnd.choice(('pipe', 'clad', 'pipe2', 'clad2'))
        if k < .3: h = rnd.uniform(6, 13) * hi; r = rnd.uniform(.12, .3); a = rnd.choice((-1, 1)) * rnd.uniform(1.5, 4); pipe([(x, y, 0), (x, y, h), (x + a, y, h), (x + a, y, rnd.uniform(1, 5))], r, c)
        elif k < .5: z = rnd.uniform(5, 11) * hi; frame(x - 1.6, y - .9, 3.2, 1.8, z - 1.3, 2, stair=0, nx=1); drum(x, y, z, rnd.uniform(.5, .9), rnd.uniform(2.4, 3.4), c)
        elif k < .72: column(x, y, rnd.uniform(.4, .8), rnd.uniform(9, 18) * hi, rnd.choice(('clad', 'clad2', 'vessel')), rnd.randint(2, 4), rnd.choice((-1, 1)))
        elif k < .9: frame(x, y, rnd.uniform(3, 5), 3, rnd.uniform(8, 15) * hi, 3, stair=0, nx=1)
        else: z = rnd.uniform(5, 12) * hi; tube((x - 4, y, z), (x + 5, y, z), rnd.uniform(.15, .4), c)
def truck(x, y, rz=0, m='white', kind='box'):
    n0 = {k: len(v[0]) for k, v in _g.items()}
    box((0, 0, .75), (7.6, .9, .25), 'dark'); box((3.7, 0, 1.75), (1.9, 2.3, 2.1), 'blue'); box((4.66, 0, 2.15), (.04, 2.0, .9), 'dark'); box((3.9, 0, 2.2), (1.0, 2.34, .75), 'dark'); box((4.7, 0, .75), (.25, 2.3, .5), 'dark')
    for s in (-.8, .8): box((4.84, s, .95), (.04, .3, .2), 'lampw')
    if kind == 'box': box((-1, 0, 2.25), (6.6, 2.4, 2.6), m)
    else: drum(-1, 0, 2.05, 1.12, 5.6, 'clad')
    for q in (3.5, -1.8, -3.1):
        for s in (-1, 1): tube((q, s * .85, .5), (q, s * 1.18, .5), .5, 'rubber', n=28); tube((q, s * 1.1, .5), (q, s * 1.2, .5), .24, 'grey')
    c, s = math.cos(rz), math.sin(rz)
    for k, v in _g.items():
        for i in range(n0.get(k, 0), len(v[0])): a, b, z = v[0][i]; v[0][i] = (x + a * c - b * s, y + a * s + b * c, z)
def steam_plumes(t=0, wind=(1, .1), seed=0):
    """Real smoke: a box of volume per stack, thick at the mouth, thinning as the wind takes it. t in seconds."""
    for i, (p, r, k) in enumerate(STEAM):
        name = f'steam{i}'; o = bpy.data.objects.get(name); L = 13 * k
        if not o:
            me = bpy.data.meshes.new(name); H = L * .9; vs = [(a, b, c) for a in (-r * 3, L) for b in (-L * .28, L * .28) for c in (0, H)]; me.from_pydata(vs, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler[2] = math.atan2(wind[1], wind[0])
            m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; n, l = nt.nodes, nt.links; n.clear(); me.materials.append(m)
            def M(op, a, b=None, clamp=False):
                x = n.new('ShaderNodeMath'); x.operation = op; x.use_clamp = clamp
                for j, q in enumerate((a, b)):
                    if q is None: continue
                    if isinstance(q, (int, float)): x.inputs[j].default_value = q
                    else: l.new(q, x.inputs[j])
                return x.outputs[0]
            tc = n.new('ShaderNodeTexCoord').outputs['Object']; sp = n.new('ShaderNodeSeparateXYZ'); l.new(tc, sp.inputs[0]); X, Y, Z = sp.outputs
            mp = n.new('ShaderNodeMapping'); mp.name = 'flow'; l.new(tc, mp.inputs[0]); ns = n.new('ShaderNodeTexNoise'); ns.noise_dimensions = '4D'; ns.name = 'n'; ns.inputs['Scale'].default_value = .42 / max(.5, k); ns.inputs['Detail'].default_value = 7; ns.inputs['Roughness'].default_value = .6; l.new(mp.outputs[0], ns.inputs['Vector'])
            s = M('MAXIMUM', X, 0); mid = M('MULTIPLY', M('POWER', M('DIVIDE', s, L), .5), H * .62)          # the plume rises fast, then lies down in the wind
            rad = M('ADD', M('MULTIPLY', s, .2), r * .95); dz = M('SUBTRACT', Z, M('ADD', mid, r * .3)); d = M('SQRT', M('ADD', M('MULTIPLY', M('MULTIPLY', dz, dz), .8), M('MULTIPLY', Y, Y))); 
            near = M('SQRT', M('ADD', M('MULTIPLY', X, X), M('MULTIPLY', Y, Y)))
            f = M('SUBTRACT', 1, M('DIVIDE', d, rad)); f = M('ADD', f, M('MULTIPLY', M('SUBTRACT', ns.outputs[0], .5), 3.4)); f = M('MULTIPLY', M('MAXIMUM', f, 0), M('SUBTRACT', 1, M('DIVIDE', s, L * .97), True)); f = M('MULTIPLY', f, M('DIVIDE', M('MULTIPLY', 7, 1), M('ADD', M('MULTIPLY', rad, .8), .3)))
            v = n.new('ShaderNodeVolumePrincipled'); v.inputs['Color'].default_value = (.93, .94, .96, 1); v.inputs['Anisotropy'].default_value = .1; v.inputs['Emission Color'].default_value = (.75, .72, .72, 1); l.new(M('MULTIPLY', f, .035), v.inputs['Emission Strength']); l.new(f, v.inputs['Density']); out = n.new('ShaderNodeOutputMaterial'); l.new(v.outputs[0], out.inputs['Volume']); OWN[o] = None
        nt = o.data.materials[0].node_tree; nt.nodes['flow'].inputs['Location'].default_value = (-t * 1.7, 0, -t * .9); nt.nodes['n'].inputs['W'].default_value = t * .16 + i * 7
