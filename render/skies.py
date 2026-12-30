from common import *
import sys
sc=setup(1); sc.render.resolution_x,sc.render.resolution_y=480,200
c=bpy.data.cameras.new('c'); c.lens=35; c.shift_y=.17; o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.rotation_euler=(math.radians(90),0,0); sc.camera=o
for h in ('industrial_sunset_puresky','kloppenheim_06_puresky','wasteland_clouds_puresky','rustig_koppie_puresky','kloofendal_overcast_puresky'):
    world(h,.7); n=sc.world.node_tree; m=n.nodes.new('ShaderNodeMapping'); t=n.nodes.new('ShaderNodeTexCoord'); n.links.new(t.outputs['Generated'],m.inputs[0]); n.links.new(m.outputs[0],next(x for x in n.nodes if x.type=='TEX_ENVIRONMENT').inputs[0])
    for a in range(0,360,45): m.inputs['Rotation'].default_value[2]=math.radians(a); shoot(f'sky-{h[:6]}-{a}')
