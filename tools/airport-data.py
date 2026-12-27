"""Compile airport-only vector data for Alien Air. © OpenStreetMap contributors, ODbL 1.0."""
import json, requests, time, re, math
from pathlib import Path
root=Path('/private/tmp/alien-air-ref')
root.mkdir(exist_ok=True)
regions={'tpe':(121.211,25.056,121.254,25.098),'sfo':(-122.402,37.606,-122.348,37.642),'lax':(-118.441,33.93,-118.371,33.96),'lhr':(-.497,51.458,-.422,51.485),'syd':(151.158,-33.968,151.2,-33.924),'sin':(103.969,1.313,104.025,1.392),'nrt':(140.361,35.738,140.402,35.817)}
regions.update(fuk=(130.432,33.569,130.466,33.603),kix=(135.199,34.411,135.268,34.457),khh=(120.331,22.57,120.367,22.586))
def collect(k,b,dep=0):
 f=root/(k+'-'+str(b[0])+'-'+str(b[1])+'-'+str(dep)+'.osm')
 if not f.exists():
  time.sleep(1)
  r=requests.get('https://api.openstreetmap.org/api/0.6/map.json?bbox='+','.join(map(str,b)),timeout=65)
  print(k,r.status_code,len(r.content),flush=True)
  if r.status_code==400 and dep<3:
   x,y,a,c=b
   if a-x>c-y: halves=[(x,y,(x+a)/2,c),((x+a)/2,y,a,c)]
   else: halves=[(x,y,a,(y+c)/2),(x,(y+c)/2,a,c)]
   return sum([collect(k,z,dep+1) for z in halves],[])
  r.raise_for_status()
  f.write_bytes(r.content)
 return json.load(open(f))['elements']
data=json.load(open('assets/fields.json'))
for row in [json.load(open('places.json'))[1]]+json.load(open('airports.json')):
 k,_,_,_,lat,lon,axis,*_=row
 if k in data:continue
 cached=sorted(root.glob(k+'-*.osm'))
 try: elements=sum([json.load(open(f))['elements'] for f in cached],[]) if len(cached)==dict(tpe=1,sfo=1,lax=4,lhr=2,syd=3,sin=2,nrt=2).get(k,-1) else collect(k,regions[k])
 except Exception as e:print(k,e,flush=True);continue
 nodes={p['id']:[round((p['lon']-lon)*111195*math.cos(lat*math.pi/180),1),round((lat-p['lat'])*111195,1)] for p in elements if p['type']=='node'}
 stand_refs={e['id']:e.get('tags',{}).get('ref','') for e in elements if e['type']=='node' and e.get('tags',{}).get('aeroway')=='parking_position'}
 features={}
 for e in elements:
  tag=e.get('tags',{});kind=tag.get('aeroway',tag.get('building',''))
  if kind=='tower' or ( 'aircraft_control' in [tag.get('tower:type'),tag.get('service')]):kind='control_tower'
  if e['type']=='node' and kind=='control_tower':
   x,z=nodes[e['id']];features[e['id']]=[kind,'',0,float(tag.get('height',0)),[[x-5,z-5],[x+5,z-5],[x+5,z+5],[x-5,z+5],[x-5,z-5]]];continue
  if e['type']!='way' or kind not in ['terminal','hangar','control_tower','apron','runway','taxiway','taxilane','parking_position','gate','jet_bridge','aircraft_control','aerobridge']:continue
  pts=[nodes[i] for i in e['nodes'] if i in nodes]
  if len(pts)<2:continue
  def val(field):
   m=re.match('[0-9.]+',tag.get(field,''))
   return float(m[0]) if m else 0
  ref=tag.get('ref','')
  if kind=='parking_position' and not ref:ref=stand_refs.get(e['nodes'][-1]) or stand_refs.get(e['nodes'][0],'')
  features[e['id']]=[kind,ref,val('width'),val('height') or 4*val('building:levels'),pts]
 data[k]=list(features.values())
 print(k,{a:sum(f[0]==a for f in data[k]) for a in set(f[0] for f in data[k])},flush=True)
if len(data)==len(regions):
 Path('assets/fields.json').write_text(json.dumps(data,separators=(',',':')))
