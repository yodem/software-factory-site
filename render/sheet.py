import bpy, pathlib, math, json, time
from mathutils import Vector
R=pathlib.Path(__file__).parent; A=R/'assets'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'
p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='METAL'; p.get_devices()
for d in p.devices: d.use=(d.type=='METAL')
print([(d.name,d.type) for d in p.devices]); sc.cycles.device='GPU'; sc.cycles.samples=32; sc.cycles.use_denoising=True
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; e=w.node_tree.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(str(A/'studio_small_08.hdr')); w.node_tree.links.new(e.outputs[0],w.node_tree.nodes['Background'].inputs[0])
names=sorted(x.name for x in A.iterdir() if (x/f'{x.name}.gltf').exists()); dims={}
cols=9
for i,n in enumerate(names):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(A/n/f'{n}.gltf')); new=[o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    pts=[o.matrix_world@Vector(c) for o in new if o.type=='MESH' for c in o.bound_box]
    lo=Vector(map(min,zip(*pts))); hi=Vector(map(max,zip(*pts))); d=hi-lo; dims[n]=[round(x,2) for x in d]+[len([o for o in new if o.type=='MESH'])]
    k=1.5/max(d); root=bpy.data.objects.new('r'+n,None); sc.collection.objects.link(root)
    for o in new:
        if o.parent is None: o.parent=root
    root.scale=(k,)*3; c=(lo+hi)/2; root.location=Vector(((i%cols)*2,-(i//cols)*2.2,0))-Vector((c.x,c.y,lo.z))*k
    t=bpy.data.curves.new('t','FONT'); t.body=n[:24]; t.size=.17; o=bpy.data.objects.new('t',t); o.location=((i%cols)*2-.9,-(i//cols)*2.2-1.0,.02); sc.collection.objects.link(o)
json.dump(dims,open(R/'dims.json','w'),indent=0)
rows=math.ceil(len(names)/cols); cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=cols*2+1; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
cx,cy=(cols-1),-(rows-1)*1.1; co.rotation_euler=(math.radians(48),0,0); co.location=(cx,cy-20*math.sin(math.radians(48)),20*math.cos(math.radians(48)))
sc.render.resolution_x=1900; sc.render.resolution_y=1250; sc.render.filepath=str(R/'out/sheet.png'); t0=time.time(); bpy.ops.render.render(write_still=True); print('render',time.time()-t0)
for n,d in dims.items(): print(n,d)
