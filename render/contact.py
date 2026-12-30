import bpy, kit, math, sys, time
from common import setup, light_studio, ortho, shoot
sc = setup(48); kit.reset(); names = list(kit.MACHINES); cols = 11
for i, n in enumerate(names):
    kit.MACHINES[n](); g = kit.take(); e = bpy.data.objects.new(n, None); sc.collection.objects.link(e)
    for o in g:
        if o.parent is None: o.parent = e
    e.location = ((i % cols) * 2.1, -(i // cols) * 0, -(i // cols) * 3.0); e.rotation_euler = (0, 0, math.radians(-20))
for r in range(4): kit.box((cols * 2.1 + 1, 3, .1), ((cols - 1) * 1.05, 0, -r * 3 - .05), kit.tex('concrete_floor_worn_001', .4)); kit.box((cols * 2.1 + 1, .1, 2.7), ((cols - 1) * 1.05, 1.5, -r * 3 + 1.4), kit.tex('painted_plaster_wall', .4))
light_studio(); ortho(((cols - 1) * 1.05, 0, -3.6), 14, cols * 2.1 + .8, 2300, 1260); shoot('contact')
