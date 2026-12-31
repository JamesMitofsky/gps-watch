import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import LineString, Point
import sym
# ---- weave tile: 8x8 yarns, heavier across the band
N=1024;K=8; y,x=np.mgrid[0:N,0:N]/N*K; rng=np.random.default_rng(4)
iu,iv=np.floor(x).astype(int)%K,np.floor(y).astype(int)%K; fu,fv=x%1-.5,y%1-.5
over=((iu+iv)%2==0)                      # which yarn is on top here
prof=lambda f:np.sqrt(np.clip(1-(f/.5)**2*.96,0,1))
sgn=np.where(over,1,-1)
wave=lambda f:np.cos(np.pi*f)            # rises over a crossing, dives at its ends
hw=prof(fu)*.62+.55*wave(fv)*sgn         # lengthwise yarn
hf=prof(fv)*.62-.55*wave(fu)*sgn
top=hw>hf; h=np.maximum(hw,hf)
tw=np.where(top,np.sin(2*np.pi*(fu*3.2+y*3)),np.sin(2*np.pi*(fv*3.2+x*3)))   # plied twist
nz=rng.normal(size=(N,N)); F=np.fft.fft2(nz); fy=np.fft.fftfreq(N)[:,None]*N; fx=np.fft.fftfreq(N)*N
def blur(sx,sy): r=np.fft.ifft2(F*np.exp(-(fx/sx)**2-(fy/sy)**2)).real; return r/r.std()
fib=np.where(top,blur(260,40),blur(40,260))
h=h+.07*tw+.02*fib; h=(h-h.min())/(h.max()-h.min())
ya=rng.uniform(-.04,.04,K);yb=rng.uniform(-.04,.04,K)
col=np.where(top,.98+ya[iu],.90+yb[iv])+.03*fib+.02*tw; ao=np.clip(.5+.75*h,0,1)
col=np.clip(col*ao*1.1,0,1)
Image.fromarray((h*65535).astype('uint16')).save('weave_h.png'); Image.fromarray((col*255).astype('uint8')).convert('RGB').save('weave_c.png')
gx=(np.roll(h,-1,1)-np.roll(h,1,1));gy=(np.roll(h,-1,0)-np.roll(h,1,0)); S=11
n=np.dstack([-gx*S,gy*S,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2)[:,:,None]
Image.fromarray(((n*.5+.5)*255).astype('uint8')).resize((512,512),3).save('site/weave_n.png'); Image.open('weave_c.png').resize((512,512),3).save('site/weave_c.jpg',quality=90)
# ---- screen
for V in('orig','taper'):
    S=2048;SS=4;GW,GH=(30.02,32.67) if V=='taper' else (29.62,29.42); k=S*SS/GW;ky=S*SS/GH; im=Image.new('RGB',(S*SS,S*SS),(9,10,11) if V=='taper' else (203,207,198)); d=ImageDraw.Draw(im)
    P=27.66; px=(GW-P)/2; py=(16.36 if V=='taper' else 16.285)-(33.96-18.675); d.rectangle([px*k,py*ky,(px+P)*k,(py+P)*ky],fill=(203,207,198) if V=='taper' else (203,207,198))
    cx=GW/2;cy=py+P/2-.05;r=.372*P; INK=(26,28,34);TEAL=(0,112,107); INK=TEAL
    clip=Point(cx,cy).buffer(1).envelope; from shapely.geometry import box as bx; clip=bx(px,py,px+P,py+P) if V=='taper' else bx(0,0,GW,GH)
    def draw(g,c):
        g=g.intersection(clip); d.polygon([(a*k,b*ky) for a,b in g.exterior.coords],fill=c)
    def arc(a,b,w): t=np.radians(np.linspace(a,b,500)); draw(LineString(np.c_[cx+r*np.cos(t),cy-r*np.sin(t)]).buffer(w/2,quad_segs=24),INK)
    arc(23,117,.24);arc(14,-194,.24);arc(118.5,157,.52)
    a=np.radians(117);draw(Point(cx+.82*r*np.cos(a),cy-.82*r*np.sin(a)).buffer(.72,quad_segs=60),TEAL)
    h=sym.norm(sym.hor,1.);Q=sym.norm(sym.ring,1.);s=2*r/np.ptp(Q[:,0]);h=h*s;h[:,0]-=(Q[:,0].max()+Q[:,0].min())/2*s
    yg=r*np.sin(np.radians(18.6));xg=r*np.cos(np.radians(18.6));h[:,1]+=yg-np.interp(xg,h[:,0],h[:,1])/2-np.interp(-xg,h[:,0],h[:,1])/2
    draw(LineString(np.c_[cx+h[:,0],cy-h[:,1]]).buffer(.23,quad_segs=24),TEAL)
    im.resize((S,S),Image.LANCZOS).save(f'site/face_{V}.png',optimize=True)
