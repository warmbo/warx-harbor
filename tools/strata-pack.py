"""Repack source textures + Blender output. Requires Python with Pillow/WebP."""
import hashlib, json, io, base64
from PIL import Image, ImageChops
from pathlib import Path
D=Path('proof/strata'); raw=D/'raw'
inputs=json.loads(Path('tools/strata-sources.json').read_bytes())['inputs']
for name,spec in inputs.items():
    p=raw/name
    assert raw.resolve() in p.resolve().parents and hashlib.sha256(p.read_bytes()).hexdigest()==spec['sha256']
size=2048; border=12
rgb=Image.new('RGB',(size,size)); nrm=Image.new('RGB',(size,size));rects={}
# Place filters' edge taps inside the original tile even with mipmaps.
def add(atlas,img,x,y,width):
    d=width-2*border;b=border
    a=img.resize((d,d),Image.Resampling.LANCZOS);atlas.paste(a,(x+b,y+b))
    for i,w,u in ((0,b,0),(b,d,0),(d+b,b,d-1)):
        for j,h,v in ((0,b,0),(b,d,0),(d+b,b,d-1)):
            if w==h==d:continue
            edge=a.crop((u,v,u+(d if w==d else 1),v+(d if h==d else 1)))
            atlas.paste(edge.resize((w,h),Image.Resampling.NEAREST),(x+i,y+j))
for key,name,x,y,width in [('stone','boulder_01',0,0,1024),('road','road_damaged',1024,0,1024),('paving','cobblestone_02',0,1024,1024),('crate','wooden_crate_01',1024,1024,512),('barrel','barrel_03',1536,1024,512),('stump','tree_stump_01',1024,1536,512),('hydrant','fire_hydrant_aged',1536,1536,512)]:
    ground=key in ['road','paving']
    def load(kind):
        filename=(name+'_'+kind+'.jpg') if ground else 'textures/'+name+'_'+kind+'_1k.jpg'
        return Image.open(raw/filename).convert('RGB')
    base=load('Diffuse' if ground else 'diff');nx,ny,_=load('nor_gl').split();ao,rough,metal=load('arm').split()
    # Ambient occlusion only; directional light and specular remain live.
    diffuse=ImageChops.multiply(base,ao.point(lambda v:round(119+.533*v)).convert('RGB'))
    add(rgb,diffuse,x,y,width);add(nrm,Image.merge('RGB',(nx,ny,rough)),x,y,width)
    rects[key]=[(x+border+.5)/size,(y+border+.5)/size,(width-2*border-1)/size]
def encode(img,q):
    out=io.BytesIO();img.save(out,format='WEBP',quality=q,method=5)
    print(q,len(out.getvalue()));return base64.b64encode(out.getvalue()).decode('ascii')
pack=dict(models=json.loads((D/'mesh.json').read_bytes()),rects=rects,albedo=encode(rgb,86),relief=encode(nrm,87))
output=Path('src/strata.json');output.write_text(json.dumps(pack,separators=(',',':')),encoding='ascii');print(output.stat().st_size)
