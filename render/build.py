"""build.py <train|floor> <level> [percent] : renders one picture and its outline map."""
import bpy, json, math, sys, time, kit
from mathutils import Vector
from common import *
from kit import P, box, cyl, rod, text, tex, mat, carton, ball, ring
layout, level = sys.argv[1], int(sys.argv[2]); pct = int(sys.argv[3]) if len(sys.argv) > 3 else 100
rooms = json.load(open(R / 'rooms.json')); sc = setup(110 if pct == 100 else 40); kit.reset()
FONT = bpy.data.fonts.load(str(R / 'Overpass-Black.ttf')) if (R / 'Overpass-Black.ttf').exists() else None
line, ground = rooms[:8], rooms[8]; on = lambda r: [p['id'] for p in r['parts'] if p['level'] <= level]
owner, glass = {}, set()  # object -> component

def put(cid, loc, rz=0, k=1):
    kit.take(); kit.MACHINES[cid](); objs = kit.take(); e = bpy.data.objects.new(cid, None); sc.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
        if o.type != 'EMPTY': owner[o] = cid
    e.location = loc; e.rotation_euler = (0, 0, math.radians(rz)); e.scale = (k,) * 3
def belt(x0, x1, y, z, load=(), along='x'):
    L = x1 - x0; c = (x0 + x1) / 2; f = (lambda a, b, h: (a, b, h)) if along == 'x' else (lambda a, b, h: (b, a, h)); sz = (lambda a, b, h: (a, b, h)) if along == 'x' else (lambda a, b, h: (b, a, h))
    box(sz(L, .4, .02), f(c, y, z + .06), P.rubber, bevel=.004)
    for s in (-1, 1): box(sz(L, .035, .11), f(c, y + s * .22, z + .04), P.yellow, bevel=.008)
    for i in range(max(2, int(L / 1.6))): a = x0 + .3 + i * (L - .6) / max(1, int(L / 1.6) - 1); box(sz(.06, .4, z), f(a, y, z / 2), P.dark) if z > .15 else None
    for i, (a, r) in enumerate(load): carton(f(a, y, z + .07), r, .74)
def lampshade(x, y, z): kit.asset('hanging_industrial_lamp', (x, y, z), 0, 1)

