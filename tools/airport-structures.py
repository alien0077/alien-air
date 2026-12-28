"""Supplement the tour fields with OpenStreetMap airside features (ODbL)."""
from pathlib import Path
import requests, time, json, math, re, collections
cache=Path('/private/tmp/alien-air-structures')
cache.mkdir(exist_ok=True)
fields=json.loads(Path('assets/tour-fields.json').read_text())
special={'abs':(31.599,22.359,31.625,22.388),'ams':(4.742,52.298,4.787,52.323),'dwc':(55.132,24.874,55.192,24.912)}
def collect(k,b,depth=0):
    f=cache/(k+'.json')
    if f.exists():return json.loads(f.read_bytes())['elements']
    time.sleep(2)
    res=requests.get('https://api.openstreetmap.org/api/0.6/map.json?bbox='+','.join(f'{i:.6f}' for i in b),timeout=70,headers={'User-Agent':'AlienAir/8 scenery editor'})
    if res.status_code==400 and depth<3:
        x,y,u,v=b
        m,n=(x+u)/2,(y+v)/2
        a,c=((x,y,m,v),(m,y,u,v)) if u-x>v-y else ((x,y,u,n),(x,n,u,v))
        return collect(k+'1',a,depth+1)+collect(k+'2',c,depth+1)
    res.raise_for_status()
    elements=res.json()['elements']
    f.write_bytes(res.content)
    return elements

def extract(row):
    k,_,_,_,lat,lon,*_=row
    east=111195*math.cos(math.radians(lat))
    if k in special:b=special[k]
    else:
        x,z=zip(*(p for t,*_,ring in fields[k] if t=='terminal' for p in ring))
        b=(lon+(min(x)-330)/east,lat-(max(z)+330)/111195,lon+(max(x)+330)/east,lat-(min(z)-330)/111195)
    elements=collect(k,b)
    nodes={e['id']:[round((e['lon']-lon)*east,1),round((lat-e['lat'])*111195,1)] for e in elements if e['type']=='node'}
    features={}
    for e in elements:
        tags=e.get('tags',{})
        kind=tags.get('aeroway',tags.get('building'))
        if tags.get('tower:type')=='aircraft_control' or kind=='aircraft_control':kind='control_tower'
        if kind not in ('terminal','hangar','jet_bridge','aerobridge','control_tower','parking_position'):continue
        if e['type']=='node' and kind=='control_tower':
            x,z=nodes[e['id']]
            pts=[[x-5,z-5],[x+5,z-5],[x+5,z+5],[x-5,z+5],[x-5,z-5]]
        elif e['type']=='way':
            pts=[nodes[i] for i in e['nodes'] if i in nodes]
            if len(pts)!=len(e['nodes']) or len(pts)<2:continue
            if kind in ('terminal','hangar','control_tower'):
                if len(pts)<4 or pts[0]!=pts[-1]:continue
            elif pts[0]==pts[-1] or math.dist(pts[0],pts[-1])>210:continue
        else:continue
        def number(key):
            m=re.match(r'\d+(?:\.\d+)?',tags.get(key,''))
            return float(m[0]) if m else 0
        features[e['type'],e['id']]=[kind,tags.get('ref',''),number('width'),number('height') or 4*number('building:levels'),pts]
    return list(features.values())
out=Path('assets/airport-structures.json')
records={}
rows=json.loads(Path('assets/tour-ports.json').read_text())
for row in sorted(rows,key=lambda r:r[0] not in special):
    k=row[0]
    try:
        records[k]=extract(row)
        print(k,collections.Counter(a[0] for a in records[k]),flush=True)
    except Exception as e:print(k,e,flush=True)
if len(records)==len(rows):
    out.write_text(json.dumps(records,separators=(',',':'))+'\n')
