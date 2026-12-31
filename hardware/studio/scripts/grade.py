from PIL import Image; import numpy as np, glob, os
o='/mnt/project-files/watch-gps-marketing/white/'; os.makedirs(o,exist_ok=True)
for p in glob.glob('out/f_*.png'):
    a=np.asarray(Image.open(p).convert('RGB'))/255.; l=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)*1.17
    l=np.where(l>.8,.8+.2*np.tanh((l-.8)/.2),l); s=np.where(l<=.0031308,l*12.92,1.055*l**(1/2.4)-.055)
    Image.fromarray((np.clip(s,0,1)*255+.5).astype('uint8')).save(o+'watch-gps-white-'+os.path.basename(p)[2:])
