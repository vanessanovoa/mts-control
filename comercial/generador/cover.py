from PIL import Image, ImageDraw
W,H=1654,2339  # A4 @200dpi
img=Image.new('RGB',(W,H),'white')
top,bot=330,1330
# gradiente diagonal azul
c1=(8,37,73); c2=(21,83,163)
band=Image.new('RGB',(W,bot-top))
px=band.load()
for y in range(bot-top):
    for x in range(W):
        t=min(1,max(0,(x*0.6+y*0.9)/(W*0.6+(bot-top)*0.9)))
        px[x,y]=tuple(int(c1[i]+(c2[i]-c1[i])*t) for i in range(3))
img.paste(band,(0,top))
ov=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(ov)
d.polygon([(W*0.55,bot),(W,top+80),(W,bot)],fill=(255,255,255,18))
d.polygon([(W*0.72,bot),(W,top+420),(W,bot)],fill=(255,255,255,22))
d.polygon([(W*0.62,top),(W*0.92,top),(W*0.47,bot),(W*0.17,bot)],fill=(255,255,255,10))
img=Image.alpha_composite(img.convert('RGBA'),ov).convert('RGB')
d=ImageDraw.Draw(img)
d.rectangle([0,bot,W*0.38,bot+16],fill=(246,95,29))
d.rectangle([W*0.38,bot,W,bot+16],fill=(15,65,131))
# pie
d.rectangle([0,H-60,W,H],fill=(8,37,73))
d.rectangle([0,H-66,W*0.38,H-60],fill=(246,95,29))
img.save('cover_bg.png',optimize=True)
