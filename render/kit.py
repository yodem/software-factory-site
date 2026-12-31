"""Materials, basic shapes and the 41 machines. A machine stands on z=0, its front faces -Y, about 1.5 m wide."""
import bpy, math, pathlib
from mathutils import Vector
R = pathlib.Path(__file__).parent; A = R / 'assets'
_m, _tpl = {}, {}
OUT = []  # objects made since the last take()

def reset(): _m.clear(); _tpl.clear(); OUT.clear()
def take(): r = OUT[:]; OUT.clear(); return r
def link(o): bpy.context.scene.collection.objects.link(o); OUT.append(o); return o

def mat(name, col=(.8, .8, .8), rough=.45, metal=0, coat=0, emit=0, alpha=1, trans=0):
    if name in _m: return _m[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Transmission Weight'].default_value = trans
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    if not emit and not trans:  # worn, uneven gloss, so that paint does not look like plastic
        n, l = m.node_tree.nodes, m.node_tree.links
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 5; t.inputs['Detail'].default_value = 8; t.inputs['Roughness'].default_value = .65
        r = n.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = max(.05, rough - .16); r.inputs['To Max'].default_value = min(1, rough + .2)
        c = n.new('ShaderNodeTexCoord'); l.new(c.outputs['Object'], t.inputs['Vector']); l.new(t.outputs[0], r.inputs['Value']); l.new(r.outputs[0], b.inputs['Roughness'])
        k = n.new('ShaderNodeBump'); k.inputs['Strength'].default_value = .06; k.inputs['Distance'].default_value = .02; l.new(t.outputs[0], k.inputs['Height']); l.new(k.outputs[0], b.inputs['Normal'])
    _m[name] = m; return m
def tex(name, scale=.5, tint=None, rough=None):
    key = f'{name}{scale}{tint}'
    if key in _m: return _m[key]
    m = bpy.data.materials.new(key); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    c, mp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; l.new(c.outputs['Object'], mp.inputs['Vector'])
    def img(f, data):
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(str(A / 'tex' / name / f'{f}.jpg'), check_existing=True); t.projection = 'BOX'; t.projection_blend = .2
        if data: t.image.colorspace_settings.name = 'Non-Color'
        l.new(mp.outputs[0], t.inputs['Vector']); return t.outputs[0]
    col = img('Diffuse', 0)
    if tint:
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs['Factor'].default_value = 1; l.new(col, x.inputs[6]); x.inputs[7].default_value = (*tint, 1); col = x.outputs[2]
    l.new(col, b.inputs['Base Color'])
    if (A / 'tex' / name / 'Rough.jpg').exists(): l.new(img('Rough', 1), b.inputs['Roughness'])
    if (A / 'tex' / name / 'nor_gl.jpg').exists(): k = n.new('ShaderNodeNormalMap'); k.inputs['Strength'].default_value = .6; l.new(img('nor_gl', 1), k.inputs['Color']); l.new(k.outputs[0], b.inputs['Normal'])
    _m[key] = m; return m

class P:  # the paint shop
    green = property(lambda s: mat('green', (.06, .19, .13), .42, 0, .25)); sea = property(lambda s: mat('sea', (.24, .41, .32), .45, 0, .2))
    yellow = property(lambda s: mat('yellow', (.80, .42, .02), .36, 0, .35)); orange = property(lambda s: mat('orange', (.80, .15, .015), .36, 0, .35)); red = property(lambda s: mat('red', (.55, .025, .015), .33, 0, .4))
    white = property(lambda s: mat('white', (.72, .73, .70), .4, 0, .15)); paper = property(lambda s: mat('paper', (.82, .81, .76), .85)); black = property(lambda s: mat('black', (.018, .02, .022), .5))
    steel = property(lambda s: mat('steel', (.56, .57, .58), .3, 1)); dark = property(lambda s: mat('darksteel', (.12, .13, .14), .42, 1)); brass = property(lambda s: mat('brass', (.68, .44, .16), .28, 1)); rubber = property(lambda s: mat('rubber', (.03, .032, .035), .8))
    blue = property(lambda s: mat('blue', (.04, .13, .32), .42, 0, .2)); wood = property(lambda s: tex('wood_table_001', .7)); glass = property(lambda s: mat('glass', (.86, .96, .93), .04, 0, 0, 0, 1, 1))
    lamp = property(lambda s: mat('lamp', (1, .84, .62), .5, emit=9)); screen = property(lambda s: mat('screen', (.03, .10, .085), .2, emit=.6)); on = property(lambda s: mat('on', (.08, .85, .3), .4, emit=5)); amber = property(lambda s: mat('amber', (1, .42, .03), .4, emit=5)); redon = property(lambda s: mat('redon', (1, .05, .02), .4, emit=4)); glow = property(lambda s: mat('glow', (.45, .95, .75), .4, emit=2.6))
P = P()

def _mesh(o, m, loc, rot, bevel):
    o.location = loc; o.rotation_euler = rot; o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
        for p in o.data.polygons: p.use_smooth = True
        w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True
    return link(o)
def box(s, loc, m, rot=(0, 0, 0), bevel=.012):
    x, y, z = (k / 2 for k in s); me = bpy.data.meshes.new('box')
    me.from_pydata([(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    return _mesh(bpy.data.objects.new('box', me), m, loc, rot, min(bevel, min(s) * .3))
def cyl(r, h, loc, m, rot=(0, 0, 0), bevel=.008, n=48, r2=None):
    import bmesh
    me = bpy.data.meshes.new('cyl'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h); bm.to_mesh(me); bm.free()
    return _mesh(bpy.data.objects.new('cyl', me), m, loc, rot, min(bevel, h * .3, r * .3))
def ball(r, loc, m):
    import bmesh
    me = bpy.data.meshes.new('ball'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=r); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    return _mesh(bpy.data.objects.new('ball', me), m, loc, (0, 0, 0), 0)
def ring(R_, r, loc, m, rot=(0, 0, 0)):
    c = bpy.data.curves.new('ring', 'CURVE'); c.dimensions = '3D'; s = c.splines.new('NURBS'); s.points.add(7); s.use_cyclic_u = True; s.order_u = 4
    for i, p in enumerate(s.points): a = i * math.pi / 4; p.co = (R_ * 1.08 * math.cos(a), R_ * 1.08 * math.sin(a), 0, 1)
    c.bevel_depth = r; c.bevel_resolution = 6; o = bpy.data.objects.new('ring', c); o.location = loc; o.rotation_euler = rot; c.materials.append(m); return link(o)
def rod(a, b, r, m): a, b = Vector(a), Vector(b); d = b - a; return cyl(r, d.length, (a + b) / 2, m, d.to_track_quat('Z', 'Y').to_euler(), .003, 20)
def text(s, size, loc, m, rot=(math.pi / 2, 0, 0), align='LEFT', font=None):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.align_x = align; c.extrude = .002
    if font: c.font = font
    c.materials.append(m); o = bpy.data.objects.new('t', c); o.location = loc; o.rotation_euler = rot; return link(o)

def asset(name, loc=(0, 0, 0), rz=0, k=1, rot=None):
    """A copy of a downloaded model, centred on loc, standing on it."""
    if name not in _tpl:
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(A / name / f'{name}.gltf')); new = [o for o in bpy.data.objects if o not in before]
        bpy.context.view_layer.update(); parts = []
        for o in new:
            if o.type == 'MESH' and not o.data.name.startswith('Icosphere'): parts.append((o.data, o.matrix_world.copy()))
        pts = [w @ v.co for me, w in parts for v in me.vertices]; lo, hi = Vector(map(min, zip(*pts))), Vector(map(max, zip(*pts)))
        for o in new: bpy.data.objects.remove(o)
        _tpl[name] = (parts, Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)))
    parts, c = _tpl[name]; root = bpy.data.objects.new(name, None); link(root); root.location = loc; root.rotation_euler = rot or (0, 0, rz); root.scale = (k,) * 3
    for me, w in parts:
        o = bpy.data.objects.new(name, me); link(o); o.parent = root; w2 = w.copy(); w2.translation = w.translation - c; o.matrix_local = w2
    return root

def carton(loc, rz=0, k=1): return asset('cardboard_box_01', loc, rz, k)
def label(loc, rz=0, s=(.16, .11)): return box((s[0], .004, s[1]), loc, P.orange, (0, 0, rz), 0)
def bench(w=1.35, d=.65, h=.82, top=None):
    box((w, d, .055), (0, 0, h), top or P.wood, bevel=.008)
    for x in (-1, 1):
        for y in (-1, 1): box((.055, .055, h - .03), (x * (w / 2 - .06), y * (d / 2 - .06), (h - .03) / 2), P.green)
        box((.045, d - .16, .045), (x * (w / 2 - .06), 0, .2), P.green)
    box((w - .16, .045, .045), (0, d / 2 - .06, .2), P.green); return h + .028
def board(w=1.35, h=.95, z=1.25, y=.1, face=None):
    box((w, .05, h), (0, y, z), P.dark); box((w - .07, .02, h - .07), (0, y - .025, z), face or P.white, bevel=.003)
    for x in (-1, 1): box((.05, .05, z - h / 2 + .02), (x * (w / 2 - .12), y, (z - h / 2) / 2), P.dark); box((.05, .55, .045), (x * (w / 2 - .12), y, .023), P.dark)
    return y - .038
def monitor(loc, w=.62, h=.4, rz=0, bars=True):
    x, y, z = loc; g = []
    g += [box((w, .045, h), (x, y, z), P.black, (0, 0, rz)), box((w - .04, .006, h - .04), (x, y - .025, z), P.screen, (0, 0, rz), 0)]
    if bars:
        for i, l in enumerate((.62, .4, .5, .28)): box((w * l, .004, h * .07), (x - w * .42 + w * l / 2, y - .03, z + h * .28 - i * h * .17), [P.glow, P.amber, P.glow, P.on][i], bevel=0)
    return g
def pole(x, y, h, m=None): cyl(.022, h, (x, y, h / 2), m or P.steel); cyl(.13, .025, (x, y, .0125), P.dark)
def robot(loc=(0, 0, 0), a=.5, k=1, m=None):
    """Six-axis arm: base, shoulder, forearm, wrist and gripper."""
    x, y, z = loc; m = m or P.orange; f = lambda px, py, pz: (x + (px * math.cos(a) - py * math.sin(a)) * k, y + (px * math.sin(a) + py * math.cos(a)) * k, z + pz * k)
    cyl(.24 * k, .07 * k, f(0, 0, .035), P.dark); cyl(.18 * k, .24 * k, f(0, 0, .19), m, bevel=.02); cyl(.15 * k, .12 * k, f(0, 0, .36), P.black)
    S, E, W, T = (0, 0, .5), (-.16, 0, 1.12), (.42, 0, 1.3), (.6, 0, .98)
    for p, r, w in ((S, .135, .3), (E, .11, .26), (W, .075, .19)): cyl(r * k, w * k, f(*p), m, (math.pi / 2, 0, a), .015); cyl(r * .62 * k, (w + .02) * k, f(*p), P.black, (math.pi / 2, 0, a), .006)
    rod(f(*S), f(*E), .088 * k, m); rod(f(*E), f(*W), .068 * k, m); rod(f(*W), f(*T), .045 * k, P.steel); cyl(.06 * k, .05 * k, f(*T), P.black)
    for s in (-1, 1): box((.03 * k, .05 * k, .16 * k), f(T[0], s * .06, T[2] - .1), P.steel, (0, 0, a))
    rod(f(-.1, .13, .45), f(-.24, .12, 1.05), .012 * k, P.rubber); return f(T[0], 0, T[2] - .2)
def lever(loc, m, up=.5): x, y, z = loc; rod((x, y, z), (x, y - .14, z + .24 * up + .08), .013, P.steel); ball(.036, (x, y - .14, z + .24 * up + .08), m)
def cabinet(w, d, h, m=None): box((w, d, h - .08), (0, 0, h / 2 + .04), m or P.sea, bevel=.02); box((w - .06, d - .06, .08), (0, 0, .04), P.black); return h, -d / 2
def flat(p): return (math.pi / 2, 0, 0)

def bet():
    cyl(.3, .06, (0, 0, .03), P.dark); cyl(.2, .05, (0, 0, .085), P.brass, bevel=.02); cyl(.032, 1.35, (0, 0, .76), P.brass); ball(.055, (0, 0, 1.49), P.brass)
    t = math.radians(5); c, s = math.cos(t), math.sin(t); rod((-.6 * c, 0, 1.4 - .6 * s), (.6 * c, 0, 1.4 + .6 * s), .022, P.brass); box((.02, .02, .22), (0, -.03, 1.27), P.red, bevel=0)
    for x, z in ((-.6 * c, 1.4 - .6 * s), (.6 * c, 1.4 + .6 * s)):
        for q in range(3): an = q * 2.094 + .5; rod((x, 0, z), (x + .24 * math.cos(an), .24 * math.sin(an), z - .6), .0045, P.steel)
        cyl(.27, .025, (x, 0, z - .61), P.brass, bevel=.01); cyl(.27, .012, (x, 0, z - .592), P.steel)
    carton((-.6 * c, 0, 1.4 - .6 * s - .585), .3, .72)
    for i, (r, h, dx) in enumerate(((.085, .17, .06), (.06, .12, -.1), (.045, .09, .0))): cyl(r, h, (.6 + dx, -.06 + i * .07, 1.4 + .6 * s - .585 + h / 2), P.dark, bevel=.012); cyl(r * .35, .03, (.6 + dx, -.06 + i * .07, 1.4 + .6 * s - .57 + h), P.dark)
def prototype():
    z = bench(); asset('classic_laptop', (-.28, .02, z), .15, .8); box((.32, .02, .42), (.36, .1, z + .24), P.paper, (-.18, 0, -.2)); box((.24, .012, .1), (.358, .075, z + .33), P.blue, (-.18, 0, -.2), 0); box((.24, .012, .05), (.36, .055, z + .2), P.orange, (-.18, 0, -.2), 0)
    asset('stationery_supplies', (.1, -.2, z), 0, 1); asset('desk_lamp_arm_01', (-.55, .16, z), 2.6, .8)
def design_system():
    y = board(1.35, 1.0, 1.25)
    for i, m in enumerate((P.orange, P.yellow, P.blue, P.sea, P.green, P.red, P.white, P.black)): box((.26, .025, .3), (-.46 + (i % 4) * .307, y - .012, 1.48 - (i // 4) * .38), m, bevel=.01); box((.2, .006, .025), (-.46 + (i % 4) * .307, y, 1.30 - (i // 4) * .38), P.dark, bevel=0)
def decider():
    h, f = cabinet(.95, .6, .95, P.green); box((1.05, .7, .05), (0, 0, h + .02), P.wood); box((.5, .36, .012), (-.18, -.08, h + .05), P.paper, (0, 0, .1), 0); box((.34, .02, .014), (-.18, 0, h + .052), P.dark, (0, 0, .1), 0)
    cyl(.07, .1, (.28, -.08, h + .1), P.red, bevel=.015); cyl(.03, .15, (.28, -.08, h + .22), P.wood); ball(.052, (.28, -.08, h + .31), P.wood)
    pole(.42, .26, 1.75); box((.5, .04, .24), (.42, .24, 1.68), P.black); text('YES', .13, (.225, .215, 1.635), P.on); text('NO', .13, (.47, .215, 1.635), mat('off', (.13, .03, .025), .5))
def first_talk():
    """A small round table for two: a rough sketch stood up on it, crumpled tries beside it."""
    cyl(.42, .045, (0, 0, .78), P.wood, bevel=.01); cyl(.04, .76, (0, 0, .38), P.dark); cyl(.24, .03, (0, 0, .015), P.dark); z = .803
    t = math.radians(16); c, s = math.cos(t), math.sin(t); at = lambda u, v, d=.012: (u, .06 + v * s - d * c, z + v * c + d * s)  # u across the sheet, v up it
    box((.52, .014, .4), at(0, .2, 0), P.paper, (-t, 0, 0), .002); rod(at(0, 0, -.02), (0, .24, z), .009, P.dark)
    line = lambda *q: [rod(at(*a), at(*b), .0065, P.black) for a, b in zip(q, q[1:])]
    line((-.21, .2), (-.085, .208), (-.09, .305), (-.212, .296), (-.21, .2)); line((.075, .075), (.205, .07), (.21, .17), (.072, .178), (.075, .075))
    line((-.07, .25), (.0, .235), (.055, .19), (.105, .185)); line((.105, .185), (.07, .18)); line((.105, .185), (.085, .215))
    line((.09, .3), (.11, .335), (.15, .34), (.17, .315), (.135, .285), (.133, .26)); line((.133, .232), (.133, .224))
    line((-.21, .12), (-.06, .128)); line((-.21, .075), (-.1, .07))
    box((.24, .18, .004), (-.17, -.2, z + .002), P.paper, (0, 0, .25), 0); rod((-.25, -.23, z + .012), (-.1, -.17, z + .012), .008, P.orange)
    for i, (x, y, r) in enumerate(((.2, -.17, .065), (.3, .02, .05))):
        o = ball(r, (x, y, z + r * .85), P.paper)
        for j, v in enumerate(o.data.vertices): v.co *= 1 + .28 * math.sin(j * 12.9898 + i) * math.cos(j * 4.1414)
        for p in o.data.polygons: p.use_smooth = False
    asset('metal_stool_01', (.12, -.56, 0), .4, .68)
def queue():
    asset('steel_frame_shelves_02', (-.34, .12, 0), 0, 1); asset('steel_frame_shelves_02', (.34, .12, 0), 0, 1)
    for i, (x, z, k, r) in enumerate(((-.36, .17, .82, .1), (.35, .17, .9, -.1), (-.38, .8, .75, -.15), (.3, .8, .7, .2), (-.32, 1.42, .8, .05), (.37, 1.42, .72, -.2))): carton((x, .06, z), math.pi / 2 + r, k); label((x - .02, -.2, z + .15 * k), r * .3, (.13, .09))
def sizing():
    for x, w, h in ((-.5, .5, 1.45), (.06, .4, 1.05), (.52, .3, .72)):
        for s in (-1, 1): box((.06, .16, h), (x + s * w / 2, 0, h / 2), P.yellow, bevel=.015); box((.14, .34, .03), (x + s * w / 2, 0, .015), P.dark)
        box((w + .06, .16, .08), (x, 0, h), P.yellow, bevel=.015); box((.12, .012, .09), (x, -.085, h), P.black, bevel=.004); text({1.45: 'L', 1.05: 'M', .72: 'S'}[h], .08, (x - .025, -.095, h - .028), P.white)
    carton((-.5, 0, .03), 1.57, .95); carton((.06, 0, .03), 1.57, .7); carton((.52, 0, .03), 1.57, .5)
def triage():
    asset('drawer_cabinet', (0, .12, 0), 0, .72); asset('wall_clock', (.0, -.02, 1.62), 0, 1.5)
    box((.32, .24, .02), (-.2, -.05, 1.37), P.dark); box((.26, .2, .03), (-.2, -.05, 1.39), P.paper, (0, 0, .1), .002); box((.5, .05, .62), (.0, .05, 1.84), P.green)
def spec():
    asset('metal_office_desk', (0, .05, 0), 0, .74); z = .585; asset('clipboard', (-.12, -.05, z), .2, 1.15); asset('office_notepads', (.35, 0, z), 0, .5); asset('desk_lamp_arm_01', (-.52, .18, z), 2.4, .85); ball(.022, (-.43, -.03, z + .55), P.lamp)
    asset('metal_stool_01', (.1, .62, 0), 0, .75); box((.22, .006, .3), (.42, .28, z + .16), P.paper, (-.2, 0, -.15), 0)
def board_():
    y = board(1.5, 1.1, 1.3)
    for i, (x, z, m) in enumerate(((-.52, 1.6, P.yellow), (-.24, 1.62, P.yellow), (-.52, 1.32, P.orange), (-.24, 1.3, P.yellow), (-.5, 1.02, P.blue), (.36, 1.55, P.sea), (.36, 1.12, P.sea))): box((.22 if x < 0 else .4, .006, .2 if x < 0 else .26), (x, y - .006, z), m, (0, (i % 3 - 1) * .04, 0), 0)
    for a, b in (((-.12, 1.6), (.14, 1.56)), ((-.12, 1.31), (.14, 1.5)), ((.36, 1.41), (.36, 1.26))): rod((a[0], y - .004, a[1]), (b[0], y - .004, b[1]), .006, P.red)
    box((.9, .09, .02), (0, y - .05, .73), P.dark)
    for i, m in enumerate((P.red, P.blue, P.black)): cyl(.011, .13, (-.2 + i * .16, y - .06, .752), m, (0, math.pi / 2, .1))
def critics():
    z = bench(1.2); asset('bench_vice_01', (-.32, 0, z), 0, 1.15); box((.42, .3, .006), (.22, -.06, z + .004), P.blue, (0, 0, .08), 0); asset('measuring_tape_01', (.44, -.1, z), .5, 1.3)
    pole_x = .1; rod((pole_x, .2, z), (pole_x, .2, z + .62), .014, P.steel); rod((pole_x, .2, z + .6), (.2, -.08, z + .46), .012, P.steel); ring(.13, .015, (.2, -.1, z + .44), P.black, (.5, 0, 0)); cyl(.125, .01, (.2, -.1, z + .44), P.glass, (.5, 0, 0))
def split():
    z = bench(1.35)
    for i, x in enumerate((-.44, 0, .44)): carton((x, 0, z), 1.57, .62); label((x, -.17, z + .1), 0, (.1, .07))
    for x in (-.22, .22): box((.014, .56, .46), (x, 0, z + .23), P.yellow, bevel=.004); cyl(.02, .04, (x, -.27, z + .47), P.dark)
def features():
    asset('worn_metal_rack', (0, .05, 0), 0, .98)
    for z in (.42, .92, 1.42): asset('book_encyclopedia_set_01', (-.06, 0, z), 0, 1.05)
def fix_loop():
    t = robot((-.32, .1, 0), -.25, 1.12); cyl(.36, .46, (.42, -.12, .23), P.sea, bevel=.02); cyl(.34, .05, (.42, -.12, .485), P.steel); ring(.35, .014, (.42, -.12, .46), P.yellow); carton((.42, -.12, .51), .5, .8)
    pole(.68, .32, 1.55); 
    for i, m in enumerate((P.redon, P.amber, P.on)): cyl(.045, .09, (.68, .32, 1.64 - i * .1 + .1), m)
def foreman():
    cabinet(1.35, .55, .8, P.green); box((1.4, .5, .05), (0, -.1, .86), P.dark, (.22, 0, 0)); 
    for i in range(7): cyl(.022, .025, (-.52 + i * .1, -.2, .872), [P.redon, P.amber, P.on, P.white][i % 4], (.22, 0, 0))
    for x in (.3, .42, .54): lever((x, -.12, .88), P.red if x > .5 else P.black, x)
    for x, z, w in ((-.36, 1.42, .66), (.36, 1.42, .66), (0, 1.86, .66)): monitor((x, .12, z), w, .4)
    pole(-.0, .2, 1.9, P.dark)
def models():
    h, f = cabinet(.95, .4, 1.55); box((.8, .02, .62), (0, f - .005, 1.2), P.dark); 
    for i, (r, m) in enumerate(((.12, P.on), (.09, P.amber), (.06, P.white))): cyl(r, .05, (-.25 + i * .25, f - .03, 1.28), P.black, (math.pi / 2, 0, 0)); cyl(r * .78, .06, (-.25 + i * .25, f - .035, 1.28), m if i == 0 else P.white, (math.pi / 2, 0, 0)); box((.12, .006, .03), (-.25 + i * .25, f - .018, 1.06), P.paper, bevel=0)
    box((.16, .1, .3), (0, f - .05, .66), P.black); box((.05, .22, .05), (0, f - .18, .74), P.steel, (.5, 0, 0)); cyl(.04, .2, (0, f - .27, .8), P.red, (0, math.pi / 2, 0), .015)
    for x in (-.3, .3): rod((x, .05, 1.55), (x, .05, 1.95), .025, P.dark)
def lanes():
    for x in (-.36, .36):
        for s in (-1, 1): box((.035, 1.15, .1), (x + s * .24, 0, .6), P.yellow)
        for i in range(12): cyl(.032, .44, (x, -.53 + i * .096, .62), P.steel, (0, math.pi / 2, 0), .003, 24)
        for s in (-1, 1):
            for y in (-.45, .45): box((.045, .045, .56), (x + s * .24, y, .28), P.green)
        carton((x, .22 if x < 0 else -.22, .652), 0, .72)
        for s in (-1, 1): box((.05, .05, .95), (x + s * .29, .32, .475 + .55), P.sea)
        box((.68, .12, .12), (x, .32, 1.5), P.sea); cyl(.05, .05, (x, .25, 1.5), P.on if x < 0 else P.amber, (math.pi / 2, 0, 0))
def stops():
    pole(-.2, .1, 1.62, P.dark); cyl(.3, .025, (-.2, .06, 1.42), P.white, (math.pi / 2, math.pi / 8, 0), .004, 8); cyl(.275, .03, (-.2, .055, 1.42), P.red, (math.pi / 2, math.pi / 8, 0), .004, 8); text('STOP', .17, (-.4, .034, 1.36), P.white)
    box((.34, .26, .95), (.38, 0, .475), P.yellow, bevel=.02); cyl(.1, .03, (.38, -.02, .965), P.black); cyl(.085, .09, (.38, -.02, 1.01), P.red, bevel=.03); box((.22, .01, .12), (.38, -.135, .7), P.black); text('16k', .07, (.32, -.143, .675), P.amber)
def press():
    box((1.1, .7, .5), (0, 0, .25), P.green, bevel=.02); box((.9, .56, .06), (0, 0, .53), P.steel)
    for x in (-1, 1):
        for y in (-1, 1): cyl(.04, 1.3, (x * .42, y * .24, 1.2), P.steel)
    box((1.1, .7, .3), (0, 0, 1.92), P.green, bevel=.03); cyl(.11, .42, (0, 0, 1.6), P.steel); box((.8, .5, .12), (0, 0, 1.38), P.yellow, bevel=.015); carton((0, 0, .56), 1.57, 1.1); label((-.1, -.21, .75))
    box((.3, .02, .16), (0, -.355, 1.92), P.black); cyl(.05, .02, (-.07, -.365, 1.92), P.on, (math.pi / 2, 0, 0)); cyl(.05, .02, (.07, -.365, 1.92), mat('off', (.13, .03, .025), .5), (math.pi / 2, 0, 0)); rod((.56, .2, 1.9), (.56, .2, .3), .02, P.rubber)
def tryout():
    asset('industrial_storage_cart', (0, .05, 0), 0, .78); asset('classic_laptop', (-.12, 0, .86), .1, 1); carton((.42, 0, .27), 1.4, .75); asset('metal_stool_01', (.1, -.62, 0), 0, .72)
def looks():
    asset('projector_screen', (-.12, .3, 0), 0, 1.0); asset('filmstrip_projector_8mm', (.5, -.25, .72), 2.9, 1); pole(.5, -.25, .7, P.dark); box((.36, .5, .025), (.5, -.25, .71), P.dark); box((.6, .004, .12), (-.12, .02, 1.45), P.blue, bevel=0); box((.6, .004, .05), (-.12, .02, 1.3), P.orange, bevel=0)
def hidden():
    asset('wooden_military_crate', (0, .15, 0), 0, 1.02); asset('wooden_military_crate', (.02, .13, .47), .06, .95); cyl(.05, .1, (0, -.17, .72), P.brass, bevel=.02); ring(.035, .009, (0, -.17, .79), P.steel, (math.pi / 2, 0, 0)); box((.5, .01, .13), (-.0, -.135, .27), P.black, bevel=0); text('SEALED', .1, (-.2, -.142, .235), P.white)
def lenses():
    z = bench(1.5, .7); carton((0, .02, z), 1.57, .9)
    for i, (x, m) in enumerate(((-.58, P.red), (-.31, P.blue), (.31, P.yellow), (.58, P.sea))):
        s = 1 if x < 0 else -1; rod((x, .2, z), (x, .2, z + .42), .012, P.steel); cyl(.06, .02, (x, .2, z + .01), P.dark); rod((x, .2, z + .4), (x + s * .1, 0, z + .4), .01, P.steel); ring(.105, .016, (x + s * .1, -.02, z + .4), m, (1.2, 0, 0)); cyl(.1, .008, (x + s * .1, -.02, z + .4), P.glass, (1.2, 0, 0))
def second():
    z = bench(1.05, .65); asset('industrial_microscope', (-.22, 0, z), 0, 1.25); asset('retro_multimeter', (.28, .05, z), .1, 1.05); asset('clipboard', (.3, -.2, z), .3, .8)
def against_plan():
    for x, m in ((-.36, P.blue), (.36, P.white)):
        box((.66, .04, .9), (x, .1, 1.25), P.dark); box((.6, .015, .84), (x, .075, 1.25), m, bevel=.003); g = P.white if x < 0 else P.dark
        for a, b in (((-.2, -.25), (.2, -.25)), ((-.2, -.25), (-.2, .15)), ((.2, -.25), (.2, .15)), ((-.27, .15), (0, .34)), ((.27, .15), (0, .34)), ((-.05, -.25), (-.05, 0)), ((-.05, 0), (.07, 0)), ((.07, 0), (.07, -.25))): rod((x + a[0], .062, 1.25 + a[1]), (x + b[0], .062, 1.25 + b[1]), .007, g)
    cyl(.035, .02, (.5, .055, 1.32), P.red, (math.pi / 2, 0, 0))
    for x in (-.62, .62): box((.05, .05, .82), (x, .1, .41), P.dark); box((.05, .5, .04), (x, .1, .02), P.dark)
def findings():
    asset('drawer_cabinet', (0, .1, 0), 0, .88); carton((-.22, .08, 1.655), .1, .6); asset('book_encyclopedia_set_01', (.22, .08, 1.655), 0, .6)
def gate():
    box((.34, .34, 1.0), (-.55, 0, .5), P.yellow, bevel=.03); box((.4, .4, .05), (-.55, 0, .025), P.dark); cyl(.09, .16, (-.55, -.2, .9), P.dark, (math.pi / 2, 0, 0)); t = 0
    for i in range(7): x = -.38 + i * .19; box((.19, .05, .1), (x + .02, -.24, .92 + (x + .55) * math.tan(t)), P.red if i % 2 else P.white, (0, -t, 0), 0)
    pole(.62, .28, 1.85, P.dark); box((.2, .14, .5), (.62, .24, 1.62), P.black, bevel=.02)
    for i, m in enumerate((P.redon, mat('off2', (.12, .07, .02), .5), mat('off3', (.02, .1, .04), .5))): cyl(.062, .04, (.62, .165, 1.78 - i * .15), m, (math.pi / 2, 0, 0))
def release():
    asset('hand_truck', (-.02, .12, 0), 0, 1.02)
    for i, k in enumerate((1.0, .92, .8)): carton((0, -.2, .05 + sum((.34, .315)[:i])), 1.57 + (.05, -.08, .1)[i], k)
    label((-.05, -.41, .24)); box((.42, .012, .02), (0, -.3, .7), P.blue, bevel=0)
def rollback():
    h, f = cabinet(.62, .45, 1.05, P.red); box((.5, .02, .4), (0, f - .005, .72), P.white, bevel=.004)
    c = Vector((0, f - .02, .72)); pts = [c + Vector((.12 * math.cos(a), 0, .12 * math.sin(a))) for a in [math.radians(x) for x in range(-40, 221, 20)]]
    for a, b in zip(pts, pts[1:]): rod(a, b, .014, P.dark)
    cyl(.045, .07, pts[-1] + Vector((-.005, 0, -.03)), P.dark, (0, .75 + math.pi, 0), 0, 24, 0); cyl(.15, .05, (0, 0, h + .025), P.dark); cyl(.12, .1, (0, 0, h + .09), P.orange, bevel=.04); cyl(.17, .24, (0, 0, h + .12), P.glass, bevel=.01)
def watch():
    pole(-.36, .15, 1.95, P.dark); asset('security_camera_01', (-.36, -.08, 1.8), 0, 1.15); h, f = cabinet(.75, .45, .8, P.green); monitor((.12, .05, 1.16), .8, .52, bars=False)
    prev = None
    for i, v in enumerate((0, .02, -.01, .03, 0, .19, .05, .01, .03, 0)):
        q = (.12 - .34 + i * .075, .012, 1.1 + v)
        if prev: rod(prev, q, .006, P.amber if i in (5, 6) else P.on)
        prev = q
def usage():
    for x, m, k in ((-.34, P.orange, 1), (.34, P.blue, 1)): asset('plastic_crate_03', (x, 0, 0), 0, 1.25); asset('plastic_crate_03', (x, 0, .34), 0, 1.25); rod((x, .02, .6), (x, .02, 1.65), .012, P.steel); box((.34, .008, .22), (x + .18, .02, 1.53), m, (0, .03, .12), .002)
    text('A', .15, (-.21, .005, 1.475), P.white, (math.pi / 2, 0, .12)); text('B', .15, (.47, .005, 1.475), P.white, (math.pi / 2, 0, .12))
def corrections():
    z = bench(1.3); asset('metal_toolbox', (-.35, .02, z), .2, .95); asset('bench_vice_01', (.38, .02, z), 0, 1.1); carton((.02, .02, z), .3, .5); box((.13, .13, .004), (.02, -.24, z + .003), P.yellow, (0, 0, .2), 0); 
    box((1.3, .03, .62), (0, .31, z + .5), P.green); 
    for i, (l, m) in enumerate(((.3, P.steel), (.36, P.steel), (.26, P.steel), (.33, P.steel), (.22, P.steel))): box((.03, .015, l), (-.48 + i * .24, .285, z + .52), m); box((.06, .02, .06), (-.48 + i * .24, .283, z + .52 + l / 2), m if i % 2 else P.red)
def records():
    for x in (-.32, .32): asset('steel_frame_shelves_02', (x, .1, 0), 0, 1)
    for i, z in enumerate((.17, .8, 1.42)):
        for j in range(12): box((.085, .27, .3 + .03 * ((i * j) % 2)), (-.53 + j * .096 + (.02 if j > 5 else 0), .06, z + .16), (P.blue, P.sea, P.green, P.orange, P.paper)[(i * 5 + j * j) % 5], bevel=.006); box((.05, .004, .08), (-.53 + j * .096 + (.02 if j > 5 else 0), -.078, z + .2), P.paper, bevel=0)
def numbers():
    y = board(1.35, .95, 1.27)
    for i, v in enumerate((.18, .3, .27, .44, .62)): box((.13, .03, v), (-.4 + i * .2, y - .016, .9 + v / 2), P.on if i == 4 else P.green, bevel=.004)
    rod((-.52, y - .01, .9), (.56, y - .01, .9), .006, P.dark); rod((-.52, y - .01, .9), (-.52, y - .01, 1.62), .006, P.dark)
def feedback():
    pole(0, .05, .95, P.dark); box((.62, .4, .5), (0, 0, 1.15), P.blue, bevel=.05); box((.42, .015, .04), (0, -.205, 1.27), P.black, bevel=.004); box((.3, .1, .2), (.02, -.17, 1.34), P.paper, (.5, 0, .04), .001); box((.24, .008, .14), (0, -.204, 1.05), P.paper, bevel=.002); asset('Megaphone_01', (0, .02, 1.4), -.6, .95)
def self_test():
    z = bench(1.35); asset('chemistry_set', (-.05, .02, z), 0, 1.15); 
def map_():
    y = board(1.5, 1.05, 1.28, face=P.paper)
    for a, b, m, r in (((-.6, .3), (-.2, .3), P.blue, .012), ((-.2, .3), (-.2, -.1), P.blue, .012), ((-.2, -.1), (.3, -.1), P.blue, .012), ((.3, -.1), (.3, .25), P.blue, .012), ((-.2, -.1), (-.2, -.35), P.orange, .012), ((-.2, -.35), (.55, -.35), P.orange, .012), ((.3, .25), (.6, .25), P.blue, .012)): rod((a[0], y - .008, 1.28 + a[1]), (b[0], y - .008, 1.28 + b[1]), r, m)
    for x, z in ((-.6, .3), (-.2, .3), (-.2, -.1), (.3, -.1), (.3, .25), (.55, -.35), (.6, .25)): cyl(.042, .02, (x, y - .012, 1.28 + z), P.white, (math.pi / 2, 0, 0)); ring(.042, .009, (x, y - .02, 1.28 + z), P.dark, (math.pi / 2, 0, 0))
    cyl(.05, .1, (-.2, y - .06, 1.5), P.red, (math.pi / 2, 0, 0), 0, 24, 0)
def safe():
    box((1.05, .8, 1.25), (0, 0, .66), P.green, bevel=.04); box((.86, .06, 1.05), (0, -.41, .66), P.sea, bevel=.03); 
    for z in (.32, 1.0): cyl(.035, .2, (-.46, -.44, z), P.steel)
    ring(.17, .018, (.05, -.52, .72), P.steel, (math.pi / 2, 0, 0)); cyl(.045, .1, (.05, -.48, .72), P.steel, (math.pi / 2, 0, 0))
    for i in range(3): a = i * 2.094 + .4; rod((.05, -.52, .72), (.05 + .17 * math.cos(a), -.52, .72 + .17 * math.sin(a)), .013, P.steel)
    cyl(.07, .05, (.05, -.46, 1.02), P.black, (math.pi / 2, 0, 0)); cyl(.05, .055, (.05, -.47, 1.02), P.brass, (math.pi / 2, 0, 0))
    for x in (-.42, .42):
        for y in (-.28, .28): cyl(.05, .05, (x, y, .025), P.black)
def gauges():
    h, f = cabinet(1.35, .35, .85, P.sea); 
    for i, x in enumerate((-.43, 0, .43)):
        cyl(.2, .1, (x, 0, 1.12), P.dark, (math.pi / 2, 0, 0), .015); cyl(.175, .104, (x, 0, 1.12), P.paper, (math.pi / 2, 0, 0), .002); cyl(.03, .1, (x, 0, .89), P.steel)
        for t in range(9): a = math.radians(-120 + t * 30); box((.008, .004, .03), (x + .145 * math.sin(a), -.054, 1.12 + .145 * math.cos(a)), P.red if t > 6 else P.black, (0, a, 0), 0)
        a = (-.9, .1, .6)[i]; rod((x, -.058, 1.12), (x + .12 * math.sin(a), -.058, 1.12 + .12 * math.cos(a)), .006, P.red); cyl(.017, .02, (x, -.06, 1.12), P.black, (math.pi / 2, 0, 0))
    rod((-.6, 0, .72), (.6, 0, .72), .012, P.brass)
def workshop():
    box((1.45, 1.05, .05), (0, 0, .025), P.yellow); box((1.33, .93, .055), (0, 0, .03), P.dark)
    for x in (-1, 1):
        for y in (-1, 1): box((.045, .045, 1.5), (x * .68, y * .48, .8), P.white)
    for y in (-1, 1): box((1.4, .045, .045), (0, y * .48, 1.55), P.white)
    for x in (-1, 1): box((.045, 1, .045), (x * .68, 0, 1.55), P.white); box((.01, .9, 1.44), (x * .68, 0, .8), P.glass, bevel=0)
    box((1.3, .01, 1.44), (0, .48, .8), P.glass, bevel=0); box((.55, .4, .5), (.24, .12, .3), P.sea); asset('drill_press_01', (.24, .14, .55), 0, .95); asset('metal_tool_chest', (-.36, .16, .05), 0, .78)
def people():
    cyl(.5, .05, (0, 0, .8), P.wood); cyl(.04, .78, (0, 0, .4), P.dark); cyl(.26, .03, (0, 0, .015), P.dark); asset('vintage_radio_transceiver', (-.02, .1, .825), 0, .85); asset('clipboard', (.14, -.24, .826), .5, .85)
    for x, y in ((-.68, .1), (.68, .05), (.12, .7)): asset('metal_stool_01', (x, y, 0), x, .68)
def fleet():
    for i, x in enumerate((-.48, 0, .48)):
        box((.45, .75, 1.85), (x, 0, .95), P.black, bevel=.012); box((.39, .02, 1.72), (x, -.375, .95), P.dark, bevel=.004)
        for j in range(13): z = .2 + j * .125; box((.36, .02, .095), (x, -.388, z), P.black, bevel=.004); cyl(.009, .012, (x - .14, -.4, z), P.amber if (i * 3 + j) % 7 == 0 else P.on, (math.pi / 2, 0, 0), 0, 12); box((.13, .006, .012), (x + .07, -.4, z), P.glow if (i + j) % 3 == 0 else P.dark, bevel=0)

MACHINES = {'bet': bet, 'prototype': prototype, 'design-system': design_system, 'decider': decider, 'first-talk': first_talk, 'queue': queue, 'sizing': sizing, 'triage': triage, 'spec': spec, 'board': board_, 'critics': critics, 'split': split, 'features': features,
 'fix-loop': fix_loop, 'foreman': foreman, 'models': models, 'lanes': lanes, 'stops': stops, 'press': press, 'tryout': tryout, 'looks': looks, 'hidden': hidden, 'lenses': lenses, 'second': second, 'against-plan': against_plan, 'findings': findings,
 'gate': gate, 'release': release, 'rollback': rollback, 'watch': watch, 'usage': usage, 'corrections': corrections, 'records': records, 'numbers': numbers, 'feedback': feedback, 'self-test': self_test,
 'map': map_, 'safe': safe, 'gauges': gauges, 'workshop': workshop, 'people': people, 'fleet': fleet}
