"""Update airport patches from Sentinel-2 L2A true-colour COGs via Earth Search.
Requires requests, Pillow, numpy and rasterio. Keeps the EOX fallback unless both
patches are within one acquisition, with no empty areas or significant clouds.
"""
from pathlib import Path
import time,math,json,sys,gzip,requests,numpy as np,rasterio,certifi
from rasterio.warp import transform,reproject,Resampling
from rasterio.transform import from_bounds
from PIL import Image
regional='--regional' in sys.argv
base=Path('assets/city')
out=Path('preview/scenery/candidates') if regional else base
out.mkdir(parents=True,exist_ok=True)
meta=json.loads((base/'airport-ortho.json').read_text())
log=out/'sentinel.json'
records=json.loads(log.read_text()) if log.exists() else {}
def extent(rect,lat,lon):
    x,z,s=rect
    d=111195*math.cos(math.radians(lat))
    return lon+x/d,lat-(z+s)/111195,lon+(x+s)/d,lat-z/111195
def refresh(k,lat,lon):
    if regional and k not in meta:
        meta[k]=json.loads(gzip.decompress((base/(k+'.bin')).read_bytes()))['bounds']
    names=[k] if regional else [k,k+'-path']
    patches={name:extent(meta[name],lat,lon) for name in names}
    url='https://earth-search.aws.element84.com/v1/search'
    data=requests.get(url,params={'collections':'sentinel-2-l2a','bbox':','.join(map(str,patches[k])),'datetime':'2025-01-01T00:00:00Z/2025-12-31T23:59:59Z','limit':10,'sortby':'+properties.eo:cloud_cover'},timeout=25)
    data.raise_for_status()
    for item in data.json()['features'][:3]:
        src=item['assets']['visual']
        if item['properties']['eo:cloud_cover']>8:continue
        xmin,ymax=src['proj:transform'][2:6:3]
        bbox=list(patches.values())
        xs,ys=transform('EPSG:4326',item['properties']['proj:epsg'],[v[i] for v in bbox for i in (0,2,0,2)],[v[i] for v in bbox for i in (1,1,3,3)])
        if min(xs)<xmin or max(xs)>xmin+109800 or max(ys)>ymax or min(ys)<ymax-109800:continue
        href=src['href']
        print(k,href,flush=True)
        with rasterio.open(href) as ds:
            result={}
            for name,bounds in patches.items():
                size=round(meta[name][2]/10)
                dest=np.zeros((3,size,size),np.uint8)
                reproject(source=rasterio.band(ds,[1,2,3]),destination=dest,dst_transform=from_bounds(*bounds,size,size),dst_crs='EPSG:4326',resampling=Resampling.bilinear)
                empty=np.mean(dest.max(axis=0)==0)
                bright=np.mean(dest.min(axis=0)>245)
                print(name,size,empty,bright,flush=True)
                if empty>.001 or bright>.14:break
                result[name]=Image.fromarray(dest.transpose(1,2,0))
            if len(result)!=len(names):continue
            for name,im in result.items():im.save(out/(name+'.jpg'),quality=94,optimize=True)
            records[k]=href
            log.write_text(json.dumps(records,indent=1)+'\n')
            return
    print(k,'no suitable scene',flush=True)
with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_TIMEOUT='28',GDAL_HTTP_MAX_RETRY='1',CURL_CA_BUNDLE=certifi.where()):
    rows=sum((json.loads(Path(path+'.json').read_text()) for path in ['assets/tour-ports','airports','places','assets/tour-sites']),[])
    for k in sys.argv[1:]:
        if k in records or k.startswith('--'):continue
        r=next(v for v in rows if v[0]==k)
        try:refresh(k,r[4],r[5])
        except Exception as exc:print(k,type(exc),exc,flush=True)
        time.sleep(.9)
