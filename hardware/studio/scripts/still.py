from shot import *
which,f,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); V=sys.argv[4] if len(sys.argv)>4 else 'orig'; case=sys.argv[5] if len(sys.argv)>5 else 'f1f0ec'; band=sys.argv[6] if len(sys.argv)>6 else 'f3f0e8'; name=sys.argv[7] if len(sys.argv)>7 else which
R,M=build(V,case,band); r=lambda a,x:Matrix.Rotation(math.radians(a),4,'Z')@Matrix.Rotation(math.radians(x),4,'X'); BG='7e807d'
sz=lambda w,h:(int(w*f),int(h*f))
S=dict(hero=(r(-32,58),(0,-300,75),(3,0,26),100,sz(1600,2000)),back=(r(150,60),(0,-300,55),(-2,0,27),100,sz(1600,2000)),front=(r(0,60),(0,-300,60),(0,0,27),100,sz(1600,2000)),
 side=(r(-90,38),(0,-300,34),(0,0,27),105,sz(2000,1600)),close=(r(-38,50),(-20,-300,105),(-1,0,38),215,sz(2000,1600)))[which]
scene(R,S[0],BG,S[1],S[2],S[3],S[4],spp,name); studio(); go()
