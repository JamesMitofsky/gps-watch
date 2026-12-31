import bpy, numpy as np, os, sys, math
from mathutils import Matrix, Vector
from scipy.interpolate import CubicSpline
HERE='./'
def lin(h): return tuple((c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4) for c in [int(h[i:i+2],16)/255 for i in(0,2,4)])
def mat(name,hexc,rough,metal=0,coat=0,coatr=.1,sheen=0,spec=.5):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; I=b.inputs
    for k,v in {'Base Color':(*lin(hexc),1),'Roughness':rough,'Metallic':metal,'Coat Weight':coat,'Coat Roughness':coatr,'Sheen Weight':sheen,'Sheen Roughness':.35,'Specular IOR Level':spec}.items(): I[k].default_value=v
    return m
def setcol(m,h):
    n=m.node_tree.nodes; (n['tint'].inputs[7] if 'tint' in n else n['Principled BSDF'].inputs['Base Color']).default_value=(*lin(h),1)
def fabric():
    m=mat('fabric','ffffff',.92,sheen=.25,spec=.12); t=m.node_tree; n=t.nodes; l=t.links; b=n['Principled BSDF']
    c=n.new('ShaderNodeTexImage'); c.image=bpy.data.images.load(HERE+'weave_c.png'); h=n.new('ShaderNodeTexImage'); h.image=bpy.data.images.load(HERE+'weave_h.png'); h.image.colorspace_settings.name='Non-Color'
    x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.name='tint'; x.inputs[0].default_value=1
    l.new(c.outputs[0],x.inputs[6]); l.new(x.outputs[2],b.inputs['Base Color'])
    u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.8; u.inputs['Distance'].default_value=.16; l.new(h.outputs[0],u.inputs['Height']); l.new(u.outputs[0],b.inputs['Normal']); return m
def grain(m,s=.12):      # fine bead-blasted surface
    t=m.node_tree;n=t.nodes;q=n.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=9;q.inputs['Detail'].default_value=2;g=n.new('ShaderNodeTexCoord');u=n.new('ShaderNodeBump');u.inputs['Strength'].default_value=s;u.inputs['Distance'].default_value=.02
    t.links.new(g.outputs['Object'],q.inputs['Vector']);t.links.new(q.outputs['Fac'],u.inputs['Height']);t.links.new(u.outputs[0],n['Principled BSDF'].inputs['Normal'])
def obj(name,V,F,N=None,m=None,UV=None,LUV=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],[tuple(int(i) for i in f) for f in F])
    for p in me.polygons:p.use_smooth=True
    if UV is not None or LUV is not None:
        u=me.uv_layers.new()
        for i,l in enumerate(me.loops):u.data[i].uv=UV[l.vertex_index] if LUV is None else LUV[i]
    if N is not None: me.normals_split_custom_set_from_vertices([tuple(n) for n in N])
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); me.materials.append(m); return o
BY,BZ=19.925,-2.05
def spline(P):
    P=np.array(P,float); t=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T)**.5)]; q=CubicSpline(t,P)(np.linspace(0,t[-1],6000)); return q,np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]
RIGHT=[(BY-1.05,BZ),(BY+.6,BZ-.12),(24.8,-5.0),(28.6,-11.5),(29.6,-20),(27,-30),(20.5,-38.2),(11,-43),(0,-44.6)]
smooth=lambda a,b,x:(lambda t:t*t*t*(t*(6*t-15)+10))(np.clip((x-a)/(b-a),0,1))
def side(sgn,ext,off):
    q,s=spline([(sgn*y,z) for y,z in RIGHT]+[(-sgn*y,z) for y,z in RIGHT[::-1][1:1+ext]]); t=np.gradient(q,axis=0); t/=np.hypot(*t.T)[:,None]
    q=q+np.c_[t[:,1],-t[:,0]]*(-sgn)*off(s)[:,None]; return q,np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]