if layout == 'train':
    PITCH, PAD, GAP, DECK = 1.98, .3, .55, .62; x = 0; meta = []
    for r in line:
        ids = on(r); w = max(2.7, len(ids) * PITCH + PAD * 2); c = x + w / 2; meta.append((r, x, w))
        # flat wagon: deck, frame, wheels, name on the side
        box((w, 2.5, .09), (c, 0, DECK - .045), tex('wood_table_001', .35, (.85, .8, .72)), bevel=.01); box((w, .07, .3), (c, -1.27, DECK - .15), P.green, bevel=.012); box((w, .075, .035), (c, -1.275, DECK - .015), P.yellow, bevel=.004)
        box((w - .5, 1.7, .16), (c, 0, DECK - .22), P.black)
        for wx in ((x + .62, x + w - .62) if w < 5 else (x + .62, x + 1.35, x + w - 1.35, x + w - .62)):
            for wy in (-.92, .92): cyl(.21, .1, (wx, wy, .3), P.dark, (math.pi / 2, 0, 0), .015); cyl(.24, .03, (wx, wy + .05, .3), P.steel, (math.pi / 2, 0, 0)); cyl(.07, .13, (wx, wy, .3), P.brass, (math.pi / 2, 0, 0))
            box((.34, .08, .1), (wx, -1.0, .42), P.black)
        text(f"{r['n']}  {r['name'].upper()}", .235, (x + .22, -1.312, DECK - .25), P.white, font=FONT)
        if r is not line[-1]: rod((x + w - .1, 0, .42), (x + w + GAP + .1, 0, .42), .05, P.steel); ring(.09, .025, (x + w + GAP / 2, 0, .42), P.dark, (math.pi / 2, 0, 0)); rod((x + w - .05, -.5, .5), (x + w + GAP + .05, -.5, .5), .018, P.rubber)
        n = len(ids); s = (w - PAD * 2) / n
        for i, cid in enumerate(ids): put(cid, (x + PAD + s * (i + .5), .3, DECK), -17, 1.2)
        belt(x + .05, x + w - .05, -.98, DECK, [(x + w * f, .2 + f) for f in ((.3, .78) if w < 5 else (.14, .45, .8))])
        x += w + GAP
    W = x - GAP
    # hall: floor, rails, wall, windows of light
    box((W + 40, 9, .1), (W / 2, -.5, -.05), tex('concrete_floor_worn_001', .22, (1.9, 1.85, 1.75)), bevel=0)
    for y in (-.92, .92): box((W + 40, .07, .06), (W / 2, y, .03), P.steel); box((W + 40, .2, .012), (W / 2, y, .006), P.black, bevel=0)
    box((W + 40, .02, .1), (W / 2, -1.95, .002), P.yellow, bevel=0)
    box((W + 40, .2, 9), (W / 2, 3.6, 4.5), tex('painted_plaster_wall', .28, (.93, 1.0, .93)), bevel=0); box((W + 40, .03, 1.5), (W / 2, 3.49, .75), P.sea, bevel=0); box((W + 40, .05, .05), (W / 2, 3.47, 1.5), P.green, bevel=0)
    # the gantry: Groundwork rides on top, over every wagon
    G = 3.62; box((W + 1.2, 2.1, .09), (W / 2, 1.75, G), P.dark); box((W + 1.2, .07, .3), (W / 2, .7, G - .06), P.yellow, bevel=.012); text(f"{ground['n']}  {ground['name'].upper()}", .215, (.1, .66, G - .135), P.black, font=FONT)
    k = max(3, round(W / 6))
    for i in range(k + 1):
        px = -.3 + i * (W + .6) / k; box((.13, .13, G), (px, 2.65, G / 2), P.green); box((.1, 1.9, .12), (px, 1.75, G - .11), P.green)
        if i % 2 == 0 and i: text('GROUNDWORK', .16, (px + .4, .66, G - .115), P.black, font=FONT)
    for z in (.5, .98): rod((-.6, 2.72, G + z), (W + .6, 2.72, G + z), .02, P.yellow)
    ids = on(ground); s = W / len(ids)
    for i, cid in enumerate(ids): put(cid, (s * (i + .5), 1.62, G + .045), -17, 1.18)
    world('empty_warehouse_01', .34)
    n = max(2, int(W / 9))
    for i in range(n + 1): area((i * W / n - 3, -7.5, 8.2), (i * W / n, .3, 1.4), (5, 3), 1250, (1, .90, .77)); area((i * W / n + 3, -3, 10), (i * W / n, 1.5, 4), (5, 2.5), 520, (.84, .94, 1))
    PX = 150; H = 7.5; cam = ortho((W / 2, 0, 0), 11, 1, 1, 1); a = math.radians(11); full = W + 1.7
    sc.render.resolution_x, sc.render.resolution_y = round(full * PX), round(H * PX); cam.data.ortho_scale = full; up = Vector((0, math.sin(a), math.cos(a))); cam.location += up * (3.1 * math.cos(a) + .0)
