import sys; sys.path[:0]=['.']
import time
from build import *
def look(c,to): c.rotation_euler=(Vector(to)-c.location).to_track_quat('-Z','Y').to_euler()
def light(loc,to,sx,sy,P,col=(1,1,1)):
    l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=P;l.color=col;o=bpy.data.objects.new('l',l);bpy.context.collection.objects.link(o);o.location=loc;look(o,to);return o
def scene(R,rot,bg,cam,to,lens=100,size=(1600,2000),spp=56,name='x',world=.12):
    R.matrix_world=rot; bpy.context.view_layer.update(); z=min((o.matrix_world@v.co).z for o in R.children for v in o.data.vertices); R.matrix_world=Matrix.Translation((0,0,-z))@rot
    S=bpy.context.scene; me=bpy.data.meshes.new('f'); n=40
    prof=[(-900,0),(250,0)]+[(250+250*math.sin(a),250-250*math.cos(a)) for a in [math.pi/2*i/n for i in range(1,n+1)]]+[(500,1800)]; k=len(prof)
    me.from_pydata([(x,y,z) for x in(-1800,1800) for y,z in prof],[],[(i,i+1,i+1+k,i+k) for i in range(k-1)]); [setattr(p,'use_smooth',True) for p in me.polygons]
    f=bpy.data.objects.new('floor',me);bpy.context.collection.objects.link(f);me.materials.append(mat('floor',bg,.85,spec=.15))
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=world
    c=bpy.data.cameras.new('c');c.lens=lens;c.clip_end=5000;o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=cam;look(o,to);S.camera=o
    S.render.engine='CYCLES';C=S.cycles;C.samples=spp;C.use_denoising=True;C.use_adaptive_sampling=True;C.adaptive_threshold=.02;C.max_bounces=7;C.transparent_max_bounces=8
    S.render.resolution_x,S.render.resolution_y=size;S.view_settings.view_transform='Standard';S.render.filepath=f'./out/{name}.png'
def studio(k=1):
    a=light((-170,-70,230),(0,0,28),70,70,6.2e5*k); a.visible_glossy=False
    b=light((-170,-70,230),(0,0,28),70,70,2.2e4*k); b.visible_diffuse=False   # a faint sheen on the glass              # key: small, high left, for shape
    light((175,150,95),(0,0,30),16,200,2.6e5*k)               # long narrow strip: the line of light on the edges
    light((-60,210,190),(0,0,30),240,26,3.0e5*k)              # rim from behind
    light((0,430,420),(0,480,120),300,120,5e5*k)              # soft pool on the backdrop
    light((40,-320,120),(0,0,25),200,80,1.1e5*k)
def go(): t=time.time();bpy.ops.render.render(write_still=True);print('rendered',round(time.time()-t))
_studio=studio
def studio(k=1):
    _studio(k*(1.12 if os.environ.get('DARK') else 1))
    if os.environ.get('DARK'):      # black needs reflections, not brightness: thin strips aimed at the bevels
        for p,sx,sy,P in(((-230,-60,25),14,170,1.5e5),((-40,-150,-5+20),220,8,5e4),((-120,120,230),14,200,1.6e5)):
            l=light(p,(0,0,30),sx,sy,P); l.visible_diffuse=False
