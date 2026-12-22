"""Build compact wrapped surface tiles. Inputs are in the two pinned CC0 source manifests."""
from pathlib import Path
from PIL import Image,ImageOps
import json,base64,hashlib,io
root=Path(__file__).resolve().parents[1]
meta=json.loads((root/'tools/breakwater-sources.json').read_bytes())['assets']
old=json.loads((root/'tools/strata-sources.json').read_bytes())['inputs']
# Grid units are 256 px. The four large slots occupy the top and bottom left.
layout=[('red_brick',0,0,2),('road_damaged_Diffuse',2,0,2),('rock_face_03',0,2,2),('bark_brown_02',2,2,1),('rusty_metal_02',3,2,1),('concrete_wall_007',2,3,1),('coast_sand_rocks_02',3,3,1)]
a=Image.new('RGB',(1024,1024))
for slug,x,y,width in layout:
 name=slug+'.jpg';p=root/'proof'/('breakwater' if slug in meta else 'strata')/'raw'/name
 assert hashlib.sha256(p.read_bytes()).hexdigest()==(meta[slug] if slug in meta else old[name])['sha256']
 size=256*width-16;tile=Image.open(p).convert('RGB').resize((size,size),Image.Resampling.LANCZOS)
 # Tile the source across both gutter axes, including the corners, so minification retains the right neighbor.
 cell=Image.new('RGB',(size+16,size+16))
 for dx in [-size,0,size]:
  for dy in [-size,0,size]:cell.paste(tile,(8+dx,8+dy))
 a.paste(cell,(256*x,256*y))
buf=io.BytesIO();a.save(buf,format='WEBP',quality=76,method=6);data=buf.getvalue();assert len(data)<380000
(root/'src/breakwater.json').write_bytes(json.dumps({'atlas':base64.b64encode(data).decode('ascii')},separators=(',',':')).encode())
print('surface atlas bytes',len(data))
