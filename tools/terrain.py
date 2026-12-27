"""Prepare local 2016 cloudless mosaics and Terrarium elevation, Web Mercator."""
import math, json, requests, io, time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
base=Path('assets')
def tile(job):
    kind,z,x,y=job
    url=(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png' if kind=='dem' else
         f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg')
    for attempt in range(4):
        try:
            r=requests.get(url,timeout=20)
            r.raise_for_status()
            im=Image.open(io.BytesIO(r.content)).convert('RGB')
            assert im.size==(256,256)
            return im
        except Exception as e:
            print(url,e,flush=True)
            if attempt==3:raise
            time.sleep(2**attempt)
def build(row,pool):
    key,_,_,_,lat,lon,*_=row
    z,n=(12,5) if key in ['rio','tpe'] else (12,3) if key in ['taipei','giza','dubai','abusimbel','athens','paris','henge','angkor','opera','liberty'] else (11,3)
    lat=math.radians(lat)
    x=(lon+180)/360*2**z
    y=(1-math.asinh(math.tan(lat))/math.pi)/2*2**z
    x0,y0=math.floor(x)-n//2,math.floor(y)-n//2
    width=n*40030173.59*math.cos(lat)/2**z
    for kind in ['rgb','dem']:
        dest=base/(key+('.jpg' if kind=='rgb' else '.bin'))
        if dest.exists():continue
        jobs=[(kind,z,x0+i%n,y0+i//n) for i in range(n*n)]
        out=Image.new('RGB',(256*n,256*n))
        for i,t in enumerate(pool.map(tile,jobs)):
            out.paste(t,(i%n*256,i//n*256))
        if kind=='rgb':
            out.save(dest,quality=93)
        else:
            a=np.asarray(out,dtype='float32')
            h=np.maximum(0,a[:,:,0]*256+a[:,:,1]-32768+a[:,:,2]/256)
            data=np.array(Image.fromarray(h).resize((513,513),Image.Resampling.BILINEAR))
            (data*4).round().astype('<u2').tofile(dest)
    print(key,width,flush=True)
    return [width,(x-x0)/n,(y-y0)/n]
if __name__=='__main__':
    with ThreadPoolExecutor(4) as pool:
        meta={row[0]:build(row,pool) for row in json.load(open('places.json'))+json.load(open('airports.json'))}
        (base/'terrain.json').write_text(json.dumps(meta))
