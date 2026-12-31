import sys
import cadquery as cq, numpy as np, trimesh, sym, math
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.TopLoc import TopLoc_Location
from OCP.BRep import BRep_Tool
from OCP.GeomLProp import GeomLProp_SLProps
from OCP.TopAbs import TopAbs_REVERSED
from OCP.BRepFilletAPI import BRepFilletAPI_MakeChamfer
# X right, Y toward 12 o'clock, Z toward the viewer; front of the case is Z=0. Same outer size, screen and bars as the engineering model.
W,H,D,BT=32,34.65,3.3,.4; O=18.675; hy=H/2; T=hy+4.5
V=sys.argv[1]
def box(w,h,z0,z1,r,cy=0): return cq.Workplane('XY',origin=(0,cy,z0)).rect(w,h).extrude(z1-z0).edges('|Z').fillet(r)
if V=='taper':
    # seen from the front: case and lugs are one outline, the lugs narrowing toward their tips
    q=(cq.Workplane('XY',origin=(0,0,-4)).moveTo(16,0).lineTo(16,hy-5).threePointArc((15.78,hy-.1),(14.75,T)).lineTo(11.1,T).lineTo(11.1,hy).lineTo(0,hy)
       .lineTo(0,0).close().extrude(5))
    half=q.union(q.mirror('YZ')); plan=half.union(half.mirror('XZ')).clean()
    v=lambda x,y:[e for e in plan.edges('|Z').vals() if abs(abs(e.Center().x)-x)<.03 and abs(abs(e.Center().y)-y)<.03]
    plan=cq.Workplane(obj=plan.val().fillet(.9,v(11.1,hy)))
    plan=cq.Workplane(obj=plan.val().fillet(.7,v(11.1,T))); plan=cq.Workplane(obj=plan.val().fillet(1.3,v(14.75,T)))
    # seen from the side: flat front that falls away along the lugs
    y0=hy-1; dz=2.35; R=((T-y0)**2+dz**2)/(2*dz); a=math.asin((T-y0)/R)/2
    mid=(y0+R*math.sin(a),-R*(1-math.cos(a)))
    s=(cq.Workplane('YZ',origin=(-20,0,0)).moveTo(0,0).lineTo(y0,0).threePointArc(mid,(T,-dz)).lineTo(T,-3.7).lineTo(hy+.1,-3.7).lineTo(hy+.1,-D).lineTo(0,-D).close().extrude(40))
    body=plan.intersect(s.union(s.mirror('XZ'))).clean(); print('valid',body.val().isValid())
    gw,gt,gb=30.1,16.4,-16.35; gh=gt-gb; gy=(gt+gb)/2
    body=body.cut(box(gw,gh,-1.0,1,1.0,gy))
    for sy in(1,-1): body=body.cut(cq.Workplane('YZ',origin=(-12.9,sy*(hy+2.6),-2.05)).circle(.45).extrude(25.8))
    # crisp bevel round the whole front outline
    top=[f for f in body.faces().vals() if f.normalAt().z>.3 and f.Center().z>-2.6]
    ed=[]
    for f in top:
        for e in f.outerWire().Edges():
            c=e.Center()
            if e.geomType()=='LINE' and abs(c.x)<15.5 and abs(abs(c.y)-y0)<.05 : continue
            if any(e.isSame(x) for x in ed): continue
            ed.append(e)
    print('bevel edges',len(ed),[ (e.geomType(),round(e.Center().x,1),round(e.Center().y,1)) for e in ed][:40])
    edge=None
    for c in(.42,.36,.3):
        try:
            m=BRepFilletAPI_MakeChamfer(body.val().wrapped)
            for e in ed: m.Add(c,e.wrapped)
            m.Build(); assert m.IsDone(); edge=[]
            for e in ed: edge+=[cq.Shape.cast(x) for x in m.Generated(e.wrapped)]
            body=cq.Workplane(obj=cq.Shape.cast(m.Shape())); print('bevel',c,len(edge),body.val().isValid()); break
        except Exception as x: print('bevel fail',c,x)
