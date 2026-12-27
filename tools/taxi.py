"""Derive game taxi routes from OSM taxiway nodes and parking positions (ODbL)."""
import json,math,heapq
from collections import defaultdict
from pathlib import Path
data=json.load(open('assets/fields.json'))
out={}
for row in [json.load(open('places.json'))[1]]+json.load(open('airports.json')):
 k=row[0]
 a=math.radians(row[6])
 def uv(p):
  x,z=p
  return (x*math.sin(a)-z*math.cos(a),x*math.cos(a)+z*math.sin(a))
 graph=defaultdict(list)
 stands=[]
 for kind,name,_,_,pts in data[k]:
  if kind=='parking_position' and 'closed' not in name:stands.append((name,pts))
  if kind.startswith('taxi'):
   for x,y in zip(map(tuple,pts),map(tuple,pts[1:])):
    graph[x].append((y,name));graph[y].append((x,name))
 dist=math.dist
 entries=[p for p in graph if abs(uv(p)[1])<22 and (0<uv(p)[0]<300 if k=='tpe' else 1800<uv(p)[0]<3050)]
 if not entries:
  entries=sorted(graph,key=lambda p:dist(uv(p),(2300,0)))[:1]
 print(k,'runway',[(round(uv(p)[0]),round(uv(p)[1])) for p in entries][:12])
 def route(start):
  queue=[(0,start,[],[])]
  done=set()
  while queue:
   cost,p,path,names=heapq.heappop(queue)
   if p in done: continue
   done.add(p)
   path=path+[p]
   for q,name in graph[p]:
    if q in done or abs(uv(q)[1])<20:continue
    heapq.heappush(queue,(cost+dist(q,p),q,path,names+([name] if name and name not in names[-1:] else [])))
   yield p,cost,path,names
 choices=[]
 for start in entries:
  routes={p:(d,path,names) for p,d,path,names in route(start)}
  for ref,pts in stands:
   x,y=map(tuple,[pts[0],pts[-1]])
   if dist(x,y)<68 or dist(x,y)>170:continue
   if y in routes and x not in routes:x,y=y,x;pts=pts[::-1]
   if x not in routes:continue
   d,path,names=routes[x]
   if not 740<d<3100:continue
   near=min((dist(y,v) for kind,_,_,_,pp in data[k] if kind=='terminal' for v in pp),default=999)
   if near>110:continue
   choices.append((abs(d-1550)+near*3+(0 if ref else 250)+abs(uv(start)[0]-(80 if k=='tpe' else 2200))*.3,ref,near,path,names,pts))
 if choices:
  _,ref,near,path,names,pts=min(choices)
  print(ref,round(near),names,path[:2],pts[0],pts[-1])
  out[k]=dict(stand=ref or k.upper()+'-A',names=names,road=path,park=pts)
 else:print('NO ROUTE',len(stands))
if len(out)==len(data):Path('assets/taxi.json').write_text(json.dumps(out,separators=(',',':')))