else:
    RW, RD = 5.0, 4.5; order = [(0, 1), (1, 1), (2, 1), (3, 1), (3, 0), (2, 0), (1, 0), (0, 0)]; W, D = RW * 4, RD * 2
    SP = {1: [(0, .85)], 2: [(-1.15, .85), (1.15, .85)], 3: [(-1.5, .95), (0, .95), (1.42, .95)], 4: [(-1.55, 1.1), (0, 1.1), (1.42, 1.1), (-.95, -.62)], 5: [(-1.55, 1.1), (0, 1.1), (1.42, 1.1), (-.95, -.62), (.95, -.62)]}
    conc = tex('concrete_floor_worn_001', .22, (2.0, 1.95, 1.85)); wallm = tex('painted_plaster_wall', .3, (.93, 1, .93)); slab = tex('brushed_concrete', .3)
    box((W + .5, D + .5, .5), (W / 2, D / 2, -.27), slab, bevel=.02); box((W, D, .03), (W / 2, D / 2, -.005), conc, bevel=0)
    def wall(x0, y0, x1, y1, h, t=.14):
        s = (abs(x1 - x0) + t, abs(y1 - y0) + t); c = ((x0 + x1) / 2, (y0 + y1) / 2); box((*s, h), (*c, h / 2), wallm, bevel=.006); box((s[0] + .02, s[1] + .02, min(1.05, h)), (*c, min(1.05, h) / 2), P.sea, bevel=.006); box((s[0] + .05, s[1] + .05, .05), (*c, h + .025), P.green, bevel=.01)
    wall(0, D, W, D, 2.7); wall(0, RD + 1.45, 0, D, 2.7); wall(0, 1.45, 0, RD - .1, 1.5)
    for i in (1, 2, 3): wall(i * RW, RD + 1.45, i * RW, D, 1.4); wall(i * RW, 1.45, i * RW, RD, 1.0)
    wall(1.35, RD, W - 1.35, RD, 1.25)
    by = .62
    for y, lo in ((RD + by, (.7, 4.2, 8, 11.8, 15.6)), (by, (2.4, 6.4, 10.2, 14.1, 17.8))): belt(.3, W - .3, y, .3, [(a, a) for a in lo])
    for xx in (.62, W - .62): belt(by - .2, RD + by + .2, xx, .3, [(2.9, 1)], 'y')
    for r, (cx, cy) in zip(line, order):
        ox, oy = (cx + .5) * RW - .12 + (.42 if cx == 0 and cy == 0 else 0) - (.3 if cx == 3 and cy == 0 else 0), (cy + .5) * RD + .45; ids = on(r)
        for cid, (dx, dy) in zip(ids, SP[len(ids)]): put(cid, (ox + dx, oy + dy, .01), -8 if dx > 0 else 6, 1.08)
        nm = f"{r['n']} {r['name'].upper()}"
        if cy: text(nm, .44, (cx * RW + .55, D - .085, 1.98), P.green, font=FONT)
        else: text(nm, .4, (cx * RW + .3 + (.75 if cx == 0 else 0), 1.52, .022), P.white, (0, 0, 0), font=FONT)
    # Groundwork: an open terrace one step down, in front of the building
    TD, TZ = 3.0, -1.25; box((W + .5, TD + .3, .3), (W / 2, -TD / 2 - .3, TZ - .15), slab, bevel=.02); box((W, TD, .02), (W / 2, -TD / 2 - .25, TZ + .005), conc, bevel=0); box((W + .3, .1, 1.05), (W / 2, -.27, TZ + .5), P.sea); box((W + .5, .12, .07), (W / 2, -.29, -.03), P.yellow)
    for z, m in ((TZ + .25, P.steel), (TZ + .42, P.yellow)): rod((.1, -.4, z), (W - .1, -.4, z), .05, m)
    box((W + .3, .03, .03), (W / 2, -TD - .3, TZ + .03), P.yellow)
    ids = on(ground); s = (W - .6) / len(ids)
    for i, cid in enumerate(ids): put(cid, (.3 + s * (i + .5), -1.55, TZ + .015), 4, 1.1)
    text(f"{ground['n']} {ground['name'].upper()}", .42, (.35, -3.12, TZ + .03), P.white, (0, 0, 0), font=FONT)
    bg = mat('ground', (.50, .58, .52), .9); box((400, 400, .1), (W / 2, 0, TZ - .36), bg, bevel=0)
    world('empty_warehouse_01', .32); area((-7, -9, 17), (W / 2, D / 2, 0), (9, 9), 7600, (1, .90, .78)); area((W + 6, 4, 14), (W / 2, D / 2, 0), (10, 8), 1700, (.84, .94, 1)); area((W / 2, -12, 7), (W / 2, -1, -1), (18, 4), 1500, (1, .97, .92))
    c = bpy.data.cameras.new('c'); c.lens = 85; c.sensor_width = 36; o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); at = Vector((W / 2 + .1, D / 2 - 1.5, -.3)); az, el = math.radians(24), math.radians(37); d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))); o.location = at + d * 62; o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o; c.clip_end = 600
    sc.render.resolution_x, sc.render.resolution_y = 3840, 2360

name = f'{layout}-{level}'; shoot(name, pct)
# outline map: every component in one flat colour, everything else black
ids = sorted(set(owner.values())); tab = {}
def flat(col):
    m = bpy.data.materials.new('id'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); out = n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(e.outputs[0], out.inputs[0]); return m
black = flat((0, 0, 0)); idm = {}
for i, cid in enumerate(ids): v = ((i % 4 + 1) / 4, ((i // 4) % 4 + 1) / 4, (i // 16 + 1) / 4); idm[cid] = flat(v); tab[cid] = [round(q * 255) for q in v]
for o in list(sc.objects):
    if o.type == 'LIGHT': o.hide_render = True
    if o.type not in ('MESH', 'CURVE', 'FONT'): continue
    m = idm[owner[o]] if o in owner else black
    for s in o.material_slots: s.link = 'OBJECT'; s.material = m
sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0; sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.display_settings.display_device = 'sRGB'
sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.cycles.use_adaptive_sampling = False; sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = .01; sc.render.dither_intensity = 0
shoot(name + '-id', pct); json.dump({'colors': tab, 'w': sc.render.resolution_x, 'h': sc.render.resolution_y}, open(R / 'out' / f'{name}.json', 'w'))