R0,HM=1.2,.62          # half thickness: doubled round the bar, then a single layer
TILE=5.6               # mm covered by one 8-yarn tile
def strap(sgn,q,s,L,name,m):
    ns=int(os.environ.get('NS',420)); M=int(os.environ.get('NM',72))
    a=np.r_[-R0*np.cos(np.linspace(0.02,np.pi/2,14))[:-1],np.linspace(0,L-3.2,ns),L-3.2+3.2*np.sin(np.linspace(0,np.pi/2,34))[1:]]
    i_=lambda x:np.array([np.interp(x,s,q[:,0]),np.interp(x,s,q[:,1])])
    def fr(x):
        x0=max(x,0); t=i_(min(x0+.05,s[-1]))-i_(max(x0-.05,0)); t/=np.hypot(*t); p=i_(x0)+(t*x if x<0 else 0); return p,t,np.array([t[1],-t[0]])*(-sgn)   # last is outward
    def dims(x):
        h=R0+(HM-R0)*smooth(3.2,8.6,x); w=10.8+(9.3-10.8)*smooth(4,46,x)
        if x<0:h=math.sqrt(max(R0*R0-x*x,1e-5))
        if x>L-3.2:w=w-3.2+3.2*math.sqrt(max(1-((x-L+3.2)/3.2)**2,0))
        if x>L-.5:h*=math.sqrt(max(1-((x-L+.5)/.5)**2,.002))
        return w,h
    V=[];U=[]
    for x in a:
        p,t,n=fr(x); w,h=dims(x); rc=min(.6,h*.97); S=[]
        for cx,cz,a0 in((-1,-1,180),(1,-1,270),(1,1,0),(-1,1,90)):
            for j in range(M//4): g=math.radians(a0+90*j/(M//4-1)); S.append((cx*(w-rc)+rc*math.cos(g),cz*(h-rc)+rc*math.sin(g)))
        S=np.array(S); k=np.argmax(S[:,1]>0) 
        S=np.vstack([S,S[:1]]); d=np.r_[0,np.cumsum(np.hypot(*np.diff(S,axis=0).T))]; mid=d[2*(M//4)-1]+ (d[3*(M//4)]-d[2*(M//4)-1])/2
        top=(S[:M,1]>h*.999); 
        for (u,v) in S[:M]: V.append((u,*(p+n*v)))
        U.append((d-d[(top.nonzero()[0])].mean())/TILE)
    F=[];LU=[]
    for i in range(len(a)-1):
        for j in range(M):
            f=[i*M+j,i*M+(j+1)%M,(i+1)*M+(j+1)%M,(i+1)*M+j]; l=[(U[i][j],a[i]/TILE),(U[i][j+1],a[i]/TILE),(U[i+1][j+1],a[i+1]/TILE),(U[i+1][j],a[i+1]/TILE)]
            F.append(f);LU+=l
    for i,o_ in((0,-1),(len(a)-1,1)):
        r=[i*M+j for j in range(M)]; F.append(r if o_>0 else r[::-1]); LU+=[(0,0)]*M
    # outward winding
    v=np.array(V); f=F[len(F)//2]; nn=np.cross(v[f[1]]-v[f[0]],v[f[2]]-v[f[1]]); c=v[[len(a)//2*M+j for j in range(M)]].mean(0)
    if np.dot(nn,v[f[0]]-v[(len(F)//2)//M*M:(len(F)//2)//M*M+M].mean(0))<0:
        i=0;N=[]
        for f in F: N+=LU[i:i+len(f)][::-1]; i+=len(f)
        F=[f[::-1] for f in F]; LU=N
    o=obj(name,V,F,m=m,LUV=LU); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50)); o.select_set(False)
    return o,fr,dims
def stitches(fr,dims,x,name,m,inset=1.5):
    p,t,n=fr(x); w,h=dims(x); V=[];F=[]; pitch=1.55; L=1.1; r=.17; c=int((2*(w-inset))//pitch); A,B=14,8
    for k in range(c+1):
        cx=(k-c/2)*pitch
        if abs(cx)+L/2>w-.8: continue
        b=len(V)
        for i in range(A+1):
            g=math.pi*i/A; ax=-math.cos(g)*L/2; rr=r*math.sin(g)**.45 if 0<i<A else .001; dip=-.16*(abs(ax)/(L/2))**4
            for j in range(B): y=math.cos(2*math.pi*j/B)*rr; z=math.sin(2*math.pi*j/B)*rr+dip+h+.03; yz=p+t*(y+ax*.12)+n*z; V.append((cx+ax,yz[0],yz[1]))
        for i in range(A):
            for j in range(B): F.append((b+i*B+j,b+i*B+(j+1)%B,b+(i+1)*B+(j+1)%B,b+(i+1)*B+j))
    o=obj(name,V,F,m=m); import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def screen_glass():      # clear sheet: you see through it, plus a sharp reflection
    m=bpy.data.materials.new('clear'); m.use_nodes=True; t=m.node_tree; n=t.nodes; n.clear(); o=n.new('ShaderNodeOutputMaterial'); a=n.new('ShaderNodeBsdfTransparent'); g=n.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.04; f=n.new('ShaderNodeFresnel'); f.inputs[0].default_value=1.38; x=n.new('ShaderNodeMixShader')
    t.links.new(f.outputs[0],x.inputs[0]);t.links.new(a.outputs[0],x.inputs[1]);t.links.new(g.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],o.inputs[0]); return m
def build(V='orig',case='f1f0ec',band='f3f0e8'):
    bpy.ops.wm.read_factory_settings(use_empty=True); d=np.load(HERE+f'cad_{V}.npz')
    M=dict(case=mat('case',case,.42,spec=.45),edge=mat('edge',case,.12,coat=1,coatr=.04,spec=.7),fabric=fabric(),stitch=mat('stitch',band,.8,sheen=.2,spec=.15),back=mat('back','141619',.45),gold=mat('gold','ecc478',.36,1),steel=mat('steel','c6c8cc',.22,1),screen=mat('screen','ffffff',.7,spec=.1),clear=screen_glass())
    grain(M['case']); setcol(M['fabric'],band)
    nt=M['screen'].node_tree; im=nt.nodes.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(HERE+f'site/face.png'); nt.links.new(im.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
    for n,m in dict(case='case',edge='edge',glass='clear',under='screen',back='back',contacts='gold',bars='steel',symbol='gold').items():
        v=d[n+'_v'];UV=None
        if n=='under': lo,hi=v.min(0),v.max(0); UV=(v[:,:2]-lo[:2])/(hi-lo)[:2]
        obj(n,v,d[n+'_f'],d[n+'_n'],M[m],UV)
    qa,sa=side(1,3,lambda s:s*0); qb,sb=side(-1,5,lambda s:1.27*smooth(6,46,s)); LB=sb[-1]-19
    A,fa,da=strap(1,qa,sa,sa[-1]-1,'strap_short',M['fabric']); B,fb,db=strap(-1,qb,sb,LB,'strap_long',M['fabric'])
    stitches(fa,da,8.2,'st1',M['stitch']); stitches(fb,db,8.2,'st2',M['stitch']); stitches(fb,db,LB-3.6,'st3',M['stitch'])
    R=bpy.data.objects.new('watch',None); bpy.context.collection.objects.link(R)
    for o in list(bpy.data.objects):
        if o is not R:o.parent=R
    return R,M
