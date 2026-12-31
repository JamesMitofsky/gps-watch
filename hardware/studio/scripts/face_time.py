# The face with its time. The ring is a 24 hour day: 15 degrees an hour, sunrise where the horizon crosses on the left, sunset on the right.
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import LineString, Point, box as bx
import sym
OUT=sys.argv[1]; HOURS=2+55/60; TIME='2:55'; TAG='PR'; F=sys.argv[2]; W=sys.argv[3]
S=2048;SS=4;GW,GH=29.62,29.42;k=S*SS/GW;ky=S*SS/GH; BG,INK=(203,207,198),(0,112,107)
im=Image.new('RGB',(S*SS,S*SS),BG);d=ImageDraw.Draw(im); P=27.66;py=16.285-(33.96-18.675);cx=GW/2;cy=py+P/2-.05;r=.372*P;clip=bx(0,0,GW,GH)
def draw(g): d.polygon([(a*k,b*ky) for a,b in g.intersection(clip).exterior.coords],fill=INK)
h=sym.norm(sym.hor,1.);Q=sym.norm(sym.ring,1.);s=2*r/np.ptp(Q[:,0]);h=h*s;h[:,0]-=(Q[:,0].max()+Q[:,0].min())/2*s
yg=r*np.sin(np.radians(18.6));xg=r*np.cos(np.radians(18.6));h[:,1]+=yg-np.interp(xg,h[:,0],h[:,1])/2-np.interp(-xg,h[:,0],h[:,1])/2
th=np.linspace(0,60,60001); cross=lambda sg:th[np.argmin(abs(r*np.sin(np.radians(th))-np.interp(sg*r*np.cos(np.radians(th)),h[:,0],h[:,1])))]
rise,sett=180-cross(-1),cross(1); now=rise-15*HOURS
print(f'sunrise at {rise:.2f} deg, sunset at {sett:.2f}, day {(rise-sett)/15:.2f} h, now at {now:.2f} = {(rise-now)/15:.4f} h past rise')
def arc(a,b,w): t=np.radians(np.linspace(a,b,500));draw(LineString(np.c_[cx+r*np.cos(t),cy-r*np.sin(t)]).buffer(w/2,quad_segs=24))
g=4.2; arc(sett+g,now,.24); arc(sett-g,rise+g-360,.24); arc(now,rise-g,.52)
a=np.radians(now);draw(Point(cx+.82*r*np.cos(a),cy-.82*r*np.sin(a)).buffer(.72,quad_segs=60))
draw(LineString(np.c_[cx+h[:,0],cy-h[:,1]]).buffer(.23,quad_segs=24))
def text(t,cap,y,track=0):          # cap height and centre in mm
    f=ImageFont.truetype(f'font/{F}-{W}.ttf',1000); u=1000/f.getbbox('H',anchor='ls')[1]*-1; f=ImageFont.truetype(f'font/{F}-{W}.ttf',round(cap*k*u)); 
    w=sum(f.getlength(c) for c in t)+track*k*(len(t)-1); x=cx*k-w/2
    for c in t: d.text((x,(y+cap/2)*ky),c,font=f,fill=INK,anchor='ls'); x+=f.getlength(c)+track*k
text(TIME,4.1,cy+1.75); text(TAG,1.75,cy+6.0,.12)
im.resize((S,S),Image.LANCZOS).save(OUT,optimize=True)
