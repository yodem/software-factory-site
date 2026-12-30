"""Workers with recorded movement. worker(...) puts one in the scene; pose(t) moves all of them to t (0..1 of the loop).
A walker covers `walk` metres per loop along its heading (0 = towards -Y, the camera) and starts again out of sight; with `back` it turns and returns.
Everyone else plays a piece of a clip there and back, at the speed it was recorded."""
import bpy, math, pathlib
from mathutils import Vector, Quaternion
A = pathlib.Path(__file__).parent / 'assets'; FPS = 30; LOOP = 5.0; PACE = 1.0; MAPS = 0  # MAPS: the largest map to load, 0 for full size; PACE: how fast people on the spot move, 1 = as recorded
_av, _clip, ALL = {}, {}, []
def reset(): _av.clear(); _clip.clear(); ALL.clear()
def _import(path):
    old = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=str(path)); return [o for o in bpy.data.objects if o not in old]
def clip(name):
    if name in _clip: return _clip[name]
    new = _import(A / 'clips' / f'{name}.fbx'); arm = next(o for o in new if o.type == 'ARMATURE'); act = arm.animation_data.action
    cur = {}
    for l in act.layers:
        for s in l.strips:
            for cb in s.channelbags:
                if cb.slot != arm.animation_data.action_slot: continue
                for f in cb.fcurves: cur.setdefault(f.data_path, {})[f.array_index] = f
    rest = {b.name: ((b.parent.matrix_local.inverted() @ b.matrix_local) if b.parent else b.matrix_local).to_quaternion() for b in arm.data.bones}
    act.use_fake_user = True
    for o in new: bpy.data.objects.remove(o, do_unlink=True)
    _clip[name] = (cur, act.frame_range[0], act.frame_range[1], rest); return _clip[name]
def _look(me, d):
    """Cloth, skin and hard hats from the original full-size maps: the specular map drives how rough each spot is, skin lets a little light through."""
    for m in me.materials:
        nt = m.node_tree; L = nt.links; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); part = m.name.split('_')[1].split('.')[0]; spec = None
        for n in list(nt.nodes):
            if n.type != 'TEX_IMAGE' or not n.image: continue
            f = d / (pathlib.Path(n.image.filepath).stem + '.png')
            if not f.exists(): nt.nodes.remove(n); continue
            data = 'color' not in f.name; n.image = bpy.data.images.load(str(f), check_existing=True); n.interpolation = 'Cubic' if part == 'head' else 'Linear'
            if data: n.image.colorspace_settings.name = 'Non-Color'
            if MAPS and n.image.size[0] > MAPS: n.image.scale(MAPS, max(1, n.image.size[1] * MAPS // n.image.size[0]))
            if 'specular' in f.name: spec = n
        for l in list(L):
            if l.to_socket == b.inputs['Specular IOR Level']: L.remove(l)
        lo, hi = {'head': (.62, .38), 'helmet': (.34, .22), 'tools': (.75, .4), 'opacity': (.6, .45)}.get(part, (.92, .6))
        if spec: r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Max'].default_value = .5; r.inputs['To Min'].default_value = lo; r.inputs['To Max'].default_value = hi; L.new(spec.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Roughness'])
        else: b.inputs['Roughness'].default_value = lo
        b.inputs['Metallic'].default_value = 0; b.inputs['Specular IOR Level'].default_value = .45
        for n in nt.nodes:
            if n.type == 'NORMAL_MAP': n.inputs['Strength'].default_value = 1.5 if part == 'body' else 1.1
        if part == 'head': b.subsurface_method = 'RANDOM_WALK_SKIN'; b.inputs['Subsurface Weight'].default_value = .22; b.inputs['Subsurface Radius'].default_value = (1, .35, .2); b.inputs['Subsurface Scale'].default_value = .012
        if part == 'body': b.inputs['Sheen Weight'].default_value = .18; b.inputs['Sheen Roughness'].default_value = .45
        if part == 'helmet': b.inputs['Coat Weight'].default_value = .4; b.inputs['Coat Roughness'].default_value = .12
def finer(w):
    """Rounds the outlines of one worker. For close views only."""
    for m in w['meshes']:
        for p in m.data.polygons: p.use_smooth = True
        k = m.modifiers.new('fine', 'SUBSURF'); k.levels = k.render_levels = 1; k.boundary_smooth = 'PRESERVE_CORNERS'
def _prop(kind):
    import kit
    n = len(kit.OUT); o = kit.box((.075, .014, .15), (0, 0, 0), kit.P.black) if kind == 'phone' else kit.box((.21, .008, .29), (0, 0, 0), kit.P.paper, bevel=0); del kit.OUT[n:]; o.rotation_mode = 'QUATERNION'; return (kind, o)
