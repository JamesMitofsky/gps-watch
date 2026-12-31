import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import LineString, Point
import sym
# ---- screen
for V in('orig','taper'):
    S=2048;SS=4;GW,GH=(30.02,32.67) if V=='taper' else (29.62,29.42); k=S*SS/GW;ky=S*SS/GH; im=Image.new('RGB',(S*SS,S*SS),(9,10,11) if V=='taper' else (17,20,19)); d=ImageDraw.Draw(im)
    P=27.66; px=(GW-P)/2; py=(16.36 if V=='taper' else 16.285)-(33.96-18.675); d.rectangle([px*k,py*ky,(px+P)*k,(py+P)*ky],fill=(17,20,19) if V=='taper' else (17,20,19))
    cx=GW/2;cy=py+P/2-.05;r=.372*P; INK=(26,28,34);TEAL=(38,158,148); INK=TEAL
    clip=Point(cx,cy).buffer(1).envelope; from shapely.geometry import box as bx; clip=bx(px,py,px+P,py+P) if V=='taper' else bx(0,0,GW,GH)
    def draw(g,c):
        g=g.intersection(clip); d.polygon([(a*k,b*ky) for a,b in g.exterior.coords],fill=c)
    def arc(a,b,w): t=np.radians(np.linspace(a,b,500)); draw(LineString(np.c_[cx+r*np.cos(t),cy-r*np.sin(t)]).buffer(w/2,quad_segs=24),INK)
    arc(23,117,.24);arc(14,-194,.24);arc(118.5,157,.52)
    a=np.radians(117);draw(Point(cx+.82*r*np.cos(a),cy-.82*r*np.sin(a)).buffer(.72,quad_segs=60),TEAL)
    h=sym.norm(sym.hor,1.);Q=sym.norm(sym.ring,1.);s=2*r/np.ptp(Q[:,0]);h=h*s;h[:,0]-=(Q[:,0].max()+Q[:,0].min())/2*s
    yg=r*np.sin(np.radians(18.6));xg=r*np.cos(np.radians(18.6));h[:,1]+=yg-np.interp(xg,h[:,0],h[:,1])/2-np.interp(-xg,h[:,0],h[:,1])/2
    draw(LineString(np.c_[cx+h[:,0],cy-h[:,1]]).buffer(.23,quad_segs=24),TEAL)
    im.resize((S,S),Image.LANCZOS).save(f'alt/face_{V}.png',optimize=True)
