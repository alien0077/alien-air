"""Prepare georeferenced NAIP aerial insets from The National Map."""
import math,json,time,requests
from pathlib import Path
from io import BytesIO
from PIL import Image,ImageStat
out=Path('assets/city')
manifest=out/'us-ortho.json'
records=json.loads(manifest.read_text()) if manifest.exists() else {}
base='https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export'
for file in ['assets/tour-sites.json','airports.json','assets/tour-ports.json']:
    for key,_,country,_,lat,lon,axis,_,*runway in json.loads(Path(file).read_text()):
        if country!='美國':continue
        name=key+'-aerial'
        if key in records and (out/(name+'.jpg')).exists():continue
        side=2400 if not runway else 7600
        d=runway[0]*.5 if runway else 0
        x=d*math.sin(math.radians(axis))-side/2
        z=-d*math.cos(math.radians(axis))-side/2
        if key=='den':x+=1100;z+=850
        if key=='dfw':x-=650
        scale=6378137/6371000/math.cos(math.radians(lat))
        u=6378137*math.radians(lon)
        v=6378137*math.asinh(math.tan(math.radians(lat)))
        bbox=(u+x*scale,v-(z+side)*scale,u+(x+side)*scale,v-z*scale)
        size=2048 if not runway else 3072
        for n in [size,2048,1536]:
            try:
                time.sleep(1)
                r=requests.get(base,params={'bbox':','.join(map(str,bbox)),'bboxSR':3857,'imageSR':3857,'size':f'{n},{n}','adjustAspectRatio':'false','format':'jpg','f':'image'},timeout=65)
                r.raise_for_status()
                im=Image.open(BytesIO(r.content))
                if im.size!=(n,n) or im.format!='JPEG' or min(ImageStat.Stat(im).stddev)<4:raise ValueError('invalid ortho')
                (out/(name+'.jpg')).write_bytes(r.content)
                records[key]=[x,z,side]
                manifest.write_text(json.dumps(records,indent=1)+'\n')
                print(key,n,len(r.content),flush=True)
                break
            except Exception as exc:print(key,exc,flush=True)
