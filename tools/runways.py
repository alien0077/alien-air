"""OurAirports public-domain CSV snapshots -> playable threshold index, in metres."""
import csv,json,math,re,sys
from pathlib import Path
src=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/private/tmp/alien-air-ref')
def read(name):
 with (src/name).open(encoding='utf-8-sig') as f:yield from csv.DictReader(f)
air={r['ident']:r for r in read('r3/airports.csv') if r['type'] in ('large_airport','medium_airport','small_airport')}
ports={}
def clean(x):
 return re.sub('[<>&"]',' ',x)[:70]
for t in read('r3/runways.csv'):
 key=t['airport_ident']
 a=air.get(key)
 if not a or t['closed']!='0' or not re.search('ASP|CON|BITU|PEM|TAR|MACADAM|PAVED',t['surface'].upper()) or 'UNPAVED' in t['surface'].upper():continue
 try:
  lat,lon,u,v=[float(t[z+'_'+k+'_deg']) for z in ('le','he') for k in ('latitude','longitude')]
  w=round(float(t['width_ft'])*.3048)
  dx=(v-lon)*111195*math.cos(math.radians((lat+u)*.5));dy=(u-lat)*111195
  l=math.hypot(dx,dy)
  if w<27 or w>100 or not 1800<=l<=6100 or abs(float(t['length_ft'])*.3048/l-1)>.08 or max(abs(lat),abs(u))>79:continue
  for z,y,x,sign in [('le',lat,lon,1),('he',u,v,-1)]:
   name=t[z+'_ident'].zfill(2)
   if not re.fullmatch(r'(0[1-9]|[12][0-9]|3[0-6])[LRC]?',name):continue
   offset=float(t[z+'_displaced_threshold_ft'] or 0)*.3048/l
   if offset<0 or l*(1-offset)<1800:continue
   alt=round(float(t[z+'_elevation_ft'] or a['elevation_ft'])*.3048)
   y+=sign*(u-lat)*offset;x+=sign*(v-lon)*offset
   angle=round(math.degrees(math.atan2(dx*sign,dy*sign))%360,3)
   row=ports.setdefault(key,[clean(key),clean(a['iata_code']),clean(a['name']),clean(a['iso_country']),[]])
   row[4].append([name,round(y,6),round(x,6),angle,alt,round(l*(1-offset)),w])
 except (ValueError,TypeError):continue
rows=sorted(ports.values(),key=lambda a:(air[a[0]]['type']!='large_airport',a[0]))
Path('assets/thresholds.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
print(len(rows),'airports,',sum(len(a[4]) for a in rows),'thresholds')
for a in rows:
 if a[0] in ['RCTP','RJTT','KJFK','VHHH']:print(a)
