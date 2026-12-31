import numpy as np
from scipy.interpolate import CubicSpline
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union
R=[(365,40),(440,60),(495,112),(522,185),(512,265),(468,325),(395,357),(320,338),(245,298),(210,215),(222,140),(285,70)]
H=[(22,290),(105,232),(205,197),(365,185),(520,191),(640,217),(738,262)]
W=44
def sp(P,closed):
    P=np.array(P,float)
    if closed: P=np.vstack([P,P[:1]])
    t=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T)**.5)]
    return CubicSpline(t,P,bc_type='periodic' if closed else 'natural')(np.linspace(0,t[-1],400))
ring=sp(R,True); hor=sp(H,False)
def norm(p,width):          # centred, y up, given overall width
    s=width/(738-22+W); return np.c_[(p[:,0]-380)*s, -(p[:,1]-199)*s]
def poly(width,k=1):
    s=width/(738-22+W)
    a=Polygon(norm(ring,width)).exterior.buffer(W*s*k/2,quad_segs=12)
    b=LineString(norm(hor,width)).buffer(W*s*k/2,quad_segs=12)
    return unary_union([a,b])
if __name__=='__main__':
    from PIL import Image, ImageDraw
    im=Image.open('/tmp/sym.png').convert('RGBA'); bg=Image.new('RGBA',im.size,'white'); bg.alpha_composite(im)
    p=poly(760); o=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(o)
    f=lambda r:[(x+380,199-y) for x,y in r.coords]
    d.polygon(f(p.exterior),fill=(255,60,0,130))
    for i in p.interiors:d.polygon(f(i),fill=(0,0,0,0))
    bg.alpha_composite(o); bg.save('/tmp/ov.png')
