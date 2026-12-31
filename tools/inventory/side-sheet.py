import json,sys
from PIL import Image,ImageDraw
a=sys.argv[1]; D=sys.argv[2]; im=Image.open(f'{D}/{a}.png').convert('RGB'); L=json.load(open(f'{D}/{a}.json'))
import re
L=[x for x in L if not re.match(r'^[0-9a-f]{8}-|^$|pixelquad|hd_sh|hd_shade|hd_\w+_summer|spire_',x['key']) and not (x['frame'].startswith('tree_')) and x['w']<500 and x['h']<420 or x['key'] in('spire_tower_summer',)]
C=200;cols=9;rows=-(-len(L)//cols);o=Image.new('RGB',(cols*C,rows*C),(30,30,40));d=ImageDraw.Draw(o)
for i,x in enumerate(L):
    p=6;b=(max(0,x['x']-p),max(0,x['y']-p),min(im.width,x['x']+x['w']+p),min(im.height,x['y']+x['h']+p))
    if b[2]<=b[0] or b[3]<=b[1]: continue
    c=im.crop(b);k=min((C-4)/c.width,(C-16)/c.height,5);c=c.resize((max(1,int(c.width*k)),max(1,int(c.height*k))),0 if k>=1 else 1)
    X,Y=(i%cols)*C,(i//cols)*C;o.paste(c,(X+2,Y+14));d.text((X+2,Y+1),(x['frame'] if x['key']=='art_props' else x['key'].replace('_summer','')+(' '+x['frame'] if 'bld' in x['key'] else ''))+f" x{x['n']}",fill=(255,255,255))
o.save(f'{D}/{a}-things.png');print(a,len(L),o.size)