def _hold(w):
    kind, o = w['prop']; arm = w['arm']; at = lambda n: arm.matrix_world @ arm.pose.bones[n].tail
    names = [b.name for b in arm.pose.bones]; R = [n for n in names if n.endswith('R Hand')][0]; L = [n for n in names if n.endswith('L Hand')][0]; H = [n for n in names if n.endswith('Head')][0]
    head = at(H)
    if kind == 'phone': hand = max((at(R), at(L)), key=lambda p: p.z); o.location = hand.lerp(head, .18); o.rotation_quaternion = (head - hand).to_track_quat('X', 'Z')
    else: mid = (at(R) + at(L)) / 2 + Vector((0, 0, .06)); o.location = mid; o.rotation_quaternion = (head - mid).to_track_quat('-Y', 'Z')
def worker(av, clp, loc, heading=0, start=0, walk=0, phase=0, size=1, unit=None, prop=None, back=False):
    if av not in _av:
        new = _import(A / 'people' / av / f'{av}.fbx'); arm = next(o for o in new if o.type == 'ARMATURE'); ms = [o for o in new if o.type == 'MESH']
        arm.animation_data_clear()
        for m in ms: _look(m.data, A / 'people' / av)
        for o in new:
            if o is not arm and o not in ms: bpy.data.objects.remove(o, do_unlink=True)
        _av[av] = (arm, ms)
    else:
        a0, m0 = _av[av]; arm = a0.copy(); bpy.context.scene.collection.objects.link(arm); ms = []
        for m in m0:
            c = m.copy(); c.parent = arm; c.matrix_parent_inverse = m.matrix_parent_inverse.copy(); bpy.context.scene.collection.objects.link(c); ms.append(c)
            for k in c.modifiers:
                if k.type == 'ARMATURE': k.object = arm
    e = bpy.data.objects.new('worker', None); bpy.context.scene.collection.objects.link(e); arm.parent = e; arm.matrix_parent_inverse.identity()
    e.location = loc; e.rotation_euler = (0, 0, heading); e.scale = (size,) * 3
    clip(clp); phase = phase or (0 if walk else len(ALL) * .37 % 1); w = dict(back=back, e=e, arm=arm, clip=clp, loc=Vector(loc), head=heading, start=start, walk=walk, phase=phase, meshes=ms, unit=unit, prop=prop and _prop(prop)); ALL.append(w); return w
def there_and_back(u, e=.06):
    x = 2 * u if u < .5 else 2 - 2 * u
    return (x * x / (2 * e) if x < e else 1 - e - (1 - x) ** 2 / (2 * e) if x > 1 - e else x - e / 2) / (1 - e)
def pose(t, only=None):
    for w in ALL:
        if only is not None and w not in only: continue
        cur, f0, f1, rest = _clip[w['clip']]; n = f1 - f0
        if w['walk']:
            u = (t + w['phase']) % 1; d = Vector((math.sin(w['head']), -math.cos(w['head']), 0)); ease = lambda k: k * k * (3 - 2 * k)
            steps = round(w['walk'] / (1.33 * n / FPS)); f = f0 + (u * steps % 1) * n
            if w['back']:
                far, turn = min(u / .48, 1) if u < .5 else 1 - min((u - .5) / .48, 1), ease(max(0, u - .48) / .02) if u < .5 else 1 + ease(max(0, u - .98) / .02)
                w['e'].location = w['loc'] + d * w['walk'] / 2 * far; w['e'].rotation_euler[2] = w['head'] + math.pi * turn
            else: w['e'].location = w['loc'] + d * w['walk'] * u
        else:
            long = LOOP * FPS * PACE / 2; reps = math.ceil(long / (n * .98)); span = long / reps; f = f0 + w['start'] * (n - span) + span * there_and_back((t + w['phase']) * reps % 1)
        for path, axes in cur.items():
            if path.startswith('pose'):
                bn = path.split('"')[1]; pb = w['arm'].pose.bones.get(bn)
                if not pb: continue
                tgt, at = pb, path.rsplit('.', 1)[1]
                if at == 'rotation_quaternion': pb.rotation_mode = 'QUATERNION'
                if at != 'rotation_quaternion': continue
                q = Quaternion([axes[i].evaluate(f) for i in range(4)]); b = pb.bone; own = ((b.parent.matrix_local.inverted() @ b.matrix_local) if b.parent else b.matrix_local).to_quaternion()
                pb.rotation_quaternion = own.inverted() @ rest[bn] @ q; continue
            else:
                tgt, at = w['arm'], path
                if at == 'scale': continue
            v = getattr(tgt, at)
            for i, fc in axes.items(): v[i] = fc.evaluate(f)
        w['arm'].scale = (.01,) * 3
    bpy.context.view_layer.update()
    for w in ALL:
        if w['prop'] and (only is None or w in only): _hold(w)
