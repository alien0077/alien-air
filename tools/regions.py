"""Small offline local scenery patches, sourced from OpenFreeMap + EOX 2016."""
from pathlib import Path
import json,math,requests,io,time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
cache=Path('/private/tmp/alien-air-ref/atlas');cache.mkdir(parents=True,exist_ok=True)
base=Path('assets/city');base.mkdir(exist_ok=True)
metadata=cache.parent/'ofm.json'
if not metadata.exists():
 response=requests.get('https://tiles.openfreemap.org/planet',timeout=20)
 response.raise_for_status()
 data=response.json()
 if not data.get('tiles'):raise ValueError('OpenFreeMap TileJSON 缺少 tiles')
 metadata.write_text(json.dumps(data))
template=json.loads(metadata.read_text())['tiles'][0]
rows=json.load(open('places.json'))+json.load(open('airports.json'))
def fetch(job):
 key,x,y=job
 path=cache/f'{x}_{y}.{key}'
 if path.exists():return path
 url=template.replace('{z}','14').replace('{x}',str(x)).replace('{y}',str(y)) if key=='pbf' else f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/14/{y}/{x}.jpg'
 for _ in range(3):
  try:
   time.sleep(.12)
   r=requests.get(url,timeout=18)
   if r.status_code==204 or r.status_code==404:break
   r.raise_for_status()
   if key=='jpg':Image.open(io.BytesIO(r.content)).verify()
   path.write_bytes(r.content);return path
  except Exception:time.sleep(.9)
 print('miss',job,flush=True)
def project(lat,lon):
 return (lon+180)/360*16384,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)*8192
def main():
 table=json.loads((cache/'index.json').read_text()) if (cache/'index.json').exists() else {}
 with ThreadPoolExecutor(3) as pool:
  for k,_,_,_,lat,lon,*_ in rows:
   if k in table and (base/(k+'.bin')).exists():continue
   x,y=project(lat,lon)
   side=4 if k in ['taipei','tpe','sfo','nrt','fuk','kix','khh','lhr','syd','sin','lax','rio','rome','kawagoe','taj','kumamoto'] else 2
   zoom=40030173.59*math.cos(math.radians(lat))/16384
   x0,y0=round(x-side/2),round(y-side/2)
   if k=='tpe':x0+=1
   if k in ['sfo','lax','lhr']:x0-=1
   if k=='sin':y0-=1
   px=[(x0+i%side,y0+i//side) for i in range(side**2)]
   vectors=px.copy()
   if k in ['tpe','sfo','nrt','fuk','kix','khh','lhr','syd','sin','lax']:
    a=math.radians(49.3 if k=='tpe' else next(r[6] for r in rows if r[0]==k))
    for l in range(-10,13 if k=='tpe' else 5):
     for c in [-1,0,1]:
      p=(math.floor(x+1000*(l*math.sin(a)+c*math.cos(a))/zoom),math.floor(y+1000*(c*math.sin(a)-l*math.cos(a))/zoom))
      if p not in vectors:vectors.append(p)
   meta=dict(origin=[x,y],bounds=[x0,y0,side],step=zoom,tiles=vectors)
   table[k]=meta
   data=list(pool.map(fetch,[('pbf',a,b) for a,b in vectors]+[('jpg',a,b) for a,b in px]))
   tiles=data[len(vectors):]
   if all(tiles):
    img=Image.new('RGB',(side*256,side*256))
    for i,t in enumerate(tiles):img.paste(Image.open(t),(i%side*256,i//side*256))
    img.save(base/(k+'.jpg'),quality=90)
   print(k,len(vectors),sum(bool(f) for f in data[:len(vectors)]),'ortho',sum(bool(f) for f in tiles),flush=True)
   (cache/'index.json').write_text(json.dumps(table))
if __name__=='__main__':main()
