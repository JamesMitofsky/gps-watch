from fontTools.ttLib import TTFont
for n in('figtree-6.0.0/package/files/figtree','inter-6.0.1/package/files/inter'):
    for w in(500,600):
        f=TTFont(f'font/x_fontsource-{n}-latin-{w}-normal.woff2'); f.flavor=None; f.save(f'font/{n.split("/")[-1]}-{w}.ttf')
