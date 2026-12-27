"""Connect each existing parking lead-in to a second runway exit on the same OSM taxi graph."""
import json,math,heapq,glob
from collections import defaultdict
from pathlib import Path
src=json.load(open('assets/fields.json'))
taxi=json.load(open('assets/taxi.json'))
for row in [json.load(open('places.json'))[1]]+json.load(open('airports.json'))[-3:]:
 k=row[0];a=math.radians(row[6])
 def uv(p):
  x,z=p
  return (x*math.sin(a)-z*math.cos(a),x*math.cos(a)+z*math.sin(a))
 def dist(p,q):return math.dist(p,q)
 graph=defaultdict(list)
 for kind,name,_,_,pts in src[k]:
  if kind.startswith('taxi'):
   for x,y in zip(map(tuple,pts),map(tuple,pts[1:])):
    graph[x].append((y,name));graph[y].append((x,name))
 if k!='tpe':
  for f in glob.glob('/private/tmp/alien-air-ref/'+k+'-*.osm'):
   for e in json.load(open(f))['elements']:
    t=e.get('tags',{})
    if e['type']=='node' and t.get('aeroway')=='parking_position' and 'ref' in t:
     x=(e['lon']-row[5])*111195*math.cos(math.radians(row[4]));z=(row[4]-e['lat'])*111195
     if dist([x,z],taxi[k]['park'][-1])<1:taxi[k]['stand']=t['ref']
 start=tuple(taxi[k]['park'][0])
 queue=[(0,start,[],[])]
 done=set()
 options=[]
 while queue:
  cost,p,path,names=heapq.heappop(queue)
  if p in done:continue
  done.add(p);path=path+[p]
  along,cross=uv(p)
  if abs(cross)<27:
   if (1800<along<3040 if k=='tpe' else -95<along<350):
    options.append((abs(along-(2200 if k=='tpe' else 75))*4+cost,path,names))
   continue
  for q,name in graph[p]:
   if q not in done:heapq.heappush(queue,(cost+dist(p,q),q,path,names+([name] if name and name not in names[-1:] else [])))
 print(k,len(done),len(options))
 if not options:
  print(sorted([uv(p) for p in done],key=lambda p:math.hypot(p[0]-70,p[1]))[:4]);continue
 _,path,names=min(options)
 print(k,uv(path[-1]),names)
 taxi[k]['other']={'road':path[::-1],'names':names[::-1]}
if all('other' in taxi[k] for k in ['tpe','fuk','kix','khh']):Path('assets/taxi.json').write_text(json.dumps(taxi,separators=(',',':')))
