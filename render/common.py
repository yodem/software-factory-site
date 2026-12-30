import bpy, math, pathlib, platform, time
from mathutils import Vector
R = pathlib.Path(__file__).parent; (R / 'out').mkdir(exist_ok=True)
def setup(samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences; kind = 'METAL' if platform.system() == 'Darwin' else 'OPTIX'; p.compute_device_type = kind; p.get_devices()
    for d in p.devices: d.use = d.type == kind
    sc.cycles.device = 'GPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.max_bounces = 7; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.render.use_persistent_data = True; return sc
def world(hdr, k):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n = w.node_tree; e = n.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(str(R / 'assets' / f'{hdr}.hdr')); n.links.new(e.outputs[0], n.nodes['Background'].inputs[0]); n.nodes['Background'].inputs[1].default_value = k
def area(loc, at, size, power, col=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = col; o = bpy.data.objects.new('a', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def light_studio(): world('studio_small_08', .75); area((-6, -14, 10), (10, 0, -3), (14, 10), 5200, (1, .93, .84))
def ortho(at, pitch, scale, w, h, yaw=0):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = scale; c.clip_end = 400; o = bpy.data.objects.new('c', c); sc = bpy.context.scene; sc.collection.objects.link(o); a, y = math.radians(pitch), math.radians(yaw); d = Vector((math.sin(y) * math.cos(a), -math.cos(y) * math.cos(a), math.sin(a)))
    o.location = Vector(at) + d * 60; o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = w, h; return o
def shoot(name, pct=100):
    sc = bpy.context.scene; sc.render.resolution_percentage = pct; sc.render.filepath = str(R / 'out' / f'{name}.png'); t = time.time(); bpy.ops.render.render(write_still=True); print(f'RENDER {name} {time.time() - t:.0f}s', flush=True)
