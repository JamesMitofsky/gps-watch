import os; os.environ['NS']='170'; os.environ['NM']='40'
import sys; sys.path.insert(0,'.'); from shot import *
import json,base64
from mathutils.bvhtree import BVHTree
R,M=build(); r=Matrix.Rotation(math.radians(58),4,'X')
scene(R,r,'ffffff',(0,0,400),(0,0,0),100,(512,512),128,'shadow',1.0)
W=R.matrix_world
P=[];F=[];parts=[];k=0;AV=[];AF=[]
rng=np.random.default_rng(1)
for o in R.children:
    me=o.data; me.calc_loop_triangles(); mw=np.array(W@o.matrix_parent_inverse@o.matrix_basis)
    co=np.array([v.co for v in me.vertices]); cn=np.array([c.vector for c in me.corner_normals])
    lt=np.array([t.loops for t in me.loop_triangles]); lv=np.array([l.vertex_index for l in me.loops])
    luv=np.array([d.uv for d in me.uv_layers[0].data]) if me.uv_layers else np.zeros((len(lv),2))
    key=np.c_[lv,np.round(cn*200).astype(int),np.round(luv*2000).astype(int)]; u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    v=co[lv[ix]]@mw[:3,:3].T+mw[:3,3]; n=cn[ix]@mw[:3,:3].T; f=inv[lt]
    uv=np.zeros((len(ix),2))
    if me.uv_layers: uv=np.array([d.uv for d in me.uv_layers[0].data])[ix]
    parts.append([o.name,v,n,f,uv])
    if o.name in('glass','st1','st2','st3'): continue
    AV+=v.tolist(); AF+=(f+k).tolist(); k+=len(v)
AV+=[(-300,-300,0),(300,-300,0),(300,300,0),(-300,300,0)]; AF+=[(k,k+1,k+2),(k,k+2,k+3)]
T=BVHTree.FromPolygons(AV,AF)
a=(np.arange(40)+.5)/40; ph=np.pi*(1+5**.5)*np.arange(40); D=np.c_[np.sqrt(a)*np.cos(ph),np.sqrt(a)*np.sin(ph),np.sqrt(1-a)]
out=[];blob=b''
for name,v,n,f,uv in parts:
    ao=np.ones(len(v))
    for i,(p,q) in enumerate(zip(v,n)):
        q=q/max(np.linalg.norm(q),1e-9); t=np.cross(q,(1,0,0) if abs(q[0])<.8 else (0,1,0)); t/=np.linalg.norm(t); b=np.cross(q,t); s=0
        o=Vector(p+q*.03)
        for d in D:
            h=T.ray_cast(o,Vector(d[0]*t+d[1]*b+d[2]*q),60)
            if h[0] is not None: s+=1-min(h[3]/60,1)**.8
        ao[i]=1-s/40
    qv=np.round((v+[0,0,-32])*400).astype('<i2'); assert np.abs((v-[0,0,32])*400).max()<32767
    qn=np.round(np.c_[n,ao]*127).astype('i1'); qu=uv.astype('<f4'); qi=f.astype('<u4').ravel()
    e=dict(name=name,nv=len(v),ni=len(qi)); 
    for kk,b in(('p',qv.tobytes()),('n',qn.tobytes()),('u',qu.tobytes() if name in('under','strap_short','strap_long') else b''),('i',qi.tobytes())):
        blob+=b'\0'*(-len(blob)%4); e[kk]=len(blob); blob+=b
    out.append(e); print(name,len(v),len(f),ao.min().round(2),ao.max().round(2))
os.makedirs('site',exist_ok=True)
import gzip
z=gzip.compress(blob,9); print(len(blob),len(z))
open('site/watch.js','w').write('export const parts='+json.dumps(out)+';\nexport const mesh="'+base64.b64encode(blob).decode()+'";\n')
# soft shadow under the watch: the floor as light sees it, with the watch hidden from the camera
for o in R.children:o.visible_camera=False
c=bpy.context.scene.camera.data; c.type='ORTHO'; c.ortho_scale=220
bpy.context.scene.view_settings.view_transform='Raw'
light((-150,-120,260),(0,0,22),260,260,3e5); light((60,140,300),(0,0,0),300,300,2e5); go()
