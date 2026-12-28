"""Build local geographic rasters for the 23 expansion airports from EOxCloudless 2016.
Tile cache is resumable. Positive x is east, positive z is south, in metres.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from math import radians, cos, sin, tan, asinh, pi, ceil
import json, time, requests, threading
from PIL import Image
from io import BytesIO

cache=Path('/private/tmp/alien-air-ortho14')
cache.mkdir(exist_ok=True)
out=Path('assets/city')
local=threading.local()
def tile(xy):
    x,y=xy
    f=cache/f'{x}_{y}.jpg'
    if f.exists(): return f
    if not hasattr(local,'session'):
        local.session=requests.Session()
        local.session.headers['User-Agent']='AlienAir/8 offline scenery builder'
    url=f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/14/{y}/{x}.jpg'
    for attempt in range(4):
        try:
            time.sleep(.42)
            r=local.session.get(url,timeout=17)
            r.raise_for_status()
            im=Image.open(BytesIO(r.content))
            if im.size!=(256,256) or im.format!='JPEG':raise ValueError('unexpected map response')
            im.load()
            f.with_suffix('.part').write_bytes(r.content)
            f.with_suffix('.part').replace(f)
            return f
        except Exception as exc:
            print(xy,exc,flush=True)
            if attempt<3: time.sleep(3*2**attempt)
    return None

def grid(row,approach):
    key,_,_,_,lat,lon,bearing,_,length,*_=row
    a=radians(bearing)
    x=(lon+180)/360*16384
    y=(1-asinh(tan(radians(lat)))/pi)*8192
    step=40030173.59*cos(radians(lat))/16384
    # Include the threshold and far end in the unfaded part of the airport patch.
    d=-4700 if approach else length/2
    side=max(4,ceil((6200 if approach else length+1900)/step))
    x0=round(x+d*sin(a)/step-side/2)
    y0=round(y-d*cos(a)/step-side/2)
    return [(x0+i%side,y0+i//side) for i in range(side**2)],side,[(x0-x)*step,(y0-y)*step,side*step]

def main():
    manifest=out/'airport-ortho.json'
    records=json.loads(manifest.read_text()) if manifest.exists() else {}
    rows=json.loads(Path('assets/tour-ports.json').read_text())
    failed=[]
    with ThreadPoolExecutor(3) as pool:
        for row in rows:
            key=row[0]
            for approach in [False,True]:
                name=key+('-path' if approach else '')
                coords,n,bounds=grid(row,approach)
                target=out/(name+'.jpg')
                if records.get(name)==bounds and target.exists():continue
                files=list(pool.map(tile,coords))
                if None in files:
                    failed.append(name)
                    continue
                mosaic=Image.new('RGB',(256*n,256*n))
                for i,f in enumerate(files):
                    with Image.open(f) as im:mosaic.paste(im,(i%n*256,i//n*256))
                mosaic.save(target.with_suffix('.part'),'JPEG',quality=93,optimize=True)
                target.with_suffix('.part').replace(target)
                records[name]=bounds
                manifest.write_text(json.dumps(records,sort_keys=True,indent=1)+'\n')
                print(name,len(records),len(rows)*2,flush=True)
    if failed:raise SystemExit('incomplete: '+','.join(failed))

if __name__=='__main__':main()