else:
    # the engineering model's own shape, with bevels in place of round edges
    from cadquery.selectors import NearestToPointSelector as NP
    gw,gt,gb=29.7,16.325,-13.175; gh=gt-gb; gy=(gt+gb)/2
    def cham(shape,ed,c):
        m=BRepFilletAPI_MakeChamfer(shape.wrapped)
        for e in ed: m.Add(c,e.wrapped)
        m.Build(); assert m.IsDone(); g=[]
        for e in ed: g+=[cq.Shape.cast(x) for x in m.Generated(e.wrapped)]
        return cq.Shape.cast(m.Shape()),g
    core=box(W,H,-D,0,2.0); sh,_=cham(core.val(),core.faces('>Z').edges().vals(),.45); body=cq.Workplane(obj=sh)
    for sx in(1,-1):
      for sy in(1,-1):
        pts=[(-.5,hy-2.4),(-.5,hy+1.2),(-1.2,hy+4.5),(-3.7,hy+4.5),(-3.7,hy+.1),(-3.3,hy+.1),(-3.3,hy-2.4)]
        w=cq.Workplane('YZ',origin=(11.1 if sx>0 else -16,0,0)).polyline([(sy*y,z) for z,y in pts]).close().extrude(4.9)
        for p,r in(((sy*(hy+4.5),-1.2),1.3),((sy*(hy+4.5),-3.7),.8),((sy*(hy+1.2),-.5),2)): w=w.edges(NP((sx*13.55,*p))).fillet(r)
        side=[e for e in w.edges().vals() if abs(abs(e.Center().x)-13.55)>2 and abs(e.Center().y)>hy-2.3 and e.Center().z>-3.2]
        sh,_=cham(w.val(),side,.32); body=body.union(cq.Workplane(obj=sh))
    body=body.cut(box(gw,gh,-1.0,1,.45,gy))
    for sy in(1,-1): body=body.cut(cq.Workplane('YZ',origin=(-12.9,sy*(hy+2.6),-2.05)).circle(.45).extrude(25.8))
    # bevel faces are the slanted narrow ones: found by their tilt
    edge=[]
    for f in body.val().Faces():
        n=f.normalAt(); b=f.BoundingBox(); 
        if .2<abs(n.z)<.95 and (abs(n.x)>.3 or (abs(n.y)>.3 and b.zmax>-.01)) and f.Area()<16: edge.append(f)
        elif abs(n.x)>.3 and abs(n.y)>.3 and abs(n.z)<.3 and abs(f.Center().y)>hy+4: edge.append(f)
    print('orig valid',body.val().isValid(),'bevels',len(edge))
glass=box(gw-.08,gh-.08,-.45,-.02,(.96 if V=='taper' else .41),gy).faces('>Z').edges().chamfer(.16)
under=cq.Workplane('XY',origin=(0,gy,-1)).rect(gw-.1,gh-.1).extrude(.5)
back=box(W-.05,H,-D-BT,-D-.03,2.0).faces('<Z').edges().chamfer(.12)
cont=cq.Workplane('XY',origin=(0,0,-D-BT-.03)).pushPoints([(-11.7,8.8-O),(-11.7,6.6-O),(-13.9,6.6-O),(-13.9,8.8-O)]).circle(.85).extrude(.1)
bars=None
for sy in(1,-1):
    b=cq.Workplane('YZ',origin=(-12.8,sy*(hy+2.6),-2.05)).circle(.5).extrude(25.6); bars=b if bars is None else bars.union(b)
def mesh(faces,shape,tol=.006,ang=.09):
    BRepMesh_IncrementalMesh(shape.wrapped,tol,False,ang,True); V,N,F=[],[],[];k=0
    for f in faces:
        L=TopLoc_Location();t=BRep_Tool.Triangulation_s(f.wrapped,L);g=BRep_Tool.Surface_s(f.wrapped);rev=f.wrapped.Orientation()==TopAbs_REVERSED;tr=L.Transformation()
        for i in range(1,t.NbNodes()+1):
            p=t.Node(i).Transformed(tr);uv=t.UVNode(i);V.append((p.X(),p.Y(),p.Z()));q=GeomLProp_SLProps(g,uv.X(),uv.Y(),1,1e-7)
            n=q.Normal() if q.IsNormalDefined() else None; n=(0,0,0) if n is None else (n.X(),n.Y(),n.Z()); N.append(tuple(-c for c in n) if rev else n)
        for i in range(1,t.NbTriangles()+1):
            x=t.Triangle(i).Get();x=tuple(c-1+k for c in x);F.append(x[::-1] if rev else x)
        k+=t.NbNodes()
    return np.array(V),np.array(N),np.array(F)
out={}
def put(n,m):
    for a,c in enumerate('vnf'): out[f'{n}_{c}']=m[a]
    print(n,len(m[2]),m[0].min(0).round(2),m[0].max(0).round(2))
sh=body.val(); E=[f for f in sh.Faces() if any(f.isSame(x) for x in edge)]; B=[f for f in sh.Faces() if not any(f.isSame(x) for x in edge)]
put('case',mesh(B,sh)); put('edge',mesh(E,sh))
for n,w in dict(glass=glass,back=back,under=under).items(): put(n,mesh(w.val().Faces(),w.val()))
for n,w in dict(contacts=cont,bars=bars).items():
    c=w.val() if len(w.vals())==1 else cq.Compound.makeCompound(w.vals()); put(n,mesh(c.Faces(),c,.02,.2))
m=trimesh.creation.extrude_polygon(sym.poly(13.5).simplify(.004),.05); v=m.vertices.copy(); v[:,0]*=-1; v[:,2]=-D-BT-.02+v[:,2]; v[:,1]+=1.5
v=v[m.faces[:,::-1]].reshape(-1,3); f=np.arange(len(v)).reshape(-1,3); nn=np.cross(v[1::3]-v[::3],v[2::3]-v[::3]); nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-12
put('symbol',(v,np.repeat(nn,3,0),f))
np.savez(f'cad_{V}.npz',**out)
