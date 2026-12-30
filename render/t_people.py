from common import *; import people as pp; from people import *
sc=setup(32); world('kloofendal_overcast_puresky',1)
bpy.ops.mesh.primitive_plane_add(size=60)
worker('Construction_Male_01','m_walk_neutral_01',(-3,0,0),math.radians(60),walk=6.5)
worker('Construction_Male_02','m_cell_phone_talk_01',(-1.2,0,0),0,.3)
worker('Construction_Female_01','m_documents_check',(0,0,0),0,.3)
worker('Construction_Male_04','m_gestic_presentation_left_01',(1.2,0,0),0,.4)
worker('Business_Female_01','f_gestic_talk_neutral_01',(2.4,0,0),0,.4)
worker('Construction_Male_06','m_work_table',(3.6,0,0),math.radians(-40),.4)
worker('Construction_Male_01','m_work_mid',(4.8,0,0),math.radians(180),.4)
for w in ALL: print(w['clip'],len(pp._clip[w['clip']][0]),[k for k in pp._clip[w['clip']][0] if not k.startswith('pose')], tuple(round(x,2) for x in w['arm'].location))
c=bpy.data.cameras.new('c'); c.lens=50; o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=(1,-10,1.7); o.rotation_euler=(math.radians(89),0,0); sc.camera=o
sc.render.resolution_x,sc.render.resolution_y=1500,560
for i,t in enumerate((0,.3)): pose(t); print([tuple(round(x,2) for x in w['arm'].matrix_world.translation) for w in ALL]); shoot(f't{i}')
